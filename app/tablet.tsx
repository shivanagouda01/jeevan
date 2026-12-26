"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Slot = "Morning" | "Afternoon" | "Night";
type Tablet = { id: string; name: string; dose: string; time: string; slot: Slot };
type TakenMap = Record<string, string[]>;

const today = () => new Date().toISOString().slice(0, 10);
const slotOf = (time: string): Slot => { const h = Number(time.split(":")[0] || 8); return h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Night"; };
const slotIcon = (s: Slot) => s === "Morning" ? "🌅" : s === "Afternoon" ? "☀️" : "🌙";

export default function TabletSystem({ lang = "en" }: { lang?: string }) { const th = lang === "th";
  const [tablets, setTablets] = useState<Tablet[]>([]);
  const [taken, setTaken] = useState<TakenMap>({});
  const [name, setName] = useState(""); const [dose, setDose] = useState("1 tablet");
  const [time, setTime] = useState("08:00"); const [slot, setSlot] = useState<Slot>("Morning");
  const [photo, setPhoto] = useState(""); const [msg, setMsg] = useState("");

  useEffect(() => {
    try {
      setTablets(JSON.parse(localStorage.getItem("jeevan-tablets") || "[]"));
      setTaken(JSON.parse(localStorage.getItem("jeevan-tablet-taken") || "{}"));
    } catch {}
  }, []);

  const saveTablets = (next: Tablet[]) => { setTablets(next); try { localStorage.setItem("jeevan-tablets", JSON.stringify(next)); } catch {} };
  const saveTaken = (next: TakenMap) => { setTaken(next); try { localStorage.setItem("jeevan-tablet-taken", JSON.stringify(next)); } catch {} };

  function addTablet() {
    if (!name.trim()) { setMsg("Type tablet name first."); return; }
    const next = [...tablets, { id: Date.now().toString(), name: name.trim(), dose: dose.trim() || "1 tablet", time, slot }]
      .sort((a, b) => a.time.localeCompare(b.time));
    saveTablets(next); setName(""); setPhoto(""); setMsg(`✅ ${name.trim()} added — ${slot} ${time}. Reminder saved.`);
  }
  function seedDemo() {
    const demo: Tablet[] = [
      { id: "demo1", name: "Metformin 500 (demo)", dose: "1 tablet after food", time: "08:00", slot: "Morning" },
      { id: "demo2", name: "Vitamin D (demo)", dose: "1 tablet", time: "13:00", slot: "Afternoon" },
      { id: "demo3", name: "BP tablet (demo)", dose: "1 tablet", time: "20:00", slot: "Night" },
    ];
    saveTablets(demo); setMsg("Demo tablets loaded (sample data). Tap Taken ✓ when parent takes it.");
  }
  const todayTaken = taken[today()] || [];
  function toggleTaken(id: string) {
    const cur = taken[today()] || [];
    const next = { ...taken, [today()]: cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id] };
    saveTaken(next);
  }
  const nowMins = new Date().getHours() * 60 + new Date().getMinutes();
  const missed = tablets.filter(t => {
    const [h, m] = t.time.split(":").map(Number);
    return nowMins > h * 60 + m + 60 && !todayTaken.includes(t.id);
  });
  const week = useMemo(() => {
    if (!tablets.length) return 0;
    let due = 0, done = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const ds = d.toISOString().slice(0, 10);
      due += tablets.length; done += (taken[ds] || []).filter(id => tablets.some(t => t.id === id)).length;
    }
    return due ? Math.round(done / due * 100) : 0;
  }, [tablets, taken]);

  return (
    <div>
      <h2>💊 {th ? "ระบบยาเม็ด" : "Tablet System"}</h2>
      <div className="stepstrip">{th ? "1 เพิ่มยา → 2 เตือนเวลา → 3 กด Taken ✓ → 4 ครอบครัวเห็นยาที่พลาด" : "1 Add tablet → 2 Time reminder → 3 Tap Taken ✓ → 4 Family sees missed"}</div>
      <p className="muted">Morning, afternoon, night tablets. Parent taps one big button. Missed tablet = family alert.</p>

      {missed.length > 0 && <div className="alert">🚨 Missed tablet alert for family: {missed.map(t => `${t.name} (${t.slot} ${t.time})`).join(", ")} — please call and remind. Do not double dose, ask doctor/pharmacist.</div>}

      <h3>{th ? "ยาเม็ดวันนี้" : "Today's tablets"}</h3>
      {tablets.length === 0 ? <div className="note">No tablets yet. Add below, or load demo tablets.</div> :
        <div className="tabletlist">{tablets.map(t => {
          const isTaken = todayTaken.includes(t.id);
          const isMissed = missed.some(m => m.id === t.id);
          return <div key={t.id} className={"tabletcard" + (isTaken ? " taken" : isMissed ? " missed" : "")}>
            <div className="tabletinfo"><span className="tableticon">{slotIcon(t.slot)}</span>
              <div><b>{t.name}</b><br /><span>{t.dose} · {t.slot} · {t.time}</span><br />
              <small>{isTaken ? "✅ Taken today" : isMissed ? "🚨 Missed — family alert" : "⏰ Waiting"}</small></div>
            </div>
            <div className="tabletactions">
              <button className={"btn" + (isTaken ? " ghost" : "")} onClick={() => toggleTaken(t.id)}>{isTaken ? "Undo" : "Taken ✓"}</button>
              <button className="btn ghost" aria-label={"Delete " + t.name} onClick={() => saveTablets(tablets.filter(x => x.id !== t.id))}>🗑</button>
            </div>
          </div>;
        })}</div>}

      <div className="stats">
        <div className="stat"><b>{todayTaken.filter(id => tablets.some(t => t.id === id)).length}/{tablets.length}</b>taken today</div>
        <div className="stat"><b>{week}%</b>weekly adherence</div>
        <div className="stat"><b>{missed.length}</b>missed now</div>
      </div>
      <div className="bar" style={{ height: 22 }}><i style={{ width: week + "%" }} /></div>
      <p className="muted">Weekly adherence = taken tablets ÷ total tablets, last 7 days.</p>

      <h3>➕ {th ? "เพิ่มยาเม็ด" : "Add tablet"}</h3>
      <div className="grid">
        <div><div className="q">Tablet name</div><input className="biginput" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Metformin 500" /></div>
        <div><div className="q">Dose</div><input className="biginput" value={dose} onChange={e => setDose(e.target.value)} placeholder="1 tablet after food" /></div>
        <div><div className="q">Time</div><input className="biginput" type="time" value={time} onChange={e => { setTime(e.target.value); setSlot(slotOf(e.target.value)); }} /></div>
      </div>
      <div className="q">When?</div>
      <div className="choices">{(["Morning", "Afternoon", "Night"] as Slot[]).map(s =>
        <button key={s} type="button" className={"choice" + (slot === s ? " on" : "")} onClick={() => { setSlot(s); setTime(s === "Morning" ? "08:00" : s === "Afternoon" ? "13:00" : "20:00"); }}>{slotIcon(s)} {s}</button>)}</div>
      <div className="q">Tablet photo (optional)</div>
      <label className="filepicker">📷 {th ? "อัปโหลดรูปแผงยา" : "Upload tablet strip photo"}<input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (f) setPhoto(URL.createObjectURL(f)); }} /></label>
      {photo && <p><img className="preview" src={photo} alt="Tablet strip preview" /></p>}
      <div className="cta" style={{ justifyContent: "flex-start" }}>
        <button className="btn orange" onClick={addTablet}>➕ Add tablet reminder</button>
        <button className="btn ghost" onClick={seedDemo}>Load demo tablets</button>
      </div>
      {msg && <div className="ok">{msg}</div>}
      <p className="muted">Prototype reminder in this browser. Production: phone notification + WhatsApp family alert. Always follow doctor prescription.</p>
    </div>
  );
}

export function TabletSummary({ lang = "en" }: { lang?: string }) {
  const [tablets, setTablets] = useState<Tablet[]>([]);
  const [taken, setTaken] = useState<TakenMap>({});
  useEffect(() => {
    try {
      setTablets(JSON.parse(localStorage.getItem("jeevan-tablets") || "[]"));
      setTaken(JSON.parse(localStorage.getItem("jeevan-tablet-taken") || "{}"));
    } catch {}
  }, []);
  const todayTaken = taken[today()] || [];
  const done = todayTaken.filter(id => tablets.some(t => t.id === id)).length;
  const nowMins = new Date().getHours() * 60 + new Date().getMinutes();
  const missed = tablets.filter(t => { const [h, m] = t.time.split(":").map(Number); return nowMins > h * 60 + m + 60 && !todayTaken.includes(t.id); });
  const next = tablets.find(t => !todayTaken.includes(t.id));
  const th = lang === "th";
  return (
    <div>
      <h2>💊 {th ? "ยาเม็ดวันนี้" : "Tablets today"}</h2>
      <div className="stepstrip">{th ? "1 ดูยา → 2 ทานยา → 3 กด Taken ✓" : "1 See tablet → 2 Take it → 3 Tap Taken ✓"}</div>
      {tablets.length === 0
        ? <p className="muted">{th ? "ยังไม่มียาเม็ด เพิ่มยาเช้า บ่าย เย็น" : "No tablets yet. Add morning, afternoon and night tablets."}</p>
        : <div className="stats">
            <div className="stat"><b>{done}/{tablets.length}</b>{th ? "ทานวันนี้" : "taken today"}</div>
            <div className="stat"><b>{missed.length}</b>{th ? "พลาดตอนนี้" : "missed now"}</div>
            <div className="stat"><b>{next ? next.time : "✅"}</b>{next ? (th ? "ยาถัดไป: " : "next: ") + next.name : (th ? "ครบแล้ว" : "all done")}</div>
          </div>}
      {missed.length > 0 && <div className="alert">🚨 {th ? "พลาดยา แจ้งครอบครัว: " : "Missed tablet alert for family: "}{missed.map(t => t.name).join(", ")}</div>}
      <div className="cta" style={{ justifyContent: "flex-start" }}>
        <Link href="/tablets" className="btn orange" style={{ textDecoration: "none" }}>💊 {th ? "เปิดหน้ายาเม็ด →" : "Open Tablets →"}</Link>
      </div>
    </div>
  );
}
