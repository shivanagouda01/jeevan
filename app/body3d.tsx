"use client";
import { useEffect, useRef, useState } from "react";

export type PainLoc = "neck" | "shoulder" | "back" | "knee" | "hip" | "ankle" | "wrist" | "general";
export type AnimKind = "neck" | "arm" | "sit" | "heel" | "leg" | "twist" | "circle" | "march";

type V = { x: number; y: number; z: number };
type Part = { id: string; loc: PainLoc; a: V; b: V; r: number; color: string; skin?: boolean };
type Pick = { loc: PainLoc; x: number; y: number; r: number; z: number };

const v = (x: number, y: number, z = 0): V => ({ x, y, z });
const add = (a: V, b: V): V => v(a.x + b.x, a.y + b.y, a.z + b.z);

/* Lightweight real 3D renderer on canvas (no Three.js bundle):
   body built from 3D capsules/spheres, perspective projection,
   painter-sorted by depth, drag to rotate, tap parts to pick. */
export default function Body3D({ loc, anim, playing, onPick }: {
  loc: PainLoc; anim: AnimKind; playing: boolean; onPick: (l: PainLoc) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const picksRef = useRef<Pick[]>([]);
  const rotRef = useRef({ y: -0.35, x: 0.08 });
  const dragRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const stateRef = useRef({ loc, anim, playing });
  stateRef.current = { loc, anim, playing };
  const [failed, setFailed] = useState(false);
  const [spin, setSpin] = useState(true);
  const spinRef = useRef(true);
  spinRef.current = spin;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) { setFailed(true); return; }
    let raf = 0; let t = 0; let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const { loc: pain, anim: a, playing: play } = stateRef.current;
      if (play) t += dt;
      if (spinRef.current && !dragRef.current) rotRef.current.y += dt * 0.45;

      const W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#eaf6ef"); bg.addColorStop(0.7, "#fff8ee"); bg.addColorStop(1, "#f3e3c3");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      const s = Math.sin(t * 2.4);            // -1..1 exercise motion
      const up = (s + 1) / 2;                 // 0..1
      const bob = a === "sit" ? -0.28 * up : a === "heel" ? 0.16 * up : a === "march" ? 0.05 * Math.abs(s) : 0;

      // joints (y up, metres-ish)
      const pelvis = v(0, 1.02 + bob, 0);
      const twist = a === "twist" ? s * 0.45 : 0;
      const chest = add(pelvis, v(Math.sin(twist) * 0.12, 0.52, Math.cos(twist) * 0.02));
      const neckBase = add(chest, v(0, 0.22, 0));
      const headTilt = a === "neck" ? s * 0.38 : 0;
      const head = add(neckBase, v(Math.sin(headTilt) * 0.22, 0.24, 0));
      const shL = add(chest, v(-0.30, 0.16, Math.sin(twist) * -0.1));
      const shR = add(chest, v(0.30, 0.16, Math.sin(twist) * 0.1));
      const armSwing = a === "arm" ? up * 1.5 : a === "circle" ? t * 3 : 0.12;
      const elbow = (sh: V, side: number) => a === "circle"
        ? add(sh, v(side * 0.30, -0.18 + Math.sin(t * 3) * 0.16, Math.cos(t * 3) * 0.18))
        : add(sh, v(side * (0.16 + armSwing * 0.16), -0.34 + armSwing * 0.22, 0.04));
      const elL = elbow(shL, -1), elR = elbow(shR, 1);
      const wrL = add(elL, v(-0.06, -0.30, 0.06)), wrR = add(elR, v(0.06, -0.30, 0.06));
      const hipL = add(pelvis, v(-0.16, -0.04, 0)), hipR = add(pelvis, v(0.16, -0.04, 0));
      const legLift = a === "leg" ? up * 0.55 : 0;
      const marchL = a === "march" ? Math.max(0, s) * 0.4 : 0;
      const marchR = a === "march" ? Math.max(0, -s) * 0.4 : 0;
      const kneeL = add(hipL, v(-0.02, -0.46 + marchL * 0.5, marchL));
      const kneeR = add(hipR, v(0.02, -0.46 + legLift * 0.45 + marchR * 0.5, legLift + marchR));
      const ankL = add(kneeL, v(0, -0.46 + marchL * 0.3, -marchL * 0.4));
      const ankR = add(kneeR, v(0, -0.46 + legLift * 0.35 + marchR * 0.3, -legLift * 0.5 - marchR * 0.4));

      const skin = "#e8a87c", shirt = "#0b7a55", pants = "#2b4a5a", shoe = "#e07a2f";
      const parts: Part[] = [
        { id: "torso", loc: "back", a: pelvis, b: chest, r: 0.24, color: shirt },
        { id: "neck", loc: "neck", a: neckBase, b: head, r: 0.10, color: skin, skin: true },
        { id: "head", loc: "neck", a: head, b: add(head, v(0, 0.10, 0)), r: 0.20, color: skin, skin: true },
        { id: "shL", loc: "shoulder", a: shL, b: elL, r: 0.105, color: shirt },
        { id: "shR", loc: "shoulder", a: shR, b: elR, r: 0.105, color: shirt },
        { id: "wrL", loc: "wrist", a: elL, b: wrL, r: 0.085, color: skin, skin: true },
        { id: "wrR", loc: "wrist", a: elR, b: wrR, r: 0.085, color: skin, skin: true },
        { id: "hipL", loc: "hip", a: hipL, b: kneeL, r: 0.14, color: pants },
        { id: "hipR", loc: "hip", a: hipR, b: kneeR, r: 0.14, color: pants },
        { id: "kneeL", loc: "knee", a: kneeL, b: ankL, r: 0.11, color: pants },
        { id: "kneeR", loc: "knee", a: kneeR, b: ankR, r: 0.11, color: pants },
        { id: "ankL", loc: "ankle", a: ankL, b: add(ankL, v(0, -0.05, 0.20)), r: 0.09, color: shoe },
        { id: "ankR", loc: "ankle", a: ankR, b: add(ankR, v(0, -0.05, 0.20)), r: 0.09, color: shoe },
      ];

      const cy = Math.cos(rotRef.current.y), sy = Math.sin(rotRef.current.y);
      const cx = Math.cos(rotRef.current.x), sx = Math.sin(rotRef.current.x);
      const scale = H * 0.30;
      const proj = (p: V) => {
        const x1 = p.x * cy + p.z * sy, z1 = -p.x * sy + p.z * cy;
        const y2 = p.y * cx - z1 * sx, z2 = p.y * sx + z1 * cx;
        const persp = 3.4 / (3.4 - z2);
        return { x: W / 2 + x1 * scale * persp, y: H * 0.94 - y2 * scale * persp, z: z2, persp };
      };

      // ground shadow + grid ring
      ctx.save();
      ctx.fillStyle = "rgba(60,45,20,.18)";
      ctx.beginPath(); ctx.ellipse(W / 2, H * 0.945, W * 0.30, H * 0.035, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(11,93,67,.25)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(W / 2, H * 0.945, W * 0.36, H * 0.045, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      const pulse = 0.65 + 0.35 * Math.sin(now / 220);
      const drawn = parts.map((p) => ({ p, A: proj(p.a), B: proj(p.b) }))
        .sort((m, n) => (m.A.z + m.B.z) - (n.A.z + n.B.z));
      picksRef.current = [];

      for (const { p, A, B } of drawn) {
        const isPain = pain !== "general" && p.loc === pain;
        const wdt = p.r * 2 * scale * ((A.persp + B.persp) / 2) * 0.62;
        if (isPain) {
          ctx.save();
          ctx.strokeStyle = `rgba(220,40,40,${0.35 * pulse})`;
          ctx.lineWidth = wdt + 26 * pulse; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
          ctx.restore();
        }
        // shaded capsule: dark edge, body colour, highlight stripe
        const passes: [string, number, number][] = [
          ["rgba(0,0,0,.28)", wdt + 5, 0],
          [isPain ? "#d63a2f" : p.color, wdt, 0],
          ["rgba(255,255,255,.38)", wdt * 0.38, -wdt * 0.20],
        ];
        for (const [col, lw, off] of passes) {
          ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, lw); ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(A.x + off, A.y); ctx.lineTo(B.x + off, B.y); ctx.stroke(); ctx.restore();
        }
        picksRef.current.push({ loc: p.loc, x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, r: Math.max(38, wdt * 0.9), z: A.z + B.z });
      }
      // face hint
      const hp = proj(add(head, v(0, 0.06, 0.17)));
      ctx.fillStyle = "rgba(40,25,15,.75)";
      for (const dx of [-16, 16]) { ctx.beginPath(); ctx.arc(hp.x + dx, hp.y, 4.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = "rgba(40,25,15,.65)"; ctx.lineWidth = 3.5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(hp.x, hp.y + 13, 13, 0.25, Math.PI - 0.25); ctx.stroke();

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (failed) return null;

  const pos = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvasRef.current!.width / r.width), y: (e.clientY - r.top) * (canvasRef.current!.height / r.height) };
  };

  return (
    <div className="body3dwrap">
      <canvas
        ref={canvasRef} width={640} height={760} className="body3d"
        aria-label="3D body model. Drag to rotate, tap a body part to select pain area."
        onPointerDown={(e) => { dragRef.current = { x: e.clientX, y: e.clientY, moved: false }; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => {
          const d = dragRef.current; if (!d) return;
          const dx = e.clientX - d.x, dy = e.clientY - d.y;
          if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
          rotRef.current.y += dx * 0.012;
          rotRef.current.x = Math.max(-0.35, Math.min(0.45, rotRef.current.x + dy * 0.006));
          d.x = e.clientX; d.y = e.clientY;
        }}
        onPointerUp={(e) => {
          const d = dragRef.current; dragRef.current = null;
          if (!d || d.moved) return;
          const p = pos(e);
          const hit = [...picksRef.current]
            .filter((k) => Math.hypot(k.x - p.x, k.y - p.y) <= k.r)
            .sort((m, n) => n.z - m.z)[0];
          if (hit) onPick(hit.loc);
        }}
      />
      <div className="body3dhint">👆 Tap pain area on 3D body · Drag to rotate</div>
      <button type="button" className="btn ghost body3dspin" onClick={() => setSpin(!spin)}>
        {spin ? "⏸ Stop turning" : "🔄 Turn body"}
      </button>
    </div>
  );
}
