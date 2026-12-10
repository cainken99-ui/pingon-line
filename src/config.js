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
    // ConversationRelay voice/language. Verify Cantonese (yue/zh-HK)
    // ASR+TTS provider support during Twilio onboarding and adjust here.
    language: env.CONVERSATION_LANGUAGE ?? "zh-HK",
    voice: env.CONVERSATION_VOICE ?? "",
    ttsProvider: env.TTS_PROVIDER ?? "",
    transcriptionProvider: env.TRANSCRIPTION_PROVIDER ?? "",
    speechModel: env.SPEECH_MODEL ?? "",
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
