"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type Msg = { who: "agent" | "user"; text: string };
type Stage = "feeling" | "pain" | "painWhere" | "sleep" | "tablet" | "food" | "done";
type Answers = { feeling?: string; pain?: string; painWhere?: string; sleep?: string; medicine?: string; food?: string };

const today = () => new Date().toISOString().slice(0, 10);
const PAIN_PLACES = ["Neck", "Shoulder", "Back", "Knee", "Hip", "Ankle", "Wrist"];
const EMERGENCY = ["chest pain", "chest hurts", "cannot breathe", "can't breathe", "breathless", "shortness of breath", "fainted", "fainting", "unconscious", "heart attack", "stroke", "severe pain", "very severe", "bleeding heavily", "เจ็บหน้าอก", "หายใจไม่ออก", "เป็นลม", "ปวดมากมาก"];

const Q: Record<string, { en: string; th: string; quick: string[] }> = {
  feeling: { en: "Namaste, I am Jeevan, your care companion. How are you feeling today?", th: "สวัสดีครับ ผม Jeevan เพื่อนดูแลของคุณ วันนี้รู้สึกอย่างไรครับ?", quick: ["Good 😊", "Okay 😐", "Not good 😟"] },
  pain: { en: "Do you have any pain today?", th: "วันนี้มีอาการปวดไหมครับ?", quick: ["No pain ✅", "Mild pain", "High pain 🚨"] },
  painWhere: { en: "I am sorry. Where is the pain? Tap or tell me.", th: "เสียใจด้วยครับ ปวดตรงไหนครับ? แตะหรือบอกผมได้เลย", quick: PAIN_PLACES },
  sleep: { en: "How did you sleep last night?", th: "เมื่อคืนนอนหลับดีไหมครับ?", quick: ["Good sleep 😴", "Okay sleep", "Poor sleep 😟"] },
  tablet: { en: "Did you take your tablet today?", th: "วันนี้ทานยาเม็ดแล้วหรือยังครับ?", quick: ["Yes, tablet taken ✅", "No, not yet ❌"] },
  food: { en: "What did you eat today? Tell me the food name.", th: "วันนี้ทานอะไรครับ? บอกชื่ออาหารได้เลย", quick: ["Pad Thai", "Som Tam", "Khao Soi", "Tom Yum", "Not eaten yet"] },
};

function parse(stage: Stage, raw: string, a: Answers): Answers {
  const s = raw.toLowerCase(); const next = { ...a };
  if (/good|fine|happy|สบายดี|ดีมาก/.test(s) && stage === "feeling") next.feeling = "Good";
  else if (/not good|bad|tired|sick|weak|ไม่สบาย|เหนื่อย/.test(s) && stage === "feeling") next.feeling = "Not good";
  else if (stage === "feeling") next.feeling = "Okay";
  if (/no pain|none|ไม่ปวด/.test(s)) next.pain = "None";
  else if (/high|severe|very|ปวดมาก/.test(s) && /pain|ปวด/.test(s)) next.pain = "High";
  else if (/mild|little|pain|ปวด|เจ็บ/.test(s)) next.pain = next.pain === "High" ? "High" : "Mild";
  for (const p of PAIN_PLACES) if (s.includes(p.toLowerCase())) { next.painWhere = p; if (!next.pain || next.pain === "None") next.pain = "Mild"; }
  if (/เข่า/.test(s)) next.painWhere = "Knee"; if (/หลัง/.test(s)) next.painWhere = "Back";
  if (/คอ/.test(s)) next.painWhere = "Neck"; if (/ไหล่/.test(s)) next.painWhere = "Shoulder";
  if (stage === "sleep") next.sleep = /poor|bad|ไม่ดี|นอนไม่หลับ/.test(s) ? "Poor" : /okay|ok|พอใช้/.test(s) ? "Okay" : "Good";
  if (/tablet|medicine|pill|ยา/.test(s) || stage === "tablet") {
    if (/not yet|no|forgot|ยังไม่|ลืม/.test(s)) next.medicine = "No";
    else if (/taken|yes|took|ทานแล้ว|กินแล้ว/.test(s)) next.medicine = "Yes";
  }
  if (stage === "food" && raw.trim()) next.food = raw.trim();
  return next;
}

function saveAnswers(a: Answers, note: string) {
  try {
    const rows = JSON.parse(localStorage.getItem("jeevan-checkins") || "[]");
    const old = rows.find((r: any) => r.date === today()) || {};
    const entry = {
      date: today(), feeling: a.feeling || old.feeling || "Okay", medicine: a.medicine || old.medicine || "Yes",
      sleep: a.sleep || old.sleep || "Good", pain: a.pain || old.pain || "None",
      note: [a.painWhere ? `Pain: ${a.painWhere}` : "", a.food ? `Food: ${a.food}` : "", note].filter(Boolean).join(" · ") || old.note || "Talked with Jeevan AI agent",
      at: new Date().toLocaleTimeString(),
    };
    localStorage.setItem("jeevan-checkins", JSON.stringify([entry, ...rows.filter((r: any) => r.date !== today())]));
    if (a.painWhere) localStorage.setItem("jeevan-pain-location", a.painWhere);
    if (a.food) localStorage.setItem("jeevan-food-talk-" + today(), a.food);
    if (a.medicine === "Yes") {
      const tablets = JSON.parse(localStorage.getItem("jeevan-tablets") || "[]");
      const taken = JSON.parse(localStorage.getItem("jeevan-tablet-taken") || "{}");
      const cur: string[] = taken[today()] || [];
      const due = tablets.find((t: any) => !cur.includes(t.id));
      if (due) { taken[today()] = [...cur, due.id]; localStorage.setItem("jeevan-tablet-taken", JSON.stringify(taken)); return due.name as string; }
    }
  } catch {}
  return "";
}

export default function TalkAgent({ lang = "en" }: { lang?: string }) {
  const th = lang === "th";
  const [stage, setStage] = useState<Stage>("feeling");
  const [answers, setAnswers] = useState<Answers>({});
  const [msgs, setMsgs] = useState<Msg[]>([{ who: "agent", text: th ? Q.feeling.th : Q.feeling.en }]);
  const [input, setInput] = useState(""); const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false); const [voiceOn, setVoiceOn] = useState(true);
  const [emergency, setEmergency] = useState(false); const [savedNote, setSavedNote] = useState("");
  const recRef = useRef<any>(null); const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [msgs, thinking]);
  useEffect(() => () => { try { recRef.current?.stop(); window.speechSynthesis?.cancel(); } catch {} }, []);

  function speakText(text: string) {
    if (!voiceOn || typeof window === "undefined" || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[✅🚨😊😐😟😴❌🎤🆘]/g, ""));
      u.lang = th ? "th-TH" : "en-IN"; u.rate = 0.92;
      const v = window.speechSynthesis.getVoices().find(v => v.lang?.toLowerCase().startsWith(th ? "th" : "en"));
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  async function aiReply(userText: string, nextQ: string, a: Answers): Promise<string> {
    const fallback = th
      ? `ขอบคุณที่บอกผมครับ ผมบันทึกให้แล้ว ${nextQ}`
      : `Thank you for telling me. I have noted it with care. ${nextQ}`;
    try {
      const prompt = `You are Jeevan, a warm live AI care companion talking with an elderly parent in ${th ? "Thai" : "simple English"}. Parent just said: "${userText}". Known today: ${JSON.stringify(a)}. Reply in maximum 2 short caring sentences. Do not diagnose, do not prescribe medicine, do not claim to be a doctor. If pain is mentioned, be gentle and suggest rest and telling family if it gets worse. End by asking exactly this next question: "${nextQ}"`;
      const r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
      if (r.ok) { const j = await r.json(); if (j?.text) return String(j.text).slice(0, 500); }
    } catch {}
    return fallback;
  }

  async function answer(raw: string) {
    const text = raw.trim(); if (!text || thinking) return;
    setInput(""); setMsgs(m => [...m, { who: "user", text }]);
    const a = parse(stage, text, answers); setAnswers(a);
    const isEmergency = EMERGENCY.some(k => text.toLowerCase().includes(k)) || (a.pain === "High" && /chest|breath|หน้าอก|หายใจ/.test(text.toLowerCase()));
    const tabletName = saveAnswers(a, text);
    if (tabletName) setSavedNote(`✅ Tablet marked taken: ${tabletName}`);
    else if (a.painWhere) setSavedNote(`✅ Pain saved: ${a.painWhere} (${a.pain || "Mild"}) — see Physio for gentle exercise.`);
    else setSavedNote(th ? "✅ บันทึกเช็กอินวันนี้แล้ว" : "✅ Today's check-in saved from this talk.");

    if (isEmergency) {
      setEmergency(true); setStage("done");
      const msg = th ? "อาการนี้อาจฉุกเฉินครับ กรุณานั่งพัก โทรหาครอบครัวหรือ 1669 ทันที ผมไม่ใช่หมอ อย่ารอครับ" : "This may be an emergency. Please sit down, call family or emergency 1669 now. I am not a doctor — do not wait.";
      setMsgs(m => [...m, { who: "agent", text: msg }]); speakText(msg); return;
    }

    let next: Stage = "done";
    if (stage === "feeling") next = "pain";
    else if (stage === "pain") next = a.pain && a.pain !== "None" ? "painWhere" : "sleep";
    else if (stage === "painWhere") next = "sleep";
    else if (stage === "sleep") next = "tablet";
    else if (stage === "tablet") next = "food";
    else next = "done";
    setStage(next);

    const nextQ = next === "done"
      ? (th ? "วันนี้ครบแล้วครับ ผมบันทึกความรู้สึก การนอน ยา อาหาร และความปวดให้ครอบครัวแล้ว พักผ่อน ดื่มน้ำ และเดินเบา ๆ นะครับ" : "All done for today. I saved your feeling, sleep, tablet, food and pain for your family. Rest well, drink water, and take a gentle walk.")
      : (th ? Q[next].th : Q[next].en);
    setThinking(true);
    const reply = next === "done"
      ? (th ? `ขอบคุณครับ ${nextQ}` : `Thank you. ${nextQ}`)
      : await aiReply(text, nextQ, a);
    setThinking(false);
    setMsgs(m => [...m, { who: "agent", text: reply }]); speakText(reply);
  }

  function listen() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setMsgs(m => [...m, { who: "agent", text: th ? "เบราว์เซอร์นี้ใช้เสียงไม่ได้ครับ แตะปุ่มคำตอบหรือพิมพ์แทนได้เลย" : "Voice is not available in this browser. Tap a quick answer or type — that works fully." }]); return; }
    if (listening) { try { recRef.current?.stop(); } catch {} setListening(false); return; }
    const rec = new SR(); recRef.current = rec;
    rec.lang = th ? "th-TH" : "en-IN"; rec.interimResults = true;
    rec.onresult = (e: any) => {
      let final = "", interim = "";
      for (const r of e.results) { if (r.isFinal) final += r[0].transcript; else interim += r[0].transcript; }
      setInput(final || interim);
      if (final) { setListening(false); answer(final); }
    };
    rec.onend = () => setListening(false); rec.onerror = () => setListening(false);
    setListening(true); try { rec.start(); } catch { setListening(false); }
  }

  function restart() {
    setStage("feeling"); setAnswers({}); setEmergency(false); setSavedNote("");
    const first = th ? Q.feeling.th : Q.feeling.en;
    setMsgs([{ who: "agent", text: first }]); speakText(first);
  }

  return (
    <div>
      <h2>🎙️ {th ? "คุยกับ Jeevan AI" : "Talk to Jeevan AI"}</h2>
      <div className="stepstrip">{th ? "1 แตะไมค์ → 2 พูด → 3 Jeevan ตอบและบันทึก → 4 ครอบครัวเห็น" : "1 Tap mic → 2 Speak → 3 Jeevan replies + saves → 4 Family sees it"}</div>
      <p className="muted">{th ? "เพื่อน AI ดูแล ถามความรู้สึก ความปวด การนอน ยา และอาหาร ไม่ใช่หมอ" : "Live caring AI agent. It asks feeling, pain, sleep, tablet and food — and saves today's check-in. Not a doctor."}</p>

      {emergency && <div className="alert">🆘 {th ? "อาจฉุกเฉิน โทรครอบครัวหรือ 1669 ทันที" : "Possible emergency — call family or 1669 now."}<br />
        <a href="tel:1669" style={{ textDecoration: "underline" }}>📞 Call 1669</a> · <a href="tel:+919999999999" style={{ textDecoration: "underline" }}>📞 Call family</a></div>}

      <div className="talkbox" aria-live="polite">
        {msgs.map((m, i) => <div key={i} className={"talkmsg " + m.who}><b>{m.who === "agent" ? "🌿 Jeevan" : th ? "คุณ" : "You"}</b><br />{m.text}</div>)}
        {thinking && <div className="talkmsg agent"><b>🌿 Jeevan</b><br />{th ? "กำลังคิด…" : "Thinking with care…"}</div>}
        <div ref={endRef} />
      </div>

      {savedNote && <div className="ok">{savedNote}</div>}

      {stage !== "done" && <>
        <div className="q">{th ? "แตะคำตอบ หรือพูด" : "Tap an answer, or speak"}</div>
        <div className="choices">{Q[stage].quick.map(q => <button key={q} className="choice" onClick={() => answer(q)}>{q}</button>)}</div>
      </>}

      <button className={"talk-mic" + (listening ? " listening" : "")} onClick={listen} aria-label="Talk to Jeevan">
        {listening ? (th ? "🔴 กำลังฟัง… พูดเลย" : "🔴 Listening… speak now") : (th ? "🎤 แตะแล้วพูด" : "🎤 Tap and talk")}
      </button>
      <div className="talk-inputrow">
        <input className="biginput" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && answer(input)}
          placeholder={th ? "หรือพิมพ์ที่นี่ เช่น ปวดเข่า" : "Or type here, e.g. knee pain"} />
        <button className="btn" onClick={() => answer(input)}>{th ? "ส่ง" : "Send"}</button>
      </div>
      <div className="cta" style={{ justifyContent: "flex-start" }}>
        <button className="btn ghost" onClick={() => { setVoiceOn(v => !v); if (voiceOn) try { window.speechSynthesis?.cancel(); } catch {} }}>{voiceOn ? "🔊 Voice reply ON" : "🔇 Voice reply OFF"}</button>
        <button className="btn ghost" onClick={restart}>↻ {th ? "เริ่มใหม่" : "Start again"}</button>
        {answers.painWhere && <Link href="/physio" className="btn orange" style={{ textDecoration: "none" }}>🧘 {th ? "กายภาพสำหรับ" : "Physio for"} {answers.painWhere} →</Link>}
        {stage === "done" && !emergency && <Link href="/" className="btn" style={{ textDecoration: "none" }}>🏠 {th ? "ดูหน้าแรก" : "See Home score"}</Link>}
      </div>
      <p className="muted">Honest limit: voice uses your browser microphone; AI reply uses OpenRouter when available, caring script fallback otherwise. General wellness only — chest pain, breathlessness or severe pain = call family / 1669.</p>
    </div>
  );
}
