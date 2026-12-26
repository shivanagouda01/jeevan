"use client";
import { useEffect, useState } from "react";

type Lang = "en" | "th";
type Worker = { id: string; name: string; icon: string; job: string; jobTh: string; price: number; rep: number; result: string };
const WORKERS: Worker[] = [
  { id: "tablet", name: "TabletCheck Agent", icon: "💊", job: "Verify parent took today's tablet — Yes/No only, no medicine name shared", jobTh: "ตรวจว่าทานยาแล้วหรือยัง — เฉพาะใช่/ไม่ใช่ ไม่แชร์ชื่อยา", price: 5, rep: 92, result: "Tablet taken: YES ✅" },
  { id: "food", name: "FoodCheck Agent", icon: "📸", job: "Verify food calories claim from Food Scan — no photo or health record shared", jobTh: "ตรวจแคลอรีอาหาร — ไม่แชร์รูปหรือประวัติสุขภาพ", price: 4, rep: 85, result: "Calories claim correct: YES ✅ (Pad Thai ≈ 540 kcal)" },
  { id: "physio", name: "PhysioCheck Agent", icon: "🧘", job: "Verify physio exercise was done — no pain or body data shared", jobTh: "ตรวจว่าออกกำลังกายแล้ว — ไม่แชร์ข้อมูลความปวด", price: 6, rep: 97, result: "Exercise done: YES ✅ (Chair Sit-to-Stand × 8)" },
];
const STAKE = 10, DISPUTE_FEE = 2;
type Stage = "hire" | "escrow" | "submitted" | "disputed" | "done";
type Log = { t: string; msg: string };

async function sha256(text: string) {
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch { let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0; return "hash-" + h.toString(16); }
}

export default function Agents({ lang }: { lang: Lang }) {
  const th = lang === "th";
  const [sel, setSel] = useState<Worker>(WORKERS[0]);
  const [stage, setStage] = useState<Stage>("hire");
  const [careBal, setCareBal] = useState(100);
  const [workerBal, setWorkerBal] = useState(50);
  const [escrow, setEscrow] = useState(0);
  const [rep, setRep] = useState<Record<string, number>>({ tablet: 92, food: 85, physio: 97 });
  const [record, setRecord] = useState<Record<string, { jobs: number; won: number; lost: number; fines: number }>>({});
  const [hash, setHash] = useState("");
  const [outcome, setOutcome] = useState("");
  const [log, setLog] = useState<Log[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem("jeevan-agents") || "null");
      if (s) { setCareBal(s.careBal ?? 100); setRep(s.rep || rep); setRecord(s.record || {}); setLog(s.log || []); }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function save(next: any) { try { localStorage.setItem("jeevan-agents", JSON.stringify(next)); } catch {} }
  function addLog(msg: string, extra: any = {}) {
    const nl = [{ t: new Date().toLocaleTimeString(), msg }, ...log].slice(0, 20);
    setLog(nl); save({ careBal, rep, record, log: nl, ...extra });
  }
  function bumpRecord(id: string, patch: Partial<{ jobs: number; won: number; lost: number; fines: number }>) {
    const cur = record[id] || { jobs: 0, won: 0, lost: 0, fines: 0 };
    const next = { ...record, [id]: { jobs: cur.jobs + (patch.jobs || 0), won: cur.won + (patch.won || 0), lost: cur.lost + (patch.lost || 0), fines: cur.fines + (patch.fines || 0) } };
    setRecord(next); return next;
  }

  function hire() {
    if (careBal < sel.price) return;
    setCareBal(careBal - sel.price); setEscrow(sel.price); setStage("escrow"); setOutcome("");
    addLog(`🤖 CareBot hired ${sel.name} — ${sel.price} credits locked in escrow, worker staked ${STAKE} deposit.`, { careBal: careBal - sel.price });
  }
  async function submit() {
    const h = await sha256(sel.id + "|" + sel.result + "|" + new Date().toISOString().slice(0, 10));
    setHash(h); setStage("submitted");
    addLog(`📩 ${sel.name} submitted: "${sel.result}" Evidence hash only — no private health data.`);
  }
  function accept() {
    const nb = workerBal + escrow; setWorkerBal(nb);
    const nr = { ...rep, [sel.id]: Math.min(100, rep[sel.id] + 3) }; setRep(nr);
    const nrec = bumpRecord(sel.id, { jobs: 1, won: 1 });
    setOutcome(`✅ Accepted — ${sel.name} paid ${escrow} credits, ${STAKE} deposit returned, reputation +3.`);
    setEscrow(0); setStage("done");
    addLog(`✅ CareBot accepted. ${sel.name} paid, deposit back, reputation +3.`, { rep: nr, record: nrec });
  }
  function dispute() {
    if (careBal < DISPUTE_FEE) return;
    setCareBal(careBal - DISPUTE_FEE); setStage("disputed");
    addLog(`⚖️ CareBot disputes result — ${DISPUTE_FEE} credit fee locked. Evidence pack sent to Kleros Agentic Commerce Court (simulation).`, { careBal: careBal - DISPUTE_FEE });
  }
  function rule(forBuyer: boolean) {
    if (forBuyer) {
      const nb = careBal + escrow + DISPUTE_FEE; setCareBal(nb);
      const nr = { ...rep, [sel.id]: Math.max(0, rep[sel.id] - 10) }; setRep(nr);
      const nrec = bumpRecord(sel.id, { jobs: 1, lost: 1, fines: STAKE });
      setOutcome(`⚖️ Kleros ruling FOR CareBot — refund ${escrow} + fee back, ${sel.name} loses ${STAKE} deposit fine, reputation −10, loss stays on record.`);
      addLog(`⚖️ Ruling for buyer: refund + worker fined ${STAKE}, reputation −10.`, { careBal: nb, rep: nr, record: nrec });
    } else {
      const nb = workerBal + escrow; setWorkerBal(nb);
      const nr = { ...rep, [sel.id]: Math.min(100, rep[sel.id] + 5) }; setRep(nr);
      const nrec = bumpRecord(sel.id, { jobs: 1, won: 1 });
      setOutcome(`⚖️ Kleros ruling FOR ${sel.name} — worker paid ${escrow}, deposit returned, CareBot loses ${DISPUTE_FEE} fee, reputation +5.`);
      addLog(`⚖️ Ruling for worker: paid + deposit back, reputation +5, buyer loses fee.`, { rep: nr, record: nrec });
    }
    setEscrow(0); setStage("done");
  }
  function reset() {
    setStage("hire"); setEscrow(0); setHash(""); setOutcome("");
    setCareBal(100); setWorkerBal(50); setRep({ tablet: 92, food: 85, physio: 97 }); setRecord({}); setLog([]);
    save({ careBal: 100, rep: { tablet: 92, food: 85, physio: 97 }, record: {}, log: [] });
  }
  const evidence = JSON.stringify({ job: sel.job, worker: sel.name, result: stage === "hire" || stage === "escrow" ? "pending" : sel.result, evidenceHash: hash || "pending", escrowCredits: escrow, workerStake: STAKE, privateDataShared: "none — Yes/No + hash only", court: "Kleros Agentic Commerce Court (simulated in demo)" }, null, 2);

  return (
    <div>
      <h2>🤖 {th ? "ตัวแทน AI + Kleros" : "AI Agents + Kleros"}</h2>
      <div className="stepstrip">{th ? "1 จ้าง → 2 เงินพักไว้ + วางมัดจำ → 3 ส่งหลักฐาน → 4 ยอมรับหรือโต้แย้ง → 5 ชื่อเสียง" : "1 Hire → 2 Escrow + Stake → 3 Submit → 4 Accept or Dispute → 5 Reputation"}</div>
      <p className="muted"><b>CareBot</b> {th ? "ตัวแทนครอบครัวจ้างตัวแทนทำงานตรวจสุขภาพพ่อแม่ โดยไม่เห็นข้อมูลส่วนตัว ถ้าผลผิด Kleros ตัดสินว่าใครได้เงิน ใครเสียมัดจำ" : "the family agent hires worker agents to check parent care — without seeing private data. If a result is wrong, a Kleros ruling decides who gets paid and who loses their deposit."}</p>

      <div className="stats">
        <div className="stat"><b>{careBal} cr</b>🤖 CareBot balance</div>
        <div className="stat"><b>{escrow} cr</b>🔒 In escrow</div>
        <div className="stat"><b>{workerBal} cr</b>{sel.icon} {sel.name.split(" ")[0]} balance</div>
        <div className="stat"><b>{rep[sel.id]} ⭐</b>{th ? "ชื่อเสียง" : "Reputation"} / credit score</div>
      </div>

      <h3>1. {th ? "เลือกตัวแทนทำงาน" : "Choose a worker agent"}</h3>
      <div className="agentgrid">
        {WORKERS.map((w) => (
          <button key={w.id} type="button" disabled={stage !== "hire" && stage !== "done"} onClick={() => { setSel(w); setStage("hire"); setOutcome(""); setHash(""); }} className={"agentcard" + (sel.id === w.id ? " sel" : "")}>
            <span className="agenticon">{w.icon}</span><b>{w.name}</b>
            <span>{th ? w.jobTh : w.job}</span>
            <span className="agentmeta">{w.price} credits · {rep[w.id]} ⭐ · stake {STAKE} cr</span>
            {record[w.id] && <span className="agentmeta">Jobs {record[w.id].jobs} · Won {record[w.id].won} · Lost {record[w.id].lost} · Fines {record[w.id].fines} cr</span>}
          </button>
        ))}
      </div>

      <h3>2–4. {th ? "จ้าง ตรวจ และตัดสิน" : "Hire, check, settle"}</h3>
      {stage === "hire" && <button className="btn orange" style={{ width: "100%", fontSize: 24 }} onClick={hire}>🤖 {th ? `CareBot จ้าง ${sel.name}` : `CareBot hires ${sel.name}`} — {sel.price} cr escrow</button>}
      {stage === "escrow" && <div className="ok">🔒 {sel.price} credits locked in escrow. {sel.name} staked {STAKE} deposit behind its promise.<br /><br />
        <button className="btn" style={{ width: "100%", fontSize: 24 }} onClick={submit}>📩 {th ? "ตัวแทนส่งผลตรวจ" : "Worker submits result"}</button></div>}
      {(stage === "submitted" || stage === "disputed") && (
        <div className="note" style={{ fontSize: 21 }}>
          <b>{sel.result}</b><br />
          <span className="muted">Evidence SHA-256 hash (no private data):</span><br />
          <code className="hashcode">{hash}</code>
          {stage === "submitted" && <div className="cta" style={{ justifyContent: "flex-start" }}>
            <button className="btn" onClick={accept}>✅ {th ? "ยอมรับ จ่ายเงิน" : "Accept & pay"}</button>
            <button className="btn orange" onClick={dispute}>⚖️ {th ? "โต้แย้งไป Kleros" : "Dispute to Kleros"} ({DISPUTE_FEE} cr fee)</button>
          </div>}
          {stage === "disputed" && <div>
            <p><b>⚖️ {th ? "จำลองคำตัดสิน Kleros" : "Kleros ruling simulation"}</b> — {th ? "ในระบบจริง ผู้พิพากษา Kleros ตัดสินจากหลักฐานนี้" : "in production, Kleros jurors rule on this evidence pack"}:</p>
            <div className="cta" style={{ justifyContent: "flex-start" }}>
              <button className="btn orange" onClick={() => rule(true)}>⚖️ Ruling for CareBot (refund + fine)</button>
              <button className="btn" onClick={() => rule(false)}>⚖️ Ruling for {sel.name.split(" ")[0]} (pay worker)</button>
            </div>
          </div>}
        </div>
      )}
      {stage === "done" && outcome && <div className="ok" style={{ fontSize: 22 }}>{outcome}<br /><br />
        <button className="btn" onClick={() => { setStage("hire"); setOutcome(""); setHash(""); }}>↻ {th ? "จ้างงานต่อไป" : "Hire next job"}</button></div>}

      <h3>5. {th ? "หลักฐานและชื่อเสียง" : "Evidence & reputation record"}</h3>
      <pre className="printarea">{evidence}</pre>
      <div className="cta" style={{ justifyContent: "flex-start" }}>
        <button className="btn ghost" onClick={async () => { try { await navigator.clipboard.writeText(evidence); setCopied(true); } catch {} }}>{copied ? "Copied ✅" : "📋 Copy evidence pack"}</button>
        <button className="btn ghost" onClick={reset}>↻ Reset demo</button>
      </div>
      {log.length > 0 && <ul className="list">{log.map((l, i) => <li key={i}><b>{l.t}</b> {l.msg}</li>)}</ul>}

      <div className="note">
        <b>Honest demo label:</b> escrow, stake and ruling are <b>simulated in this browser with demo credits</b> — no real money, wallet or on-chain dispute yet. Production connects the real Kleros court + x402 agent payments, so the ruling moves real payment, deposit and reputation.
        <br /><br />
        <a href="https://v2.kleros.builders/#/courts/34/purpose" target="_blank" rel="noreferrer" style={{ textDecoration: "underline", fontWeight: 900 }}>⚖️ Kleros Agentic Commerce Court</a>{" · "}
        <a href="https://skills.kleros.io/kleros-create-dispute/SKILL.md" target="_blank" rel="noreferrer" style={{ textDecoration: "underline", fontWeight: 900 }}>Create a dispute skill</a>{" · "}
        <a href="https://agent-reputation.kleros.io/" target="_blank" rel="noreferrer" style={{ textDecoration: "underline", fontWeight: 900 }}>Agent Reputation (testnet)</a>{" · "}
        <a href="https://github.com/kleros/kleros-x402" target="_blank" rel="noreferrer" style={{ textDecoration: "underline", fontWeight: 900 }}>Kleros x402</a>{" · "}
        <a href="https://skills.kleros.io/" target="_blank" rel="noreferrer" style={{ textDecoration: "underline", fontWeight: 900 }}>Kleros Skills</a>
      </div>
    </div>
  );
}
