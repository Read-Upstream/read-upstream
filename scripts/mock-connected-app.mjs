// A stand-in connected app for trying docs/connected-apps.md locally.
// It approves every link, checks PKCE, the token and each signature, and prints
// every event it receives.
//
//   node scripts/mock-connected-app.mjs
//
// Then put these in .env.local and run `npm run dev`:
//
//   CONNECTED_APP_ID=mock
//   CONNECTED_APP_NAME=Mock App
//   CONNECTED_APP_AUTHORIZE_URL=http://localhost:4455/authorize
//   CONNECTED_APP_TOKEN_URL=http://localhost:4455/token
//   CONNECTED_APP_EVENTS_URL=http://localhost:4455/events
//   CONNECTED_APP_REVOKE_URL=http://localhost:4455/revoke
//   CONNECTED_APP_CLIENT_ID=mock-client
//   CONNECTED_APP_CLIENT_SECRET=mock-secret-change-me
//   SITE_URL=http://localhost:3000
//
// MOCK_STATUS=500 makes /events fail, to see retries.
import { createServer } from "node:http";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const PORT = Number(process.env.MOCK_PORT || 4455);
const CLIENT_ID = process.env.CONNECTED_APP_CLIENT_ID || "mock-client";
const SECRET = process.env.CONNECTED_APP_CLIENT_SECRET || "mock-secret-change-me";
const codes = new Map(); // code -> { challenge, redirect }
const tokens = new Set();
const received = [];

const read = (req) => new Promise((ok) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => ok(b)); });
const send = (res, status, body) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(body === undefined ? "" : JSON.stringify(body)); };
const safeEq = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (req.method === "GET" && url.pathname === "/authorize") {
    const p = url.searchParams;
    if (p.get("client_id") !== CLIENT_ID || p.get("code_challenge_method") !== "S256") return send(res, 400, { error: "bad_request" });
    const code = randomBytes(16).toString("hex");
    codes.set(code, { challenge: p.get("code_challenge"), redirect: p.get("redirect_uri") });
    console.log(`authorize: ${p.get("login_hint_name")} asked for [${p.get("scope")}]`);
    const back = new URL(p.get("redirect_uri"));
    back.searchParams.set("code", code);
    back.searchParams.set("state", p.get("state"));
    res.writeHead(303, { Location: back.toString() });
    return res.end();
  }
  if (req.method === "POST" && url.pathname === "/token") {
    const p = new URLSearchParams(await read(req));
    const c = codes.get(p.get("code"));
    codes.delete(p.get("code"));
    const challenge = createHash("sha256").update(p.get("code_verifier") || "").digest("base64url");
    if (!c || c.challenge !== challenge || c.redirect !== p.get("redirect_uri") || p.get("client_secret") !== SECRET)
      return send(res, 400, { error: "invalid_grant" });
    const token = randomBytes(32).toString("hex");
    tokens.add(token);
    return send(res, 200, { access_token: token, token_type: "Bearer", account_label: "The Test family" });
  }
  if (req.method === "POST" && (url.pathname === "/events" || url.pathname === "/revoke")) {
    const body = await read(req);
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const ts = req.headers["x-readupstream-timestamp"];
    const sig = `sha256=${createHmac("sha256", SECRET).update(`${ts}.${body}`).digest("hex")}`;
    if (!tokens.has(token)) return send(res, 401, { error: "link_revoked" });
    if (!safeEq(sig, String(req.headers["x-readupstream-signature"] || ""))) return send(res, 401, { error: "bad_signature" });
    if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return send(res, 401, { error: "stale" });
    const ev = JSON.parse(body);
    if (url.pathname === "/revoke") {
      tokens.delete(token);
      console.log(`revoke: member ${ev.member?.id}`);
      return send(res, 200, { ok: true });
    }
    received.push(ev);
    console.log(`event ${ev.type}${ev.backfill ? " (backfill)" : ""}: ${JSON.stringify(ev.data)}`);
    const status = Number(process.env.MOCK_STATUS || 200);
    return send(res, status, status < 300 ? { ok: true } : { error: "mock" });
  }
  if (req.method === "GET" && url.pathname === "/received") return send(res, 200, received);
  send(res, 404, { error: "not_found" });
}).listen(PORT, () => console.log(`mock connected app on http://localhost:${PORT}`));
