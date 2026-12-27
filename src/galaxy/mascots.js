// The twelve friends of Hugo Studio, as Hugo Lab's scenes use them. The figures and their acting live in src/mascots (made in ~/hugo-mascots). © Hugo Studio.
// Feet at y = 0, face towards +z. The model arrives a moment after buildMascot: wait for `m.userData.ready` when a picture is needed.
import * as THREE from "three";
import { createFriend, FRIENDS, jump, kick, perform as act } from "../mascots/actor.js";

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
function paint(g, color) {
  const out = g.index ? g.toNonIndexed() : g, n = out.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(color);
  for (let i = 0; i < n; i += 1) c.toArray(a, i * 3);
  out.setAttribute("color", new THREE.BufferAttribute(a, 3)); out.deleteAttribute("uv");
  return out;
}
const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, seg = r > 0.25 ? 26 : r > 0.09 ? 16 : 10) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)).scale(sx, sy, sz).translate(x, y, z);
const tube = (points, r, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed), points.length * 6, r, 7, closed);
const cone = (r, h, seg = 18) => new THREE.ConeGeometry(r, h, seg);
export { paint, ball, tube, cone, V, jump, kick };

export const ZODIAC = FRIENDS;
export const COLORS = { aries: "#ff6f5f", taurus: "#4fd083", geminus: "#8f7bf0", cancer: "#ff8a6d", leo: "#ffc04a", virgo: "#b99bf5", libra: "#38cdbf", scorpius: "#a565d6", sagittarius: "#ff9d50", capricornus: "#7ba4d6", aquarius: "#5fc4fa", pisces: "#4bd1b7" };

// Half the width of the body at a height (measured on the model); all twelve share one body.
const WIDTH = [[0, 0.36], [0.06, 0.436], [0.16, 0.493], [0.36, 0.504], [0.56, 0.51], [0.66, 0.492], [0.86, 0.46], [0.96, 0.427], [1.06, 0.3], [1.12, 0]];
const R = (y) => { const i = WIDTH.findIndex(([h]) => h >= y); if (i < 1) return i ? 0 : WIDTH[0][1]; const [a, p] = WIDTH[i - 1], [b, q] = WIDTH[i]; return p + ((q - p) * (y - a)) / (b - a); };
const SHAPE = { R, h: 1.12, front: (x, y) => 0.81 * Math.sqrt(Math.max(0, R(y) ** 2 - x * x)) };

export function buildMascot(id) {
  const m = createFriend(id), u = m.userData; u.f = { s: SHAPE, x: 0, y: 0.72, gap: 0.202, mouthY: 0.5, eyeZ: 0.4 }; u.torso = new THREE.Group(); u.char = 0;   // clothes hang on the torso, which rides on the body
  u.ready.then(() => { u.parts.body.add(u.torso); m.traverse((o) => { if (o.name.startsWith("features")) u.mane = o; }); }).catch(() => {});
  return m;
}

const SOOT = new THREE.Color("#0b080a");
/** One frame of acting. `char` singes the mane (Leo and the camp fire). */
export function perform(m, t, dt, pose = {}) {
  act(m, t, dt, pose); const u = m.userData, goal = pose.char || 0; if (!u.mane || (!goal && u.char < 0.01)) return;
  const o = u.mane.isMesh ? u.mane : u.mane.children.find((x) => x.isMesh); if (!o) return;
  if (!u.fur) { u.fur = o.material; o.material = Object.assign(o.material.clone(), { onBeforeCompile: o.material.onBeforeCompile, customProgramCacheKey: o.material.customProgramCacheKey }); }
  u.char += (goal - u.char) * (1 - Math.exp(-(goal > u.char ? 1.6 : 0.9) * dt)); o.material.color.copy(u.fur.color).lerp(SOOT, u.char);
}
