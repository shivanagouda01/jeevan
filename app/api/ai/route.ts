import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const key =
    process.env.OPENROUTER_API_KEY ||
    process.env.NEXT_PUBLIC_OPENROUTER_API_KEY;
  if (!key) {
    return NextResponse.json(
      { error: "OPENROUTER_API_KEY is not set" },
      { status: 501 }
    );
  }
  let prompt = "";
  try {
    const body = await req.json();
    prompt = typeof body?.prompt === "string" ? body.prompt.slice(0, 4000) : "";
  } catch {}
  if (!prompt) {
    return NextResponse.json({ error: "prompt is required" }, { status: 400 });
  }
  const model =
    process.env.OPENROUTER_MODEL ||
    process.env.NEXT_PUBLIC_OPENROUTER_MODEL ||
    "prime-intellect/intellect-4:free";
  try {
    const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
        "HTTP-Referer": "https://jeevan-virid.vercel.app",
        "X-Title": "Jeevan",
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: prompt }],
        max_tokens: 300,
      }),
    });
    const j = await r.json().catch(() => null);
    const text = j?.choices?.[0]?.message?.content;
    if (!r.ok || !text) {
      return NextResponse.json(
        { error: "OpenRouter request failed", status: r.status },
        { status: 502 }
      );
    }
    return NextResponse.json({ text });
  } catch {
    return NextResponse.json(
      { error: "OpenRouter request failed" },
      { status: 502 }
    );
  }
}
