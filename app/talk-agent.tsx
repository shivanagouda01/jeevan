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
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [callState, setCallState] = useState<"idle"|"speaking"|"listening"|"thinking"|"ended">("idle");
  const [muted, setMuted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [emergency, setEmergency] = useState(false);
  const [savedNote, setSavedNote] = useState("");
  const [liveText, setLiveText] = useState("");
  const [aiInfo, setAiInfo] = useState("");
  const recRef = useRef<any>(null);
  const callRef = useRef(false); const mutedRef = useRef(false);
  const speakingRef = useRef(false); const thinkingRef = useRef(false);
  const stageRef = useRef<Stage>("feeling"); const answersRef = useRef<Answers>({});
  const spokenRef = useRef(""); const endRef = useRef<HTMLDivElement>(null);
  const inCall = callState !== "idle" && callState !== "ended";

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [msgs]);
  useEffect(() => { if (!inCall) return; const t = setInterval(() => setSeconds(s => s + 1), 1000); return () => clearInterval(t); }, [inCall]);
  useEffect(() => () => { callRef.current = false; try { recRef.current?.stop(); window.speechSynthesis?.cancel(); } catch {} }, []);

  const mmss = `${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`;

  function startListening() {
    if (!callRef.current || mutedRef.current) return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setLiveText(th ? "เบราว์เซอร์นี้ใช้ไมค์ไม่ได้ แตะคำตอบแทน" : "Mic not available in this browser — tap an answer below."); return; }
    if (recRef.current) return;
    const rec = new SR(); recRef.current = rec;
    rec.lang = th ? "th-TH" : "en-IN"; rec.continuous = true; rec.interimResults = true;
    rec.onresult = (e: any) => {
      let final = "", interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) final += r[0].transcript; else interim += r[0].transcript;
      }
      const heard = (final || interim).trim(); if (!heard) return;
      // Ignore echo of Jeevan's own voice while speaking
      const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9\u0E00-\u0E7F ]/g, " ").split(/\s+/).filter(w => w.length > 2);
      const spokenWords = new Set(norm(spokenRef.current));
      const heardWords = norm(heard);
      const overlap = heardWords.filter(w => spokenWords.has(w)).length;
      const isEcho = speakingRef.current && heardWords.length > 0 && overlap / heardWords.length > 0.6;
      if (isEcho) return;
      setLiveText(heard);
      if (speakingRef.current && heardWords.length >= 2) {
        // Interrupt: user started talking, stop Jeevan speaking
        try { window.speechSynthesis?.cancel(); } catch {}
        speakingRef.current = false;
      }
      if (final.trim() && !thinkingRef.current) { setLiveText(""); answer(final.trim()); }
    };
    rec.onend = () => {
      recRef.current = null;
      if (callRef.current && !mutedRef.current) setTimeout(startListening, 350);
    };
    rec.onerror = (e: any) => {
      if (e?.error === "not-allowed" || e?.error === "service-not-allowed") {
        setLiveText(th ? "กรุณาอนุญาตไมโครโฟน" : "Please allow microphone permission, then tap Call again.");
        endCall();
      }
    };
    try { rec.start(); if (!speakingRef.current && !thinkingRef.current) setCallState("listening"); }
    catch { recRef.current = null; if (callRef.current) setTimeout(startListening, 600); }
  }

  function speakText(text: string) {
    spokenRef.current = text;
    if (typeof window === "undefined" || !window.speechSynthesis) { setCallState("listening"); startListening(); return; }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[✅🚨😊😐😟😴❌🎤🆘🌿]/g, ""));
      u.lang = th ? "th-TH" : "en-IN"; u.rate = 0.94;
      const v = window.speechSynthesis.getVoices().find(v => v.lang?.toLowerCase().startsWith(th ? "th" : "en"));
      if (v) u.voice = v;
      speakingRef.current = true; setCallState("speaking");
      u.onend = () => { speakingRef.current = false; if (callRef.current) { setCallState(mutedRef.current ? "speaking" : "listening"); startListening(); } };
      u.onerror = () => { speakingRef.current = false; if (callRef.current) { setCallState("listening"); startListening(); } };
      window.speechSynthesis.speak(u);
      startListening(); // keep listening so user can interrupt
    } catch { speakingRef.current = false; setCallState("listening"); startListening(); }
  }

  async function aiReply(userText: string, nextQ: string, a: Answers): Promise<string> {
    const fallback = th ? `ขอบคุณที่บอกผมครับ ผมบันทึกให้แล้ว ${nextQ}` : `Thank you for telling me. I have noted it with care. ${nextQ}`;
    try {
      const prompt = `You are Jeevan, a warm live AI care companion on a voice call with an elderly parent in ${th ? "Thai" : "simple English"}. Parent just said: "${userText}". Known today: ${JSON.stringify(a)}. Reply in maximum 2 short caring sentences, spoken style. Do not diagnose, do not prescribe medicine, do not claim to be a doctor. End by asking exactly this next question: "${nextQ}"`;
      const r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.text) { setAiInfo(`🤖 Real AI reply · model: ${j.model || "OpenRouter free"}`); return String(j.text).slice(0, 500); }
      setAiInfo(`⚠️ Fallback script used — AI error: ${j?.error || ("HTTP " + r.status)}${j?.reasons?.[0] ? " · " + j.reasons[0] : ""}`);
    } catch (e: any) { setAiInfo(`⚠️ Fallback script used — network error: ${String(e?.message || e).slice(0, 120)}`); }
    return fallback;
  }

  async function answer(raw: string) {
    const text = raw.trim(); if (!text || thinkingRef.current) return;
    setInput(""); setMsgs(m => [...m, { who: "user", text }]);
    const curStage = stageRef.current;
    const a = parse(curStage, text, answersRef.current);
    answersRef.current = a; setAnswers(a);
    const isEmergency = EMERGENCY.some(k => text.toLowerCase().includes(k));
    const tabletName = saveAnswers(a, text);
    if (tabletName) setSavedNote(`✅ Tablet marked taken: ${tabletName}`);
    else if (a.painWhere) setSavedNote(`✅ Pain saved: ${a.painWhere} (${a.pain || "Mild"})`);
    else setSavedNote(th ? "✅ บันทึกแล้ว" : "✅ Saved from this call.");

    if (isEmergency) {
      setEmergency(true); stageRef.current = "done"; setStage("done");
      const msg = th ? "อาการนี้อาจฉุกเฉินครับ นั่งพัก โทรหาครอบครัวหรือ 1669 ทันที ผมไม่ใช่หมอ อย่ารอครับ" : "This may be an emergency. Sit down and call family or 1669 now. I am not a doctor — do not wait.";
      setMsgs(m => [...m, { who: "agent", text: msg }]); if (callRef.current) speakText(msg); return;
    }
    let next: Stage = "done";
    if (curStage === "feeling") next = "pain";
    else if (curStage === "pain") next = a.pain && a.pain !== "None" ? "painWhere" : "sleep";
    else if (curStage === "painWhere") next = "sleep";
    else if (curStage === "sleep") next = "tablet";
    else if (curStage === "tablet") next = "food";
    else next = "done";
    stageRef.current = next; setStage(next);

    const nextQ = next === "done"
      ? (curStage === "done"
          ? (th ? "ผมอยู่คุยต่อได้ครับ มีอะไรอยากบอกอีกไหม หรือแตะวางสายได้เลย" : "I can keep talking. Anything else you want to tell me, or tap End call anytime.")
          : (th ? "วันนี้ครบแล้วครับ ผมบันทึกให้ครอบครัวแล้ว พักผ่อน ดื่มน้ำ เดินเบา ๆ นะครับ คุยต่อได้เลย" : "All done for today. I saved everything for your family. Rest, drink water, gentle walk. We can keep talking."))
      : (th ? Q[next].th : Q[next].en);
    thinkingRef.current = true; setCallState("thinking");
    const reply = await aiReply(text, nextQ, a);
    thinkingRef.current = false;
    setMsgs(m => [...m, { who: "agent", text: reply }]);
    if (callRef.current) speakText(reply);
  }

  function startCall() {
    callRef.current = true; mutedRef.current = false; setMuted(false);
    setSeconds(0); setEmergency(false); setSavedNote(""); setLiveText("");
    stageRef.current = "feeling"; answersRef.current = {}; setStage("feeling"); setAnswers({});
    const first = th ? Q.feeling.th : Q.feeling.en;
    setMsgs([{ who: "agent", text: first }]);
    speakText(first); // AI speaks first, then listens continuously
  }

  function endCall() {
    callRef.current = false; speakingRef.current = false; thinkingRef.current = false;
    try { recRef.current?.stop(); } catch {} recRef.current = null;
    try { window.speechSynthesis?.cancel(); } catch {}
    setCallState("ended"); setLiveText("");
  }

  function toggleMute() {
    const next = !muted; setMuted(next); mutedRef.current = next;
    if (next) { try { recRef.current?.stop(); } catch {} recRef.current = null; setLiveText(th ? "ปิดไมค์อยู่" : "You are muted"); }
    else { setLiveText(""); startListening(); if (!speakingRef.current) setCallState("listening"); }
  }

  const status = callState === "idle" ? (th ? "แตะโทรเพื่อเริ่มคุย" : "Tap Call to start talking")
    : callState === "ended" ? (th ? "วางสายแล้ว" : "Call ended")
    : muted ? (th ? "ปิดไมค์อยู่" : "Muted")
    : callState === "speaking" ? (th ? "Jeevan กำลังพูด… พูดแทรกได้" : "Jeevan is speaking… you can interrupt")
    : callState === "thinking" ? (th ? "กำลังคิด…" : "Thinking…")
    : (th ? "กำลังฟัง… พูดได้เลย" : "Listening… just speak");

  return (
    <div>
      <h2>📞 {th ? "โทรคุยกับ Jeevan AI" : "Live Call with Jeevan AI"}</h2>
      <p className="muted">{th ? "เหมือนโทรศัพท์จริง Jeevan พูดก่อน ฟังต่อเนื่อง ไม่ต้องแตะไมค์ทุกประโยค" : "Like a real phone call. Jeevan speaks first and listens continuously — no tapping the mic every sentence."}</p>

      {emergency && <div className="alert">🆘 {th ? "อาจฉุกเฉิน โทรครอบครัวหรือ 1669 ทันที" : "Possible emergency — call family or 1669 now."}<br />
        <a href="tel:1669" style={{ textDecoration: "underline" }}>📞 Call 1669</a></div>}

      <div className={"callstage " + callState + (muted ? " muted" : "")}>
        <div className="call-avatar">🌿</div>
        <div className="call-name">Jeevan AI</div>
        <div className="call-status">{status}{inCall ? ` · ${mmss}` : ""}</div>
        <div className="waveform" aria-hidden="true">{[0,1,2,3,4,5,6,7,8].map(i => <span key={i} style={{ animationDelay: `${i * 0.09}s` }} />)}</div>
        {liveText && <div className="call-live">“{liveText}”</div>}
        {!inCall
          ? <button className="call-start" onClick={startCall}>📞 {th ? "โทรหา Jeevan" : "Call Jeevan"}</button>
          : <div className="call-controls">
              <button className={"call-btn mute" + (muted ? " on" : "")} onClick={toggleMute}>{muted ? "🔇" : "🎤"}<small>{muted ? (th ? "เปิดไมค์" : "Unmute") : (th ? "ปิดไมค์" : "Mute")}</small></button>
              <button className="call-btn end" onClick={endCall}>📞<small>{th ? "วางสาย" : "End call"}</small></button>
            </div>}
      </div>

      {msgs.length > 0 && <div className="talkbox" aria-live="polite">
        {msgs.map((m, i) => <div key={i} className={"talkmsg " + m.who}><b>{m.who === "agent" ? "🌿 Jeevan" : th ? "คุณ" : "You"}</b><br />{m.text}</div>)}
        <div ref={endRef} />
      </div>}
      {savedNote && <div className="ok">{savedNote}</div>}
      {aiInfo && <p className="muted" style={{ fontSize: 12 }}>{aiInfo}</p>}

      {inCall && stage !== "done" && <>
        <div className="q">{th ? "พูดได้เลย หรือแตะคำตอบ" : "Just speak, or tap an answer"}</div>
        <div className="choices">{Q[stage].quick.map(q => <button key={q} className="choice" onClick={() => answer(q)}>{q}</button>)}</div>
      </>}
      <div className="talk-inputrow">
        <input className="biginput" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && answer(input)}
          placeholder={th ? "หรือพิมพ์ที่นี่" : "Or type here"} />
        <button className="btn" onClick={() => answer(input)}>{th ? "ส่ง" : "Send"}</button>
      </div>
      <div className="cta" style={{ justifyContent: "flex-start" }}>
        {answers.painWhere && <Link href="/physio" className="btn orange" style={{ textDecoration: "none" }}>🧘 {th ? "กายภาพสำหรับ" : "Physio for"} {answers.painWhere} →</Link>}
        {callState === "ended" && <Link href="/" className="btn" style={{ textDecoration: "none" }}>🏠 {th ? "ดูหน้าแรก" : "See Home score"}</Link>}
      </div>
      <p className="muted">Honest limit: continuous voice uses your browser microphone (Chrome best, allow permission). AI reply uses OpenRouter when available, caring script fallback otherwise. Not a doctor — chest pain or severe pain = call family / 1669.</p>
    </div>
  );
}
