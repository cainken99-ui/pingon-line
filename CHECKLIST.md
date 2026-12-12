# Remaining checklist — needs account holder action

Everything that can be built without accounts is done: dialogue engine,
triage, ConversationRelay server, TwiML, simulator, 14 tests, README and
Devpost submission draft. The items below need the account holder
(cainken99) because they involve account creation, payment methods,
public posting, or final submission approval.

## Twilio account
- [x] Twilio trial account created and verified (2026-12-10)
- [ ] Upgrade Twilio account — account holder deferred the decision and declined the US$25 promo (2026-12-10); trial does not include ConversationRelay or number purchase
- [x] US$25 promo: account holder decided not to apply (would require ID name/date of birth); do not resubmit
- [ ] Complete ConversationRelay onboarding: Console → Voice → ConversationRelay
- [x] Cantonese config set from official docs (2026-12-12): Deepgram Nova-3 `zh-HK` ASR + Google `yue-HK-Standard-A` TTS, `dtmfDetection` on, ASR hints; 14/14 tests pass. Still confirm on first real call after upgrade
- [ ] Buy/assign a voice-capable phone number judges can dial
- [ ] Provide `TWILIO_AUTH_TOKEN` via secure env config on the host (never in chat or git)

## Hosting
- [ ] Deploy this server to a public HTTPS host (ConversationRelay requires `wss://`)
- [ ] Set `PUBLIC_BASE_URL`, `TWILIO_AUTH_TOKEN`, optional `CASE_WEBHOOK_URL`, `ADMIN_TOKEN`
- [ ] Point number voice webhook to `POST /voice`, fallback `/voice-fallback`, status callback `/call-status`
- [ ] Make a real test call: safe (voice + DTMF 1), callback (2), weather (3), unclear ×2

## GitHub
- [x] Public repository created and source pushed: https://github.com/cainken99-ui/pingon-line (MIT)
- [ ] Push the 2026-12-12 Cantonese/DTMF config update (needs account-holder approval to publish)

## YouTube
- [x] YouTube channel already exists (@cain614)
- [ ] Record demo video using the script in `SUBMISSION-DRAFT.md` (live call in first 20 seconds, under 3 minutes)
- [ ] Upload as public and add the link to the Devpost submission

## Devpost final submission (needs approval)
- [ ] Paste text from `SUBMISSION-DRAFT.md`, add repo link, video link, judge phone number / outbound trigger
- [ ] Final approval before submitting (official deadline 2027-01-25 17:00 PT)
