import { NextResponse } from "next/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Free OpenRouter models (verified against https://openrouter.ai/api/v1/models).
// The old single model (prime-intellect/intellect-4:free) was failing live,
// so we race several free models and take the first real reply.
const TEXT_MODELS = [
  "openrouter/free",
  "google/gemma-4-26b-a4b-it:free",
  "liquid/lfm-3-1.7b:free",
  "z-ai/glm-5.3:free",
  "nvidia/nemotron-3.5-lightning:free",
  "google/gemma-4-31b-it:free",
];
const VISION_MODELS = [
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3.5-super-vl:free",
  "particle-ai/particle-1:free",
  "openrouter/free",
  "google/gemma-4-31b-it:free",
];

function textOf(j: any): string {
  const c = j?.choices?.[0]?.message?.content;
  if (typeof c === "string") return c.trim();
  if (Array.isArray(c)) return c.map((p: any) => p?.text || "").join("").trim();
  return "";
}

async function attempt(key: string, model: string, prompt: string, image: string) {
  const content: any = image
    ? [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: image } }]
    : prompt;
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
      "HTTP-Referer": "https://jeevan-virid.vercel.app",
      "X-Title": "Jeevan",
    },
    body: JSON.stringify({ model, messages: [{ role: "user", content }], max_tokens: 350, temperature: 0.7 }),
    signal: AbortSignal.timeout(25000),
  });
  const j = await r.json().catch(() => null);
  const text = textOf(j);
  if (r.ok && text) return { text, model: j?.model || model };
  const detail = j?.error?.message || j?.error || `HTTP ${r.status}`;
  throw new Error(`${model}: ${String(detail).slice(0, 160)}`);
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
  const models = [...new Set(
    image
      ? [visionConfigured, ...VISION_MODELS].filter(Boolean)
      : [...TEXT_MODELS, configured].filter(Boolean)
  )] as string[];

  try {
    const result = await Promise.any(models.map((m) => attempt(key, m, prompt, image)));
    return NextResponse.json(result);
  } catch (e: any) {
    const reasons = (e?.errors || []).map((x: any) => String(x?.message || x)).slice(0, 6);
    return NextResponse.json({ error: "All free OpenRouter models failed", reasons }, { status: 502 });
  }
}
