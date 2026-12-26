"use client";
import { useRef, useState } from "react";

type Nutri = { name: string; calories: number; protein: number; carbs: number; fat: number; fiber: number; sugar: number; score: number; swap: string };
const DB: Nutri[] = [
  { name: "Dosa", calories: 170, protein: 4, carbs: 30, fat: 4, fiber: 2, sugar: 1, score: 65, swap: "Add sambar + vegetables, less oil." },
  { name: "Idli (2 pc)", calories: 120, protein: 4, carbs: 24, fat: 1, fiber: 2, sugar: 1, score: 78, swap: "Sambar instead of only coconut chutney." },
  { name: "White rice (1 cup)", calories: 205, protein: 4, carbs: 45, fat: 0, fiber: 1, sugar: 0, score: 45, swap: "Half rice + dal and vegetables, or millets." },
  { name: "Roti (2 pc)", calories: 170, protein: 6, carbs: 36, fat: 2, fiber: 5, sugar: 1, score: 72, swap: "Whole-wheat roti with dal and sabzi." },
  { name: "Dal (1 bowl)", calories: 180, protein: 12, carbs: 24, fat: 4, fiber: 8, sugar: 2, score: 88, swap: "Keep it up, add leafy greens." },
  { name: "Paneer curry", calories: 280, protein: 16, carbs: 10, fat: 20, fiber: 2, sugar: 4, score: 62, swap: "Less cream/oil, more vegetables." },
  { name: "Chicken curry", calories: 300, protein: 28, carbs: 8, fat: 18, fiber: 2, sugar: 3, score: 68, swap: "Skinless chicken, less oil, salad side." },
  { name: "Boiled egg", calories: 78, protein: 6, carbs: 1, fat: 5, fiber: 0, sugar: 0, score: 82, swap: "Great protein; pair with vegetables." },
  { name: "Salad bowl", calories: 120, protein: 4, carbs: 14, fat: 5, fiber: 6, sugar: 6, score: 92, swap: "Add sprouts or curd for protein." },
  { name: "Veg thali", calories: 650, protein: 20, carbs: 95, fat: 20, fiber: 12, sugar: 8, score: 60, swap: "Half rice, extra dal/sabzi, skip sweet." },
  { name: "Biryani", calories: 550, protein: 18, carbs: 75, fat: 18, fiber: 4, sugar: 3, score: 42, swap: "Small portion + raita + salad, walk after." },
  { name: "Paratha", calories: 260, protein: 6, carbs: 38, fat: 10, fiber: 4, sugar: 1, score: 48, swap: "Less ghee, curd + vegetables side." },
  { name: "Sambar rice", calories: 380, protein: 11, carbs: 62, fat: 8, fiber: 7, sugar: 4, score: 62, swap: "More sambar vegetables, less rice." },
  { name: "Curd rice", calories: 300, protein: 9, carbs: 48, fat: 7, fiber: 2, sugar: 6, score: 66, swap: "Add cucumber/carrot, tempering in less oil." },
  { name: "Gulab jamun (2 pc)", calories: 300, protein: 4, carbs: 50, fat: 10, fiber: 1, sugar: 42, score: 15, swap: "Fruit or roasted chana instead." },
  { name: "Banana", calories: 105, protein: 1, carbs: 27, fat: 0, fiber: 3, sugar: 14, score: 70, swap: "Pair with nuts/curd to slow sugar rise." },
  { name: "Pad Thai", calories: 500, protein: 18, carbs: 65, fat: 18, fiber: 4, sugar: 14, score: 45, swap: "More vegetables/egg, less sugar sauce." },
];
const HEAD: Record<string, string> = { en: "📸 Food Scan — photo to nutrition", hi: "📸 फूड स्कैन — फोटो से पोषण", kn: "📸 ಫುಡ್ ಸ್ಕ್ಯಾನ್ — ಫೋಟೋದಿಂದ ಪೋಷಣೆ", th: "📸 สแกนอาหาร — รูปภาพสู่โภชนาการ" };
const scale = (n: Nutri, p: string): Nutri => { const f = p === "Small" ? 0.7 : p === "Large" ? 1.4 : 1; const r = (x: number) => Math.round(x * f); return { ...n, calories: r(n.calories), protein: r(n.protein), carbs: r(n.carbs), fat: r(n.fat), fiber: r(n.fiber), sugar: r(n.sugar) }; };

export default function FoodScan({ lang }: { lang: string }) {
  const [img, setImg] = useState(""); const [portion, setPortion] = useState("Medium");
  const [result, setResult] = useState<Nutri | null>(null); const [source, setSource] = useState("");
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    const url = URL.createObjectURL(f); const im = new Image();
    im.onload = () => { const c = document.createElement("canvas"); const s = Math.min(1, 800 / Math.max(im.width, im.height)); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext("2d")?.drawImage(im, 0, 0, c.width, c.height); setImg(c.toDataURL("image/jpeg", 0.82)); setResult(null); setMsg("Photo ready. Tap Analyze food."); };
    im.src = url;
  }
  async function analyze() {
    if (!img) { setMsg("First upload or take a food photo."); return; }
    setBusy(true); setMsg("Analyzing photo with AI…");
    try {
      const r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: img, prompt: `Identify the food in this photo. Portion is ${portion}. Reply ONLY JSON: {"name":"food name","calories":number,"protein":grams,"carbs":grams,"fat":grams,"fiber":grams,"sugar":grams,"score":0-100 health score,"swap":"one healthier swap sentence"}. Estimate for the visible portion. If not food, name Unknown.` }) });
      const j = await r.json().catch(() => null);
      const m = j?.text?.match(/\{[\s\S]*\}/); if (!r.ok || !m) throw new Error("ai");
      const n = JSON.parse(m[0]); if (!n.name || n.name === "Unknown") throw new Error("unknown");
      setResult({ name: String(n.name), calories: +n.calories || 0, protein: +n.protein || 0, carbs: +n.carbs || 0, fat: +n.fat || 0, fiber: +n.fiber || 0, sugar: +n.sugar || 0, score: Math.max(0, Math.min(100, +n.score || 50)), swap: String(n.swap || "Add vegetables and walk 10 minutes after eating.") });
      setSource("AI vision estimate"); setMsg("");
    } catch { setMsg("AI could not identify this photo. Please confirm the food below — database estimate will be used."); }
    setBusy(false);
  }
  function pick(n: Nutri) { setResult(scale(n, portion)); setSource("Database estimate (you confirmed the food)"); setMsg(""); }
  return (
    <div className="note" style={{ marginTop: 20 }}>
      <h3 style={{ marginTop: 0 }}>{HEAD[lang] || HEAD.en}</h3>
      <p className="muted">Upload a food photo. Jeevan identifies the food and estimates calories, protein, carbs, fat, fiber and sugar.</p>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={onPhoto} style={{ display: "none" }} />
      <div className="cta" style={{ justifyContent: "flex-start" }}>
        <button className="btn" onClick={() => fileRef.current?.click()}>📷 Upload / take food photo</button>
        <button className="btn orange" onClick={analyze} disabled={busy || !img}>{busy ? "Analyzing…" : "🔍 Analyze food"}</button>
      </div>
      {img && <img src={img} alt="Food preview" style={{ maxWidth: "100%", maxHeight: 320, borderRadius: 16, marginTop: 12 }} />}
      <div className="q" style={{ marginTop: 12 }}>Portion</div>
      <div className="choices">{["Small", "Medium", "Large"].map((p) => <button key={p} className={"choice" + (portion === p ? " on" : "")} onClick={() => setPortion(p)}>{p}</button>)}</div>
      {msg && <p><b>{msg}</b></p>}
      <div className="q">Confirm food (fallback if AI is unsure)</div>
      <div className="choices">{DB.map((n) => <button key={n.name} className="choice" onClick={() => pick(n)}>{n.name}</button>)}</div>
      {result && (
        <div className="ok" style={{ fontSize: 20 }}>
          <b>{result.name}</b> · Health score <b>{result.score}/100</b><br />
          🔥 {result.calories} kcal · 💪 Protein {result.protein}g · 🍚 Carbs {result.carbs}g · 🧈 Fat {result.fat}g · 🌿 Fiber {result.fiber}g · 🍬 Sugar {result.sugar}g<br />
          Healthier swap: {result.swap}<br />
          <small>{source} · Portion: {portion} · Estimate only, not medical advice.</small>
        </div>
      )}
    </div>
  );
}
