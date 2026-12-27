// One live mascot on a small canvas of its own: used in lessons, on the map, in the games and in the crew room.
import * as THREE from "three";
import { buildMascot, jump, kick, perform } from "./mascots.js";
import { dress } from "./clothes.js";
import { isLite } from "../lib/device.js";

function stage(canvas) {
  const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" }), scene = new THREE.Scene(), eye = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
  gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); eye.position.set(0, 1.1, 6); eye.lookAt(0, 0.88, 0);
  const sun = new THREE.DirectionalLight("#fff4e0", 2.5), back = new THREE.DirectionalLight("#9a7bff", 1.7); sun.position.set(1.6, 3, 4); back.position.set(-2.5, 2, -2); scene.add(new THREE.HemisphereLight("#cfe0ff", "#6a4aa8", 1.9), sun, back);
  return { gl, scene, eye };
}

// Mở WebGL và dịch shader là phần nặng nhất khi đổi trang: giữ lại một sân khấu vừa dùng (cả nhân vật) để trang sau lấy ra vẽ ngay.
let spare = null;
const strike = (s) => { s.scene.traverse((o) => o.geometry?.dispose()); s.gl.dispose(); s.gl.forceContextLoss(); };

/** Returns { act(pose, ms), hop, knock, wear, stop }. `act` with ms falls back to the resting pose afterwards. */
export function liveHero(host, { id, item, still = false, turn = 0, onReady }) {
  const set = spare && !spare.gl.getContext().isContextLost() ? spare : stage(document.createElement("canvas")); spare = null;
  if (set.id !== id) { set.m?.removeFromParent(); set.m?.traverse((o) => o.geometry?.dispose()); set.m = buildMascot(id); set.id = id; set.scene.add(set.m); }
  const { gl, scene, eye, m } = set, canvas = gl.domElement, started = performance.now(); let rest = { gesture: "rest", mood: "happy" }, now = rest, until = 0, raf = 0, last = started, seen = true, face = turn, dead = false;
  dress(m, item); host.append(canvas);
  const size = () => { const w = canvas.clientWidth || 120, h = canvas.clientHeight || 120; gl.setSize(w, h, false); eye.aspect = w / h; eye.updateProjectionMatrix(); };
  const draw = (at) => {
    raf = 0; if (dead) return;
    // Máy yếu: 30 hình/giây và ít điểm ảnh hơn.
    const lite = isLite(); if (lite && !still && !onReady && at - last < 30) { raf = requestAnimationFrame(draw); return; }
    if (lite !== Boolean(set.lite)) { set.lite = lite; gl.setPixelRatio(lite ? 1.25 : Math.min(2, window.devicePixelRatio || 1)); size(); }
    const t = (at - started) / 1000, dt = Math.min(0.033, (at - last) / 1000 || 0.016); last = at; if (until && at > until) { now = rest; until = 0; }
    const goal = now.turn ?? (now.walk ? 0.75 : turn); face += (goal - face) * (1 - Math.exp(-9 * dt)); m.rotation.y = face; perform(m, t, dt, now); gl.render(scene, eye); if (onReady) { onReady(); onReady = null; }
    if (still || !seen || document.hidden) return;
    // Bị màn khác che kín (đang chiếu phim): thôi vẽ, nửa giây ngó lại một lần.
    if (canvas.checkVisibility?.({ visibilityProperty: true }) === false) setTimeout(go, 500); else raf = requestAnimationFrame(draw);
  };
  const go = () => { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(draw); } };
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); }), fit = new ResizeObserver(() => { size(); go(); }), wakeUp = () => !document.hidden && go();
  size(); watch.observe(canvas); fit.observe(canvas); document.addEventListener("visibilitychange", wakeUp);
  const show = onReady; onReady = null;
  m.userData.ready.then(() => { if (dead) return; if (still) for (let i = 0; i < 40; i += 1) perform(m, i / 60, 1 / 60, rest); onReady = show; go(); }).catch(() => { /* offline: the picture stays */ });
  return {
    act(pose, ms) { now = { ...rest, ...pose }; if (ms) until = performance.now() + ms; else { rest = now; until = 0; } go(); },
    hop: (h) => { if (!still) jump(m, h); go(); }, knock: (v) => { kick(m, v); go(); }, wear(x) { dress(m, x); go(); },
    stop() { dead = true; cancelAnimationFrame(raf); watch.disconnect(); fit.disconnect(); document.removeEventListener("visibilitychange", wakeUp); canvas.remove(); if (spare) strike(set); else spare = set; },
  };
}

/** Pictures of mascots (with clothes) for lists, drawn once on one shared canvas. */
let studio; const shots = new Map();
export function snapshot(id, item = "") {
  const key = `${id}|${item}`; if (!shots.has(key)) { const job = draw(id, item); job.catch(() => shots.delete(key)); shots.set(key, job); } return shots.get(key);
}
async function draw(id, item) {
  studio ||= (() => { const c = document.createElement("canvas"), s = stage(c); s.gl.setPixelRatio(1); s.gl.setSize(300, 300, false); return s; })();
  const m = buildMascot(id); await m.userData.ready; dress(m, item); studio.scene.add(m); m.rotation.y = -0.12; for (let i = 0; i < 40; i += 1) perform(m, 1 + i / 60, 1 / 60, { gesture: "rest", mood: "happy" });
  studio.gl.render(studio.scene, studio.eye); const url = studio.gl.domElement.toDataURL("image/webp", 0.86); m.removeFromParent(); return url;
}
