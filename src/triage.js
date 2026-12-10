// Triage logic for 平安線 PingOn Line.
// Deterministic and dependency-free so it can be unit-tested and demoed
// without any external LLM key. Safety first: possible emergencies are
// always directed to 999 (Hong Kong emergency services). This module
// never gives medical or legal advice.

const EMERGENCY_PATTERNS = [
/救命/, /唔唞到氣/, /呼吸困難/, /唞唔到氣/, /胸口(好)?痛/, /心口痛/,
/暈咗/, /暈倒/, /唔醒/, /流好多血/, /大出血/, /火燭/, /著火/, /起火/,
/中風/, /抽搐/, /自殺/, /唔想活/, /有人(入屋|打我)/, /俾人打/,
/chest pain/i, /can'?t breathe/i, /help me/i, /emergency/i, /fire/i,
];

const URGENT_PATTERNS = [
/跌倒/, /跌親/, /仆倒/, /唔舒服/, /好唔舒服/, /頭暈/, /嘔/, /發燒/,
/痛到/, /好痛/, /唔安全/, /唔係好安全/, /驚/, /好驚/, /冇電/, /停電/,
/漏水/, /爆水喉/, /冇藥/, /食唔到藥/, /冇嘢食/, /肚餓到/,
/fell/i, /dizzy/i, /not feeling well/i, /unsafe/i,
];

const CALLBACK_PATTERNS = [
/回電/, /打返(畀|俾|比)我/, /打俾我/, /搵社工/, /搵家人/, /搵仔女/,
/搵阿仔/, /搵阿女/, /需要幫忙/, /要幫忙/, /幫下我/, /有人幫/,
/call?back/i, /call me/i, /social worker/i,
];

const WEATHER_PATTERNS = [
/天氣/, /打風/, /颱風/, /落雨/, /暴雨/, /幾多度/, /凍唔凍/, /熱唔熱/,
/寒冷/, /酷熱/, /水浸/, /風球/, /weather/i, /typhoon/i, /rain/i,
];

const SAFE_PATTERNS = [
/我(好|幾|都)?安全/, /冇事/, /無事/, /平安/, /幾好/, /幾好呀/,
/唔使擔心/, /放心/, /我ok/i, /\bok\b/i, /i'?m (safe|fine|ok)/i,
];

const NEGATED_SAFE = /(唔|不|冇|無)(係)?(好|幾)?安全/;

function matchesAny(text, patterns) {
return patterns.some((p) => p.test(text));
}

/**
* Classify one caller utterance into an intent.
* Priority: emergency > urgent > callback > weather > safe > unclear.
* "我唔安全" must never be read as safe, so negation is checked first
* via the urgent list (which contains 唔安全) and SAFE is suppressed.
*/
export function classifyUtterance(rawText) {
const text = String(rawText?? "").trim();
if (!text) return { intent: "unclear", reason: "empty"};
if (matchesAny(text, EMERGENCY_PATTERNS)) {
return { intent: "emergency", reason: "emergency wording"};
}
if (NEGATED_SAFE.test(text) || matchesAny(text, URGENT_PATTERNS)) {
return { intent: "urgent", reason: "urgent or unsafe wording"};
}
if (matchesAny(text, CALLBACK_PATTERNS)) {
return { intent: "callback", reason: "callback request"};
}
if (matchesAny(text, WEATHER_PATTERNS)) {
return { intent: "weather", reason: "weather request"};
}
if (matchesAny(text, SAFE_PATTERNS)) {
return { intent: "safe", reason: "safe confirmation"};
}
return { intent: "unclear", reason: "no keyword matched"};
}

/**
* Build the triage case summary handed to family / social workers.
* Levels: P0 emergency, P1 urgent callback, P2 routine callback or
* repeated unclear, P3 safe / information only.
*/
export function buildTriageSummary(session) {
const flags = [...(session.flags?? [])];
let level = "P3";
let action = "No follow-up needed; log safe check-in.";
let actionZh = "唔使跟進，記錄報平安。";

if (flags.includes("emergency")) {
level = "P0";
action = "Caller directed to dial 999 immediately. Notify emergency contact now.";
actionZh = "已指示來電者即刻打999，請即時通知緊急聯絡人。";
} else if (flags.includes("urgent")) {
level = "P1";
action = "Urgent callback by family/social worker as soon as possible.";
actionZh = "請家人或社工盡快回電跟進。";
} else if (flags.includes("callback")) {
level = "P2";
action = "Routine callback requested.";
actionZh = "來電者要求回電，請安排跟進。";
} else if (flags.includes("repeated-unclear")) {
level = "P2";
action = "Caller could not be understood twice; human callback to check wellbeing.";
actionZh = "兩次未能理解來電者，請真人回電確認平安。";
} else if (flags.includes("weather")) {
level = "P3";
action = "Weather guidance given; no follow-up unless caller asks.";
actionZh = "已提供天氣提示，暫時唔使跟進。";
}

const transcript = (session.transcript?? [])
.map((t) => `${t.speaker === "caller"? "來電者": "平安線"}：${t.text}`)
.join("\n");

return {
caseId: session.caseId,
level,
flags,
safeConfirmed: flags.includes("safe"),
callbackRequested: flags.includes("callback") || flags.includes("urgent"),
action,
actionZh,
summaryZh: `級別 ${level}。${actionZh}`,
transcript,
createdAt: session.createdAt,
};
}
