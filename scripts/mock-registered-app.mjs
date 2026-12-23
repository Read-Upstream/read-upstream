// A stand-in for an app registered at /developers/apps, for trying docs/api.md locally. It uses only what the public
// docs describe: connect a member, start a club or a read-a-thon and get the parent back, and receive webhooks.
//
// 1. npm run dev, sign in, open http://localhost:3000/developers/apps and register an app with
//      Redirect URIs:  http://localhost:4466/callback  and  http://localhost:4466/back
//      Webhook URL:    http://localhost:4466/webhook
// 2. CLIENT_ID=ruc_... CLIENT_SECRET=rus_... node scripts/mock-registered-app.mjs
// 3. Open http://localhost:4466
//
// GET /received lists every webhook, and /returns every trip back, as JSON.
import { createServer } from "node:http";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const PORT = Number(process.env.MOCK_PORT || 4466);
const SITE = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const { CLIENT_ID, CLIENT_SECRET } = process.env;
if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error("Set CLIENT_ID and CLIENT_SECRET from /developers/apps.");
  process.exit(1);
}
const HERE = `http://localhost:${PORT}`;
const verifiers = new Map(); // state -> PKCE verifier
const states = new Set(); // states sent out with a start link
const received = [];
const returns = [];

const read = (req) => new Promise((ok) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => ok(b)); });
const json = (res, status, body) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(body, null, 2)); };
const html = (res, body) => { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); res.end(`<!doctype html><meta name=viewport content="width=device-width"><title>Test app</title><body style="font:18px sans-serif;padding:1rem">${body}`); };
const safeEq = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const newState = () => randomBytes(12).toString("hex");
const startLink = (path, params) => {
  const state = newState();
  states.add(state);
  return `${SITE}${path}?${new URLSearchParams({ ...params, client_id: CLIENT_ID, redirect_uri: `${HERE}/back`, state })}`;
};
const redirect = (res, to) => { res.writeHead(303, { Location: to }); res.end(); };

createServer(async (req, res) => {
  const url = new URL(req.url, HERE);
  const p = url.searchParams;
  if (req.method === "POST" && url.pathname === "/webhook") {
    const body = await read(req);
    const ts = req.headers["x-readupstream-timestamp"];
    const sig = `sha256=${createHmac("sha256", CLIENT_SECRET).update(`${ts}.${body}`).digest("hex")}`;
    if (!safeEq(sig, String(req.headers["x-readupstream-signature"] || ""))) return json(res, 401, { error: "bad_signature" });
    if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return json(res, 401, { error: "stale" });
    const ev = JSON.parse(body);
    if (!received.some((x) => x.id === ev.id)) received.push(ev);
    console.log(`webhook ${ev.type}: ${JSON.stringify(ev.data)}`);
    return json(res, 200, { ok: true });
  }
  if (req.method !== "GET") return json(res, 404, { error: "not_found" });
  switch (url.pathname) {
    case "/":
      return html(res, `<h1>Test app</h1><p><a href="/connect">Connect Read Upstream</a><p><a href="/club">Start a club</a><p><a href="/read-a-thon">Start a read-a-thon</a><p><a href="/received">Webhooks</a>`);
    case "/connect": {
      const state = newState();
      const verifier = randomBytes(32).toString("base64url");
      verifiers.set(state, verifier);
      return redirect(res, `${SITE}/oauth/authorize?${new URLSearchParams({
        response_type: "code", client_id: CLIENT_ID, redirect_uri: `${HERE}/callback`, scope: "reading:read", state,
        code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256",
      })}`);
    }
    case "/callback": {
      const verifier = verifiers.get(p.get("state"));
      verifiers.delete(p.get("state"));
      if (!verifier || !p.get("code")) return html(res, "<h1>Not connected</h1>");
      const r = await fetch(`${SITE}/api/v1/oauth/token`, {
        method: "POST",
        body: new URLSearchParams({ grant_type: "authorization_code", code: p.get("code"), redirect_uri: `${HERE}/callback`, client_id: CLIENT_ID, client_secret: CLIENT_SECRET, code_verifier: verifier }),
      });
      return html(res, r.ok ? '<h1>Connected</h1><p><a href="/">Home</a>' : `<h1>Not connected</h1><p>${r.status}`);
    }
    case "/club":
      return redirect(res, startLink("/start", { audience: "family", town: "Provo, Utah", name: "The Hobbit Crew", book: "The Hobbit", author: "J.R.R. Tolkien" }));
    case "/read-a-thon": {
      const { marathons } = await (await fetch(`${SITE}/api/v1/marathons`)).json();
      return redirect(res, startLink("/read-a-thons/invite", { book: marathons[0].id }));
    }
    case "/back": {
      const known = states.delete(p.get("state"));
      if (known) returns.push(Object.fromEntries(p));
      console.log(`back: ${known ? url.search : "unknown state, ignored"}`);
      return html(res, known ? `<h1>Welcome back</h1><p>${p.get("result") === "created" ? "It's made." : "Nothing was made."}<p><a href="/">Home</a>` : "<h1>That link has expired</h1>");
    }
    case "/received":
      return json(res, 200, received);
    case "/returns":
      return json(res, 200, returns);
    default:
      return json(res, 404, { error: "not_found" });
  }
}).listen(PORT, () => console.log(`test app on ${HERE}`));
