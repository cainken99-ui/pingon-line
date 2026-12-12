import twilio from "twilio";
import { websocketUrl } from "./config.js";
import { greeting, createSession } from "./dialogue.js";

/** TwiML that connects the call to ConversationRelay. */
export function buildVoiceTwiml(config, host) {
  const response = new twilio.twiml.VoiceResponse();
  const connect = response.connect();
  const attrs = {
    url: websocketUrl(config, host),
    welcomeGreeting: greeting(createSession()),
    // Split languages: Deepgram hears Cantonese as zh-HK, Google speaks
    // it as yue-HK. dtmfDetection defaults to false in ConversationRelay,
    // so it must be enabled explicitly or keypad presses never arrive.
    transcriptionLanguage: config.transcriptionLanguage,
    ttsLanguage: config.ttsLanguage,
    dtmfDetection: true,
    interruptByDtmf: true,
    // Older callers pause mid-sentence; give them time before finalising.
    speechTimeout: 1500,
    // Keep transcripts faithful for triage (no asterisk censoring).
    profanityFilter: false,
    applicationReconnect: true,
    hints: "我好安全,要回電,天氣提示,救命,唔安全,跌親,搵社工,平安線",
  };
  if (config.voice) attrs.voice = config.voice;
  if (config.ttsProvider) attrs.ttsProvider = config.ttsProvider;
  if (config.transcriptionProvider) {
    attrs.transcriptionProvider = config.transcriptionProvider;
  }
  if (config.speechModel) attrs.speechModel = config.speechModel;
  connect.conversationRelay(attrs);
  return response.toString();
}

/** Graceful fallback if the main webhook / WebSocket is unavailable. */
export function buildFallbackTwiml() {
  const response = new twilio.twiml.VoiceResponse();
  response.say(
    { language: "yue-HK" },
    "唔好意思，平安線暫時未能接通。如果你有即時危險，請即刻打九九九。" +
      "我哋會盡快安排回電，請保持電話暢通。",
  );
  response.hangup();
  return response.toString();
}
