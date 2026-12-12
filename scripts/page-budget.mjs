// Times readupstream.org's main pages the way a visitor's browser asks for them, and fails when any is over budget.
// Jordan, 12 Dec: "All pages must load in less than 3 seconds."
// Usage: node scripts/page-budget.mjs [base-url]   (default https://readupstream.org)
const BASE = (process.argv[2] || process.env.BUDGET_BASE || "https://readupstream.org").replace(/\/$/, "");
const BUDGET_MS = Number(process.env.BUDGET_MS || 3000);
const PAGES = [
  "/", "/books", "/lists", "/clubs", "/read-a-thons", "/bring", "/start", "/developers", "/privacy",
  "/books/themes", "/books/map", "/books/1984", "/books/the-new-dark-ages", "/books/beloved",
  "/c/provo-dads", "/c/provo-dads/m/1", "/c/bentonville-readers", "/signin", "/me", "/organizer",
];

async function time(path, rsc) {
  const t = performance.now();
  const res = await fetch(BASE + path, {
    redirect: "manual",
    headers: rsc ? { RSC: "1", "Next-Router-State-Tree": encodeURIComponent('["",{"children":["__PAGE__",{}]},null,null,true]') } : { "User-Agent": "ReadUpstream-page-budget" },
  });
  const ttfb = performance.now() - t;
  const body = await res.arrayBuffer();
  return {
    status: res.status,
    ttfb: Math.round(ttfb),
    total: Math.round(performance.now() - t),
    kb: Math.round(body.byteLength / 1024),
    cache: res.headers.get("x-vercel-cache") ?? "-",
    region: (res.headers.get("x-vercel-id") ?? "").split("::").slice(0, -1).join(">"),
  };
}

// A few book pages that are not built ahead, picked fresh each run so one is likely cold.
async function someBooks() {
  const html = await (await fetch(BASE + "/lists")).text();
  const slugs = [...new Set([...html.matchAll(/href="\/books\/([a-z0-9-]+)"/g)].map((m) => m[1]))].filter((s) => !["themes", "map", "choose", "modules", "cover-credits"].includes(s));
  return slugs.sort(() => Math.random() - 0.5).slice(0, 4).map((s) => `/books/${s}`);
}

const rows = [];
const paths = [...PAGES, ...(await someBooks().catch(() => []))];
for (const p of paths) {
  for (const [kind, rsc] of [["page", false], ["click", true], ["click", true]]) {
    try {
      rows.push({ path: p, kind, ...(await time(p, rsc)) });
    } catch (e) {
      rows.push({ path: p, kind, status: 0, ttfb: 0, total: 99999, kb: 0, cache: "error", region: (e).message });
    }
  }
}
const over = rows.filter((r) => r.total > BUDGET_MS);
console.log(`Base ${BASE}, budget ${BUDGET_MS} ms\n`);
console.log("path".padEnd(34) + "kind  status  first-byte  total   size  cache      region");
for (const r of rows)
  console.log(`${r.path.padEnd(34)}${r.kind.padEnd(6)}${String(r.status).padEnd(8)}${String(r.ttfb).padStart(6)} ms ${String(r.total).padStart(6)} ms ${String(r.kb).padStart(5)}KB  ${r.cache.padEnd(10)} ${r.region}${r.total > BUDGET_MS ? "  <-- OVER" : ""}`);
if (over.length) {
  console.error(`\n${over.length} request(s) over ${BUDGET_MS} ms.`);
  process.exit(1);
}
console.log(`\nAll ${rows.length} requests under ${BUDGET_MS} ms.`);
