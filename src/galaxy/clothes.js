// Clothes from the gift chests, in the same clay as the mascots. Each hangs on the torso, so it squashes and leans with the body.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ball, cone, paint, tube, V } from "./mascots.js";

// Where a hat sits: x, y, z, tilt, size.
const HEAD = { aries: [0, 1.26, 0.05, 0, 1], taurus: [0, 1.1, 0.04, 0, 0.92], geminus: [0, 1.1, 0.04, 0, 0.86], cancer: [0, 0.9, 0.04, 0, 1], leo: [0, 1.12, 0.06, 0, 0.94], virgo: [-0.04, 1.14, 0.06, 0.06, 1], libra: [0.24, 1.04, 0.16, -0.42, 0.72], scorpius: [-0.04, 1.1, 0.06, 0.08, 0.92], sagittarius: [0, 1.2, 0.06, 0, 0.9], capricornus: [0, 1.1, 0.04, 0, 0.84], aquarius: [0, 1.2, 0, 0, 0.8], pisces: [-0.24, 0.9, 0.06, 0.26, 0.8] };
const cyl = (top, low, h, y, seg = 28) => new THREE.CylinderGeometry(top, low, h, seg).translate(0, y, 0);
const ringOf = (r, k, y) => new THREE.TorusGeometry(r, k, 10, 34).rotateX(Math.PI / 2).translate(0, y, 0);
const dome = (r, tall = 1) => new THREE.SphereGeometry(r, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, tall, 1);

const HATS = {
  cap: () => [paint(dome(0.33, 0.85), "#ff5d6c"), paint(new THREE.CylinderGeometry(0.3, 0.3, 0.035, 26, 1, false, -1.25, 2.5).scale(1, 1, 1.35).translate(0, 0.02, 0.16), "#d9344a"), paint(ball(0.045, 0, 0.29, 0), "#ffd27a"), paint(ball(0.09, 0, 0.13, 0.27, 1, 1, 0.4), "#fff")],
  crown: () => [paint(cyl(0.29, 0.26, 0.13, 0.06), "#ffc21a"), ...[0, 1, 2, 3, 4, 5].flatMap((i) => { const a = (i / 6) * Math.PI * 2 + Math.PI / 2, x = Math.cos(a) * 0.26, z = Math.sin(a) * 0.26; return [paint(cone(0.085, 0.2, 4).translate(x, 0.2, z), "#ffc21a"), paint(ball(0.036, x, 0.32, z), i % 2 ? "#5ee0ff" : "#ff5d9c")]; }), paint(ringOf(0.27, 0.026, 0.01), "#d9930f")],
  wizard: () => [paint(new THREE.CylinderGeometry(0.46, 0.46, 0.03, 34).translate(0, 0, 0), "#4a2fb0"), paint(new THREE.CylinderGeometry(0.012, 0.29, 0.62, 28, 6).translate(0, 0.31, 0), "#5f3dd8"), paint(ringOf(0.28, 0.035, 0.04), "#ffc21a"), ...[[0.12, 0.2, 0.18], [-0.11, 0.3, 0.13], [0.02, 0.42, 0.1]].map(([x, y, z]) => paint(new THREE.OctahedronGeometry(0.045).translate(x, y, z), "#ffe08a"))],
  chef: () => [paint(cyl(0.27, 0.25, 0.2, 0.09), "#ffffff"), ...[[0, 0], [0.18, 0], [-0.18, 0], [0, 0.17], [0, -0.17]].map(([x, z]) => paint(ball(0.18, x, 0.28, z), "#fbf7ff"))],
  santa: () => [paint(new THREE.CylinderGeometry(0.02, 0.29, 0.42, 26, 5).translate(0, 0.21, 0), "#e8313f"), paint(new THREE.TorusGeometry(0.28, 0.07, 12, 30).rotateX(Math.PI / 2), "#fff"), paint(tube([V(0, 0.4), V(0.14, 0.44, 0.02), V(0.27, 0.32, 0.05)], 0.05), "#e8313f"), paint(ball(0.09, 0.3, 0.26, 0.06), "#fff")],
  bow: () => [...[-1, 1].map((k) => paint(ball(0.15, 0, 0, 0, 1.2, 0.8, 0.5).rotateZ(k * 0.4).translate(k * 0.16, 0.08, 0.14), "#ff5d9c")), paint(ball(0.065, 0, 0.08, 0.18), "#d9307a")],
};
const ON_FACE = {
  glasses: (f) => [...[-1, 1].map((k) => paint(new THREE.TorusGeometry(0.17, 0.02, 10, 30).translate(f.x + k * f.gap, f.y, f.z + 0.1), "#3b2a78")), paint(tube([V(f.x - 0.05, f.y + 0.02, f.z + 0.11), V(f.x, f.y + 0.045, f.z + 0.12), V(f.x + 0.05, f.y + 0.02, f.z + 0.11)], 0.018), "#3b2a78")],
  shades: (f) => [...[-1, 1].map((k) => paint(ball(0.18, 0, 0, 0, 1.06, 0.78, 0.22).translate(f.x + k * f.gap, f.y - 0.01, f.z + 0.09), "#17103a")), ...[-1, 1].map((k) => paint(ball(0.05, 0, 0, 0, 1.6, 0.4, 0.2).rotateZ(0.5).translate(f.x + k * f.gap - 0.05, f.y + 0.05, f.z + 0.128), "#8f7bf0")), paint(tube([V(f.x - 0.32, f.y + 0.09, f.z + 0.03), V(f.x, f.y + 0.1, f.z + 0.12), V(f.x + 0.32, f.y + 0.09, f.z + 0.03)], 0.022), "#17103a")],
};
const ON_BODY = {
  headphones: (s, f) => { const w = s.R(f.y) + 0.04; const top = s.h + 0.05; return [paint(tube([V(-w, f.y), V(-w * 0.86, (f.y + top) / 2 + 0.12), V(0, top), V(w * 0.86, (f.y + top) / 2 + 0.12), V(w, f.y)], 0.04), "#2c2160"), ...[-1, 1].flatMap((k) => [paint(ball(0.15, k * w, f.y, 0, 0.55, 1.05, 1), "#5ee0ff"), paint(ball(0.1, k * (w + 0.06), f.y, 0, 0.5, 1, 1), "#2c2160")])]; },
  scarf: (s, f) => { const y = Math.max(0.2, f.mouthY - 0.24), r = s.R(y) + 0.02; return [paint(new THREE.TorusGeometry(r, 0.075, 12, 40).rotateX(Math.PI / 2).scale(1, 1, 0.88).translate(0, y, 0), "#ff5d6c"), paint(ball(0.09, 0.2, y - 0.02, s.front(0.2, y) + 0.07), "#d9344a"), ...[0, 1, 2].map((i) => paint(ball(0.075, 0.22 + i * 0.015, y - 0.09 - i * 0.075, s.front(0.2, y) + 0.06, 1, 0.75, 0.5), i % 2 ? "#ffd27a" : "#ff5d6c"))]; },
  cape: (s, f) => { const y = Math.max(0.3, f.mouthY - 0.1), g = new THREE.CylinderGeometry(s.R(y) + 0.05, s.R(0.2) + 0.3, y - 0.02, 26, 6, true, Math.PI / 2 + 0.05, Math.PI - 0.1).scale(1, 1, 0.95).translate(0, y / 2, 0); return [paint(g, "#e8313f"), paint(tube([V(-s.R(y) * 0.96, y, 0.1), V(0, y - 0.13, s.front(0, y - 0.13) + 0.04), V(s.R(y) * 0.96, y, 0.1)], 0.026), "#ffc21a"), paint(ball(0.055, 0, y - 0.13, s.front(0, y - 0.13) + 0.05), "#ffe08a")]; },
};

let clay;
/** Builds one piece for a mascot made by buildMascot and hangs it on the body. */
export function dress(mascot, item) {
  const u = mascot.userData; u.worn?.removeFromParent(); u.worn = null; if (!item) return;
  clay ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide });
  const { s } = u.f, g = new THREE.Group(), add = (list) => g.add(new THREE.Mesh(mergeGeometries(list.map((x) => { const y = x.index ? x.toNonIndexed() : x; if (!y.attributes.normal) y.computeVertexNormals(); return y; })), clay));
  if (HATS[item]) { add(HATS[item]()); const [x, y, z, tilt, size] = HEAD[u.id]; g.position.set(x, y, z); g.rotation.set(item === "bow" ? 0 : -0.06, 0, tilt); g.scale.setScalar(size * (item === "santa" || item === "wizard" ? 1.08 : 1)); }
  else if (ON_FACE[item]) add(ON_FACE[item]({ ...u.f, z: s.front(u.f.x + u.f.gap, u.f.y) }));
  else if (ON_BODY[item]) add(ON_BODY[item](s, u.f));
  else if (item === "helmet") {
    const y = (u.f.y + s.h) / 2 + 0.02, r = s.R(u.f.y) + 0.26;
    add([paint(ringOf(r * 0.8, 0.055, y - r * 0.6), "#e9e4ff"), paint(ball(0.07, r * 0.83, y - r * 0.6, 0), "#ff5d6c"), paint(ball(0.07, -r * 0.83, y - r * 0.6, 0), "#5ee0ff")]);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 22, 0, Math.PI * 2, 0, 2.22).translate(0, y, 0), new THREE.MeshStandardMaterial({ color: "#bfe8ff", roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false })); glass.renderOrder = 3; g.add(glass);
  }
  u.torso.add(g); u.worn = g;
}
