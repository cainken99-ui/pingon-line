// Deterministic Cantonese dialogue engine for 平安線 PingOn Line.
// No external LLM key required: keyword/intent based, fully testable,
// and safe by construction (emergencies -> 999, no medical/legal advice).

import { classifyUtterance, buildTriageSummary } from "./triage.js";

export const DEFAULT_WEATHER_TEXT =
  "天氣提示（示範）：今日多雲有驟雨，稍後雨勢可能增強。請盡量留喺室內，關好窗，唔好去水浸或者斜坡附近。如果屋企入水或者有即時危險，請即刻打九九九。";

let caseCounter = 0;

export function createSession(options = {}) {
  caseCounter += 1;
  return {
    caseId: options.caseId ?? `PINGON-${String(caseCounter).padStart(4, "0")}`,
    callSid: options.callSid ?? null,
    from: options.from ?? null,
    weatherText: options.weatherText ?? DEFAULT_WEATHER_TEXT,
    stage: "awaiting-status", // awaiting-status | awaiting-callback-reason | closed
    flags: [],
    unclearCount: 0,
    transcript: [],
    createdAt: new Date().toISOString(),
    closed: false,
  };
}

export function greeting(session) {
  const text =
    "你好，呢度係平安線。我哋打嚟確認你平安。" +
    "你而家安唔安全？你可以講「我好安全」，或者講「要回電」。" +
    "撳一字報平安，撳二字要求回電，撳三字聽天氣提示。" +
    "如果有即時危險，請即刻打九九九。";
  session.transcript.push({ speaker: "agent", text });
  return text;
}

function addFlag(session, flag) {
  if (!session.flags.includes(flag)) session.flags.push(flag);
}

function reply(session, text, { endCall = false } = {}) {
  session.transcript.push({ speaker: "agent", text });
  if (endCall) {
    session.stage = "closed";
    session.closed = true;
  }
  return { text, endCall, triage: buildTriageSummary(session) };
}

const MENU =
  "唔好意思，我聽得唔係好清楚。你可以慢慢講「我好安全」或者「要回電」，" +
  "又或者撳一字報平安、撳二字要求回電、撳三字聽天氣提示。";

export function handleUtterance(session, rawText) {
  const text = String(rawText ?? "").trim();
  session.transcript.push({ speaker: "caller", text });

  if (session.closed) {
    return reply(session, "多謝你，保重身體，再見。", { endCall: true });
  }

  const { intent } = classifyUtterance(text);

  switch (intent) {
    case "emergency": {
      addFlag(session, "emergency");
      return reply(
        session,
        "聽落好緊急，請你即刻打九九九求助，唔好等。" +
          "我已經將你嘅個案列為最緊急，會即時通知你嘅緊急聯絡人。" +
          "如果可以，請保持電話暢通。",
        { endCall: true },
      );
    }
    case "urgent": {
      addFlag(session, "urgent");
      addFlag(session, "callback");
      session.stage = "awaiting-callback-reason";
      return reply(
        session,
        "明白，我已經將你列為優先回電，家人或者社工會盡快打返畀你。" +
          "如果情況變差，或者有即時危險，請即刻打九九九。" +
          "你可唔可以慢慢講多一句，你而家最需要咩幫忙？",
      );
    }
    case "callback": {
      addFlag(session, "callback");
      if (session.stage === "awaiting-callback-reason") {
        return reply(
          session,
          "好，我記低咗，會安排回電畀你。請保持電話暢通，保重身體。",
          { endCall: true },
        );
      }
      session.stage = "awaiting-callback-reason";
      return reply(
        session,
        "好，我會安排家人或者社工回電畀你。" +
          "你想我哋因為咩事回電？你可以慢慢講，或者講「冇乜特別」。",
      );
    }
    case "weather": {
      addFlag(session, "weather");
      return reply(
        session,
        `${session.weatherText} 講返先，你而家安唔安全？可以講「我好安全」，或者撳一字報平安。`,
      );
    }
    case "safe": {
      addFlag(session, "safe");
      if (session.stage === "awaiting-callback-reason") {
        return reply(
          session,
          "好，知道你安全就好。我哋仍然會按你要求安排回電，保重身體，再見。",
          { endCall: true },
        );
      }
      return reply(
        session,
        "好，聽到你安全就放心。我已經記錄你報平安。" +
          "如果之後需要幫忙，可以再打嚟平安線。保重身體，再見。",
        { endCall: true },
      );
    }
    default: {
      // awaiting-callback-reason: treat free text as the reason note.
      if (session.stage === "awaiting-callback-reason" && text.length >= 2) {
        addFlag(session, "callback-reason-noted");
        return reply(
          session,
          "好，我記低咗，會將你講嘅嘢話畀回電嘅人知。請保持電話暢通，保重身體。",
          { endCall: true },
        );
      }
      session.unclearCount += 1;
      if (session.unclearCount >= 2) {
        addFlag(session, "repeated-unclear");
        return reply(
          session,
          "唔緊要，我已經安排真人回電畀你，確認你平安。" +
            "如果有即時危險，請即刻打九九九。請保持電話暢通。",
          { endCall: true },
        );
      }
      return reply(session, MENU);
    }
  }
}

export function handleDtmf(session, digit) {
  const d = String(digit ?? "").trim();
  session.transcript.push({ speaker: "caller", text: `[撳咗 ${d} 字]` });
  switch (d) {
    case "1": {
      addFlag(session, "safe");
      return reply(
        session,
        "多謝你撳一字報平安，我已經記錄。保重身體，再見。",
        { endCall: true },
      );
    }
    case "2": {
      addFlag(session, "callback");
      session.stage = "awaiting-callback-reason";
      return reply(
        session,
        "好，我會安排家人或者社工回電畀你。你想我哋因為咩事回電？可以慢慢講。",
      );
    }
    case "3": {
      addFlag(session, "weather");
      return reply(
        session,
        `${session.weatherText} 你而家安唔安全？撳一字報平安，撳二字要求回電。`,
      );
    }
    case "9": {
      addFlag(session, "emergency");
      return reply(
        session,
        "如果你有即時危險，請即刻打九九九。我已經將個案列為最緊急，會通知緊急聯絡人。",
        { endCall: true },
      );
    }
    default:
      return reply(session, MENU);
  }
}
