#!/usr/bin/env node
// Local simulator: runs scripted Cantonese conversations through the
// exact dialogue engine used on live ConversationRelay calls, then
// prints the transcript and the triage summary for family/social workers.
//
// Usage:
//   npm run simulate            # all scenarios
//   node src/simulator.js safe  # one scenario: safe|weather|callback|urgent|emergency|unclear|dtmf

import { createSession, greeting, handleUtterance, handleDtmf } from "./dialogue.js";

const SCENARIOS = {
  safe: [{ say: "我好安全，唔使擔心" }],
  weather: [{ say: "今日天氣點呀？係咪打風？" }, { say: "我冇事，好安全" }],
  callback: [{ say: "我想你哋回電畀我" }, { say: "我想搵社工幫手申請送飯" }],
  urgent: [{ say: "我跌親，起唔到身，好痛" }, { say: "要人嚟扶我" }],
  emergency: [{ say: "救命，我胸口好痛，唔唞到氣" }],
  unclear: [{ say: "嗯……嗰個……" }, { say: "吓？聽唔明" }],
  dtmf: [{ dtmf: "3" }, { dtmf: "1" }],
};

function runScenario(name, steps) {
  const session = createSession({ caseId: `SIM-${name.toUpperCase()}` });
  console.log(`\n===== 情景：${name} =====`);
  console.log(`平安線：${greeting(session)}`);
  let result = null;
  for (const step of steps) {
    if (step.dtmf) {
      console.log(`來電者：[撳咗 ${step.dtmf} 字]`);
      result = handleDtmf(session, step.dtmf);
    } else {
      console.log(`來電者：${step.say}`);
      result = handleUtterance(session, step.say);
    }
    console.log(`平安線：${result.text}`);
    if (result.endCall) break;
  }
  const triage = result?.triage;
  if (triage) {
    console.log(`--- 分級摘要 ---`);
    console.log(`級別：${triage.level}｜標記：${triage.flags.join(", ") || "無"}`);
    console.log(`跟進：${triage.actionZh}`);
  }
  return triage;
}

const requested = process.argv[2];
const names = requested ? [requested] : Object.keys(SCENARIOS);
for (const name of names) {
  if (!SCENARIOS[name]) {
    console.error(`Unknown scenario "${name}". Choose: ${Object.keys(SCENARIOS).join("|")}`);
    process.exit(1);
  }
  runScenario(name, SCENARIOS[name]);
}
