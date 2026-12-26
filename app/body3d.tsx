"use client";
import { useEffect, useRef, useState } from "react";
import { FRONT, BACK } from "./body-images";

export type PainLoc = "neck" | "shoulder" | "back" | "knee" | "hip" | "ankle" | "wrist" | "general";
export type AnimKind = "neck" | "arm" | "sit" | "heel" | "leg" | "twist" | "circle" | "march";

/* Real body photo stays STILL. A large orange guide limb moves over it,
   showing exactly which body part moves, how far, and in which direction. */
const SPOTS: { loc: PainLoc; label: string; th: string; x: number; y: number; lx: number; anchor: "start" | "end" }[] = [
  { loc: "neck", label: "Neck", th: "คอ", x: 50, y: 15.2, lx: 96, anchor: "end" },
  { loc: "shoulder", label: "Shoulder", th: "ไหล่", x: 30, y: 20.5, lx: 4, anchor: "start" },
  { loc: "back", label: "Back", th: "หลัง", x: 50, y: 33, lx: 96, anchor: "end" },
  { loc: "wrist", label: "Wrist", th: "ข้อมือ", x: 28.5, y: 51.5, lx: 4, anchor: "start" },
  { loc: "hip", label: "Hip", th: "สะโพก", x: 63, y: 52, lx: 96, anchor: "end" },
  { loc: "knee", label: "Knee", th: "เข่า", x: 40, y: 70.5, lx: 4, anchor: "start" },
  { loc: "ankle", label: "Ankle", th: "ข้อเท้า", x: 60, y: 91.5, lx: 96, anchor: "end" },
];
const ANIM_LOC: Record<AnimKind, PainLoc> = {
  neck: "neck", arm: "shoulder", sit: "knee", heel: "ankle",
  leg: "knee", twist: "back", circle: "wrist", march: "hip",
};
/* Step captions: 1 start position, 2 the movement, 3 return */
const STEPS: Record<AnimKind, [string, string, string]> = {
  neck: ["Sit straight", "Tilt head to shoulder", "Come back to centre"],
  arm: ["Arms down", "Raise both arms up", "Lower arms slowly"],
  sit: ["Sit on chair", "Stand up tall", "Sit down slowly"],
  heel: ["Feet flat", "Rise up on toes", "Lower heels slowly"],
  leg: ["Sit, leg bent", "Straighten leg out", "Bend leg back"],
  twist: ["Sit straight", "Turn body to side", "Come back to centre"],
  circle: ["Hands in front", "Make slow wrist circles", "Change direction"],
  march: ["Stand tall, hold support", "Lift one knee, then other", "Keep marching slowly"],
};

/* Joint positions on the 640x1132 photo */
const J = {
  head: [320, 105], neck: [320, 190],
  shL: [218, 238], shR: [422, 238],
  elL: [200, 432], elR: [440, 432],
  wrL: [198, 602], wrR: [442, 602],
  hipL: [272, 602], hipR: [368, 602], hipC: [320, 602],
  kneeL: [264, 806], kneeR: [376, 806],
  ankL: [264, 1038], ankR: [376, 1038],
} as const;
type Pt = readonly [number, number];
const rot = (p: Pt, c: Pt, deg: number): Pt => {
  const r = (deg * Math.PI) / 180, dx = p[0] - c[0], dy = p[1] - c[1];
  return [c[0] + dx * Math.cos(r) - dy * Math.sin(r), c[1] + dx * Math.sin(r) + dy * Math.cos(r)];
};

/* One thick orange guide limb segment with white outline + joint dot */
function Limb({ pts, ghost }: { pts: Pt[]; ghost?: Pt[] }) {
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(0)} ${p[1].toFixed(0)}`).join(" ");
  const g = ghost?.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(0)} ${p[1].toFixed(0)}`).join(" ");
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      {g && <path d={g} stroke="rgba(90,90,90,.55)" strokeWidth={16} strokeDasharray="4 22" />}
      <path d={d} stroke="rgba(255,255,255,.92)" strokeWidth={46} />
      <path d={d} stroke="#ff7a00" strokeWidth={34} />
      {pts.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r={i === pts.length - 1 ? 24 : 17}
          fill="#0b5d43" stroke="#fff" strokeWidth={6} />
      ))}
    </g>
  );
}
function Arrow({ from, to, curve = 0 }: { from: Pt; to: Pt; curve?: number }) {
  const mx = (from[0] + to[0]) / 2 + curve, my = (from[1] + to[1]) / 2;
  return (
    <path d={`M${from[0]} ${from[1]} Q${mx} ${my} ${to[0]} ${to[1]}`}
      fill="none" stroke="#0b5d43" strokeWidth={13} strokeLinecap="round" markerEnd="url(#rb-arrowhead)" />
  );
}

/* m = movement amount 0 (start) .. 1 (full movement). side flips for neck/twist/march. */
function Motion({ anim, m, side }: { anim: AnimKind; m: number; side: number }) {
  switch (anim) {
    case "neck": {
      const head = rot(J.head, J.neck, 24 * m * side);
      return (<>
        <circle cx={J.head[0]} cy={J.head[1]} r={86} fill="none" stroke="rgba(90,90,90,.5)" strokeWidth={8} strokeDasharray="10 14" />
        <circle cx={head[0]} cy={head[1]} r={86} fill="rgba(255,122,0,.16)" stroke="#ff7a00" strokeWidth={16} />
        <Limb pts={[J.neck, head]} />
        <Arrow from={[205, 60]} to={[150, 150]} curve={-55} />
        <Arrow from={[435, 60]} to={[490, 150]} curve={55} />
      </>);
    }
    case "arm": {
      const aL = rot(J.wrL, J.shL, 122 * m), aR = rot(J.wrR, J.shR, -122 * m);
      const eL = rot(J.elL, J.shL, 122 * m), eR = rot(J.elR, J.shR, -122 * m);
      return (<>
        <Limb pts={[J.shL, eL, aL]} ghost={[J.shL, J.elL, J.wrL]} />
        <Limb pts={[J.shR, eR, aR]} ghost={[J.shR, J.elR, J.wrR]} />
        <Arrow from={[118, 560]} to={[118, 300]} />
        <Arrow from={[522, 560]} to={[522, 300]} />
      </>);
    }
    case "sit": {
      /* Chair behind + hips travel down/up a long way, knees bend, feet stay */
      const hip: Pt = [320, 640 + 150 * (1 - m)];
      const hipL: Pt = [272, hip[1]], hipR: Pt = [368, hip[1]];
      const kneeL: Pt = [238, 806 + 26 * (1 - m)], kneeR: Pt = [402, 806 + 26 * (1 - m)];
      return (<>
        <path d="M150 1060 L150 700 L215 700 L215 830 L425 830 L425 1060" fill="none" stroke="#8a5a2b" strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" />
        <Limb pts={[hipL, hipR]} />
        <Limb pts={[hipL, kneeL, J.ankL]} />
        <Limb pts={[hipR, kneeR, J.ankR]} />
        <Arrow from={[540, 800]} to={[540, 560]} />
        <Arrow from={[100, 560]} to={[100, 800]} />
      </>);
    }
    case "heel": {
      const ankL: Pt = [264, 1038 - 95 * m], ankR: Pt = [376, 1038 - 95 * m];
      return (<>
        <Limb pts={[J.kneeL, ankL, [238, 1092]]} ghost={[J.kneeL, J.ankL]} />
        <Limb pts={[J.kneeR, ankR, [402, 1092]]} ghost={[J.kneeR, J.ankR]} />
        <Arrow from={[150, 1040]} to={[150, 900]} />
        <Arrow from={[490, 1040]} to={[490, 900]} />
      </>);
    }
    case "leg": {
      /* Seated leg raise: shin swings from bent (foot down) to straight out */
      const foot = rot([376, 1038], J.kneeR, -82 * m);
      return (<>
        <path d="M150 1060 L150 700 L215 700 L215 830 L425 830 L425 1060" fill="none" stroke="#8a5a2b" strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
        <Limb pts={[J.hipL, J.kneeL, J.ankL]} />
        <Limb pts={[J.hipR, J.kneeR, foot]} ghost={[J.hipR, J.kneeR, J.ankR]} />
        <Arrow from={[470, 1010]} to={[560, 830]} curve={70} />
      </>);
    }
    case "twist": {
      const shL = rot(J.shL, [320, 420], 26 * m * side), shR = rot(J.shR, [320, 420], 26 * m * side);
      const wrL = rot(J.wrL, [320, 420], 26 * m * side), wrR = rot(J.wrR, [320, 420], 26 * m * side);
      return (<>
        <Limb pts={[shL, shR]} ghost={[J.shL, J.shR]} />
        <Limb pts={[shL, wrR]} />
        <Limb pts={[shR, wrL]} />
        <Arrow from={[120, 330]} to={[185, 470]} curve={-80} />
        <Arrow from={[520, 330]} to={[455, 470]} curve={80} />
      </>);
    }
    case "circle": {
      const a = m * Math.PI * 2;
      const handL: Pt = [198 + 72 * Math.sin(a), 560 + 72 * Math.cos(a)];
      const handR: Pt = [442 + 72 * Math.sin(a), 560 + 72 * Math.cos(a)];
      return (<>
        <circle cx={198} cy={560} r={72} fill="none" stroke="rgba(11,93,67,.55)" strokeWidth={9} strokeDasharray="12 14" />
        <circle cx={442} cy={560} r={72} fill="none" stroke="rgba(11,93,67,.55)" strokeWidth={9} strokeDasharray="12 14" />
        <Limb pts={[J.elL, handL]} />
        <Limb pts={[J.elR, handR]} />
        <Arrow from={[120, 500]} to={[185, 455]} curve={-45} />
        <Arrow from={[520, 500]} to={[455, 455]} curve={45} />
      </>);
    }
    case "march": {
      const upL = (Math.sin(m * Math.PI * 2) + 1) / 2, upR = 1 - upL;
      const kneeL: Pt = [264 - 42 * upL, 806 - 150 * upL], footL: Pt = [264 - 30 * upL, 1038 - 210 * upL];
      const kneeR: Pt = [376 + 42 * upR, 806 - 150 * upR], footR: Pt = [376 + 30 * upR, 1038 - 210 * upR];
      return (<>
        <Limb pts={[J.hipL, kneeL, footL]} ghost={[J.hipL, J.kneeL, J.ankL]} />
        <Limb pts={[J.hipR, kneeR, footR]} ghost={[J.hipR, J.kneeR, J.ankR]} />
        <Arrow from={[140, 900]} to={[140, 730]} />
        <Arrow from={[500, 900]} to={[500, 730]} />
      </>);
    }
  }
}

export default function Body3D({ lang="en", loc, anim, playing, onPick }: {
  lang?: string; loc: PainLoc; anim: AnimKind; playing: boolean; onPick: (l: PainLoc) => void;
}) {
  const [view, setView] = useState<"front" | "back">("front");
  const [phase, setPhase] = useState(0); // total slow rep cycles elapsed (fraction = position in rep)
  const startRef = useRef<number | null>(null);
  useEffect(() => { if (loc === "back") setView("back"); }, [loc]);
  useEffect(() => { setPhase(0); startRef.current = null; }, [anim]);
  useEffect(() => {
    if (!playing) { startRef.current = null; return; }
    let raf = 0;
    const tick = (now: number) => {
      if (startRef.current === null) startRef.current = now - phase * 4200;
      setPhase((now - startRef.current) / 4200);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, anim]);

  /* Slow clear rep: 0-40% move, 40-60% hold, 60-100% return. Side flips each cycle handled by phase sign below. */
  const ease = (t: number) => t * t * (3 - 2 * t);
  const frac = phase % 1;
  const m = frac < 0.4 ? ease(frac / 0.4) : frac < 0.6 ? 1 : 1 - ease((frac - 0.6) / 0.4);
  const step = frac < 0.12 ? 0 : frac < 0.62 ? 1 : 2;
  const side = Math.floor(phase) % 2 === 0 ? 1 : -1; // neck/twist alternate left/right each rep
  const active = ANIM_LOC[anim];

  return (
    <div className="body3dwrap realbodywrap">
      <div className="realbody-toggle" role="tablist" aria-label="Body view">
        <button type="button" className={view === "front" ? "on" : ""} onClick={() => setView("front")}>🧍 Front body</button>
        <button type="button" className={view === "back" ? "on" : ""} onClick={() => setView("back")}>🔄 Back body</button>
      </div>

      <div className={`realbody ${playing ? "playing" : "paused"}`}>
        {/* Photo is completely still — only the orange guide limb moves */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={view === "front" ? FRONT : BACK} alt={`Real elderly person full body ${view} view`} draggable={false} />
        <svg className="realbody-overlay" viewBox="-3 0 106 177" preserveAspectRatio="none" aria-hidden="true">
          {SPOTS.map((s) => (
            <g key={s.loc}>
              <line x1={s.x} y1={s.y * 1.77} x2={s.anchor === "start" ? 17 : 83} y2={s.y * 1.77}
                stroke={loc === s.loc ? "#d62828" : "rgba(11,61,44,.45)"} strokeWidth={loc === s.loc ? 0.7 : 0.35} strokeDasharray="1.4 1" />
              <text x={s.lx} y={s.y * 1.77 + 1.4} textAnchor={s.anchor}
                className={"rb-label" + (loc === s.loc ? " on" : "")}>{lang==="th"?s.th:s.label}</text>
            </g>
          ))}
        </svg>

        <svg className="rb-motion" viewBox="0 0 640 1132" aria-label={`Exercise movement guide: ${STEPS[anim][step]}`}>
          <defs>
            <marker id="rb-arrowhead" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" fill="#0b5d43" />
            </marker>
          </defs>
          <Motion anim={anim} m={anim === "circle" || anim === "march" ? frac : m} side={side} />
        </svg>

        {SPOTS.map((s) => (
          <button key={s.loc} type="button" aria-label={`Pain in ${s.label}`}
            className={"rb-spot" + (loc === s.loc ? " pain" : "") + (active === s.loc && playing ? " moving" : "")}
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
            onClick={() => { onPick(s.loc); if (s.loc === "back") setView("back"); }}>
            <span>{loc === s.loc ? "●" : "○"}</span>
          </button>
        ))}

        {loc !== "general" && <div className="rb-painbadge">🔴 {lang==="th"?"ปวด":"Pain"}: {lang==="th"?SPOTS.find((s) => s.loc === loc)?.th:SPOTS.find((s) => s.loc === loc)?.label}</div>}
        <div className="rb-stepbar" aria-live="polite">
          <span className="rb-stepdots">{[0, 1, 2].map((i) => <i key={i} className={i === step ? "on" : ""} />)}</span>
          <b>Step {step + 1}: {STEPS[anim][step]}</b>
        </div>
      </div>

      <div className="body3dhint">👆 Tap pain area · 🟠 orange limb = move like this</div>
      <p className="rb-note">Real body stays still. Orange guide shows the exercise movement slowly. Copy it gently.</p>
    </div>
  );
}
