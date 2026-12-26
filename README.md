# Jeevan — Life Companion for Parents

Daily voice check-in, medicine safety, food & sugar check, gentle physio and
family alerts for parents. Built for the **Longevity track** at
ETHChiangmai & Longevity Hackathon 2026.

Works fully in the browser (localStorage). No backend, no API key needed.
Gemini is optional: copy `.env.example` to `.env.local` and add
`NEXT_PUBLIC_GEMINI_API_KEY` for AI medicine/food notes; without it, smart
fallback text is used.

## Run it (Windows PowerShell)

1. Unzip `jeevan.zip` (right-click → Extract All).
2. Open PowerShell in the extracted folder, then:

```powershell
cd jeevan
npm install
npm run dev
```

3. Open http://localhost:3000 in Chrome.
4. To stop: press `Ctrl + C` in PowerShell.

## Demo flow for judges (60 seconds)

1. Hero: "Two minutes a day. A longer, healthier life for Amma and Appa."
2. Daily Check-in: tap feeling / medicine / sleep / pain, speak a note, Save.
3. Family tab: today's status is live. Tap "Simulate missed check-in" → red family alert.
4. Medicine tab: upload a strip photo, enter name + time → safety note + reminder.
5. Food tab: try "gulab jamun" (High) vs "ragi" (Low) → sugar risk + healthier swap.
6. Physio tab: start a timer, tick Done.
7. Switch language: English / हिंदी / ಕನ್ನಡ / ไทย (top right).

## Features

- Parent check-in: big buttons, Web Speech voice input + text fallback, saved by date
- Family dashboard: today's status, history, red alert (missed / no medicine / high pain)
- Medicine scan: photo upload + preview, safety note, reminder list
- Food/sugar check: rule-based Indian food ratings + healthier swaps
- Physio: 3 exercises with timers and done checkboxes
- Language toggle: English / Hindi / Kannada / Thai (ไทย)

## V2 — Judge upgrade
- Longevity Risk Score 0-100 with breakdown + 7-day trend (demo history clearly labeled)
- AI Daily Health Note (Gemini if key set, rule-based fallback)
- Glucose Spike Predictor — educational estimate, not CGM/medical device
- Emergency SOS, Doctor Summary (copy/print), streaks & habit calendar
- Demo Mode for judges: one tap loads Amma, 68, diabetes sample day

## AI provider (OpenRouter / Gemini)
AI Daily Health Note, medicine safety note and food fallback try, in order:
1. **OpenRouter** — set in Vercel env: `OPENROUTER_API_KEY` (your key — server-only, no `NEXT_PUBLIC_` prefix needed) and optionally `OPENROUTER_MODEL=prime-intellect/intellect-4:free`. The browser calls the secure server route `/api/ai`; the key is never exposed to the client (Prime Intellect: INTELLECT-4 free). Server route calls `https://openrouter.ai/api/v1/chat/completions`.
2. **Gemini** — `NEXT_PUBLIC_GEMINI_API_KEY` if set.
3. Rule-based fallback — always works, no key required. Never commit a real key to GitHub.
After adding env vars in Vercel, redeploy.
