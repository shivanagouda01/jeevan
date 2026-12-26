import { NextResponse } from "next/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// IMPORTANT: do not race free models in parallel. Six simultaneous calls burn
// OpenRouter's free-models-per-minute quota and then every model fails with
// rate-limit / provider errors (observed live 2026-12-27). Try ONE model at
// a time, stop at the first real reply, and retry once with a simpler prompt.
const TEXT_MODELS = [
  "liquid/lfm-3-1.7b:free",
  "openrouter/free",
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3.5-lightning:free",
  "google/gemma-4-31b-it:free",
  "z-ai/glm-5.3:free",
];
const VISION_MODELS = [
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "openrouter/free",
  "particle-ai/particle-1:free",
  "google/gemma-4-31b-it:free",
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function textOf(j: any): string {
  const m = j?.choices?.[0]?.message;
  const c = m?.content;
  if (typeof c === "string" && c.trim()) return c.trim();
  if (Array.isArray(c)) {
    const t = c.map((p: any) => p?.text || p?.content || "").join("").trim();
    if (t) return t;
  }
  if (typeof m?.refusal === "string" && m.refusal.trim()) return m.refusal.trim();
  // Some free models put the visible answer in reasoning_content when content
  // is empty. Only use it if it is short and sentence-like, never a long chain.
  const r = typeof m?.reasoning_content === "string" ? m.reasoning_content.trim()
    : typeof m?.reasoning === "string" ? m.reasoning.trim() : "";
  if (r && r.length <= 420 && !/^(we need|the user|i need|let'?s think|first,)/i.test(r)) return r;
  return "";
}

async function attempt(key: string, model: string, prompt: string, image: string, withReasoningParam = true): Promise<{ text: string; model: string }> {
  const content: any = image
    ? [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: image } }]
    : prompt;
  const body: any = {
    model,
    messages: [{ role: "user", content }],
    // 350 was too small: reasoning models spent it all thinking and returned
    // HTTP 200 with empty content. 900 leaves room for the visible answer.
    max_tokens: image ? 800 : 900,
    temperature: 0.6,
  };
  if (withReasoningParam) body.reasoning = { effort: "low", exclude: true };
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
      "HTTP-Referer": "https://jeevan-virid.vercel.app",
      "X-Title": "Jeevan",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(image ? 18000 : 9000),
  });
  const raw = await r.text().catch(() => "");
  let j: any = null;
  try { j = JSON.parse(raw); } catch {}
  const text = textOf(j);
  if (r.ok && text) return { text, model: j?.model || model };
  // Provider rejects the reasoning param -> retry same model without it.
  if (withReasoningParam && (r.status === 400 || r.status === 422)) {
    return attempt(key, model, prompt, image, false);
  }
  const choice = j?.choices?.[0];
  const detail = j?.error?.message || (typeof j?.error === "string" ? j.error : "")
    || (r.ok
      ? `HTTP 200 empty content finish=${choice?.finish_reason || "?"} native=${choice?.native_finish_reason || "?"} completion_tokens=${j?.usage?.completion_tokens ?? "?"} has_reasoning=${Boolean(choice?.message?.reasoning_content || choice?.message?.reasoning)}`
      : `HTTP ${r.status} ${raw.slice(0, 120)}`);
  throw new Error(`${model}: ${String(detail).replace(/\s+/g, " ").slice(0, 180)}`);
}

async function geminiAttempt(prompt: string, image: string) {
  const gk = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!gk) throw new Error("gemini: no GEMINI_API_KEY in Vercel");
  const parts: any[] = [{ text: prompt }];
  if (image) {
    const m = image.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.*)$/);
    if (m) parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
  }
  for (const model of ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"]) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": gk },
      body: JSON.stringify({ contents: [{ parts }], generationConfig: { maxOutputTokens: 500, temperature: 0.6 } }),
      signal: AbortSignal.timeout(15000),
    });
    const j: any = await r.json().catch(() => null);
    const text = (j?.candidates?.[0]?.content?.parts || []).map((x: any) => x?.text || "").join("").trim();
    if (r.ok && text) return { text, model: "google/" + model };
    if (r.status !== 404) throw new Error(`gemini/${model}: HTTP ${r.status} ${String(j?.error?.message || "").slice(0, 120)}`);
  }
  throw new Error("gemini: no model available");
}

export async function POST(req: Request) {
  const key = process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_API_KEY;
  if (!key) return NextResponse.json({ error: "OPENROUTER_API_KEY is not set in Vercel" }, { status: 501 });
  let prompt = ""; let image = "";
  try {
    const b = await req.json();
    prompt = typeof b?.prompt === "string" ? b.prompt.slice(0, 4000) : "";
    image = typeof b?.image === "string" && b.image.startsWith("data:image/") ? b.image.slice(0, 3000000) : "";
  } catch {}
  if (!prompt) return NextResponse.json({ error: "prompt is required" }, { status: 400 });

  const configured = process.env.OPENROUTER_MODEL || process.env.NEXT_PUBLIC_OPENROUTER_MODEL || "";
  const visionConfigured = process.env.OPENROUTER_VISION_MODEL || "";
  // Configured model first: it was the one actually answering live.
  const models = [...new Set(
    image
      ? [visionConfigured, ...VISION_MODELS].filter(Boolean)
      : [configured, ...TEXT_MODELS].filter(Boolean)
  )] as string[];

  const reasons: string[] = [];
  const deadline = Date.now() + 42000;

  // Pass 1a: race only the 2 fastest models (configured + liquid). Racing
  // all 6 burned the free per-minute quota; racing 2 is fast and safe.
  try {
    return NextResponse.json(await Promise.any(models.slice(0, 2).map((m) => attempt(key, m, prompt, image))));
  } catch (e: any) {
    for (const x of (e?.errors || [])) reasons.push(String(x?.message || x));
    if (reasons.some((r) => /rate limit|429/i.test(r))) await sleep(1600);
  }
  // Pass 1b: remaining models sequentially, one at a time.
  for (const m of models.slice(2)) {
    if (Date.now() > deadline) break;
    try { return NextResponse.json(await attempt(key, m, prompt, image)); }
    catch (e: any) {
      const msg = String(e?.message || e);
      reasons.push(msg);
      if (/free-models-per-day/i.test(msg)) break;
      if (/rate limit|429/i.test(msg)) await sleep(1600);
    }
  }

  // Daily free quota exhausted: Gemini if key exists, else fail fast so the
  // call uses its caring script in ~2s instead of hanging ~19s.
  if (reasons.some((r) => /free-models-per-day/i.test(r))) {
    try { return NextResponse.json(await geminiAttempt(prompt, image)); }
    catch (e: any) { reasons.push(String(e?.message || e)); }
    return NextResponse.json({ error: "OpenRouter free daily limit finished for today (resets midnight UTC). Add GEMINI_API_KEY in Vercel or 10 credits in OpenRouter.", reasons: reasons.slice(0, 4) }, { status: 502 });
  }

  // Pass 2: wait out the per-minute window, retry best models, simpler prompt.
  if (Date.now() < deadline - 6000) {
    await sleep(4000);
    const simple = image ? prompt
      : `Reply in 1-2 short, warm, simple sentences only. No explanation of your thinking. ${prompt.slice(0, 700)}`;
    for (const m of models.slice(0, 2)) {
      if (Date.now() > deadline) break;
      try { return NextResponse.json(await attempt(key, m, simple, image)); }
      catch (e: any) {
        const msg = String(e?.message || e);
        reasons.push("retry " + msg);
        if (/rate limit|429/i.test(msg)) await sleep(2000);
      }
    }
  }

  try { return NextResponse.json(await geminiAttempt(prompt, image)); }
  catch (e: any) { reasons.push(String(e?.message || e)); }
  return NextResponse.json({ error: "All free OpenRouter models failed", reasons: reasons.slice(0, 9) }, { status: 502 });
}
