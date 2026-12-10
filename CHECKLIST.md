# Remaining checklist — needs account holder action

Everything that can be built without accounts is done: dialogue engine,
triage, ConversationRelay server, TwiML, simulator, 13 tests, README and
Devpost submission draft. The items below need the account holder
(cainken99) because they involve account creation, payment methods,
public posting, or final submission approval.

## Twilio account
- [ ] Create/upgrade Twilio account (trial accounts do not include ConversationRelay)
- [ ] Request the US$25 hackathon promo code before 2027-01-22 12:00 PT (first come, first served; fulfilment pauses 2026-12-23 to 2027-01-04)
- [ ] Complete ConversationRelay onboarding: Console → Voice → ConversationRelay
- [ ] Confirm Cantonese (`zh-HK`/`yue`) ASR + TTS provider support during onboarding; set `CONVERSATION_LANGUAGE` / `CONVERSATION_VOICE` / providers in `.env` accordingly
- [ ] Buy/assign a voice-capable phone number judges can dial
- [ ] Provide `TWILIO_AUTH_TOKEN` via secure env config on the host (never in chat or git)

## Hosting
- [ ] Deploy this server to a public HTTPS host (ConversationRelay requires `wss://`)
- [ ] Set `PUBLIC_BASE_URL`, `TWILIO_AUTH_TOKEN`, optional `CASE_WEBHOOK_URL`, `ADMIN_TOKEN`
- [ ] Point number voice webhook to `POST /voice`, fallback `/voice-fallback`, status callback `/call-status`
- [ ] Make a real test call: safe (voice + DTMF 1), callback (2), weather (3), unclear ×2

## GitHub
- [ ] Create GitHub account if needed
- [ ] Create public repository and push this folder (`.gitignore` already excludes `.env` and `node_modules`)
- [ ] Confirm MIT licence is visible in the repo

## YouTube
- [ ] Create/confirm YouTube channel
- [ ] Record demo video using the script in `SUBMISSION-DRAFT.md` (live call in first 20 seconds, under 3 minutes)
- [ ] Upload as public and add the link to the Devpost submission

## Devpost final submission (needs approval)
- [ ] Paste text from `SUBMISSION-DRAFT.md`, add repo link, video link, judge phone number / outbound trigger
- [ ] Final approval before submitting (official deadline 2027-01-25 17:00 PT)
