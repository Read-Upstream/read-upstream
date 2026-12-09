// Record public/video/marathon-playbook.mp4 (+ .jpg poster) from scripts/marathon-playbook-video.html.
// Needs a running `next start` on PORT (default 3100) for the site fonts, plus ffmpeg.
// If scripts/voice/marathon/m0..m8.mp3 exist, each scene lasts its clip plus a reading pause
// and the clips are mixed in; otherwise the video is silent with default timings.
// Usage: node scripts/record_marathon_video.js
const { chromium } = require("playwright");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const os = require("os");

const ROOT = path.join(__dirname, "..");
const PORT = process.env.PORT || 3100;
const VOICE = path.join(ROOT, "scripts", "voice", "marathon");
const OUT = path.join(ROOT, "public", "video");
const LEAD = 0.6; // seconds of fade-in before each clip starts
const PAUSE = [1.2, 2.6, 2.6, 3.0, 2.6, 2.6, 2.6, 2.4, 2.2]; // reading time after each clip

function dur(f) {
  return Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());
}

(async () => {
  const clips = [...Array(9)].map((_, i) => path.join(VOICE, `m${i}.mp3`));
  const voiced = clips.every((f) => fs.existsSync(f));
  const scenes = voiced ? clips.map((f, i) => +(LEAD + dur(f) + PAUSE[i]).toFixed(2)) : null;

  const css = (await (await fetch(`http://localhost:${PORT}/marathons`)).text()).match(/\/_next\/static\/chunks\/[^"]+\.css/)[0];
  const html = fs.readFileSync(path.join(__dirname, "marathon-playbook-video.html"), "utf8").replace("CSS_HREF", `http://localhost:${PORT}${css}`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mvid-"));

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: tmp, size: { width: 1280, height: 720 } } });
  const page = await ctx.newPage();
  const t0 = Date.now();
  await page.goto(`http://localhost:${PORT}/marathons`);
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  if (scenes) await page.evaluate((s) => (window.SCENES = s), scenes);
  const start = (Date.now() - t0) / 1000;
  await page.evaluate(() => window.play());
  await page.waitForTimeout(800);
  await page.evaluate(() => window.show(1));
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(tmp, "poster.png") });
  await ctx.close();
  await browser.close();
  const webm = fs.readdirSync(tmp).find((f) => f.endsWith(".webm"));
  const total = (scenes ?? [3, 5.5, 5.5, 6, 5.5, 5.5, 5.5, 5.5, 4]).reduce((a, b) => a + b, 0) + 0.6;

  const args = ["-y", "-ss", start.toFixed(2), "-t", total.toFixed(2), "-i", path.join(tmp, webm)];
  if (voiced) {
    let at = 0;
    const delays = scenes.map((s) => { const d = at + LEAD; at += s; return d; });
    clips.forEach((f) => args.push("-i", f));
    const filt = clips.map((_, i) => `[${i + 1}:a]adelay=${Math.round(delays[i] * 1000)}|${Math.round(delays[i] * 1000)}[a${i}]`).join(";") +
      `;${clips.map((_, i) => `[a${i}]`).join("")}amix=inputs=${clips.length}:normalize=0[a]`;
    args.push("-filter_complex", filt, "-map", "0:v", "-map", "[a]", "-c:a", "aac", "-b:a", "128k");
  } else {
    args.push("-an");
  }
  args.push("-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "26", "-preset", "slow", "-movflags", "+faststart", path.join(OUT, "marathon-playbook.mp4"));
  execFileSync("ffmpeg", args, { stdio: "inherit" });
  execFileSync("ffmpeg", ["-y", "-i", path.join(tmp, "poster.png"), "-q:v", "4", path.join(OUT, "marathon-playbook.jpg")], { stdio: "inherit" });
  console.log(`done: ${voiced ? "voiced" : "silent"}, ${total.toFixed(1)}s`);
})();
