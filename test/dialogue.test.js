import assert from "node:assert/strict";
import test from "node:test";
import { createSession, greeting, handleUtterance, handleDtmf } from "../src/dialogue.js";
import { classifyUtterance } from "../src/triage.js";

test("greeting offers safe, callback, weather and 999", () => {
  const text = greeting(createSession());
  assert.match(text, /平安線/);
  assert.match(text, /九九九/);
  assert.match(text, /回電/);
});

test("safe confirmation closes as P3", () => {
  const s = createSession();
  const r = handleUtterance(s, "我好安全，唔使擔心");
  assert.equal(r.endCall, true);
  assert.equal(r.triage.level, "P3");
  assert.equal(r.triage.safeConfirmed, true);
});

test("negated safe is urgent, never safe", () => {
  assert.equal(classifyUtterance("我唔安全").intent, "urgent");
  const s = createSession();
  const r = handleUtterance(s, "我唔安全");
  assert.equal(r.triage.level, "P1");
  assert.equal(r.triage.safeConfirmed, false);
});

test("callback request collects reason and triages P2", () => {
  const s = createSession();
  const first = handleUtterance(s, "我想你哋回電畀我");
  assert.equal(first.endCall, false);
  const second = handleUtterance(s, "想搵社工幫手申請送飯");
  assert.equal(second.endCall, true);
  assert.equal(second.triage.level, "P2");
  assert.equal(second.triage.callbackRequested, true);
});

test("urgent wording triages P1 with priority callback", () => {
  const s = createSession();
  const r = handleUtterance(s, "我跌親，起唔到身，好痛");
  assert.equal(r.triage.level, "P1");
  assert.match(r.text, /優先回電/);
  assert.match(r.text, /九九九/);
});

test("emergency wording directs to 999 and triages P0", () => {
  const s = createSession();
  const r = handleUtterance(s, "救命，我胸口好痛，唔唞到氣");
  assert.equal(r.endCall, true);
  assert.equal(r.triage.level, "P0");
  assert.match(r.text, /九九九/);
});

test("weather request gives guidance then asks about safety", () => {
  const s = createSession();
  const r = handleUtterance(s, "今日天氣點呀？係咪打風？");
  assert.equal(r.endCall, false);
  assert.match(r.text, /天氣提示/);
  const done = handleUtterance(s, "我冇事，好安全");
  assert.equal(done.triage.level, "P3");
  assert.ok(done.triage.flags.includes("weather"));
});

test("unclear input reprompts, second unclear escalates to human callback P2", () => {
  const s = createSession();
  const first = handleUtterance(s, "嗯……嗰個……");
  assert.equal(first.endCall, false);
  assert.match(first.text, /聽得唔係好清楚/);
  const second = handleUtterance(s, "吓？");
  assert.equal(second.endCall, true);
  assert.equal(second.triage.level, "P2");
  assert.ok(second.triage.flags.includes("repeated-unclear"));
});

test("DTMF 1 reports safe, 2 callback, 3 weather, 9 emergency", () => {
  assert.equal(handleDtmf(createSession(), "1").triage.level, "P3");
  const cb = handleDtmf(createSession(), "2");
  assert.equal(cb.endCall, false);
  assert.ok(cb.triage.flags.includes("callback"));
  assert.match(handleDtmf(createSession(), "3").text, /天氣提示/);
  assert.equal(handleDtmf(createSession(), "9").triage.level, "P0");
});

test("no medical or legal advice is offered", () => {
  const s = createSession();
  const r = handleUtterance(s, "我應該食咩藥？");
  assert.doesNotMatch(r.text, /食.*(藥|mg)|劑量|律師|法律意見/);
});
