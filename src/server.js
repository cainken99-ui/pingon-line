// 平安線 PingOn Line server.
// - POST /voice          -> TwiML connecting the call to ConversationRelay
// - POST /voice-fallback -> graceful TwiML if the main flow fails
// - POST /call-status    -> Twilio status callbacks (204)
// - GET  /health         -> liveness probe
// - GET  /cases          -> triage cases (only if ADMIN_TOKEN is set)
// - WS   /ws/voice       -> ConversationRelay messages:
//                           setup/connected, prompt, interrupt, dtmf, error
// Webhook signatures are validated with the Twilio SDK whenever
// TWILIO_AUTH_TOKEN is configured (required in production).

import http from "node:http";
import { WebSocketServer } from "ws";
import twilio from "twilio";
import { loadConfig } from "./config.js";
import { buildVoiceTwiml, buildFallbackTwiml } from "./twiml.js";
import { createSession, handleUtterance, handleDtmf } from "./dialogue.js";
import { buildTriageSummary } from "./triage.js";

const config = loadConfig();
const cases = [];

async function notifyCase(triage) {
  cases.push(triage);
  if (!config.caseWebhookUrl) return;
  try {
    await fetch(config.caseWebhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.caseWebhookToken
          ? { Authorization: `Bearer ${config.caseWebhookToken}` }
          : {}),
      },
      body: JSON.stringify(triage),
    });
  } catch (err) {
    console.error("Case webhook failed:", err.message);
  }
}

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  });
}

function signatureValid(req, params) {
  if (!config.twilioAuthToken) return true; // local dev only; set token in prod
  const signature = req.headers["x-twilio-signature"] ?? "";
  const base = config.publicBaseUrl || `https://${req.headers.host}`;
  return twilio.validateRequest(
    config.twilioAuthToken,
    signature,
    `${base}${req.url}`,
    params,
  );
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");

  if (req.method === "GET" && url.pathname === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true, app: "PingOn Line" }));
  }

  if (req.method === "GET" && url.pathname === "/cases") {
    if (!config.adminToken) {
      res.writeHead(404);
      return res.end("Not found");
    }
    if (req.headers.authorization !== `Bearer ${config.adminToken}`) {
      res.writeHead(403);
      return res.end("Forbidden");
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(cases, null, 2));
  }

  if (req.method === "POST" && ["/voice", "/voice-fallback", "/call-status"].includes(url.pathname)) {
    const raw = await readBody(req);
    const params = Object.fromEntries(new URLSearchParams(raw));
    if (!signatureValid(req, params)) {
      res.writeHead(403);
      return res.end("Forbidden");
    }
    if (url.pathname === "/call-status") {
      console.log("Call status:", params.CallSid, params.CallStatus);
      res.writeHead(204);
      return res.end();
    }
    const twiml =
      url.pathname === "/voice"
        ? buildVoiceTwiml(config, req.headers.host)
        : buildFallbackTwiml();
    res.writeHead(200, { "Content-Type": "text/xml" });
    return res.end(twiml);
  }

  res.writeHead(404);
  res.end("Not found");
});

const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname !== "/ws/voice") {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
});

wss.on("connection", (ws) => {
  let session = createSession({
    weatherText: config.weatherText || undefined,
  });
  let caseSent = false;

  const sendText = (text) =>
    ws.send(JSON.stringify({ type: "text", token: text, last: true }));

  const finish = async (result) => {
    sendText(result.text);
    if (result.endCall) {
      if (!caseSent) {
        caseSent = true;
        await notifyCase(result.triage);
      }
      ws.send(JSON.stringify({ type: "end", reason: "check-in complete" }));
    }
  };

  ws.on("message", async (data) => {
    let event;
    try {
      event = JSON.parse(data.toString());
    } catch {
      return;
    }
    switch (event.type) {
      case "setup":
      case "connected": {
        session.callSid = event.callSid ?? session.callSid;
        session.from = event.from ?? session.from;
        console.log("ConversationRelay connected:", session.callSid);
        break;
      }
      case "prompt": {
        const result = handleUtterance(session, event.voicePrompt ?? "");
        await finish(result);
        break;
      }
      case "dtmf": {
        const result = handleDtmf(session, event.digit ?? "");
        await finish(result);
        break;
      }
      case "interrupt": {
        // Caller barged in; stop current TTS and listen. No state change.
        ws.send(JSON.stringify({ type: "interrupt" }));
        break;
      }
      case "error": {
        console.error("ConversationRelay error:", event.description);
        break;
      }
      default:
        break;
    }
  });

  ws.on("close", async () => {
    if (!caseSent && session.transcript.length > 0) {
      caseSent = true;
      await notifyCase(buildTriageSummary(session));
    }
  });
});

server.listen(config.port, () => {
  console.log(`PingOn Line listening on :${config.port}`);
  if (!config.twilioAuthToken) {
    console.warn("TWILIO_AUTH_TOKEN not set: webhook signature validation disabled (local dev only).");
  }
});
