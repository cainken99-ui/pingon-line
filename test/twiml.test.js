import assert from "node:assert/strict";
import test from "node:test";
import { loadConfig } from "../src/config.js";
import { buildVoiceTwiml, buildFallbackTwiml } from "../src/twiml.js";

test("voice TwiML connects to ConversationRelay over wss", () => {
  const config = loadConfig({ PUBLIC_BASE_URL: "https://pingon.example.com" });
  const twiml = buildVoiceTwiml(config, "pingon.example.com");
  assert.match(twiml, /<ConversationRelay/);
  assert.match(twiml, /url="wss:\/\/pingon\.example\.com\/ws\/voice"/);
  assert.match(twiml, /language="zh-HK"/);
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
