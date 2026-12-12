# 平安線 PingOn Line

A Cantonese-first phone check-in line for older adults in Hong Kong, built for the Twilio Voice AI Hackathon (Track 1 — The Voice AI Agent).

Many older adults do not use smartphones or apps. PingOn Line meets them on the device they already trust — a plain phone call. In Cantonese, the agent:

1. Greets the caller and explains the options slowly and clearly.
2. Gives severe-weather guidance (typhoon, rainstorm, flooding, heat/cold).
3. Lets the caller confirm they are safe, by voice or by pressing **1**.
4. Lets the caller request a callback from family or a social worker, by voice or by pressing **2**, and notes the reason.
5. Triages every call **P0–P3** and produces a summary for family/social workers.
6. Directs emergencies to **999** immediately. It never gives medical or legal advice.

Keypad fallback matters: speech recognition can fail for soft or unclear voices, so every option is also a single key press. If the agent cannot understand the caller twice, it escalates to a human callback instead of hanging up — silence is treated as a signal, not a failure.

## How it works

```
Caller ──► Twilio number ──► POST /voice (TwiML)
                              └─► <Connect><ConversationRelay wss://…/ws/voice>
Twilio ASR/TTS ◄── WebSocket ──► PingOn dialogue engine (Cantonese, deterministic)
                                      └─► triage case ──► family / social worker webhook
```

- **ConversationRelay** handles speech-to-text and text-to-speech; this server receives transcripts (`prompt`), keypad presses (`dtmf`), interruptions and setup events over WebSocket, and replies with `text` tokens.
- **Dialogue engine** (`src/dialogue.js`) is deterministic keyword/intent based — no external LLM key required, so the demo is reliable and every response is auditable for safety. Emergency wording always wins over every other intent, and "我唔安全" (I am not safe) can never be misread as a safe confirmation.
- **Triage** (`src/triage.js`): P0 emergency (directed to 999, notify emergency contact), P1 urgent callback, P2 routine callback / repeated unclear, P3 safe or information only.
- **Case delivery**: triage JSON is stored in memory, optionally POSTed to `CASE_WEBHOOK_URL` for a family/social-worker system, and viewable at `GET /cases` when `ADMIN_TOKEN` is set.
- **Webhook security**: Twilio signatures are validated with the official SDK whenever `TWILIO_AUTH_TOKEN` is configured.

## Run locally (no Twilio account needed)

```bash
npm install
npm test            # 14 automated tests
npm run simulate    # scripted Cantonese conversations + triage summaries
npm start           # server on :8080 (PORT to override)
```

Try one scenario: `node src/simulator.js emergency`

## Connect a real Twilio number

1. Copy `.env.example` to `.env` and fill in your values (never commit `.env`).
2. Deploy behind HTTPS (ConversationRelay requires `wss://`), set `PUBLIC_BASE_URL` to the public origin.
3. Complete ConversationRelay onboarding in the Twilio Console. Cantonese uses split settings (defaults in `src/config.js`, verified against Twilio/Deepgram docs 2026-12-12): Deepgram Nova-3 transcribes Cantonese as `zh-HK` (`TRANSCRIPTION_LANGUAGE`), Google TTS speaks it as `yue-HK` with voice `yue-HK-Standard-A` (`TTS_LANGUAGE`, `CONVERSATION_VOICE`). `dtmfDetection` is enabled explicitly — ConversationRelay defaults it to false, which would silently break the keypad fallback. Confirm all of this on the first real call.
4. Point the number's voice webhook to `POST {PUBLIC_BASE_URL}/voice`, fallback to `/voice-fallback`, status callback to `/call-status`.
5. Call the number and say 「我好安全」 or press 1.

## Configuration

See `.env.example`. All secrets come from environment variables; nothing is hardcoded.

## Safety boundaries

- Emergencies → 999, immediately and explicitly.
- No medical diagnosis, medication, or legal advice.
- Weather text is injected via `WEATHER_ALERT_TEXT` (demo text by default) so a live Hong Kong Observatory feed can replace it without code changes.
- Caller speech is treated as untrusted input; the deterministic engine cannot be prompt-injected into saying arbitrary things to a vulnerable caller.

## Licence

MIT — see `LICENSE`.
