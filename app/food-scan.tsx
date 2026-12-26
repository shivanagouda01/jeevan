"use client";
import { useEffect, useRef, useState } from "react";

type Nutri = { name: string; calories: number; protein: number; carbs: number; fat: number; fiber: number; sugar: number; score: number; swap: string };
const THAI: Nutri[] = [
  { name: "Pad Thai", calories: 500, protein: 18, carbs: 65, fat: 18, fiber: 4, sugar: 14, score: 45, swap: "More vegetables and egg, less sugar sauce." },
  { name: "Som Tam (papaya salad)", calories: 180, protein: 6, carbs: 28, fat: 5, fiber: 5, sugar: 16, score: 72, swap: "Ask less sugar, add grilled chicken for protein." },
  { name: "Tom Yum Goong", calories: 180, protein: 18, carbs: 12, fat: 7, fiber: 3, sugar: 5, score: 80, swap: "Great choice — clear soup, high protein, low calories." },
  { name: "Tom Kha Gai", calories: 320, protein: 22, carbs: 14, fat: 20, fiber: 3, sugar: 7, score: 62, swap: "Coconut milk is rich — half portion, extra mushrooms." },
  { name: "Green Curry + rice", calories: 650, protein: 32, carbs: 62, fat: 30, fiber: 5, sugar: 10, score: 48, swap: "Half rice, more vegetables, less curry sauce." },
  { name: "Massaman Curry + rice", calories: 700, protein: 30, carbs: 68, fat: 34, fiber: 6, sugar: 12, score: 44, swap: "Small rice, skip potato, salad on the side." },
  { name: "Khao Pad (fried rice)", calories: 550, protein: 16, carbs: 72, fat: 20, fiber: 4, sugar: 6, score: 46, swap: "Less oil, extra egg and vegetables." },
  { name: "Mango Sticky Rice", calories: 450, protein: 6, carbs: 78, fat: 13, fiber: 4, sugar: 42, score: 28, swap: "Share half, or fresh mango alone." },
  { name: "Chicken Satay (6 pc)", calories: 420, protein: 32, carbs: 18, fat: 24, fiber: 3, sugar: 12, score: 58, swap: "Less peanut sauce, cucumber side helps." },
  { name: "Larb (minced chicken salad)", calories: 320, protein: 30, carbs: 14, fat: 16, fiber: 4, sugar: 4, score: 74, swap: "High protein — pair with sticky rice small portion." },
  { name: "Pad Kra Pao + rice + egg", calories: 650, protein: 30, carbs: 66, fat: 28, fiber: 4, sugar: 8, score: 50, swap: "Half rice, ask less oil and sugar." },
  { name: "Boat Noodles", calories: 450, protein: 24, carbs: 58, fat: 14, fiber: 4, sugar: 8, score: 55, swap: "Extra bean sprouts and greens, less broth salt." },
  { name: "Pad See Ew", calories: 620, protein: 22, carbs: 78, fat: 22, fiber: 4, sugar: 14, score: 42, swap: "More Chinese broccoli, less sweet soy sauce." },
  { name: "Khao Soi (Chiang Mai)", calories: 680, protein: 32, carbs: 64, fat: 32, fiber: 6, sugar: 9, score: 46, swap: "Skip crispy noodles on top, extra pickled greens." },
  { name: "Pla Pao (grilled fish)", calories: 280, protein: 38, carbs: 2, fat: 12, fiber: 0, sugar: 1, score: 88, swap: "Excellent — lean protein, eat with herbs and salad." },
  { name: "Jok (rice porridge)", calories: 250, protein: 12, carbs: 38, fat: 5, fiber: 2, sugar: 2, score: 70, swap: "Add egg and ginger, easy on the stomach." },
  { name: "Thai Milk Tea", calories: 320, protein: 4, carbs: 52, fat: 11, fiber: 0, sugar: 46, score: 12, swap: "Ask 25% sugar or unsweetened tea instead." },
];
const HEAD: Record<string, string> = { en: "📸 Food Scan — photo to nutrition", th: "📸 สแกนอาหาร — รูปภาพสู่โภชนาการ" };
const scale = (n: Nutri, p: string): Nutri => { const f = p === "Small" ? 0.7 : p === "Large" ? 1.4 : 1; const r = (x: number) => Math.round(x * f); return { ...n, calories: r(n.calories), protein: r(n.protein), carbs: r(n.carbs), fat: r(n.fat), fiber: r(n.fiber), sugar: r(n.sugar) }; };
const light = (v: number, lo: number, hi: number, invert = false) => { const good = invert ? v >= hi : v <= lo; const bad = invert ? v < lo : v >= hi; return good ? "🟢" : bad ? "🔴" : "🟡"; };

function ResultCard({ r, source, portion, flash }: { r: Nutri; source: string; portion: string; flash?: boolean }) {
  const pk = r.protein * 4, ck = r.carbs * 4, fk = r.fat * 9, tot = Math.max(1, pk + ck + fk);
  const pct = (x: number) => Math.round((x / tot) * 100);
  const ring = 2 * Math.PI * 34;
  const scoreColor = r.score >= 70 ? "#0e9f6e" : r.score >= 45 ? "#e07a2f" : "#d64545";
  const bar = (label: string, g: number, p: number, color: string) => (
    <div style={{ margin: "10px 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 900, fontSize: 19 }}><span>{label}</span><span>{g}g · {p}%</span></div>
      <div style={{ height: 16, background: "#eee5d2", borderRadius: 99, overflow: "hidden", marginTop: 4 }}>
        <div style={{ width: `${Math.max(3, p)}%`, height: "100%", background: color, borderRadius: 99, transition: "width .6s" }} />
      </div>
    </div>
  );
  const chip = (emoji: string, label: string, v: string, dot: string) => (
    <div style={{ flex: 1, minWidth: 100, background: "#fffdf7", border: "2px solid #eadfc6", borderRadius: 16, padding: "12px 8px", textAlign: "center" }}>
      <div style={{ fontSize: 26 }}>{emoji}</div>
      <div style={{ fontSize: 15, fontWeight: 800, color: "#7a6a4d" }}>{label}</div>
      <div style={{ fontSize: 23, fontWeight: 900 }}>{v} {dot}</div>
    </div>
  );
  return (
    <div style={{ background: "#fff", border: flash ? "5px solid #f59e0b" : "3px solid #0b5d43", borderRadius: 24, padding: 20, marginTop: 18, boxShadow: flash ? "0 0 0 6px rgba(245,158,11,.35), 0 14px 34px rgba(11,93,67,.25)" : "0 14px 34px rgba(11,93,67,.18)", transition: "border-color .3s, box-shadow .3s", scrollMarginTop: 90 }}>
      <div style={{ fontSize: 30, fontWeight: 900, lineHeight: 1.15 }}>{r.name}</div>
      <div style={{ display: "flex", gap: 14, alignItems: "stretch", marginTop: 14, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 150, background: "#0b5d43", color: "#fff", borderRadius: 20, padding: "14px 18px", textAlign: "center" }}>
          <div style={{ fontSize: 15, fontWeight: 800, opacity: .85 }}>🔥 CALORIES</div>
          <div style={{ fontSize: 58, fontWeight: 900, lineHeight: 1 }}>{r.calories}</div>
          <div style={{ fontWeight: 800 }}>kcal · {portion} portion</div>
        </div>
        <div style={{ flex: 1, minWidth: 150, background: "#dff3e8", border: "3px solid #0e9f6e", borderRadius: 20, padding: "14px 18px", textAlign: "center" }}>
          <div style={{ fontSize: 15, fontWeight: 800, color: "#0b5d43" }}>💪 PROTEIN</div>
          <div style={{ fontSize: 58, fontWeight: 900, lineHeight: 1, color: "#0b5d43" }}>{r.protein}g</div>
          <div style={{ fontWeight: 800, color: "#0b5d43" }}>{r.protein >= 25 ? "Excellent protein ⭐" : r.protein >= 12 ? "Good protein" : "Low protein — add egg or tofu"}</div>
        </div>
        <div style={{ minWidth: 130, background: "#fff3df", border: "2px solid #f0cf9f", borderRadius: 20, padding: "10px 14px", textAlign: "center" }}>
          <svg width="88" height="88" viewBox="0 0 88 88">
            <circle cx="44" cy="44" r="34" fill="none" stroke="#eee5d2" strokeWidth="10" />
            <circle cx="44" cy="44" r="34" fill="none" stroke={scoreColor} strokeWidth="10" strokeLinecap="round"
              strokeDasharray={ring} strokeDashoffset={ring * (1 - r.score / 100)} transform="rotate(-90 44 44)" />
            <text x="44" y="50" textAnchor="middle" fontSize="26" fontWeight="900" fill={scoreColor}>{r.score}</text>
          </svg>
          <div style={{ fontWeight: 900, fontSize: 16 }}>Health score /100</div>
        </div>
      </div>
      <div style={{ marginTop: 16 }}>
        {bar("💪 Protein", r.protein, pct(pk), "#0e9f6e")}
        {bar("🍚 Carbs", r.carbs, pct(ck), "#e07a2f")}
        {bar("🧈 Fat", r.fat, pct(fk), "#d64545")}
      </div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
        {chip("🌿", "FIBER", `${r.fiber}g`, light(r.fiber, 2, 5, true))}
        {chip("🍬", "SUGAR", `${r.sugar}g`, light(r.sugar, 8, 20))}
        {chip("🧈", "FAT", `${r.fat}g`, light(r.fat, 12, 25))}
      </div>
      <div style={{ background: "#fff3df", border: "2px dashed #e07a2f", borderRadius: 16, padding: "12px 16px", marginTop: 14, fontSize: 20, fontWeight: 800 }}>
        💡 Healthier swap: {r.swap}
      </div>
      <p className="muted" style={{ marginBottom: 0 }}><small>{source} · Estimate only, not medical advice. 🟢 good · 🟡 medium · 🔴 high.</small></p>
    </div>
  );
}

export default function FoodScan({ lang }: { lang: string }) {
  const [img, setImg] = useState(""); const [portion, setPortion] = useState("Medium");
  const [result, setResult] = useState<Nutri | null>(null); const [source, setSource] = useState("");
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const [flash, setFlash] = useState(false);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function showResult(n: Nutri, src: string) {
    setResult(n); setSource(src); setMsg(""); setFlash(true);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(false), 1600);
    // Wait for the result card to render, then bring calories/protein into view.
    requestAnimationFrame(() => setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60));
  }
  useEffect(() => () => { if (flashTimer.current) clearTimeout(flashTimer.current); }, []);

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
      const r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: img, prompt: `Identify the food in this photo. It may be Thai food (Pad Thai, Som Tam, Tom Yum, Tom Kha, Green Curry, Massaman, Khao Pad, Khao Soi, Pad Kra Pao, Larb, Satay, Boat Noodles, Mango Sticky Rice) Portion is ${portion}. Reply ONLY JSON: {"name":"food name","calories":number,"protein":grams,"carbs":grams,"fat":grams,"fiber":grams,"sugar":grams,"score":0-100 health score,"swap":"one healthier swap sentence"}. Estimate for the visible portion. If not food, name Unknown.` }) });
      const j = await r.json().catch(() => null);
      const m = j?.text?.match(/\{[\s\S]*\}/); if (!r.ok || !m) throw new Error("ai");
      const n = JSON.parse(m[0]); if (!n.name || n.name === "Unknown") throw new Error("unknown");
      showResult({ name: String(n.name), calories: +n.calories || 0, protein: +n.protein || 0, carbs: +n.carbs || 0, fat: +n.fat || 0, fiber: +n.fiber || 0, sugar: +n.sugar || 0, score: Math.max(0, Math.min(100, +n.score || 50)), swap: String(n.swap || "Add vegetables and walk 10 minutes after eating.") }, "AI vision estimate");
    } catch { setMsg("AI could not identify this photo. Please confirm the food below — database estimate will be used."); }
    setBusy(false);
  }
  function pick(n: Nutri) { showResult(scale(n, portion), "Database estimate (you confirmed the food)"); }
  const group = (title: string, list: Nutri[]) => (
    <>
      <div className="q" style={{ marginTop: 16 }}>{title}</div>
      <div className="choices">{list.map((n) => <button key={n.name} className={"choice" + (result?.name === n.name ? " on" : "")} style={{ fontSize: 18, padding: "14px 8px" }} onClick={() => pick(n)}>{n.name}<br /><small style={{ fontWeight: 700, color: "#7a6a4d" }}>{scale(n, portion).calories} kcal · {scale(n, portion).protein}g protein</small></button>)}</div>
    </>
  );
  return (
    <div className="note" style={{ marginTop: 20 }}>
      <h3 style={{ marginTop: 0 }}>{HEAD[lang] || HEAD.en}</h3>
      <p className="muted">Upload a Thai food photo. Jeevan identifies the food and highlights calories, protein, carbs, fat, fiber and sugar.</p>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={onPhoto} style={{ display: "none" }} />
      <div className="cta" style={{ justifyContent: "flex-start" }}>
        <button className="btn" onClick={() => fileRef.current?.click()}>📷 Upload / take food photo</button>
        <button className="btn orange" onClick={analyze} disabled={busy || !img}>{busy ? "Analyzing…" : img ? "🔍 Analyze food" : "🔍 Analyze food — upload photo first"}</button>
      </div>
      {!img && <p className="note"><b>⬆ Upload a food photo first</b> — Analyze button will turn on. Or tap a Thai food below.</p>}
      {img && <img src={img} alt="Food preview" style={{ maxWidth: "100%", maxHeight: 320, borderRadius: 16, marginTop: 12 }} />}
      <div className="q" style={{ marginTop: 12 }}>Portion</div>
      <div className="choices">{["Small", "Medium", "Large"].map((p) => <button key={p} className={"choice" + (portion === p ? " on" : "")} onClick={() => setPortion(p)}>{p}</button>)}</div>
      {msg && <p><b>{msg}</b></p>}
      {result && <div ref={resultRef}><ResultCard r={result} source={source} portion={portion} flash={flash} /></div>}
      <div className="q" style={{ marginTop: 20 }}>Or tap a food — instant nutrition</div>
      {group("🇹🇭 Thai foods", THAI)}
    </div>
  );
}
