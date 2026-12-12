# Devpost Submission Draft — 平安線 PingOn Line

Entrant: cainken99 · Track 1 — The Voice AI Agent

## Project name
平安線 PingOn Line

## Tagline
A Cantonese phone line that checks on older adults during severe weather — no smartphone needed.

## Inspiration
Hong Kong has hundreds of thousands of older adults living alone. During typhoons, black rainstorms and cold snaps, family members and social workers phone round to check everyone is safe — but calls go unanswered, lines are busy, and there is no record of who confirmed safety, who asked for help, and who could not be understood. App-based solutions miss exactly the people most at risk, because many older adults do not use smartphones. PingOn Line uses the one interface they already trust: a phone call, in Cantonese.

## What it does
PingOn Line is a Cantonese-first voice agent on Twilio ConversationRelay. An older adult calls (or is called) and can, by voice or single key press:
- hear severe-weather guidance in plain Cantonese;
- confirm "我好安全" (I am safe) — press 1;
- request a callback from family or a social worker and say why — press 2;
- hear the weather guidance again — press 3.

Every call is triaged P0–P3. Emergencies are directed to 999 immediately and flagged P0 for the emergency contact. Urgent wording (a fall, feeling unwell, "我唔安全") becomes a P1 priority callback. Routine callbacks and callers the agent cannot understand twice become P2 human follow-ups. Safe check-ins are logged as P3. Family members and social workers receive a structured case summary with the full transcript, instead of a pile of missed calls.

## How we built it
- Twilio ConversationRelay for real-time Cantonese speech over WebSocket (`setup`, `prompt`, `dtmf`, `interrupt` events), with split Cantonese settings: Deepgram Nova-3 transcribes `zh-HK`, Google TTS speaks `yue-HK` (`yue-HK-Standard-A`), ASR hints for the key phrases, and `dtmfDetection` explicitly enabled so the keypad fallback actually receives presses.
- A deterministic Cantonese dialogue engine in Node.js — deliberately not a free-form LLM. For a vulnerable caller, every sentence the agent can say is pre-written, auditable, and safe: it cannot hallucinate medical advice, and caller speech cannot prompt-inject it. Emergency intent always outranks everything else, and negation handling means "我唔安全" can never be logged as safe.
- Keypad (DTMF) fallback for every action, because soft or unclear voices are exactly where ASR fails.
- Triage module producing P0–P3 case JSON, delivered to a family/social-worker webhook; Twilio webhook signatures validated with the official SDK.
- 14 automated tests plus a local simulator that runs scripted Cantonese conversations through the exact production dialogue engine.

## Challenges
- Cantonese safety wording: distinguishing safe / not-safe / urgent / emergency in colloquial Cantonese, including negation.
- Designing for failure: unclear speech escalates to a human callback rather than ending the call.
- Keeping the agent inside strict boundaries — 999 for emergencies, no medical or legal advice — while still sounding warm and unhurried.

## Accomplishments
A complete, tested voice agent that works end-to-end locally (TwiML → ConversationRelay WebSocket → dialogue → triage) and only needs a Twilio number and public HTTPS host to take real calls.

## What's next
Live Hong Kong Observatory weather feed, outbound scheduled check-in calls, family dashboard, and Mandarin/English language switching.

## Built with
Twilio ConversationRelay, Twilio Voice (TwiML), Node.js, WebSocket (`ws`), Twilio Node SDK.

---

## Demo video script (< 3 minutes, live call first)

- **0:00–0:20 — Live call immediately.** Dial the PingOn number on camera. Agent greets in Cantonese. Caller says 「今日天氣點呀？」 Agent gives weather guidance, asks about safety. Caller: 「我好安全。」 Agent confirms and closes. On-screen caption: "P3 safe check-in logged."
- **0:20–0:50 — Callback + triage.** Second call: 「我想你哋回電畀我」 → agent asks why → 「想搵社工幫手申請送飯」. Cut to the case summary: P2, transcript, follow-up action for the social worker.
- **0:50–1:20 — Urgent and unclear.** Third call: 「我跌親，起唔到身」 → P1 priority callback + 999 reminder. Then a mumbled call: agent reprompts once, then escalates to human callback (P2) instead of hanging up.
- **1:20–1:45 — Keypad fallback.** Press 3 (weather), then 1 (safe). Caption: "Works even when speech recognition can't hear you."
- **1:45–2:30 — How it works.** Architecture diagram, ConversationRelay WebSocket events, deterministic safety-first dialogue, P0–P3 triage, tests/simulator running.
- **2:30–2:50 — Close.** "No smartphone. No app. Just a phone call in Cantonese — and nobody gets missed." Show the judge testing number.

## Judge testing instructions
1. Dial the PingOn Line number shown in the submission (or trigger the hosted outbound-call link).
2. Say 「我好安全」, or press **1** — you should hear a safe confirmation.
3. Call again and say 「要回電」, or press **2**, then give a reason.
4. Press **3** for weather guidance.
5. Optional: mumble twice to see the human-callback escalation.
6. Source code, tests (`npm test`) and simulator (`npm run simulate`) are in the public repository.
