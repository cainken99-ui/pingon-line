// Environment-based configuration. No secrets are hardcoded;
// copy .env.example to .env locally or set variables in your host.

export function loadConfig(env = process.env) {
  const port = Number(env.PORT ?? 8080);
  return {
    port: Number.isFinite(port) ? port : 8080,
    // Public base URL of this server, e.g. https://pingon.example.com
    // Used to build the wss:// URL handed to ConversationRelay and to
    // validate Twilio webhook signatures against the exact public URL.
    publicBaseUrl: (env.PUBLIC_BASE_URL ?? "").replace(/\/$/, ""),
    twilioAuthToken: env.TWILIO_AUTH_TOKEN ?? "",
    // Cantonese needs split STT/TTS settings (verified 2026-12-12 against
    // Twilio + Deepgram docs): Deepgram Nova-3 transcribes Cantonese as
    // zh-HK, while Google TTS speaks Cantonese as yue-HK
    // (yue-HK-Standard-A/B/C/D). A single language=zh-HK with no provider
    // would fall back to Twilio defaults (ElevenLabs TTS, English voice).
    // Still confirm on the first real call after account upgrade.
    language: env.CONVERSATION_LANGUAGE ?? "zh-HK",
    transcriptionLanguage: env.TRANSCRIPTION_LANGUAGE ?? "zh-HK",
    ttsLanguage: env.TTS_LANGUAGE ?? "yue-HK",
    voice: env.CONVERSATION_VOICE ?? "yue-HK-Standard-A",
    ttsProvider: env.TTS_PROVIDER ?? "Google",
    transcriptionProvider: env.TRANSCRIPTION_PROVIDER ?? "Deepgram",
    speechModel: env.SPEECH_MODEL ?? "nova-3-general",
    weatherText: env.WEATHER_ALERT_TEXT ?? "",
    // Optional: POST triage case JSON to a family/social-worker system.
    caseWebhookUrl: env.CASE_WEBHOOK_URL ?? "",
    caseWebhookToken: env.CASE_WEBHOOK_TOKEN ?? "",
    // Optional: enables GET /cases with Authorization: Bearer <token>.
    adminToken: env.ADMIN_TOKEN ?? "",
  };
}

export function websocketUrl(config, host) {
  if (config.publicBaseUrl) {
    return `${config.publicBaseUrl.replace(/^http/, "ws")}/ws/voice`;
  }
  return `wss://${host}/ws/voice`;
}
