"use client";
import { useEffect, useRef, useState } from "react";
import Body3D from "./body3d";

type Lang = "en" | "hi" | "kn" | "th";
type Loc = "neck" | "shoulder" | "back" | "knee" | "hip" | "ankle" | "wrist" | "general";
type Anim = "neck" | "arm" | "sit" | "heel" | "leg" | "twist" | "circle" | "march";
type Ex = { name: string; anim: Anim; steps: string[]; reps: string; secs: number };

const H: Record<Lang, Record<string, string>> = {
  en: { title: "🧘 Gentle Physio for Parents", where: "1. Where is the pain?", level: "2. Pain level?", plan: "3. Your gentle exercises", done: "Done today", start: "▶ Start timer", stop: "Stop", watch: "Watch the figure move, then copy slowly." },
  hi: { title: "🧘 माता-पिता के लिए हल्की फिज़ियो", where: "1. दर्द कहाँ है?", level: "2. दर्द कितना है?", plan: "3. आपके हल्के व्यायाम", done: "आज हो गया", start: "▶ टाइमर शुरू करें", stop: "रोकें", watch: "आकृति की गति देखें, फिर धीरे-धीरे करें।" },
  kn: { title: "🧘 ಪೋಷಕರಿಗೆ ಸೌಮ್ಯ ಫಿಸಿಯೋ", where: "1. ನೋವು ಎಲ್ಲಿದೆ?", level: "2. ನೋವಿನ ಮಟ್ಟ?", plan: "3. ನಿಮ್ಮ ಸೌಮ್ಯ ವ್ಯಾಯಾಮಗಳು", done: "ಇಂದು ಆಯಿತು", start: "▶ ಟೈಮರ್ ಶುರು ಮಾಡಿ", stop: "ನಿಲ್ಲಿಸಿ", watch: "ಆಕೃತಿ ಚಲನೆ ನೋಡಿ, ನಂತರ ನಿಧಾನವಾಗಿ ಮಾಡಿ." },
  th: { title: "🧘 กายภาพบำบัดเบา ๆ สำหรับพ่อแม่", where: "1. ปวดตรงไหน?", level: "2. ระดับความปวด?", plan: "3. ท่าออกกำลังกายเบา ๆ ของคุณ", done: "ทำวันนี้แล้ว", start: "▶ เริ่มจับเวลา", stop: "หยุด", watch: "ดูรูปเคลื่อนไหว แล้วทำตามช้า ๆ" },
};

const LOCS: { id: Loc; icon: string; label: string }[] = [
  { id: "neck", icon: "🦒", label: "Neck" }, { id: "shoulder", icon: "💪", label: "Shoulder" },
  { id: "back", icon: "🧍", label: "Back" }, { id: "knee", icon: "🦵", label: "Knee" },
  { id: "hip", icon: "🍑", label: "Hip" }, { id: "ankle", icon: "🦶", label: "Ankle" },
  { id: "wrist", icon: "✋", label: "Wrist" }, { id: "general", icon: "🌿", label: "No pain / General" },
];

const PLAN: Record<Loc, Ex[]> = {
  neck: [
    { name: "Neck Tilt", anim: "neck", steps: ["Sit straight, shoulders down.", "Tilt head slowly to right shoulder.", "Hold 5 seconds. Come back. Repeat left."], reps: "5 times each side", secs: 60 },
    { name: "Chin Tuck", anim: "neck", steps: ["Sit straight, look forward.", "Pull chin back gently, like making a double chin.", "Hold 5 seconds, relax."], reps: "8 times", secs: 45 },
    { name: "Shoulder Rolls", anim: "arm", steps: ["Arms relaxed by your side.", "Roll shoulders in big slow circles.", "5 forward, then 5 backward."], reps: "10 circles", secs: 45 },
  ],
  shoulder: [
    { name: "Shoulder Rolls", anim: "arm", steps: ["Stand or sit tall.", "Roll shoulders in big slow circles.", "Keep neck relaxed."], reps: "10 circles", secs: 45 },
    { name: "Wall Arm Raise", anim: "arm", steps: ["Face a wall, fingertips on wall.", "Walk fingers up slowly as high as comfortable.", "Walk back down slowly."], reps: "6 times", secs: 60 },
    { name: "Cross-Body Stretch", anim: "arm", steps: ["Bring one arm across chest.", "Hold gently with other hand.", "Hold 15 seconds. Change side."], reps: "2 times each side", secs: 60 },
  ],
  back: [
    { name: "Seated Cat-Cow", anim: "twist", steps: ["Sit on chair edge, hands on knees.", "Round your back slowly, look down.", "Then lift chest, look up gently."], reps: "8 times", secs: 60 },
    { name: "Seated Twist", anim: "twist", steps: ["Sit straight, feet flat.", "Turn body slowly to right, hold chair.", "Hold 10 seconds. Repeat left."], reps: "4 times each side", secs: 60 },
    { name: "Glute Squeeze", anim: "sit", steps: ["Sit or stand holding support.", "Squeeze buttock muscles tight.", "Hold 5 seconds, relax."], reps: "10 times", secs: 45 },
  ],
  knee: [
    { name: "Chair Sit-to-Stand", anim: "sit", steps: ["Sit on sturdy chair, feet flat.", "Stand up slowly. Use hands if needed.", "Sit back down slowly."], reps: "8 times", secs: 60 },
    { name: "Seated Leg Raise", anim: "leg", steps: ["Sit straight on chair.", "Straighten one leg slowly.", "Hold 5 seconds, lower. Change leg."], reps: "8 times each leg", secs: 60 },
    { name: "Heel Slides", anim: "leg", steps: ["Sit, heel on floor.", "Slide heel toward chair, bending knee.", "Slide back out slowly."], reps: "10 times each leg", secs: 45 },
  ],
  hip: [
    { name: "Standing Hip Side Raise", anim: "leg", steps: ["Hold chair or wall for balance.", "Move one leg slowly to the side.", "Bring back. Change leg."], reps: "8 times each side", secs: 60 },
    { name: "March in Place", anim: "march", steps: ["Hold support if needed.", "Lift knees one by one, like slow walking.", "Keep breathing normal."], reps: "1 minute", secs: 60 },
    { name: "Glute Squeeze", anim: "sit", steps: ["Stand tall holding support.", "Squeeze buttock muscles.", "Hold 5 seconds, relax."], reps: "10 times", secs: 45 },
  ],
  ankle: [
    { name: "Heel Raises", anim: "heel", steps: ["Hold chair or wall.", "Rise up on toes slowly.", "Lower heels slowly."], reps: "10 times", secs: 45 },
    { name: "Ankle Circles", anim: "circle", steps: ["Sit, lift one foot a little.", "Draw big circles with toes.", "Change direction, then other foot."], reps: "8 circles each way", secs: 60 },
    { name: "Toe Taps", anim: "heel", steps: ["Sit, heels on floor.", "Lift toes up and down like tapping.", "Keep heels down."], reps: "15 taps", secs: 45 },
  ],
  wrist: [
    { name: "Wrist Circles", anim: "circle", steps: ["Hold arms in front.", "Rotate wrists in slow circles.", "Change direction."], reps: "10 circles each way", secs: 45 },
    { name: "Prayer Stretch", anim: "arm", steps: ["Palms together in front of chest.", "Lower hands slowly until gentle stretch.", "Hold 15 seconds."], reps: "3 times", secs: 45 },
    { name: "Finger Spread", anim: "circle", steps: ["Open hand wide, spread fingers.", "Make a gentle fist.", "Open wide again."], reps: "10 times", secs: 45 },
  ],
  general: [
    { name: "Chair Sit-to-Stand", anim: "sit", steps: ["Sit on sturdy chair, feet flat.", "Stand up slowly.", "Sit back down slowly."], reps: "8 times", secs: 60 },
    { name: "Heel Raises", anim: "heel", steps: ["Hold chair or wall.", "Rise up on toes.", "Lower slowly. Good for balance."], reps: "10 times", secs: 45 },
    { name: "Shoulder & Neck Stretch", anim: "neck", steps: ["Roll shoulders slowly.", "Tilt head gently left, then right.", "Breathe slowly."], reps: "1 minute", secs: 60 },
  ],
};

function Figure({ anim }: { anim: Anim }) {
  return (
    <svg className="physiofig" viewBox="0 0 200 200" role="img" aria-label="Animated exercise figure">
      <line x1="20" y1="178" x2="180" y2="178" stroke="#d9c9a8" strokeWidth="5" strokeLinecap="round" />
      {anim === "sit" && <path d="M55 178 L55 120 L95 120 L95 178 M55 120 L55 78" stroke="#e07a2f" strokeWidth="7" fill="none" strokeLinecap="round" />}
      <g className={`fig-body fig-${anim}`}>
        <g className="fig-head"><circle cx="100" cy="38" r="17" fill="#f2c49b" stroke="#0b5d43" strokeWidth="3" /></g>
        <line x1="100" y1="55" x2="100" y2="112" stroke="#0b5d43" strokeWidth="9" strokeLinecap="round" />
        <g className="fig-arm-l"><line x1="100" y1="68" x2="66" y2="102" stroke="#0b5d43" strokeWidth="8" strokeLinecap="round" /></g>
        <g className="fig-arm-r"><line x1="100" y1="68" x2="134" y2="102" stroke="#0b5d43" strokeWidth="8" strokeLinecap="round" /></g>
        <g className="fig-leg-l"><line x1="100" y1="112" x2="82" y2="172" stroke="#21312a" strokeWidth="9" strokeLinecap="round" /></g>
        <g className="fig-leg-r"><line x1="100" y1="112" x2="118" y2="172" stroke="#21312a" strokeWidth="9" strokeLinecap="round" /></g>
      </g>
    </svg>
  );
}

export default function Physio({ lang, onDoneCount }: { lang: Lang; onDoneCount?: (n: number) => void }) {
  const t = H[lang];
  const [loc, setLoc] = useState<Loc>("general");
  const [level, setLevel] = useState(3);
  const [done, setDone] = useState<boolean[]>([false, false, false]);
  const [timer, setTimer] = useState<number | null>(null);
  const [sel, setSel] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const plan = PLAN[loc];

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("jeevan-physio-" + today) || "[false,false,false]");
      setDone(saved); onDoneCount?.(saved.filter(Boolean).length);
      const p = JSON.parse(localStorage.getItem("jeevan-pain-" + today) || "null");
      if (p) { setLoc(p.loc); setLevel(p.level); }
    } catch {}
    return () => { if (ref.current) clearInterval(ref.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function pick(l: Loc) {
    setLoc(l); setSel(0); setPlaying(true); setDone([false, false, false]); onDoneCount?.(0);
    localStorage.setItem("jeevan-physio-" + today, JSON.stringify([false, false, false]));
    localStorage.setItem("jeevan-pain-" + today, JSON.stringify({ loc: l, level }));
  }
  function pickLevel(n: number) {
    setLevel(n);
    localStorage.setItem("jeevan-pain-" + today, JSON.stringify({ loc, level: n }));
  }
  function start(i: number) {
    stop(); setTimer(i); setSeconds(plan[i].secs);
    ref.current = setInterval(() => setSeconds((s) => { if (s <= 1) { stop(); setTimer(null); return 0; } return s - 1; }), 1000);
  }
  function stop() { if (ref.current) clearInterval(ref.current); ref.current = null; }
  function toggle(i: number) {
    const next = done.map((d, j) => (j === i ? !d : d)); setDone(next);
    localStorage.setItem("jeevan-physio-" + today, JSON.stringify(next));
    onDoneCount?.(next.filter(Boolean).length);
    if (next.every(Boolean)) {
      try {
        const days = JSON.parse(localStorage.getItem("jeevan-physio-days") || "[]");
        if (!days.includes(today)) localStorage.setItem("jeevan-physio-days", JSON.stringify([...days, today]));
      } catch {}
    }
  }

  return (
    <>
      <h2>{t.title}</h2>
      <div className="stepstrip">1 Pain place → 2 Pain level → 3 Watch figure → 4 Copy slowly → Tick Done</div>
      <p className="muted">{t.watch} Gentle elderly-safe exercises. Not medical treatment.</p>

      <div className="q">{t.where}</div>
      <div className="physio-stage">
        <Body3D loc={loc} anim={plan[sel].anim} playing={playing} onPick={pick} />
        <div className="physio-side">
          <p className="muted" style={{marginTop:0}}>Tap the <b>red pain area</b> on the real body, or tap a button:</p>
          <div className="choices">
            {LOCS.map((l) => (
              <button key={l.id} type="button" className={"choice" + (loc === l.id ? " on" : "")} onClick={() => pick(l.id)}>
                {l.icon} {l.label}
              </button>
            ))}
          </div>
          <div className="nowbox">
            <b>▶ Now showing: {plan[sel].name}</b>
            <span>Watch the <b>orange guide limb</b> move on the real body, then copy slowly.</span>
            <button type="button" className="btn orange" onClick={() => setPlaying(!playing)}>
              {playing ? "⏸ Pause movement" : "▶ Play movement"}
            </button>
          </div>
        </div>
      </div>

      <div className="q">{t.level} <span className="pill">{level}/10 {level <= 3 ? "· Mild" : level <= 6 ? "· Medium" : "· Severe"}</span></div>
      <input className="painslider" type="range" min={0} max={10} step={1} value={level} onChange={(e) => pickLevel(Number(e.target.value))} aria-label="Pain level 0 to 10" />
      <div className="choices">
        {[1, 3, 5, 7, 10].map((n) => (
          <button key={n} type="button" className={"choice" + (level === n ? " on" : "")} onClick={() => pickLevel(n)}>{n}</button>
        ))}
      </div>

      <div className="alert" style={{ fontSize: 20 }}>
        ⚠️ Safety: Stop if pain increases. Chest pain, breathlessness, dizziness, or pain 8–10 — do not exercise, see a doctor / call family now.
      </div>
      {level >= 8 && <div className="note"><b>Severe pain today ({level}/10).</b> Rest only. Please tell family and see a doctor. Exercises below are shown for learning — do them only if a doctor says ok.</div>}

      <div className="q">{t.plan} — {LOCS.find((l) => l.id === loc)?.label}</div>
      <div className="grid">
        {plan.map((ex, i) => (
          <div key={ex.name} className={"note excard" + (sel === i ? " sel" : "")} style={{ margin: 0 }} onClick={() => { setSel(i); setPlaying(true); }}>
            <h3 style={{ marginTop: 0 }}>{i + 1}. {ex.name}</h3>
            {sel === i ? <div className="ok" style={{margin:"8px 0"}}>▶ Playing on real body above</div> : <button type="button" className="btn ghost" style={{width:"100%"}} onClick={() => { setSel(i); setPlaying(true); }}>▶ Show on real body</button>}
            <ol className="list">{ex.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <p><span className="pill">🔁 {ex.reps}</span> <span className="pill">⏱ {ex.secs}s</span></p>
            {timer === i ? (
              <><div className="timer">{seconds}s</div><button className="btn orange" onClick={() => { stop(); setTimer(null); }}>{t.stop}</button></>
            ) : (
              <button className="btn" onClick={() => start(i)}>{t.start} {ex.secs}s</button>
            )}
            <label className="check"><input type="checkbox" checked={!!done[i]} onChange={() => toggle(i)} /> {t.done}</label>
          </div>
        ))}
      </div>
      {done.every(Boolean) && <div className="ok">🎉 All 3 exercises done today. Movement is medicine! Streak saved.</div>}
    </>
  );
}
