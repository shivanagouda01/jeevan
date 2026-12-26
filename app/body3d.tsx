"use client";
import { useEffect, useState } from "react";
import { FRONT, BACK } from "./body-images";

export type PainLoc = "neck" | "shoulder" | "back" | "knee" | "hip" | "ankle" | "wrist" | "general";
export type AnimKind = "neck" | "arm" | "sit" | "heel" | "leg" | "twist" | "circle" | "march";

/* Photorealistic AI-generated elderly body (front + back, same person/clothing),
   with tap pain overlay, detailed labels and exercise motion arrows. */
const SPOTS: { loc: PainLoc; label: string; x: number; y: number; lx: number; anchor: "start" | "end" }[] = [
  { loc: "neck", label: "Neck", x: 50, y: 15.2, lx: 96, anchor: "end" },
  { loc: "shoulder", label: "Shoulder", x: 30, y: 20.5, lx: 4, anchor: "start" },
  { loc: "back", label: "Back", x: 50, y: 33, lx: 96, anchor: "end" },
  { loc: "wrist", label: "Wrist", x: 28.5, y: 51.5, lx: 4, anchor: "start" },
  { loc: "hip", label: "Hip", x: 63, y: 52, lx: 96, anchor: "end" },
  { loc: "knee", label: "Knee", x: 40, y: 70.5, lx: 4, anchor: "start" },
  { loc: "ankle", label: "Ankle", x: 60, y: 91.5, lx: 96, anchor: "end" },
];
const ANIM_LOC: Record<AnimKind, PainLoc> = {
  neck: "neck", arm: "shoulder", sit: "knee", heel: "ankle",
  leg: "knee", twist: "back", circle: "wrist", march: "hip",
};
const ARROW: Record<AnimKind, string> = {
  neck: "↔ Tilt head slowly", arm: "↑ Raise arms slowly", sit: "↑↓ Stand up, sit down",
  heel: "↑ Rise on toes", leg: "→ Straighten leg", twist: "↻ Turn body slowly",
  circle: "⟳ Make slow circles", march: "↑↓ March in place",
};

export default function Body3D({ loc, anim, playing, onPick }: {
  loc: PainLoc; anim: AnimKind; playing: boolean; onPick: (l: PainLoc) => void;
}) {
  const [view, setView] = useState<"front" | "back">("front");
  useEffect(() => { if (loc === "back") setView("back"); }, [loc]);
  const active = ANIM_LOC[anim];

  return (
    <div className="body3dwrap realbodywrap">
      <div className="realbody-toggle" role="tablist" aria-label="Body view">
        <button type="button" className={view === "front" ? "on" : ""} onClick={() => setView("front")}>🧍 Front body</button>
        <button type="button" className={view === "back" ? "on" : ""} onClick={() => setView("back")}>🔄 Back body</button>
      </div>

      <div className={`realbody ${playing ? "playing" : "paused"} rb-${anim}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={view === "front" ? FRONT : BACK} alt={`Real elderly person full body ${view} view`} draggable={false} />
        <svg className="realbody-overlay" viewBox="0 0 100 177" preserveAspectRatio="none" aria-hidden="true">
          {SPOTS.map((s) => (
            <g key={s.loc}>
              <line x1={s.x} y1={s.y * 1.77} x2={s.anchor === "start" ? 17 : 83} y2={s.y * 1.77}
                stroke={loc === s.loc ? "#d62828" : "rgba(11,61,44,.45)"} strokeWidth={loc === s.loc ? 0.7 : 0.35} strokeDasharray="1.4 1" />
              <text x={s.lx} y={s.y * 1.77 + 1.4} textAnchor={s.anchor}
                className={"rb-label" + (loc === s.loc ? " on" : "")}>{s.label}</text>
            </g>
          ))}
        </svg>

        {SPOTS.map((s) => (
          <button key={s.loc} type="button" aria-label={`Pain in ${s.label}`}
            className={"rb-spot" + (loc === s.loc ? " pain" : "") + (active === s.loc && playing ? " moving" : "")}
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
            onClick={() => { onPick(s.loc); if (s.loc === "back") setView("back"); }}>
            <span>{loc === s.loc ? "●" : "○"}</span>
          </button>
        ))}

        {playing && <div className="rb-arrow">{ARROW[anim]}</div>}
        {loc !== "general" && <div className="rb-painbadge">🔴 Pain: {SPOTS.find((s) => s.loc === loc)?.label}</div>}
      </div>

      <div className="body3dhint">👆 Tap pain area on the real body</div>
      <p className="rb-note">AI-generated realistic body image for learning. Watch the arrow + red area, then copy slowly.</p>
    </div>
  );
}
