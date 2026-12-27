// Draws public/edu/video/install-<lang>.mp4 + .jpg from scene.html, frame by frame. No voice, so nothing to license.
// npm run dev, then: node scripts/video/install/render.mjs http://localhost:5173   (needs Google Chrome and ffmpeg)
import { chromium } from "playwright-core"; import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url"; import fs from "node:fs";
const out = fileURLToPath(new URL("../../../public/edu/video/", import.meta.url)), FPS = 24, browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu"] });
await Promise.all(["vi", "en", "zh"].map(async (lang) => {
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 } }); await page.goto(`${process.argv[2] || "http://localhost:5173"}/scripts/video/install/scene.html?lang=${lang}`); await page.waitForFunction(() => document.title === "ok");
  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-crf", "23", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${out}install-${lang}.mp4`], { stdio: ["pipe", "inherit", "inherit"] }), done = new Promise((ok) => ff.on("close", ok));
  const total = await page.evaluate(() => window.total);
  for (let n = 0; n < total * FPS; n += 1) { await page.evaluate((t) => window.seek(t), n / FPS); const shot = await page.screenshot({ type: "jpeg", quality: 94 }); if (n === 48) fs.writeFileSync(`${out}install-${lang}.jpg`, shot); if (!ff.stdin.write(shot)) await new Promise((ok) => ff.stdin.once("drain", ok)); }
  ff.stdin.end(); console.log(lang, total, "s, ffmpeg", await done);
})); await browser.close();
