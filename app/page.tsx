"use client";
import { useEffect, useRef, useState } from "react";

type Lang = "en" | "hi" | "kn" | "th";
type Tab = "checkin" | "family" | "medicine" | "food" | "physio";
type CheckIn = { date: string; feeling: string; medicine: string; sleep: string; pain: string; note: string; at: string };
type Reminder = { name: string; time: string };

const T: Record<Lang, Record<string, string>> = {
  en: { tag: "Life Companion for Parents", hero: "Two minutes a day. A longer, healthier life for Amma and Appa.", sub: "Jeevan checks in with parents by voice, keeps medicines safe, watches sugar in food, guides gentle physio — and alerts the family if something is wrong.", start: "Start today's check-in", family: "See family dashboard", checkin: "Daily Check-in", familyTab: "Family", medicine: "Medicine", food: "Food & Sugar", physio: "Physio", feeling: "How are you feeling today?", medQ: "Did you take your medicine?", sleepQ: "How did you sleep last night?", painQ: "Any pain today?", yes: "Yes ✅", no: "No ❌", good: "Good 😊", ok: "Okay 😐", bad: "Not good 😟", save: "Save check-in", speak: "🎤 Speak", note: "Anything to tell your family? (type or speak)" },
  hi: { tag: "माता-पिता के लिए जीवन साथी", hero: "रोज़ दो मिनट। अम्मा-अप्पा के लिए लंबा, स्वस्थ जीवन।", sub: "जीवन आवाज़ से माता-पिता की ख़बर लेता है, दवाई सुरक्षित रखता है, खाने में चीनी देखता है, हल्की फिज़ियो कराता है — और कुछ ग़लत हो तो परिवार को अलर्ट भेजता है।", start: "आज का चेक-इन शुरू करें", family: "परिवार डैशबोर्ड देखें", checkin: "रोज़ का चेक-इन", familyTab: "परिवार", medicine: "दवाई", food: "खाना और चीनी", physio: "फिज़ियो", feeling: "आज आप कैसा महसूस कर रहे हैं?", medQ: "क्या आपने दवाई ली?", sleepQ: "कल रात नींद कैसी रही?", painQ: "आज कोई दर्द है?", yes: "हाँ ✅", no: "नहीं ❌", good: "अच्छा 😊", ok: "ठीक है 😐", bad: "अच्छा नहीं 😟", save: "चेक-इन सेव करें", speak: "🎤 बोलें", note: "परिवार को कुछ बताना है? (लिखें या बोलें)" },
  kn: { tag: "ಪೋಷಕರಿಗೆ ಜೀವನ ಸಂಗಾತಿ", hero: "ದಿನಕ್ಕೆ ಎರಡು ನಿಮಿಷ. ಅಮ್ಮ-ಅಪ್ಪನಿಗೆ ದೀರ್ಘ, ಆರೋಗ್ಯಕರ ಜೀವನ.", sub: "ಜೀವನ್ ಧ್ವನಿಯಿಂದ ಪೋಷಕರ ಆರೋಗ್ಯ ಕೇಳುತ್ತದೆ, ಔಷಧಿ ಸುರಕ್ಷಿತವಾಗಿಡುತ್ತದೆ, ಆಹಾರದಲ್ಲಿ ಸಕ್ಕರೆ ನೋಡುತ್ತದೆ, ಸೌಮ್ಯ ಫಿಸಿಯೋ ಮಾಡಿಸುತ್ತದೆ — ಏನಾದರೂ ತಪ್ಪಾದರೆ ಕುಟುಂಬಕ್ಕೆ ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸುತ್ತದೆ.", start: "ಇಂದಿನ ಚೆಕ್-ಇನ್ ಶುರು ಮಾಡಿ", family: "ಕುಟುಂಬ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ನೋಡಿ", checkin: "ದೈನಂದಿನ ಚೆಕ್-ಇನ್", familyTab: "ಕುಟುಂಬ", medicine: "ಔಷಧಿ", food: "ಆಹಾರ ಮತ್ತು ಸಕ್ಕರೆ", physio: "ಫಿಸಿಯೋ", feeling: "ಇಂದು ನೀವು ಹೇಗೆ ಅನುಭವಿಸುತ್ತಿದ್ದೀರಿ?", medQ: "ನೀವು ಔಷಧಿ ತೆಗೆದುಕೊಂಡಿರಾ?", sleepQ: "ನಿನ್ನೆ ರಾತ್ರಿ ನಿದ್ರೆ ಹೇಗಿತ್ತು?", painQ: "ಇಂದು ನೋವು ಇದೆಯಾ?", yes: "ಹೌದು ✅", no: "ಇಲ್ಲ ❌", good: "ಚೆನ್ನಾಗಿದೆ 😊", ok: "ಸರಿ ಇದೆ 😐", bad: "ಚೆನ್ನಾಗಿಲ್ಲ 😟", save: "ಚೆಕ್-ಇನ್ ಉಳಿಸಿ", speak: "🎤 ಮಾತನಾಡಿ", note: "ಕುಟುಂಬಕ್ಕೆ ಏನಾದರೂ ಹೇಳಬೇಕಾ? (ಬರೆಯಿರಿ ಅಥವಾ ಮಾತನಾಡಿ)" },
  th: { tag: "เพื่อนคู่ชีวิตสำหรับพ่อแม่", hero: "วันละสองนาที เพื่อชีวิตที่ยืนยาวและสุขภาพดีของพ่อแม่", sub: "Jeevan เช็กอินกับพ่อแม่ด้วยเสียง ดูแลยาให้ปลอดภัย ตรวจน้ำตาลในอาหาร แนะนำกายภาพบำบัดเบา ๆ และแจ้งเตือนครอบครัวหากมีสิ่งผิดปกติ", start: "เริ่มเช็กอินวันนี้", family: "ดูแดชบอร์ดครอบครัว", checkin: "เช็กอินประจำวัน", familyTab: "ครอบครัว", medicine: "ยา", food: "อาหารและน้ำตาล", physio: "กายภาพบำบัด", feeling: "วันนี้รู้สึกอย่างไร?", medQ: "ทานยาแล้วหรือยัง?", sleepQ: "เมื่อคืนนอนหลับดีไหม?", painQ: "วันนี้มีอาการปวดไหม?", yes: "ทานแล้ว ✅", no: "ยังไม่ทาน ❌", good: "ดี 😊", ok: "พอใช้ได้ 😐", bad: "ไม่ค่อยดี 😟", save: "บันทึกเช็กอิน", speak: "🎤 พูด", note: "อยากบอกอะไรครอบครัวไหม? (พิมพ์หรือพูด)" },

};

const FOODS: { keys: string[]; risk: "High" | "Medium" | "Low"; why: string; swap: string }[] = [
  { keys: ["gulab jamun", "jalebi", "ladoo", "laddu", "mysore pak", "halwa", "kheer", "payasam", "ice cream", "chocolate", "cake", "biscuit", "cookie", "sweet", "mithai", "sugar", "cola", "soda", "juice", "honey", "jaggery"], risk: "High", why: "Very high added sugar — blood sugar can spike fast, risky for diabetes.", swap: "Small portion after a meal, or fruit / roasted chana / unsweetened curd instead." },
  { keys: ["white rice", "rice", "biryani", "pulao", "idli", "dosa", "poha", "upma", "bread", "roti", "chapati", "paratha", "puri", "noodles", "pasta", "potato", "banana", "mango", "grapes"], risk: "Medium", why: "Carbohydrate food — sugar rises depending on portion. Portion and pairing matter.", swap: "Half portion + more dal / vegetables / curd. Brown rice, millets or whole-wheat roti are gentler." },
  { keys: ["dal", "sambar", "rasam", "vegetable", "sabzi", "palya", "salad", "curd", "buttermilk", "egg", "fish", "chicken", "paneer", "sprouts", "chana", "rajma", "nuts", "almond", "walnut", "ragi", "millet", "oats", "apple", "guava", "papaya"], risk: "Low", why: "Fibre / protein rich — slow, steady energy, good for sugar control.", swap: "Keep it up. Add leafy greens and a short 10-minute walk after eating." },
];

const EXERCISES = [
  { name: "Chair Sit-to-Stand", desc: "Sit on a sturdy chair, stand up slowly, sit back down. Builds leg strength for walking and stairs.", secs: 60 },
  { name: "Heel Raises", desc: "Hold a chair or wall, rise up on your toes, lower slowly. Improves balance and ankle strength.", secs: 45 },
  { name: "Shoulder & Neck Stretch", desc: "Roll shoulders slowly, tilt head gently left and right. Eases stiffness and pain.", secs: 60 },
];

function today() { return new Date().toISOString().slice(0, 10); }

async function gemini(prompt: string): Promise<string | null> {
  const key = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!key) return null;
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });
    const j = await r.json();
    return j?.candidates?.[0]?.content?.parts?.[0]?.text || null;
  } catch { return null; }
}

export default function Home() {
  const [lang, setLang] = useState<Lang>("en");
  const [tab, setTab] = useState<Tab>("checkin");
  const t = T[lang];
  const [feeling, setFeeling] = useState(""); const [medicine, setMedicine] = useState("");
  const [sleep, setSleep] = useState(""); const [pain, setPain] = useState(""); const [note, setNote] = useState("");
  const [history, setHistory] = useState<CheckIn[]>([]); const [saved, setSaved] = useState(false);
  const [missed, setMissed] = useState(false); const [listening, setListening] = useState(false);
  const [medName, setMedName] = useState(""); const [medTime, setMedTime] = useState("08:00");
  const [medPhoto, setMedPhoto] = useState(""); const [medNote, setMedNote] = useState("");
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [food, setFood] = useState(""); const [foodResult, setFoodResult] = useState("");
  const [done, setDone] = useState<boolean[]>([false, false, false]);
  const [timer, setTimer] = useState<number | null>(null); const [seconds, setSeconds] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    try {
      setHistory(JSON.parse(localStorage.getItem("jeevan-checkins") || "[]"));
      setReminders(JSON.parse(localStorage.getItem("jeevan-reminders") || "[]"));
      setDone(JSON.parse(localStorage.getItem("jeevan-physio-" + today()) || "[false,false,false]"));
    } catch {}
  }, []);

  const todays = history.find((h) => h.date === today());
  const alertMsg = missed || (todays && (todays.medicine === "No" || todays.pain === "High"));

  function saveCheckIn() {
    const entry: CheckIn = { date: today(), feeling: feeling || "Okay", medicine: medicine || "Yes", sleep: sleep || "Good", pain: pain || "None", note, at: new Date().toLocaleTimeString() };
    const next = [entry, ...history.filter((h) => h.date !== today())];
    setHistory(next); localStorage.setItem("jeevan-checkins", JSON.stringify(next));
    setMissed(false); setSaved(true);
  }

  function speak() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { alert("Voice input is not available in this browser. Please type instead — typing works fully."); return; }
    const rec = new SR();
    rec.lang = lang === "th" ? "th-TH" : lang === "kn" ? "kn-IN" : lang === "hi" ? "hi-IN" : "en-IN";
    rec.onresult = (e: any) => setNote((n) => (n + " " + e.results[0][0].transcript).trim());
    rec.onend = () => setListening(false); rec.onerror = () => setListening(false);
    setListening(true); rec.start();
  }

  async function checkMedicine() {
    const name = medName.trim() || "this medicine";
    const ai = await gemini(`In 3 short simple sentences for an elderly parent in India: safety note for medicine "${name}". Mention taking as prescribed, not doubling a missed dose, and asking a doctor/pharmacist if unsure. No diagnosis.`);
    setMedNote(ai || `Safety note for ${name}: Take it exactly as your doctor prescribed, at the same time every day. If you miss a dose, do not take a double dose — ask your doctor or pharmacist. Keep the strip away from children, and check the expiry date on the photo before taking it. This is general guidance, not medical advice.`);
    if (medName.trim()) {
      const next = [...reminders.filter((r) => r.name.toLowerCase() !== medName.trim().toLowerCase()), { name: medName.trim(), time: medTime }];
      setReminders(next); localStorage.setItem("jeevan-reminders", JSON.stringify(next));
    }
  }

  async function checkFood() {
    const q = food.trim().toLowerCase(); if (!q) return;
    const hit = FOODS.find((f) => f.keys.some((k) => q.includes(k)));
    if (hit) { setFoodResult(`${hit.risk} sugar risk — ${food}. ${hit.why} Healthier swap: ${hit.swap}`); return; }
    const ai = await gemini(`For an elderly diabetic parent in India, rate sugar risk (High/Medium/Low) of "${food}" in 2 short sentences with a healthier swap.`);
    setFoodResult(ai || `Medium sugar risk (estimate) — ${food}. We could not match this food exactly, so treat it with care: keep the portion small, pair it with dal/vegetables/curd, avoid added sugar, and take a 10-minute walk after eating.`);
  }

  function startTimer(i: number) {
    stopTimer(); setTimer(i); setSeconds(EXERCISES[i].secs);
    timerRef.current = setInterval(() => setSeconds((s) => { if (s <= 1) { stopTimer(); return 0; } return s - 1; }), 1000);
  }
  function stopTimer() { if (timerRef.current) clearInterval(timerRef.current); timerRef.current = null; }
  function toggleDone(i: number) {
    const next = done.map((d, j) => (j === i ? !d : d)); setDone(next);
    localStorage.setItem("jeevan-physio-" + today(), JSON.stringify(next));
  }
  function go(next: Tab) { setTab(next); document.getElementById("app")?.scrollIntoView({ behavior: "smooth" }); }

  const Choice = ({ value, current, set, label }: any) => (
    <button type="button" className={"choice" + (current === value ? " on" : "")} onClick={() => set(value)}>{label}</button>
  );

  return (
    <>
      <div className="nav"><div className="navin">
        <div className="logo">🌿 Jeevan<span>.</span></div>
        <div className="lang">
          {(["en", "hi", "kn", "th"] as Lang[]).map((l) => (
            <button key={l} className={lang === l ? "on" : ""} onClick={() => setLang(l)}>{l === "en" ? "English" : l === "hi" ? "हिंदी" : l === "kn" ? "ಕನ್ನಡ" : "ไทย"}</button>
          ))}
        </div>
      </div></div>

      <main className="wrap">
        <section className="hero">
          <span className="badge">Longevity Track · {t.tag}</span>
          <h1>{t.hero}</h1><p>{t.sub}</p>
          <div className="cta">
            <button className="btn" onClick={() => go("checkin")}>{t.start}</button>
            <button className="btn ghost" onClick={() => go("family")}>{t.family}</button>
          </div>
          <div className="stats">
            <div className="stat"><b>2 min</b>daily voice check-in</div>
            <div className="stat"><b>24×7</b>family alert if missed</div>
            <div className="stat"><b>4</b>languages: EN · हिंदी · ಕನ್ನಡ · ไทย</div>
            <div className="stat"><b>0</b>typing needed — big buttons</div>
          </div>
          <p className="muted">Why Longevity? Movement, nutrition, sleep and an AI health companion — the four things that add healthy years — in one app a parent can actually use.</p>
        </section>

        <div id="app" className="tabs">
          {([["checkin", t.checkin], ["family", t.familyTab], ["medicine", t.medicine], ["food", t.food], ["physio", t.physio]] as [Tab, string][]).map(([k, label]) => (
            <button key={k} className={"tab" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>{label}</button>
          ))}
        </div>

        {alertMsg && <div className="alert">🚨 Family Alert: {missed ? "Today's check-in was missed. Please call Amma/Appa now." : todays?.medicine === "No" ? "Medicine was NOT taken today. Please remind them." : "High pain reported today. Please check on them."}</div>}

        {tab === "checkin" && (
          <section className="card"><h2>🙏 {t.checkin}</h2><p className="muted">Big buttons. No typing needed. Takes 2 minutes.</p>
            <div className="q">{t.feeling}</div><div className="choices">
              <Choice value="Good" current={feeling} set={setFeeling} label={t.good} /><Choice value="Okay" current={feeling} set={setFeeling} label={t.ok} /><Choice value="Not good" current={feeling} set={setFeeling} label={t.bad} /></div>
            <div className="q">{t.medQ}</div><div className="choices">
              <Choice value="Yes" current={medicine} set={setMedicine} label={t.yes} /><Choice value="No" current={medicine} set={setMedicine} label={t.no} /></div>
            <div className="q">{t.sleepQ}</div><div className="choices">
              <Choice value="Good" current={sleep} set={setSleep} label="Good 😴" /><Choice value="Okay" current={sleep} set={setSleep} label="Okay" /><Choice value="Poor" current={sleep} set={setSleep} label="Poor 😟" /></div>
            <div className="q">{t.painQ}</div><div className="choices">
              <Choice value="None" current={pain} set={setPain} label="No pain ✅" /><Choice value="Mild" current={pain} set={setPain} label="Mild" /><Choice value="High" current={pain} set={setPain} label="High pain 🚨" /></div>
            <div className="q">{t.note}</div>
            <textarea className="biginput" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="I am fine, going for a walk…" />
            <div className="cta" style={{ justifyContent: "flex-start" }}>
              <button className="btn orange" onClick={speak}>{listening ? "Listening… speak now" : t.speak}</button>
              <button className="btn" onClick={saveCheckIn}>{t.save}</button>
            </div>
            {saved && <div className="ok">✅ Saved for today. Your family can see it in the Family tab. Stay healthy!</div>}
          </section>
        )}

        {tab === "family" && (
          <section className="card"><h2>👨‍👩‍👧 Family Dashboard</h2><p className="muted">Live status for today, in this browser. In production this syncs to the family phone.</p>
            {todays && !missed ? <div className="ok">✅ Checked in today at {todays.at} — Feeling: {todays.feeling} · Medicine: {todays.medicine} · Sleep: {todays.sleep} · Pain: {todays.pain}{todays.note ? ` · “${todays.note}”` : ""}</div>
              : <div className="note"><b>No check-in yet today.</b> If the evening check-in is missed, Jeevan alerts the family automatically.</div>}
            <div className="cta" style={{ justifyContent: "flex-start" }}>
              <button className="btn orange" onClick={() => setMissed(true)}>▶ Demo: Simulate missed check-in</button>
              {missed && <button className="btn ghost" onClick={() => setMissed(false)}>Clear demo alert</button>}
            </div>
            <h3>History</h3>
            {history.length === 0 ? <p className="muted">No check-ins yet. Do the first check-in in the Daily Check-in tab.</p> :
              <ul className="list">{history.map((h, i) => <li key={i}><b>{h.date}</b> {h.at} — {h.feeling}, medicine {h.medicine}, sleep {h.sleep}, pain {h.pain}{h.note ? ` — “${h.note}”` : ""}</li>)}</ul>}
            <h3>Medicine reminders</h3>
            {reminders.length === 0 ? <p className="muted">No reminders yet. Add one in the Medicine tab.</p> :
              <ul className="list">{reminders.map((r, i) => <li key={i}>💊 <b>{r.name}</b> at {r.time}</li>)}</ul>}
          </section>
        )}

        {tab === "medicine" && (
          <section className="card"><h2>💊 Medicine Scan & Safety</h2><p className="muted">Upload a photo of the medicine strip, enter its name, get a simple safety note and a daily reminder.</p>
            <input className="biginput" type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) setMedPhoto(URL.createObjectURL(f)); }} />
            {medPhoto && <p><img className="preview" src={medPhoto} alt="Medicine strip preview" /></p>}
            <div className="grid">
              <div><div className="q">Medicine name</div><input className="biginput" value={medName} onChange={(e) => setMedName(e.target.value)} placeholder="e.g. Metformin 500" /></div>
              <div><div className="q">Reminder time</div><input className="biginput" type="time" value={medTime} onChange={(e) => setMedTime(e.target.value)} /></div>
            </div>
            <div className="cta" style={{ justifyContent: "flex-start" }}><button className="btn" onClick={checkMedicine}>Check safety + save reminder</button></div>
            {medNote && <div className="note">{medNote}</div>}
            <h3>Your reminders</h3>
            {reminders.length === 0 ? <p className="muted">None yet.</p> : <ul className="list">{reminders.map((r, i) => <li key={i}>⏰ <b>{r.name}</b> — every day at {r.time}</li>)}</ul>}
          </section>
        )}

        {tab === "food" && (
          <section className="card"><h2>🍚 Food & Sugar Check</h2><p className="muted">Type a food. Jeevan rates sugar risk for diabetes and suggests a healthier swap.</p>
            <input className="biginput" value={food} onChange={(e) => setFood(e.target.value)} placeholder="e.g. gulab jamun, white rice, ragi, dal…" onKeyDown={(e) => e.key === "Enter" && checkFood()} />
            <div className="cta" style={{ justifyContent: "flex-start" }}><button className="btn" onClick={checkFood}>Check sugar risk</button></div>
            <div className="choices">{["Gulab jamun", "White rice", "Ragi", "Dal", "Banana", "Mysore pak"].map((f) => <button key={f} className="choice" onClick={() => setFood(f)}>{f}</button>)}</div>
            {foodResult && <div className="note" style={{ fontSize: 22 }}><b className={foodResult.startsWith("High") ? "risk-high" : foodResult.startsWith("Low") ? "risk-low" : "risk-med"}>{foodResult.split("—")[0]}</b>{foodResult.includes("—") ? "—" + foodResult.split("—").slice(1).join("—") : ""}</div>}
          </section>
        )}

        {tab === "physio" && (
          <section className="card"><h2>🧘 Gentle Physio for Parents</h2><p className="muted">Three safe daily exercises. Stop if there is sharp pain. Hold support for balance.</p>
            <div className="grid">{EXERCISES.map((ex, i) => (
              <div key={ex.name} className="note" style={{ margin: 0 }}><h3 style={{ marginTop: 0 }}>{i + 1}. {ex.name}</h3><p>{ex.desc}</p>
                {timer === i ? <><div className="timer">{seconds}s</div><button className="btn orange" onClick={() => { stopTimer(); setTimer(null); }}>Stop</button></>
                  : <button className="btn" onClick={() => startTimer(i)}>▶ Start {ex.secs}s timer</button>}
                <label className="check"><input type="checkbox" checked={!!done[i]} onChange={() => toggleDone(i)} /> Done today</label>
              </div>))}</div>
            {done.every(Boolean) && <div className="ok">🎉 All 3 exercises done today. Movement is medicine!</div>}
          </section>
        )}

        <footer>Jeevan — Life Companion for Parents · Built at ETHChiangmai & Longevity Hackathon 2026 · Longevity track<br />General wellness guidance only, not medical advice. Always follow your doctor.</footer>
      </main>
    </>
  );
}
