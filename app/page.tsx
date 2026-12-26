"use client";
import { useEffect, useRef, useState } from "react";
import FoodScan from "./food-scan";

type Lang = "en" | "hi" | "kn" | "th";
type Tab = "checkin" | "insights" | "family" | "medicine" | "food" | "physio";
type CheckIn = { date: string; feeling: string; medicine: string; sleep: string; pain: string; note: string; at: string };
type Reminder = { name: string; time: string };

const T: Record<Lang, Record<string, string>> = {
  en: { tag: "Life Companion for Parents", hero: "Two minutes a day. A longer, healthier life for Amma and Appa.", sub: "Jeevan checks in with parents by voice, keeps medicines safe, watches sugar in food, guides gentle physio — and alerts the family if something is wrong.", start: "Start today's check-in", family: "See family dashboard", checkin: "Daily Check-in", familyTab: "Family", medicine: "Medicine", food: "Food & Sugar", physio: "Physio", feeling: "How are you feeling today?", medQ: "Did you take your medicine?", sleepQ: "How did you sleep last night?", painQ: "Any pain today?", yes: "Yes ✅", no: "No ❌", good: "Good 😊", ok: "Okay 😐", bad: "Not good 😟", save: "Save check-in", speak: "🎤 Speak", note: "Anything to tell your family? (type or speak)", insights:"Health Score", demo:"▶ Demo Mode for Judges", sos:"🆘 Emergency SOS", aiNote:"AI Daily Health Note", problem:"Problem: Parents live alone. Medicine, food, sleep and pain problems are found too late.", solution:"Solution: Jeevan asks 4 simple questions every day, then alerts family if something is wrong.", foodScan:"📸 Food Scan", familyAlert:"🚨 Family Alert", how:"How it works", step1:"1. Parent answers by voice or big buttons", step2:"2. Jeevan makes health score + food and medicine help", step3:"3. Family sees alert, SOS and doctor summary" },
  hi: { tag: "माता-पिता के लिए जीवन साथी", hero: "रोज़ दो मिनट। अम्मा-अप्पा के लिए लंबा, स्वस्थ जीवन।", sub: "जीवन आवाज़ से माता-पिता की ख़बर लेता है, दवाई सुरक्षित रखता है, खाने में चीनी देखता है, हल्की फिज़ियो कराता है — और कुछ ग़लत हो तो परिवार को अलर्ट भेजता है।", start: "आज का चेक-इन शुरू करें", family: "परिवार डैशबोर्ड देखें", checkin: "रोज़ का चेक-इन", familyTab: "परिवार", medicine: "दवाई", food: "खाना और चीनी", physio: "फिज़ियो", feeling: "आज आप कैसा महसूस कर रहे हैं?", medQ: "क्या आपने दवाई ली?", sleepQ: "कल रात नींद कैसी रही?", painQ: "आज कोई दर्द है?", yes: "हाँ ✅", no: "नहीं ❌", good: "अच्छा 😊", ok: "ठीक है 😐", bad: "अच्छा नहीं 😟", save: "चेक-इन सेव करें", speak: "🎤 बोलें", note: "परिवार को कुछ बताना है? (लिखें या बोलें)", insights:"स्वास्थ्य स्कोर", demo:"▶ जजों के लिए डेमो", sos:"🆘 आपातकालीन SOS", aiNote:"AI दैनिक स्वास्थ्य नोट", problem:"समस्या: माता-पिता अकेले रहते हैं। दवाई, खाना, नींद और दर्द की समस्या देर से पता चलती है।", solution:"समाधान: जीवन रोज़ 4 आसान सवाल पूछता है, कुछ ग़लत हो तो परिवार को अलर्ट भेजता है।", foodScan:"📸 फूड स्कैन", familyAlert:"🚨 परिवार अलर्ट", how:"यह कैसे काम करता है", step1:"1. माता-पिता आवाज़ या बड़े बटन से जवाब दें", step2:"2. जीवन स्वास्थ्य स्कोर, खाना और दवाई में मदद करे", step3:"3. परिवार अलर्ट, SOS और डॉक्टर सारांश देखे" },
  kn: { tag: "ಪೋಷಕರಿಗೆ ಜೀವನ ಸಂಗಾತಿ", hero: "ದಿನಕ್ಕೆ ಎರಡು ನಿಮಿಷ. ಅಮ್ಮ-ಅಪ್ಪನಿಗೆ ದೀರ್ಘ, ಆರೋಗ್ಯಕರ ಜೀವನ.", sub: "ಜೀವನ್ ಧ್ವನಿಯಿಂದ ಪೋಷಕರ ಆರೋಗ್ಯ ಕೇಳುತ್ತದೆ, ಔಷಧಿ ಸುರಕ್ಷಿತವಾಗಿಡುತ್ತದೆ, ಆಹಾರದಲ್ಲಿ ಸಕ್ಕರೆ ನೋಡುತ್ತದೆ, ಸೌಮ್ಯ ಫಿಸಿಯೋ ಮಾಡಿಸುತ್ತದೆ — ಏನಾದರೂ ತಪ್ಪಾದರೆ ಕುಟುಂಬಕ್ಕೆ ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸುತ್ತದೆ.", start: "ಇಂದಿನ ಚೆಕ್-ಇನ್ ಶುರು ಮಾಡಿ", family: "ಕುಟುಂಬ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ನೋಡಿ", checkin: "ದೈನಂದಿನ ಚೆಕ್-ಇನ್", familyTab: "ಕುಟುಂಬ", medicine: "ಔಷಧಿ", food: "ಆಹಾರ ಮತ್ತು ಸಕ್ಕರೆ", physio: "ಫಿಸಿಯೋ", feeling: "ಇಂದು ನೀವು ಹೇಗೆ ಅನುಭವಿಸುತ್ತಿದ್ದೀರಿ?", medQ: "ನೀವು ಔಷಧಿ ತೆಗೆದುಕೊಂಡಿರಾ?", sleepQ: "ನಿನ್ನೆ ರಾತ್ರಿ ನಿದ್ರೆ ಹೇಗಿತ್ತು?", painQ: "ಇಂದು ನೋವು ಇದೆಯಾ?", yes: "ಹೌದು ✅", no: "ಇಲ್ಲ ❌", good: "ಚೆನ್ನಾಗಿದೆ 😊", ok: "ಸರಿ ಇದೆ 😐", bad: "ಚೆನ್ನಾಗಿಲ್ಲ 😟", save: "ಚೆಕ್-ಇನ್ ಉಳಿಸಿ", speak: "🎤 ಮಾತನಾಡಿ", note: "ಕುಟುಂಬಕ್ಕೆ ಏನಾದರೂ ಹೇಳಬೇಕಾ? (ಬರೆಯಿರಿ ಅಥವಾ ಮಾತನಾಡಿ)", insights:"ಆರೋಗ್ಯ ಸ್ಕೋರ್", demo:"▶ ತೀರ್ಪುಗಾರರ ಡೆಮೋ", sos:"🆘 ತುರ್ತು SOS", aiNote:"AI ದೈನಂದಿನ ಆರೋಗ್ಯ ಟಿಪ್ಪಣಿ", problem:"ಸಮಸ್ಯೆ: ಪೋಷಕರು ಒಬ್ಬರೇ ಇರುತ್ತಾರೆ. ಔಷಧಿ, ಆಹಾರ, ನಿದ್ರೆ, ನೋವಿನ ಸಮಸ್ಯೆ ತಡವಾಗಿ ತಿಳಿಯುತ್ತದೆ.", solution:"ಪರಿಹಾರ: ಜೀವನ್ ಪ್ರತಿದಿನ 4 ಸುಲಭ ಪ್ರಶ್ನೆ ಕೇಳುತ್ತದೆ, ತಪ್ಪಾದರೆ ಕುಟುಂಬಕ್ಕೆ ಎಚ್ಚರಿಕೆ.", foodScan:"📸 ಫುಡ್ ಸ್ಕ್ಯಾನ್", familyAlert:"🚨 ಕುಟುಂಬ ಎಚ್ಚರಿಕೆ", how:"ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ", step1:"1. ಪೋಷಕರು ಧ್ವನಿ ಅಥವಾ ದೊಡ್ಡ ಬಟನ್‌ನಿಂದ ಉತ್ತರಿಸಲಿ", step2:"2. ಜೀವನ್ ಆರೋಗ್ಯ ಸ್ಕೋರ್, ಆಹಾರ, ಔಷಧಿ ಸಹಾಯ ಮಾಡುತ್ತದೆ", step3:"3. ಕುಟುಂಬ ಎಚ್ಚರಿಕೆ, SOS, ವೈದ್ಯರ ಸಾರಾಂಶ ನೋಡುತ್ತದೆ" },
  th: { tag: "เพื่อนคู่ชีวิตสำหรับพ่อแม่", hero: "วันละสองนาที เพื่อชีวิตที่ยืนยาวและสุขภาพดีของพ่อแม่", sub: "Jeevan เช็กอินกับพ่อแม่ด้วยเสียง ดูแลยาให้ปลอดภัย ตรวจน้ำตาลในอาหาร แนะนำกายภาพบำบัดเบา ๆ และแจ้งเตือนครอบครัวหากมีสิ่งผิดปกติ", start: "เริ่มเช็กอินวันนี้", family: "ดูแดชบอร์ดครอบครัว", checkin: "เช็กอินประจำวัน", familyTab: "ครอบครัว", medicine: "ยา", food: "อาหารและน้ำตาล", physio: "กายภาพบำบัด", feeling: "วันนี้รู้สึกอย่างไร?", medQ: "ทานยาแล้วหรือยัง?", sleepQ: "เมื่อคืนนอนหลับดีไหม?", painQ: "วันนี้มีอาการปวดไหม?", yes: "ทานแล้ว ✅", no: "ยังไม่ทาน ❌", good: "ดี 😊", ok: "พอใช้ได้ 😐", bad: "ไม่ค่อยดี 😟", save: "บันทึกเช็กอิน", speak: "🎤 พูด", note: "อยากบอกอะไรครอบครัวไหม? (พิมพ์หรือพูด)", insights:"คะแนนสุขภาพ", demo:"▶ โหมดสาธิตสำหรับกรรมการ", sos:"🆘 SOS ฉุกเฉิน", aiNote:"บันทึกสุขภาพประจำวัน AI", problem:"ปัญหา: พ่อแม่ใช้ชีวิตคนเดียว ปัญหายา อาหาร การนอน และความปวดรู้ช้าเกินไป", solution:"วิธีแก้: Jeevan ถาม 4 คำถามง่าย ๆ ทุกวัน และแจ้งเตือนครอบครัวเมื่อมีสิ่งผิดปกติ", foodScan:"📸 สแกนอาหาร", familyAlert:"🚨 แจ้งเตือนครอบครัว", how:"ทำงานอย่างไร", step1:"1. พ่อแม่ตอบด้วยเสียงหรือปุ่มใหญ่", step2:"2. Jeevan สร้างคะแนนสุขภาพและช่วยเรื่องอาหาร/ยา", step3:"3. ครอบครัวเห็นการแจ้งเตือน SOS และสรุปสำหรับแพทย์" },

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
  // 1) Secure server route — key stays on server as OPENROUTER_API_KEY (Vercel env, no NEXT_PUBLIC_ needed).
  try {
    const r = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });
    if (r.ok) {
      const j = await r.json();
      if (j?.text) return j.text;
    }
  } catch {}
  // 2) Optional Gemini fallback, then rule-based fallback in callers.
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


function scoreOf(h?: CheckIn, physioDone=0, foodRisk="") {
  if(!h) return {total:0,parts:[] as [string,number,number][]};
  const parts:[string,number,number][]=[
    ["Medicine", h.medicine==="Yes"?25:0,25],
    ["Sleep", h.sleep==="Good"?20:h.sleep==="Okay"?12:4,20],
    ["Pain", h.pain==="None"?20:h.pain==="Mild"?12:2,20],
    ["Mood", h.feeling==="Good"?15:h.feeling==="Okay"?10:4,15],
    ["Movement / physio", Math.round(physioDone/3*10),10],
    ["Food / sugar", foodRisk==="Low"?10:foodRisk==="Medium"?6:foodRisk==="High"?2:7,10],
  ];
  return {total:parts.reduce((a,p)=>a+p[1],0),parts};
}
function streak(days:Set<string>){let n=0;const d=new Date();if(!days.has(d.toISOString().slice(0,10)))d.setDate(d.getDate()-1);while(days.has(d.toISOString().slice(0,10))){n++;d.setDate(d.getDate()-1);}return n;}
const MEALS=[{name:"White rice + sambar",base:55},{name:"Idli + chutney",base:45},{name:"Ragi mudde + dal",base:25},{name:"Gulab jamun (2 pc)",base:80},{name:"Banana",base:40},{name:"Dal + vegetables + curd",base:20},{name:"Pad Thai",base:60},{name:"Mango sticky rice",base:85}];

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
  const [demoHistory,setDemoHistory]=useState(false);
  const [aiNote,setAiNote]=useState(""); const [sos,setSos]=useState(false); const [copied,setCopied]=useState("");
  const [meal,setMeal]=useState(MEALS[0].name); const [portion,setPortion]=useState("Normal"); const [walk,setWalk]=useState("Yes");
  const [foodRiskToday,setFoodRiskToday]=useState(""); const [demoStep,setDemoStep]=useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    try {
      setHistory(JSON.parse(localStorage.getItem("jeevan-checkins") || "[]"));
      setReminders(JSON.parse(localStorage.getItem("jeevan-reminders") || "[]"));
      setFoodRiskToday(localStorage.getItem("jeevan-foodrisk-"+today())||""); setDone(JSON.parse(localStorage.getItem("jeevan-physio-" + today()) || "[false,false,false]"));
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
    if (hit) { setFoodRiskToday(hit.risk); localStorage.setItem("jeevan-foodrisk-"+today(),hit.risk); setFoodResult(`${hit.risk} sugar risk — ${food}. ${hit.why} Healthier swap: ${hit.swap}`); return; }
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
    if(next.every(Boolean)){try{const days=JSON.parse(localStorage.getItem("jeevan-physio-days")||"[]");if(!days.includes(today()))localStorage.setItem("jeevan-physio-days",JSON.stringify([...days,today()]));}catch{}}
  }

  const physioCount=done.filter(Boolean).length;
  const score=scoreOf(todays,physioCount,foodRiskToday);
  const trend=[...history].sort((a,b)=>a.date.localeCompare(b.date)).slice(-7);
  const checkinStreak=streak(new Set(history.map(h=>h.date)));
  const medStreak=streak(new Set(history.filter(h=>h.medicine==="Yes").map(h=>h.date)));
  const physioStreak=(()=>{try{return streak(new Set(JSON.parse(localStorage.getItem("jeevan-physio-days")||"[]")));}catch{return 0;}})();
  function seedDemo(withToday=true){
    const rows:CheckIn[]=[];const feelings=["Good","Okay","Good","Okay","Good","Good"];const sleeps=["Good","Okay","Good","Poor","Good","Okay"];const pains=["None","Mild","None","Mild","None","None"];
    for(let i=6;i>=1;i--){const d=new Date();d.setDate(d.getDate()-i);rows.push({date:d.toISOString().slice(0,10),feeling:feelings[6-i],medicine:i===3?"No":"Yes",sleep:sleeps[6-i],pain:pains[6-i],note:"Demo history (sample data)",at:"08:10 AM"});}
    if(withToday)rows.push({date:today(),feeling:"Okay",medicine:"Yes",sleep:"Okay",pain:"Mild",note:"Demo: Amma, 68, diabetes — walked after breakfast",at:new Date().toLocaleTimeString()});
    const next=[...rows].reverse();setHistory(next);localStorage.setItem("jeevan-checkins",JSON.stringify(next));setDemoHistory(true);
  }
  function demoMode(){
    seedDemo(true);setFeeling("Okay");setMedicine("Yes");setSleep("Okay");setPain("Mild");setNote("Demo: Amma, 68, diabetes — walked after breakfast");
    const rem=[{name:"Metformin 500 (demo)",time:"08:00"},{name:"BP tablet (demo)",time:"20:00"}];setReminders(rem);localStorage.setItem("jeevan-reminders",JSON.stringify(rem));
    const d=[true,true,false];setDone(d);localStorage.setItem("jeevan-physio-"+today(),JSON.stringify(d));
    setFood("White rice");setFoodRiskToday("Medium");localStorage.setItem("jeevan-foodrisk-"+today(),"Medium");
    setMissed(false);setSaved(true);setDemoStep(1);setTab("insights");
    document.getElementById("app")?.scrollIntoView({behavior:"smooth"});
  }
  async function makeAiNote(){
    if(!todays){setAiNote("Do today's check-in first — then Jeevan writes the daily health note.");return;}
    const ai=await gemini(`Write a warm 3-sentence daily health note for an elderly parent. Feeling ${todays.feeling}, medicine ${todays.medicine}, sleep ${todays.sleep}, pain ${todays.pain}, physio ${physioCount}/3 done, longevity score ${score.total}/100. No diagnosis, encourage doctor if pain high.`);
    setAiNote(ai||`Namaste Amma/Appa. Today your Longevity Score is ${score.total}/100. ${todays.medicine==="Yes"?"Medicine taken — very good, keep the same time tomorrow.":"Medicine not taken — please take it as prescribed and tell family."} ${todays.pain==="High"?"Pain is high today — rest, and family should call the doctor if it continues.":todays.sleep==="Poor"?"Sleep was poor — light dinner, no phone in bed, and a short evening walk may help.":"Sleep and mood look steady — a 10-minute walk after meals will help sugar and strength."} This is general wellness guidance, not medical advice.`);
  }
  const mealObj=MEALS.find(m=>m.name===meal)||MEALS[0];
  const spike=Math.max(8,Math.round(mealObj.base*(portion==="Small"?0.65:portion==="Large"?1.45:1)*(walk==="Yes"?0.7:1)));
  const spikeLevel=spike>=60?"High":spike>=35?"Medium":"Low";
  const curve=[0,0.45,0.85,1,0.75,0.45,0.2].map((f,i)=>`${i*50},${110-Math.round(spike*f)}`).join(" ");
  function doctorText(){
    return `Jeevan Doctor Summary (prototype, patient-entered data)\nGenerated: ${new Date().toLocaleString()}\nLongevity Score today: ${score.total}/100\nMedicines: ${reminders.map(r=>r.name+" "+r.time).join(", ")||"none recorded"}\nCheck-ins:\n${history.slice(0,7).map(h=>`${h.date}: feeling ${h.feeling}, medicine ${h.medicine}, sleep ${h.sleep}, pain ${h.pain}${h.note?" — "+h.note:""}`).join("\n")||"none"}\nStreaks: check-in ${checkinStreak} days, medicine ${medStreak} days.\nGeneral wellness data only, not a medical record.`;
  }
  async function copyText(txt:string,label:string){try{await navigator.clipboard.writeText(txt);setCopied(label+" copied ✅");}catch{setCopied(txt);}}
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
          <span className="badge">🌿 Longevity Track · {t.tag}</span>
          <h1>Jeevan</h1>
          <div className="problem"><b>{t.problem}</b></div>
          <p className="solution">{t.solution}</p>
          <div className="cta bigcta">
            <button className="btn orange" onClick={demoMode}>{t.demo}</button>
            <button className="btn" onClick={() => go("food")}>{t.foodScan}</button>
            <button className="btn sosbtn" onClick={() => {setSos(true);go("family");}}>{t.familyAlert}</button>
          </div>
          <h2 className="howtitle">{t.how}</h2>
          <div className="steps">
            <div className="step">{t.step1}</div>
            <div className="step">{t.step2}</div>
            <div className="step">{t.step3}</div>
          </div>
          <div className="scorehero"><div className="scorecircle">{todays?score.total:"—"}<small>/100</small></div><div style={{textAlign:"left"}}><b>Longevity Score</b><br/><span className="muted">{todays?"Today: medicine, sleep, pain, mood, movement & food.":"Tap Demo Mode to see score, 7-day trend and AI health note."}</span><br/><button className="btn ghost" style={{padding:"8px 16px",fontSize:17,marginTop:8}} onClick={()=>go("insights")}>See Health Score →</button></div></div>
          <p className="muted">Movement · Nutrition · Sleep · AI companion — 4 languages: English · हिंदी · ಕನ್ನಡ · ไทย</p>
        </section>

        <div id="app" className="tabs">
          {([["checkin", "🙏 "+t.checkin], ["family", "👨‍👩‍👧 "+t.familyTab], ["medicine", "💊 "+t.medicine], ["food", "🍚 "+t.food], ["physio", "🧘 "+t.physio], ["insights", "📈 "+t.insights]] as [Tab, string][]).map(([k, label]) => (
            <button key={k} className={"tab" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>{label}</button>
          ))}
        </div>

        {alertMsg && <div className="alert">🚨 Family Alert: {missed ? "Today's check-in was missed. Please call Amma/Appa now." : todays?.medicine === "No" ? "Medicine was NOT taken today. Please remind them." : "High pain reported today. Please check on them."}</div>}

        {demoStep>0 && <div className="note" style={{fontSize:21}}><b>▶ Judge Demo Mode (sample data):</b> Amma, 68, diabetes. Step {demoStep}/4 — {demoStep===1?"Longevity Score + AI note below.":demoStep===2?"Family dashboard + SOS + doctor summary.":demoStep===3?"Glucose Spike Predictor in Food & Sugar.":"Physio + streaks. Demo complete — real check-in works the same way."} <button className="btn" style={{padding:"8px 16px",fontSize:17}} onClick={()=>{const n=demoStep+1;setDemoStep(n>4?0:n);setTab(n===2?"family":n===3?"food":n===4?"physio":"insights");}}>Next step →</button></div>}
        {tab === "insights" && (
          <section className="card"><h2>📈 {t.insights} — Longevity Score</h2><div className="stepstrip">1 Score → 2 AI note → 3 Trend + streaks</div>
            <p className="muted">Honest prototype score from parent-entered check-ins. Not a medical diagnosis.{demoHistory?" Showing clearly-labeled demo history.":""}</p>
            {todays ? <><div className="scorehero"><div className="scorecircle">{score.total}<small>/100</small></div><div style={{flex:1,minWidth:220}}>{score.parts.map(([label,v,max])=><div key={label} className="barrow"><span>{label}</span><div className="bar"><i style={{width:(v/max*100)+"%"}}/></div><b>{v}/{max}</b></div>)}</div></div></>
            : <div className="note">No check-in today yet. Do check-in, tap Demo Mode, or load demo history.</div>}
            <div className="cta" style={{justifyContent:"flex-start"}}><button className="btn orange" onClick={()=>seedDemo(true)}>Load demo 7-day history (sample)</button><button className="btn" onClick={makeAiNote}>✨ {t.aiNote}</button></div>
            {aiNote && <div className="ok" style={{fontWeight:600}}><b>{t.aiNote}:</b><br/>{aiNote}</div>}
            <h3>7-day trend</h3>
            {trend.length===0?<p className="muted">No history yet.</p>:<div className="trend">{trend.map(h=>{const sc=scoreOf(h,h.date===today()?physioCount:2,h.date===today()?foodRiskToday:"Medium").total;return <div key={h.date} className="trendcol"><b>{sc}</b><div className="trendbar" style={{height:Math.max(12,sc)}}/><small>{h.date.slice(5)}</small></div>;})}</div>}
            <h3>🔥 Streaks & habits</h3>
            <div className="stats"><div className="stat"><b>{checkinStreak} days</b>check-in streak</div><div className="stat"><b>{medStreak} days</b>medicine streak</div><div className="stat"><b>{physioStreak} days</b>physio streak</div><div className="stat"><b>{physioCount}/3</b>physio today</div></div>
            <div className="dots">{Array.from({length:14}).map((_,i)=>{const d=new Date();d.setDate(d.getDate()-(13-i));const ds=d.toISOString().slice(0,10);const has=history.some(h=>h.date===ds);return <span key={ds} title={ds} className={"dot"+(has?" on":"")}/>;})}</div>
            <p className="muted">Calendar dots = check-in days, last 14 days.</p>
          </section>
        )}
        {tab === "checkin" && (
          <section className="card"><h2>🙏 {t.checkin}</h2><div className="stepstrip">1 Feeling → 2 Medicine → 3 Sleep → 4 Pain → Save</div><p className="muted">Big buttons. No typing needed. Takes 2 minutes.</p>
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
          <section className="card"><h2>👨‍👩‍👧 Family Dashboard</h2><div className="stepstrip">1 See today → 2 Alert / SOS → 3 Doctor summary</div><p className="muted">Live status for today, in this browser. In production this syncs to the family phone.</p>
            {todays && !missed ? <div className="ok">✅ Checked in today at {todays.at} — Feeling: {todays.feeling} · Medicine: {todays.medicine} · Sleep: {todays.sleep} · Pain: {todays.pain}{todays.note ? ` · “${todays.note}”` : ""}</div>
              : <div className="note"><b>No check-in yet today.</b> If the evening check-in is missed, Jeevan alerts the family automatically.</div>}
            <div className="cta" style={{ justifyContent: "flex-start" }}>
              <button className="btn orange" onClick={() => setMissed(true)}>▶ Demo: Simulate missed check-in</button>
              {missed && <button className="btn ghost" onClick={() => setMissed(false)}>Clear demo alert</button>}
            </div>
            <button className="btn sosbtn bigsos" onClick={()=>setSos(true)}>{t.sos}</button>
            {sos && <div className="alert">🆘 SOS sent to family (demo alert card).<br/><a href="tel:+919999999999" style={{textDecoration:"underline"}}>📞 Call family now</a> · <button className="btn ghost" style={{padding:"6px 14px",fontSize:17}} onClick={()=>copyText("SOS from Jeevan: Amma/Appa needs help. Please call now. Location: please share live location from phone maps.","SOS message")}>Copy location-share message</button></div>}
            <h3>🩺 Doctor Summary</h3><p className="muted">One-click summary for doctor visit — check-ins, medicines, pain/sleep trend.</p>
            <div className="cta" style={{justifyContent:"flex-start"}}><button className="btn" onClick={()=>copyText(doctorText(),"Doctor summary")}>📋 Copy doctor summary</button><button className="btn ghost" onClick={()=>window.print()}>🖨 Print summary</button></div>
            {copied && <div className="note">{copied}</div>}
            <pre className="printarea">{doctorText()}</pre>
            <h3>History</h3>
            {history.length === 0 ? <p className="muted">No check-ins yet. Do the first check-in in the Daily Check-in tab.</p> :
              <ul className="list">{history.map((h, i) => <li key={i}><b>{h.date}</b> {h.at} — {h.feeling}, medicine {h.medicine}, sleep {h.sleep}, pain {h.pain}{h.note ? ` — “${h.note}”` : ""}</li>)}</ul>}
            <h3>Medicine reminders</h3>
            {reminders.length === 0 ? <p className="muted">No reminders yet. Add one in the Medicine tab.</p> :
              <ul className="list">{reminders.map((r, i) => <li key={i}>💊 <b>{r.name}</b> at {r.time}</li>)}</ul>}
          </section>
        )}

        {tab === "medicine" && (
          <section className="card"><h2>💊 Medicine Scan & Safety</h2><div className="stepstrip">1 Photo → 2 Name + time → 3 Safety note + reminder</div><p className="muted">Upload a photo of the medicine strip, enter its name, get a simple safety note and a daily reminder.</p>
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
          <section className="card"><h2>🍚 Food & Sugar Check</h2><div className="stepstrip">1 Photo scan → 2 Calories + protein → 3 Sugar risk + swap</div><p className="muted">Upload a food photo, or type a food name.</p><FoodScan lang={lang} /><h3>Or type food name</h3>
            <input className="biginput" value={food} onChange={(e) => setFood(e.target.value)} placeholder="e.g. gulab jamun, white rice, ragi, dal…" onKeyDown={(e) => e.key === "Enter" && checkFood()} />
            <div className="cta" style={{ justifyContent: "flex-start" }}><button className="btn" onClick={checkFood}>Check sugar risk</button></div>
            <div className="choices">{["Gulab jamun", "White rice", "Ragi", "Dal", "Banana", "Mysore pak"].map((f) => <button key={f} className="choice" onClick={() => setFood(f)}>{f}</button>)}</div>
            <h3>📉 Glucose Spike Predictor</h3><p className="muted">Educational estimate only — not a medical device, not CGM. Inspired by OpenGlucose: what happens before the spike?</p>
            <div className="grid"><div><div className="q">Meal</div><select className="biginput" value={meal} onChange={e=>setMeal(e.target.value)}>{MEALS.map(m=><option key={m.name}>{m.name}</option>)}</select></div>
            <div><div className="q">Portion</div><div className="choices">{["Small","Normal","Large"].map(x=><Choice key={x} value={x} current={portion} set={setPortion} label={x}/>)}</div></div>
            <div><div className="q">10-min walk after meal?</div><div className="choices"><Choice value="Yes" current={walk} set={setWalk} label="Yes 🚶"/><Choice value="No" current={walk} set={setWalk} label="No"/></div></div></div>
            <div className="note"><b className={spikeLevel==="High"?"risk-high":spikeLevel==="Low"?"risk-low":"risk-med"}>{spikeLevel} estimated spike (+{spike} mg/dL educational estimate)</b>
            <svg viewBox="0 0 300 120" className="chart" role="img" aria-label="Estimated glucose curve"><polyline points={curve} fill="none" stroke="#0b5d43" strokeWidth="5" strokeLinejoin="round"/><line x1="0" y1="110" x2="300" y2="110" stroke="#d9c9a8" strokeWidth="2"/></svg>
            <p>{walk==="Yes"?"Walking after the meal flattens the curve — great habit for parents.":"Tip: a 10-minute walk after eating can flatten this spike. Try toggling Yes and see the curve drop."} Smaller portion + dal/vegetables first also helps.</p></div>
            {foodResult && <div className="note" style={{ fontSize: 22 }}><b className={foodResult.startsWith("High") ? "risk-high" : foodResult.startsWith("Low") ? "risk-low" : "risk-med"}>{foodResult.split("—")[0]}</b>{foodResult.includes("—") ? "—" + foodResult.split("—").slice(1).join("—") : ""}</div>}
          </section>
        )}

        {tab === "physio" && (
          <section className="card"><h2>🧘 Gentle Physio for Parents</h2><div className="stepstrip">1 Start timer → 2 Move slowly → 3 Tick Done</div><p className="muted">Three safe daily exercises. Stop if there is sharp pain. Hold support for balance.</p>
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
