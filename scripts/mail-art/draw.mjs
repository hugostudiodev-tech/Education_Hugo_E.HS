// Vẽ mọi ảnh tĩnh có nhân vật 3D: ảnh trong thư, ảnh động, icon ứng dụng, badge Android.
// Chạy: npm run dev, rồi node scripts/mail-art/draw.mjs http://localhost:5173 (cần Google Chrome và ffmpeg).
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import os from "node:os";
const edu = fileURLToPath(new URL("../../public/edu/", import.meta.url)), tmp = fs.mkdtempSync(`${os.tmpdir()}/mail-art-`);
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu"] });
const stage = await browser.newPage(); await stage.goto(`${process.argv[2] || "http://localhost:5173"}/scripts/mail-art/stage.html`); await stage.waitForFunction(() => document.title === "ok");
const film = (id, pose, options) => stage.evaluate(([a, b, c]) => window.film(a, b, c), [id, pose, options]);
const CAST = {
  "cast-1": ["libra", { gesture: "point", mood: "happy" }], "cast-2": ["cancer", { gesture: "snip", mood: "excited" }], "cast-3": ["scorpius", { gesture: "snip", mood: "sly" }], "cast-4": ["pisces", { gesture: "swim", mood: "joy" }],
  "cast-5": ["leo", { gesture: "cheer", mood: "proud" }], "cast-6": ["aquarius", { gesture: "wave", mood: "happy" }], "cast-7": ["taurus", { gesture: "wave", mood: "wink" }], "cast-8": ["capricornus", { gesture: "cheer", mood: "brave" }],
  "buddy-correct": ["sagittarius", { gesture: "cheer", mood: "excited" }], "buddy-done": ["leo", { gesture: "cheer", mood: "joy" }], "buddy-exam": ["virgo", { gesture: "think", mood: "thinking" }],
  "buddy-learn": ["geminus", { gesture: "wave", mood: "happy" }], "buddy-practice": ["aries", { gesture: "type", mood: "determined" }], "buddy-wrong": ["aquarius", { gesture: "droop", mood: "worried" }],
};
const [party] = await film("leo", { gesture: "cheer", mood: "joy" }), [warm] = await film("pisces", { gesture: "wave", mood: "happy" }, { item: "scarf" }), [face] = await film("geminus", { gesture: "wave", mood: "happy" });
const confetti = (n, w, h, seed = 7) => {
  let r = seed; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const cols = ["#1cb0f6", "#ff86d0", "#ffc800", "#58cc02", "#ce82ff", "#ff9600"];
  return Array.from({ length: n }, (_, i) => `<rect x="${rnd() * w}" y="${rnd() * h}" width="${10 + rnd() * 14}" height="${8 + rnd() * 10}" rx="2" fill="${cols[i % cols.length]}" transform="rotate(${rnd() * 90} ${rnd() * w} ${rnd() * h})" opacity=".9"/>`).join("");
};
const font = `font-family="'Arial Rounded MT Bold','Nunito',Arial,sans-serif" font-weight="900"`;
// 1. Hero: chữ bóng bay "CODE" + buddy treo dưới, đội mũ tiệc, pháo giấy.
const balloon = (ch, x, c) => `<g><line x1="${x + 42}" y1="235" x2="300" y2="352" stroke="#9fb4c7" stroke-width="2"/>
  <text x="${x}" y="230" ${font} font-size="190" fill="${c}" stroke="#2b8a3e" stroke-width="6" paint-order="stroke">${ch}</text>
  <ellipse cx="${x + 34}" cy="110" rx="14" ry="26" fill="#fff" opacity=".45" transform="rotate(25 ${x + 34} 110)"/></g>`;
const hero = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="520" viewBox="0 0 600 520"><rect width="600" height="520" fill="#fff"/>
  ${confetti(34, 600, 520)}
  ${balloon("C", 30, "#7ee03c")}${balloon("O", 165, "#58cc02")}${balloon("D", 300, "#7ee03c")}${balloon("E", 430, "#58cc02")}
  <image href="${party}" x="170" y="280" width="260" height="236"/>
</svg>`;
// 2. Buddy mùa lạnh: khăn, mũ len, cầm điện thoại + ly cà phê, tuyết.
const flakes = Array.from({ length: 14 }, (_, i) => `<text x="${(i * 97) % 580 + 10}" y="${(i * 61) % 300 + 40}" font-size="${22 + (i % 3) * 8}" fill="#c5e8fb">✻</text>`).join("");
const cozy = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="420" viewBox="0 0 600 420"><rect width="600" height="420" fill="#fff"/>
  ${flakes}<ellipse cx="300" cy="385" rx="250" ry="28" fill="#e3f4fd"/>
  <image href="${warm}" x="165" y="120" width="270" height="270"/>
  <g transform="rotate(-10 120 230)"><rect x="80" y="160" width="86" height="148" rx="14" fill="#3c3c3c"/><rect x="88" y="172" width="70" height="120" rx="6" fill="#ddf4ff"/><rect x="96" y="186" width="54" height="10" rx="5" fill="#1cb0f6"/><rect x="96" y="204" width="40" height="8" rx="4" fill="#58cc02"/><rect x="96" y="220" width="48" height="8" rx="4" fill="#afafaf"/><rect x="96" y="262" width="54" height="20" rx="8" fill="#58cc02"/></g>
  <g><path d="M440 220 L520 220 L510 330 L450 330 Z" fill="#ff9600"/><rect x="434" y="206" width="92" height="18" rx="6" fill="#fff" stroke="#d9822b" stroke-width="3"/><rect x="446" y="258" width="68" height="30" fill="#fff3bf"/><path d="M470 196 q-10 -20 0 -40 M490 196 q10 -20 0 -40" stroke="#c4c4c4" stroke-width="5" fill="none" stroke-linecap="round"/></g>
</svg>`;
// 3. Icon nhỏ: điện thoại + đồng hồ = "chỉ vài phút".
const quick = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220"><rect width="320" height="220" fill="#fff"/>
  <g transform="rotate(-12 100 110)"><rect x="50" y="30" width="100" height="170" rx="16" fill="#3c3c3c"/><rect x="60" y="44" width="80" height="140" rx="8" fill="#ddf4ff"/><rect x="70" y="60" width="60" height="12" rx="6" fill="#1cb0f6"/><rect x="70" y="82" width="44" height="9" rx="4" fill="#58cc02"/><rect x="70" y="100" width="54" height="9" rx="4" fill="#afafaf"/><rect x="70" y="150" width="60" height="22" rx="8" fill="#58cc02"/></g>
  <rect x="196" y="20" width="44" height="40" rx="8" fill="#a0522d"/><rect x="196" y="160" width="44" height="40" rx="8" fill="#a0522d"/>
  <circle cx="218" cy="110" r="66" fill="#ffc800" stroke="#e5a400" stroke-width="8"/><circle cx="218" cy="110" r="50" fill="#fff"/>
  <path d="M218 110 L218 76 M218 110 L244 122" stroke="#3c3c3c" stroke-width="7" stroke-linecap="round"/><circle cx="218" cy="110" r="6" fill="#ff4b4b"/>
  <text x="270" y="40" font-size="26" fill="#ffc800">✦</text><text x="160" y="30" font-size="18" fill="#ffc800">✦</text>
</svg>`;
const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 800, height: 800 } });
for (const [name, svg] of [["hero-code", hero], ["buddy-cozy", cozy], ["quick-minutes", quick]]) {
  await page.setContent(`<body style="margin:0">${svg}</body>`);
  await page.locator("svg").first().screenshot({ path: `${edu}mail/${name}.png` });
}
const flat = await browser.newPage(), shot = async (file, size, body, options) => { await flat.setViewportSize({ width: size, height: size }); await flat.setContent(`<body style="margin:0;display:grid;place-items:center;height:100vh${options ? "" : ";background:#fff"}">${body}</body>`); await flat.screenshot({ path: `${edu}${file}.png`, ...options }); };
const img = (src, size, style = "") => `<img src="${src}" width="${size}" height="${size}" style="${style}">`;
for (const [name, [id, pose]] of Object.entries(CAST)) await shot(`mail/${name}`, 240, img((await film(id, pose))[0], 240), { omitBackground: true });
for (const [name, size, part] of [["icon-192", 192, 0.88], ["icon-512", 512, 0.88], ["icon-maskable-512", 512, 0.62], ["apple-touch-icon", 180, 0.86]]) await shot(name, size, img(face, Math.round(size * part)));
await shot("badge-96", 96, img(face, 96, "filter:brightness(0)"), { omitBackground: true }); // Android chỉ dùng kênh alpha
// Ảnh động: đi tới rồi lùi về nên lặp không giật. Nền trắng như nền thư.
for (const name of ["buddy-done", "buddy-exam", "buddy-learn", "cast-1", "cast-2", "cast-3", "cast-5"]) {
  const shots = await film(...CAST[name], { count: 16, width: 480, height: 540, room: 1.2 });
  shots.concat(shots.slice(1, -1).reverse()).forEach((u, i) => fs.writeFileSync(`${tmp}/${String(i).padStart(2, "0")}.png`, Buffer.from(u.split(",")[1], "base64")));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", "20", "-i", `${tmp}/%02d.png`, "-f", "lavfi", "-i", "color=white:s=480x540:r=20", "-filter_complex", "[1][0]overlay=shortest=1,scale=240:270:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=none", `${edu}mail/anim/${name}.gif`]);
}
fs.rmSync(tmp, { recursive: true });
await browser.close();
