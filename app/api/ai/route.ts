import { NextResponse } from "next/server";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const key = process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_API_KEY;
  if (!key) return NextResponse.json({ error: "OPENROUTER_API_KEY is not set" }, { status: 501 });
  let prompt = ""; let image = "";
  try { const b = await req.json(); prompt = typeof b?.prompt === "string" ? b.prompt.slice(0, 4000) : ""; image = typeof b?.image === "string" && b.image.startsWith("data:image/") ? b.image.slice(0, 3000000) : ""; } catch {}
  if (!prompt) return NextResponse.json({ error: "prompt is required" }, { status: 400 });
  const configured = process.env.OPENROUTER_MODEL || process.env.NEXT_PUBLIC_OPENROUTER_MODEL || "prime-intellect/intellect-4:free";
  const models = image ? [process.env.OPENROUTER_VISION_MODEL, "google/gemini-2.5-flash", "openai/gpt-4o-mini", configured].filter(Boolean) as string[] : [configured];
  for (const model of [...new Set(models)]) {
    try {
      const content: any = image ? [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: image } }] : prompt;
      const r = await fetch("https://openrouter.ai/api/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}`, "HTTP-Referer": "https://jeevan-virid.vercel.app", "X-Title": "Jeevan" }, body: JSON.stringify({ model, messages: [{ role: "user", content }], max_tokens: 400 }) });
      const j = await r.json().catch(() => null); const text = j?.choices?.[0]?.message?.content;
      if (r.ok && text) return NextResponse.json({ text, model });
    } catch {}
  }
  return NextResponse.json({ error: "OpenRouter request failed" }, { status: 502 });
}
