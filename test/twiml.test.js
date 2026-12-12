import assert from "node:assert/strict";
import test from "node:test";
import { loadConfig } from "../src/config.js";
import { buildVoiceTwiml, buildFallbackTwiml } from "../src/twiml.js";

test("voice TwiML connects to ConversationRelay over wss", () => {
  const config = loadConfig({ PUBLIC_BASE_URL: "https://pingon.example.com" });
  const twiml = buildVoiceTwiml(config, "pingon.example.com");
  assert.match(twiml, /<ConversationRelay/);
  assert.match(twiml, /url="wss:\/\/pingon\.example\.com\/ws\/voice"/);
  assert.match(twiml, /transcriptionLanguage="zh-HK"/);
  assert.match(twiml, /ttsLanguage="yue-HK"/);
  assert.match(twiml, /transcriptionProvider="Deepgram"/);
  assert.match(twiml, /speechModel="nova-3-general"/);
  assert.match(twiml, /ttsProvider="Google"/);
  assert.match(twiml, /voice="yue-HK-Standard-A"/);
  // ConversationRelay defaults dtmfDetection to false; keypad fallback
  // only works if we turn it on explicitly.
  assert.match(twiml, /dtmfDetection="true"/);
  assert.match(twiml, /平安線/);
});

test("fallback TwiML directs emergencies to 999", () => {
  const twiml = buildFallbackTwiml();
  assert.match(twiml, /九九九/);
  assert.match(twiml, /<Hangup\/>/);
});

test("config has no hardcoded secrets by default", () => {
  const config = loadConfig({});
  assert.equal(config.twilioAuthToken, "");
  assert.equal(config.caseWebhookToken, "");
  assert.equal(config.adminToken, "");
});

test("env overrides can retune Cantonese providers without code changes", () => {
  const config = loadConfig({
    PUBLIC_BASE_URL: "https://pingon.example.com",
    CONVERSATION_VOICE: "yue-HK-Standard-C",
    SPEECH_MODEL: "nova-3",
  });
  const twiml = buildVoiceTwiml(config, "pingon.example.com");
  assert.match(twiml, /voice="yue-HK-Standard-C"/);
  assert.match(twiml, /speechModel="nova-3"/);
});
