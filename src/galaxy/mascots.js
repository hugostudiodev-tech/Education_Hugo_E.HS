// The twelve zodiac mascots of Hugo Lab in 3D, after our own flat drawings (public/edu/zodiac). © Hugo Studio.
// One unit is half the drawing's width; feet at y = 0, face towards +z. Each mascot is two draw calls: body and pupils.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const DARK = "#3b3431", WHITE = "#ffffff", BLUSH = "#ff9ec0";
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
/** A tube that gets thinner towards its end. */
function horn(points, r0, r1 = 0.01) {
  const g = tube(points, 1), curve = new THREE.CatmullRomCurve3(points), p = g.attributes.position, v = V(0, 0), c = V(0, 0), rows = points.length * 6 + 1;
  for (let i = 0; i < rows; i += 1) { const t = i / (rows - 1); curve.getPointAt(t, c); const r = r0 + (r1 - r0) * t ** 1.3; for (let j = 0; j < 8; j += 1) { const k = i * 8 + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, v.x, v.y, v.z); } }
  g.computeVertexNormals();
  return g;
}

/** Body: a soft dome or an egg, given as a silhouette radius by height; `deep` flattens it front to back. */
function shape({ w = 0.5, h = 1.16, egg = 0, deep = 0.86, lift = 0 }) {
  const R = egg
    ? (y) => { const t = (y - lift) / h * 2 - 1; return Math.abs(t) >= 1 ? 0 : w * (1 - Math.abs(t) ** 2.3) ** (1 / 2.1); }
    : (y) => { const t = Math.min(1, Math.max(0, y / h)); return w * (1 - t ** 3.5) ** 0.46 * (0.93 + 0.13 * Math.sin(Math.min(1, t * 1.7) * Math.PI * 0.62)) * (y < 0.07 ? 0.86 + 0.14 * Math.sqrt(Math.max(0, 1 - ((0.07 - y) / 0.07) ** 2)) : 1); };
  const front = (x, y) => deep * Math.sqrt(Math.max(0, R(y) ** 2 - x * x));
  const profile = [new THREE.Vector2(0, lift)];
  for (let i = 0; i <= 28; i += 1) { const y = lift + h * (1 - Math.cos((i / 28) * Math.PI)) / 2; profile.push(new THREE.Vector2(Math.max(0.0001, R(y)), y)); }
  const lathe = (from = 0, sweep = Math.PI * 2) => new THREE.LatheGeometry(profile, sweep < 6 ? 20 : 38, from, sweep).scale(1, 1, deep);
  // Lay a flat patch on the skin, a hair above it.
  const lay = (g, lift2 = 0.008) => { const p = g.attributes.position; for (let i = 0; i < p.count; i += 1) p.setZ(i, front(p.getX(i), p.getY(i)) + lift2); g.computeVertexNormals(); return g; };
  return { R, front, lathe, lay, h };
}

const disc = (rx, ry, x, y, from = 0, sweep = Math.PI * 2) => new THREE.RingGeometry(0.001, 1, 22, 3, from, sweep).scale(rx, ry, 1).translate(x, y, 0);

/** Where the face sits. Cheeks belong to the body; eyes, brows and mouths move, so `actor` builds them. */
function face(s, parts, { y = 0.8, gap = 0.215, x = 0, mouthY = y - 0.27, cheekY = y - 0.27, wide = 0.42 } = {}) {
  for (const side of [-1, 1]) parts.push(paint(s.lay(disc(0.078, 0.047, x + side * wide, cheekY), 0.006), BLUSH));
  return { s, y, gap, x, mouthY };
}

const ear = (side, x, y, z, color, inner, tilt = 0.25) => [paint(ball(0.13, 0, 0, 0, 1.25, 0.62, 0.35).rotateZ(-side * tilt).translate(side * x, y, z), color), paint(ball(0.08, 0, 0, 0, 1.2, 0.55, 0.3).rotateZ(-side * tilt).translate(side * (x + 0.01), y, z + 0.035), inner)];
const curl = (side, x, y, z, r, turns = 1.35) => Array.from({ length: 20 }, (_, i) => { const t = i / 19, a = Math.PI * 0.75 - t * turns * Math.PI * 2, k = r * (1 - t * 0.78); return V(side * (x + Math.cos(a) * -k), y + Math.sin(a) * k, z + t * 0.09); });
/** Hands float beside the body, like puppets without strings: a mitten, or a pincer for the two with claws. */
const mitten = (side, color) => [paint(ball(0.125, 0, 0, 0, 1, 1.05, 0.8, 16), color), paint(ball(0.055, -side * 0.09, 0.06, 0.03, 1, 1.3, 1, 10), color)];
const pincer = (side, color) => [paint(new THREE.SphereGeometry(0.2, 22, 12, Math.PI / 2 + 0.4, Math.PI * 2 - 0.8).rotateX(-Math.PI / 2).scale(0.92, 1.12, 0.62), color), paint(ball(0.13, 0, -0.04, 0, 0.9, 0.9, 0.5), color)];

const BUILD = {
  aries() {
    const s = shape({}), p = [paint(s.lathe(), "#fbf7ef")], wool = "#ffffff";
    [[0, 1.2, 0.02, 0.17], [-0.19, 1.13, 0.05, 0.15], [0.19, 1.13, 0.05, 0.15], [-0.34, 1, 0, 0.13], [0.34, 1, 0, 0.13], [0, 1.1, 0.22, 0.13], [0, 1.08, -0.22, 0.17], [-0.22, 1.02, -0.2, 0.16], [0.22, 1.02, -0.2, 0.16]].forEach(([x, y, z, r]) => p.push(paint(ball(r, x, y, z), wool)));
    for (const side of [-1, 1]) p.push(paint(horn(curl(side, 0.5, 0.88, 0.02, 0.17), 0.075, 0.03), "#ffc21a"), paint(ball(0.075, ...curl(side, 0.5, 0.88, 0.02, 0.17)[0].toArray()), "#ffc21a"));
    return [p, face(s, p)];
  },
  taurus() {
    const s = shape({}), p = [paint(s.lathe(), "#f3b32a")];
    for (const side of [-1, 1]) { p.push(paint(horn([V(side * 0.18, 1.02), V(side * 0.36, 1.1, 0.02), V(side * 0.52, 1.22, 0.04), V(side * 0.56, 1.42, 0.05)], 0.1, 0.012), "#e8412f"), ...ear(side, 0.52, 0.93, 0.02, "#f3b32a", "#ffb59b", 0.05)); }
    p.push(paint(s.lay(disc(0.3, 0.2, 0, 0.42), 0.006), "#ffe3a8")); for (const side of [-1, 1]) p.push(paint(s.lay(disc(0.026, 0.034, side * 0.12, 0.545), 0.012), "#a8752a"));
    return [p, face(s, p, { mouthY: 0.45, cheekY: 0.56 })];
  },
  geminus() {
    const s = shape({}), p = [paint(s.lathe(Math.PI, Math.PI), "#3f8cf4"), paint(s.lathe(0, Math.PI), "#f25c8a")];
    for (const side of [-1, 1]) { const c = side < 0 ? "#3f8cf4" : "#f25c8a"; p.push(paint(tube([V(side * 0.13, 1.08), V(side * 0.18, 1.24), V(side * 0.27, 1.38)], 0.026), c), paint(ball(0.078, side * 0.29, 1.43, 0), c)); }
    for (let i = 0; i < 13; i += 1) { const y = 0.06 + i * 0.085; if (y > 0.3 && y < 0.58) continue; p.push(paint(ball(0.011, 0, y, s.front(0, y) + 0.004, 1, 1.5, 0.6, 8), "#ffffff")); }
    return [p, face(s, p)];
  },
  cancer() {
    const s = shape({ w: 0.62, h: 0.96, deep: 0.74 }), c = "#f5563a", p = [paint(s.lathe(), c)];
    for (const side of [-1, 1]) { for (let i = 0; i < 3; i += 1) p.push(paint(tube([V(side * 0.52, 0.3 - i * 0.1, 0.06 - i * 0.03), V(side * 0.7, 0.28 - i * 0.11, 0.08), V(side * 0.78, 0.15 - i * 0.07, 0.08)], 0.027), "#d9432a")); }
    [[-0.2, 0.9], [0, 0.94], [0.2, 0.9]].forEach(([x, y]) => p.push(paint(ball(0.03, x, y, 0.12, 1, 0.6, 1, 10), "#ff9c86")));
    return [p, face(s, p, { y: 0.64, wide: 0.46 })];
  },
  leo() {
    const s = shape({}), p = [paint(s.lathe(), "#ff9a2e")];
    for (let i = 0; i < 15; i += 1) { const a = -0.62 + (i / 14) * (Math.PI + 1.24), big = i % 2 ? 0.19 : 0.215; p.push(paint(ball(big, Math.cos(a) * 0.53, 0.68 + Math.sin(a) * 0.53, -0.14, 1, 1, 0.8, 16), i % 2 ? "#e0661c" : "#ea7424")); }
    for (const side of [-1, 1]) p.push(paint(ball(0.11, side * 0.31, 1.13, 0.04), "#ff9a2e"), paint(ball(0.065, side * 0.31, 1.14, 0.13, 1, 1, 0.6), "#ffd23f"));
    [[0, 1.05, 0.045], [-0.12, 1.03, 0.032], [0.12, 1.03, 0.032], [-0.3, 0.17, 0.055], [0.28, 0.12, 0.048], [0.38, 0.32, 0.04], [-0.4, 0.35, 0.036]].forEach(([x, y, r]) => p.push(paint(s.lay(disc(r, r, x, y), 0.006), "#ffd23f")));
    p.push(paint(s.lay(disc(0.25, 0.18, 0, 0.43), 0.006), "#ffdfae"), paint(ball(0.05, 0, 0.59, s.front(0, 0.59) + 0.012, 1.15, 0.75, 0.7), DARK));
    return [p, face(s, p, { mouthY: 0.52 })];
  },
  virgo() {
    const s = shape({}), p = [], body = s.lathe(), hair = "#5a3a2c";
    const at = body.toNonIndexed(), pos = at.attributes.position, col = new Float32Array(pos.count * 3), skin = new THREE.Color("#ffdcc6"), dress = new THREE.Color("#9a5fe6");
    for (let i = 0; i < pos.count; i += 3) { const y = Math.min(pos.getY(i), pos.getY(i + 1), pos.getY(i + 2)); for (let k = 0; k < 3; k += 1) (y < 0.35 ? dress : skin).toArray(col, (i + k) * 3); }
    at.setAttribute("color", new THREE.BufferAttribute(col, 3)); at.deleteAttribute("uv"); p.push(at);
    p.push(paint(ball(0.575, 0, 0.66, -0.13, 1, 1, 0.8, 34), hair), paint(new THREE.SphereGeometry(0.5, 30, 10, 0, Math.PI * 2, 0, 0.86).scale(1.02, 0.92, 0.94).rotateX(0.2).translate(0, 0.72, 0.03), hair), paint(horn([V(0.1, 1.13, 0.2), V(-0.12, 1.1, 0.33), V(-0.33, 0.98, 0.32), V(-0.47, 0.78, 0.18)], 0.1, 0.05), hair), paint(horn([V(0.06, 1.13, 0.2), V(0.22, 1.09, 0.32), V(0.38, 0.97, 0.27), V(0.48, 0.78, 0.14)], 0.09, 0.05), hair));
    for (const side of [-1, 1]) p.push(paint(ball(0.16, side * 0.5, 0.42, -0.02, 0.62, 1.7, 0.9), hair), paint(ball(0.1, 0, 0, 0, 1.15, 0.8, 0.5).rotateZ(side * 0.4).translate(0.3 + side * 0.1, 1.2, 0.22), "#a56bf0"));
    p.push(paint(ball(0.045, 0.3, 1.2, 0.27), "#7c43cf"), paint(tube([V(-0.17, 0.35, s.front(-0.17, 0.35) + 0.01), V(0, 0.25, s.front(0, 0.25) + 0.012), V(0.17, 0.35, s.front(0.17, 0.35) + 0.01)], 0.02), WHITE));
    return [p, face(s, p)];
  },
  libra() {
    const s = shape({}), p = [paint(s.lathe(), "#55c91a")], gold = "#ffc21a";
    p.push(paint(ball(0.13, 0, 1.14, 0, 1.2, 0.4, 1), gold), paint(tube([V(0, 1.14), V(0, 1.3), V(0, 1.5)], 0.024), gold), paint(ball(0.055, 0, 1.52, 0), gold));   // the beam and its pans swing: see RIG
    return [p, face(s, p)];
  },
  scorpius() {
    const s = shape({}), c = "#ffbf1f", p = [paint(s.lathe(), c)];
    [[0.38, 0.86, -0.3, 0.13], [0.46, 1.06, -0.32, 0.12], [0.45, 1.25, -0.3, 0.11], [0.34, 1.4, -0.26, 0.1], [0.19, 1.47, -0.2, 0.09]].forEach(([x, y, z, r], i) => p.push(paint(ball(r, x, y, z), i % 2 ? "#ffcf4a" : "#f5ae0c")));
    p.push(paint(cone(0.075, 0.2).rotateZ(1.95).translate(0.05, 1.44, -0.16), "#c98a12"));
    return [p, face(s, p)];
  },
  sagittarius() {
    const s = shape({}), c = "#c9834a", hair = "#6b432b", p = [paint(s.lathe(), c)];
    for (const side of [-1, 1]) p.push(paint(cone(0.12, 0.27).scale(1, 1, 0.6).rotateZ(-side * 0.32).translate(side * 0.3, 1.13, 0), c), paint(cone(0.07, 0.17).scale(1, 1, 0.5).rotateZ(-side * 0.32).translate(side * 0.3, 1.11, 0.045), "#ffb59b"));
    [[0, 0.5], [-0.09, 0.4], [0.1, 0.36]].forEach(([x, z], i) => p.push(paint(horn([V(x * 0.4, 1.16 - i * 0.01, 0), V(x + 0.05, 1.27 - i * 0.05, 0.16), V(x * 1.7 - 0.05, 1.12 - i * 0.04, z * 0.86), V(x * 2.6 - 0.12, 0.99, z * 0.96)], 0.12, 0.02), hair)));
    for (let i = 0; i < 6; i += 1) p.push(paint(ball(0.14 - i * 0.006, 0, 1.17 - i * 0.15 - i * i * 0.004, -0.06 - i * 0.12 + i * i * 0.008, 0.8, 1, 1), hair));
    p.push(paint(horn([V(0.4, 0.2, -0.1), V(0.6, 0.18, -0.08), V(0.7, 0.34, -0.06), V(0.68, 0.52, -0.05)], 0.045, 0.06), hair), paint(ball(0.075, 0.68, 0.54, -0.05), hair));
    p.push(paint(s.lay(disc(0.28, 0.2, 0, 0.42), 0.006), "#f3cfa6")); for (const side of [-1, 1]) p.push(paint(s.lay(disc(0.026, 0.034, side * 0.12, 0.55), 0.012), "#8a5a34"));
    return [p, face(s, p, { mouthY: 0.45, cheekY: 0.56 })];
  },
  capricornus() {
    const s = shape({}), c = "#ff80b0", p = [paint(s.lathe(), c)];
    for (const side of [-1, 1]) p.push(paint(horn(curl(side, 0.36, 1.2, -0.04, 0.2), 0.062, 0.022), "#fff6ea"), paint(ball(0.062, ...curl(side, 0.36, 1.2, -0.04, 0.2)[0].toArray()), "#fff6ea"), ...ear(side, 0.56, 0.9, 0.02, c, "#ffc4dc", 0.12));
    p.push(paint(cone(0.1, 0.24).scale(1, 1, 0.55).rotateX(Math.PI).translate(0, 0.17, s.front(0, 0.2) + 0.03), "#fffaf2"));
    return [p, face(s, p)];
  },
  aquarius() {
    const s = shape({ w: 0.56, h: 0.96, egg: 1, lift: 0.06, deep: 0.88 }), c = "#3d9be9", p = [paint(s.lathe(), c)];
    p.push(paint(new THREE.CylinderGeometry(0.3, 0.24, 0.09, 30).translate(0, 0.05, 0), "#2f83cc"), paint(new THREE.CylinderGeometry(0.2, 0.26, 0.24, 30, 1, true).translate(0, 1.08, 0), c), paint(new THREE.TorusGeometry(0.21, 0.038, 12, 30).rotateX(Math.PI / 2).translate(0, 1.2, 0), "#56aef5"), paint(new THREE.CircleGeometry(0.2, 26).rotateX(-Math.PI / 2).translate(0, 1.19, 0), "#8fe3ff"));
    p.push(paint(tube([V(0.36, 0.92), V(0.6, 1.02), V(0.72, 0.8), V(0.62, 0.52), V(0.48, 0.42)], 0.05), "#2f83cc"), paint(horn([V(-0.3, 0.9), V(-0.46, 1.06), V(-0.56, 1.24)], 0.1, 0.05), c));
    return [p, face(s, p, { y: 0.66, mouthY: 0.42, cheekY: 0.42 })];
  },
  pisces() {
    const s = shape({ w: 0.6, h: 0.94, egg: 1, lift: 0.05, deep: 0.72 }), c = "#9d7cf2", fin = "#7f5fe0", p = [paint(s.lathe(), c)];
    const flat = (points, z = 0) => { const sh = new THREE.Shape(new THREE.CatmullRomCurve3(points.map(([x, y]) => V(x, y)), true, "catmullrom", 0.45).getPoints(30).map((v) => new THREE.Vector2(v.x, v.y))); return new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, steps: 1 }).translate(0, 0, z - 0.025); };
    p.push(paint(flat([[0.44, 0.52], [0.68, 0.76], [0.92, 0.9], [0.8, 0.52], [0.92, 0.14], [0.68, 0.28]]), fin), paint(flat([[-0.2, 0.88], [-0.06, 1.12], [0.14, 1.22], [0.34, 1.16], [0.24, 0.98], [0.22, 0.82]]), fin), paint(ball(0.13, 0.28, 0.22, 0.36, 1.3, 0.55, 0.4).rotateZ(-0.2), fin));
    return [p, face(s, p, { x: -0.1, y: 0.66, mouthY: 0.42, cheekY: 0.42, wide: 0.36 })];
  },
};

/** Water: a glossy band whose swells travel along it. Thickness and light both run with `time`. */
function waterSkin() {
  const m = new THREE.MeshStandardMaterial({ color: "#5cc6ff", roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.86, depthWrite: false }), u = { time: { value: 0 } };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.time = u.time;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float time;varying vec2 vRun;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRun=uv;float run=uv.x*46.-time*9.;float swell=.5+.5*sin(run)+.35*sin(uv.x*83.-time*13.+uv.y*6.283)+.3*sin(uv.x*19.-time*5.);float ends=smoothstep(0.,.05,uv.x)*(1.-smoothstep(.93,1.,uv.x));transformed+=normal*(.034*swell*ends-.03*(1.-ends));transformed.y+=.02*sin(uv.x*30.-time*6.);");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float time;varying vec2 vRun;").replace("#include <opaque_fragment>", "float glint=pow(.5+.5*sin(vRun.x*62.-time*12.+sin(vRun.y*6.283)*1.7),7.);float edge=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.);outgoingLight=mix(outgoingLight*mix(vec3(.5,.75,1.),vec3(1.15),.5+.5*sin(vRun.x*46.-time*9.)),vec3(.93,1.,1.),clamp(glint*.75+edge*.55,0.,.92));diffuseColor.a*=mix(.62,1.,clamp(edge+glint,0.,1.));\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "water-run"; m.userData = u;
  return m;
}

/** Parts that move by themselves. Each returns its own per-frame step. */
const RIG = {
  // The scales hang from a pivot: the beam tips with every step, the pans swing below it and stay level.
  libra(torso, skin) {
    const gold = "#ffc21a", beam = new THREE.Group(), pans = [], o = { tip: 0.16, tipV: 0, swing: 0, swingV: 0 }; beam.position.set(0, 1.5, 0); torso.add(beam);
    beam.add(new THREE.Mesh(paint(tube([V(-0.42, 0), V(0, 0.045), V(0.42, 0)], 0.026), gold), skin));
    for (const k of [-1, 1]) {
      const pan = new THREE.Group(), g = [paint(ball(0.036, 0, 0, 0), gold), paint(new THREE.SphereGeometry(0.17, 22, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.55, 1).translate(0, -0.28, 0), gold), paint(new THREE.CircleGeometry(0.168, 22).rotateX(-Math.PI / 2).translate(0, -0.282, 0), "#ffe08a")];
      for (let i = 0; i < 3; i += 1) { const a = i * 2.094 + 0.5; g.push(paint(tube([V(0, 0), V(Math.cos(a) * 0.08, -0.14, Math.sin(a) * 0.08), V(Math.cos(a) * 0.16, -0.28, Math.sin(a) * 0.16)], 0.008), "#c9931a")); }
      pan.position.x = k * 0.42; pan.add(new THREE.Mesh(mergeGeometries(g), skin)); beam.add(pan); pans.push(pan);
    }
    return (t, dt, u) => {
      o.tipV += ((-u.leanV * 0.16 + Math.sin(t * 1.3 + u.seed) * 0.1 - o.tip) * 34 - o.tipV * 2.6) * dt; o.tip = Math.max(-0.5, Math.min(0.5, o.tip + o.tipV * dt));
      o.swingV += ((u.sway.x * 2.6 - u.lean * 0.6 - o.swing) * 42 - o.swingV * 2.2) * dt; o.swing = Math.max(-0.9, Math.min(0.9, o.swing + o.swingV * dt));
      beam.rotation.z = o.tip; pans.forEach((pan, i) => { pan.rotation.z = -o.tip - u.lean + o.swing * (i ? 1 : 0.86); pan.rotation.x = u.sway.z * 1.4 + Math.sin(t * 2.2 + i) * 0.04; });
    };
  },
  // Water leaves the spout, curls once around the jug and runs back in at the top.
  aquarius(torso) {
    const path = new THREE.CatmullRomCurve3([V(-0.55, 1.2, 0), V(-0.68, 1.36, 0.05), V(-0.86, 1.2, 0.14), V(-0.93, 0.74, 0.3), V(-0.7, 0.24, 0.66), V(0, 0.1, 0.86), V(0.74, 0.3, 0.6), V(0.98, 0.74, 0), V(0.62, 1.08, -0.56), V(0, 1.36, -0.6), V(-0.16, 1.56, -0.24), V(-0.04, 1.5, 0), V(0, 1.2, 0)], false, "centripetal");
    const skin = waterSkin(), stream = new THREE.Mesh(new THREE.TubeGeometry(path, 150, 0.036, 9), skin), N = 22, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: "#9fe4ff", roughness: 0.05, transparent: true, opacity: 0.9 }), N);
    stream.renderOrder = 2; drops.frustumCulled = false; torso.add(stream, drops); const at = V(0, 0), way = V(0, 0), up = V(0, 1), turn = new THREE.Quaternion(), size = V(1, 1, 1), mat = new THREE.Matrix4();
    return (t) => {
      skin.userData.time.value = t;
      for (let i = 0; i < N; i += 1) { const a = (i * 0.618) % 1, life = (t * (0.55 + a * 0.4) + i * 0.37) % 1, u = 0.03 + ((i / N + t * 0.055) % 1) * 0.9; path.getPointAt(u, at); path.getTangentAt(u, way); const side = Math.sin(i * 12.9) > 0 ? 1 : -1; at.addScaledVector(way, life * 0.16); at.x += side * life * 0.1 * Math.cos(i); at.z += life * 0.09 * Math.sin(i * 3); at.y += 0.17 * life - 0.42 * life * life; way.y += 0.3 - life * 1.2; turn.setFromUnitVectors(up, way.normalize()); const r = (0.013 + a * 0.017) * Math.sin(Math.min(1, life * 1.15) * Math.PI) ** 0.5; mat.compose(at, turn, size.set(r, r * 1.65, r)); drops.setMatrixAt(i, mat); }
      drops.instanceMatrix.needsUpdate = true;
    };
  },
  // Bubbles leave the mouth, wobble up and pop.
  pisces(torso) {
    const N = 6, balls = Array.from({ length: N }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: "#d9ccff", roughness: 0.05, transparent: true, opacity: 0.55 })); torso.add(m); return m; });
    return (t) => balls.forEach((m, i) => { const k = (t * 0.32 + i / N) % 1, r = (0.022 + (i % 3) * 0.014) * Math.min(1, k * 5) * (k > 0.94 ? 1.35 : 1); m.position.set(-0.6 - 0.12 * Math.sin(k * 7 + i), 0.5 + k * 1.05, 0.22 + 0.06 * Math.cos(k * 9 + i)); m.scale.set(r * (1 + 0.1 * Math.sin(t * 9 + i)), r, r); m.material.opacity = k > 0.94 ? (1 - k) * 9 : 0.55; });
  },
};

export { paint, ball, tube, cone, V };
export const ZODIAC = Object.keys(BUILD);
export const COLORS = { aries: "#ffd9a0", taurus: "#f3b32a", geminus: "#8f7bf0", cancer: "#ff6a4d", leo: "#ff9a2e", virgo: "#b684ff", libra: "#7be04a", scorpius: "#ffcf3a", sagittarius: "#e09a5e", capricornus: "#ff80b0", aquarius: "#4fb4ff", pisces: "#a98bff" };

const FEET = { aries: "#4a4038", taurus: "#a8752a", geminus: ["#2f6fd0", "#cf3f6c"], leo: "#d9741c", virgo: "#7c43cf", libra: "#3f9c12", scorpius: "#d99a10", sagittarius: "#6b432b", capricornus: "#d95a8c", aquarius: "#2f83cc" };   // the crab has legs, the fish has none
const HAND = { aries: "#fff1da", taurus: "#ffcb57", geminus: ["#6aa8ff", "#ff86aa"], cancer: "#ff6a4d", leo: "#ffb45a", virgo: "#ffdcc6", libra: "#7be04a", scorpius: "#ffcf3a", sagittarius: "#dba067", capricornus: "#ffa3c6", aquarius: "#6bbcff", pisces: "#b9a0ff" };
const both = (v, side) => (Array.isArray(v) ? v[side < 0 ? 0 : 1] : v);

/** Soft clay with a coloured rim. `soft` parts (ears, tails, manes, antennae) lag behind the body and can be singed. */
function clay(moving) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0, side: THREE.DoubleSide }), u = { sway: { value: new THREE.Vector3() }, beat: { value: 0 }, char: { value: 0 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    if (moving) {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float soft;uniform vec3 sway;uniform float beat;varying float vSoft;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSoft=soft;transformed+=soft*(sway+vec3(sin(beat*3.1+position.y*5.),cos(beat*2.3+position.x*5.)*.6,sin(beat*2.7+position.y*4.))*.03);");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float char;varying float vSoft;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.026,.03),char*smoothstep(.03,.2,vSoft));");
    }
    sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "float rim = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.6); outgoingLight += rim * mix(vec3(.55, .3, 1.), vec3(.2, .75, 1.), smoothstep(-.6, .6, normal.x)) * .7;\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => (moving ? "clay-soft" : "clay"); m.userData = u;
  return m;
}
let hard;

export function buildMascot(id) {
  hard ||= clay(false);
  const [parts, f] = BUILD[id](), { s } = f, root = new THREE.Group(), torso = new THREE.Group(), skin = clay(true), part = (list, x, y, z, parent = torso) => { const m = new THREE.Mesh(list.length > 1 ? mergeGeometries(list) : list[0], hard); m.position.set(x, y, z); parent.add(m); return m; };
  parts.forEach((g) => { if (!g.attributes.normal) g.computeVertexNormals(); });
  const body = mergeGeometries(parts), p = body.attributes.position, soft = new Float32Array(p.count);
  for (let i = 0; i < p.count; i += 1) { const y = p.getY(i), out = Math.hypot(p.getX(i), p.getZ(i) / 0.86) - Math.max(0, s.R(Math.min(y, s.h))) * 1.04 - 0.03; soft[i] = Math.min(1, Math.max(0, out) * 1.5 + Math.max(0, y - s.h - 0.02) * 1.2); }
  body.setAttribute("soft", new THREE.BufferAttribute(soft, 1)); torso.add(new THREE.Mesh(body, skin)); root.add(torso);
  const eyes = [], brows = [], hands = [], feet = [];
  for (const side of [-1, 1]) {
    const ex = f.x + side * f.gap, ez = s.front(ex, f.y), eye = part([paint(ball(0.142, 0, 0, 0, 1, 1, 0.5, 20), WHITE)], ex, f.y, ez - 0.012);
    eye.userData.pupil = part([paint(ball(0.062, 0, 0, 0, 1, 1, 0.42, 14), DARK), paint(ball(0.018, 0.02, 0.024, 0.024, 1, 1, 0.6, 10), WHITE)], 0, 0, 0.06, eye); eyes.push(eye);
    brows.push(part([paint(tube([V(-0.085, -0.014), V(0, 0.018, 0.01), V(0.085, -0.014)], 0.021), DARK)], ex, f.y + 0.2, s.front(ex, f.y + 0.2) + 0.05));
    const hand = part(id === "cancer" || id === "scorpius" ? pincer(side, both(HAND[id], side)) : mitten(side, both(HAND[id], side)), side * 0.6, 0.34, 0.14); hand.userData.v = V(0, 0); hands.push(hand);
    if (FEET[id]) feet.push(part([paint(ball(0.14, 0, 0.01, 0.03, 1, 0.62, 1.25, 16), both(FEET[id], side))], side * 0.22, 0.07, 0.06, root));
  }
  const at = (list) => list.map((g) => g.translate(-f.x, -f.mouthY, 0)), mouth = (list) => part(at(list), f.x, f.mouthY, 0), curve = (dir) => [paint(tube([-1, -0.5, 0, 0.5, 1].map((k) => { const x = f.x + k * 0.11, y = f.mouthY - 0.06 - dir * k * k * 0.05; return V(x, y, s.front(x, y) + 0.012); }), 0.018), DARK)];
  const mouths = {
    open: mouth([paint(s.lay(disc(0.172, 0.18, f.x, f.mouthY, Math.PI, Math.PI), 0.012), DARK), paint(s.lay(new THREE.PlaneGeometry(0.262, 0.05, 10, 2).translate(f.x, f.mouthY - 0.029, 0), 0.019), WHITE), paint(s.lay(disc(0.07, 0.055, f.x, f.mouthY - 0.118), 0.018), "#d9705c")]),
    sad: mouth(curve(1)), smile: mouth(curve(-1)), wow: mouth([paint(s.lay(disc(0.1, 0.125, f.x, f.mouthY - 0.05), 0.012), DARK), paint(s.lay(disc(0.06, 0.05, f.x, f.mouthY - 0.11), 0.017), "#d9705c")]),
  };
  const lift = feet.length ? 0.07 : id === "pisces" ? 0.1 : 0; torso.position.y = lift;
  root.userData = { id, f, torso, skin, eyes, brows, hands, feet, mouths, lift, wide: s.R(0.4) / 0.5, seed: ZODIAC.indexOf(id) * 1.7, squash: 0, squashV: 0, lean: 0, leanV: 0, pitch: 0, lid: 1, tilt: 0, open: 0, was: V(0, 0), sway: V(0, 0), swayV: V(0, 0), hop: 0, hopH: 0, rig: RIG[id]?.(torso, hard) };
  return root;
}

const s1 = Math.sin, c1 = Math.cos;
/** Hand places by gesture: side (-1 left, 1 right), time, walking pace → x (outwards), y, z. */
const GESTURE = {
  rest: (k, t) => [0.62, 0.36 + s1(t * 2 + k) * 0.02, 0.16], wave: (k, t) => (k > 0 ? [0.8 + s1(t * 13) * 0.13, 1.1, 0.24] : [0.64, 0.4, 0.2]), cheer: (k, t) => [0.66, 1.2 + s1(t * 15 + k * 1.2) * 0.12, 0.14],
  run: (k, t, w) => [0.56, 0.46 + s1(t * w + k * 1.57) * 0.1, s1(t * w + k * 1.57 + 1.57) * 0.34], point: (k) => (k > 0 ? [0.56, 0.74, 0.68] : [0.62, 0.36, 0.1]), type: (k, t) => [0.24, 0.44 + Math.abs(s1(t * 15 + k * 1.4)) * 0.14, 0.72],
  think: (k) => (k > 0 ? [0.12, 0.36, 0.64] : [0.6, 0.3, 0.2]), cover: () => [0.24, 0.82, 0.66], fly: (k, t) => (k > 0 ? [0.42, 1.36, 0.3] : [0.7, 0.5 + s1(t * 4) * 0.05, -0.1]), droop: () => [0.54, 0.16, 0.2], push: () => [0.36, 0.56, 0.72],
  rub: (k, t) => [0.4 + s1(t * 24) * 0.22, 0.95, 0.5], shrug: () => [0.8, 0.66, 0.34], warm: (k, t) => [0.34, 0.5 + s1(t * 5 + k) * 0.03, 0.74], flail: (k, t) => [0.74 + s1(t * 21 + k) * 0.12, 0.95 + s1(t * 25 + k * 2) * 0.32, 0.2], snip: (k, t) => [0.72, 0.98 + Math.max(0, s1(t * 10 + k)) * 0.14, 0.2], swim: (k, t) => [0.7, 0.5 + s1(t * 7) * 0.25, 0.16 + c1(t * 7) * 0.12],
};
const MOOD = {   // lid, brow lift, brow tilt (inner end up), mouth
  happy: [1, 0, 0, "open"], joy: [1.06, 0.06, 0.08, "open"], calm: [0.94, 0, 0, "smile"], sad: [0.66, 0.02, 0.45, "sad"], wow: [1.24, 0.1, 0.18, "wow"], angry: [0.76, -0.045, -0.5, "wow"], proud: [0.52, 0.05, -0.12, "smile"], doze: [0.1, -0.02, 0.1, "smile"],
};
const LOOK = { x: 0, y: 0 };
const spring = (o, key, goal, k, damp, dt) => { o[`${key}V`] += ((goal - o[key]) * k - o[`${key}V`] * damp) * dt; o[key] += o[`${key}V`] * dt; };

/** One frame of acting. Everything overshoots a little and settles: that is what makes it a cartoon. */
export function perform(m, t, dt, { gesture = "rest", mood = "happy", talk = false, walk = 0, gaze = LOOK, lean = 0, pitch = 0, dizzy = 0, char = 0 } = {}) {
  const u = m.userData, ease = (r) => 1 - Math.exp(-r * dt), pace = walk ? 9 + walk * 5 : 12, [lid, up, tilt, shape] = MOOD[mood] || MOOD.happy;
  if (u.hop > 0) { u.hop += dt / (0.36 + u.hopH * 0.24); if (u.hop >= 1) { u.hop = 0; u.squashV = -3.2 - u.hopH * 2; } }
  const air = u.hop > 0 ? 4 * u.hop * (1 - u.hop) * u.hopH : 0;
  spring(u, "squash", (u.hop > 0 ? 0.12 : 0) + s1(t * 2.1 + u.seed) * 0.014 + (walk ? Math.abs(s1(t * pace)) * 0.05 : 0), 240, 15, dt); spring(u, "lean", lean + (walk ? s1(t * pace) * 0.07 : s1(t * 0.8 + u.seed) * 0.02), 90, 10, dt); u.pitch += (pitch - u.pitch) * ease(9);
  const q = Math.max(0.55, Math.min(1.45, 1 + u.squash)), side = 1 / Math.sqrt(q); u.torso.scale.set(side, q, side); u.torso.rotation.set(u.pitch, 0, u.lean); u.torso.position.y = u.lift + air + (walk ? Math.abs(s1(t * pace)) * 0.07 : 0);
  // Ears, tails and antennae trail behind any movement of the whole figure.
  const now = m.getWorldPosition(new THREE.Vector3()); now.y += air; const inv = 1 / Math.max(dt, 0.008), local = now.clone().sub(u.was).multiplyScalar(-inv * 0.05).clampLength(0, 0.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), -m.rotation.y); u.was.copy(now);
  u.swayV.addScaledVector(local.sub(u.sway), 150 * dt).multiplyScalar(Math.exp(-7 * dt)); u.sway.addScaledVector(u.swayV, dt).clampLength(0, 0.6); const w = u.skin.userData; w.sway.value.copy(u.sway); w.sway.value.x -= u.leanV * 0.05; w.beat.value = t + u.seed; w.char.value += (char - w.char.value) * ease(char > w.char.value ? 1.6 : 0.9);
  const place = GESTURE[gesture] || GESTURE.rest; u.hands.forEach((h, i) => { const k = i ? 1 : -1, [x, y, z] = place(k, t + u.seed, pace), v = h.userData.v; v.x += ((k * x * u.wide - h.position.x) * 230 - v.x * 17) * dt; v.y += ((y - h.position.y) * 230 - v.y * 17) * dt; v.z += ((z - h.position.z) * 230 - v.z * 17) * dt; h.position.addScaledVector(v, dt); h.rotation.z = -k * (h.position.y - 0.36) * 0.6 + v.x * 0.03; });
  u.feet.forEach((g, i) => { const k = i ? 1 : -1, ph = t * pace + (i ? 0 : Math.PI), out = u.f.s.R(0.12) * 0.46; g.position.set(k * out, walk ? 0.07 + Math.max(0, s1(ph)) * 0.16 : 0.07 + air * 0.93, walk ? c1(ph) * 0.24 : gesture === "fly" ? -0.2 : 0.09); g.rotation.x = walk ? -s1(ph) * 0.5 : gesture === "fly" ? 0.9 : air ? 0.4 : 0; });
  const beat = (t * 0.27 + u.seed * 0.37) % 1, blink = beat > 0.968 ? Math.abs((beat - 0.984) / 0.016) : 1; u.lid += (lid - u.lid) * ease(16); u.tilt += (tilt - u.tilt) * ease(14);
  u.eyes.forEach((e, i) => { e.scale.y = Math.max(0.07, u.lid * blink); const pu = e.userData.pupil, a = t * 13 + i * 2.4; pu.position.x = dizzy ? c1(a) * 0.05 : (i ? -0.02 : 0.02) + Math.max(-1, Math.min(1, gaze.x)) * 0.05; pu.position.y = dizzy ? s1(a) * 0.05 : -0.012 + Math.max(-1, Math.min(1, gaze.y)) * 0.05; });
  u.brows.forEach((b, i) => { b.position.y = u.f.y + 0.2 + up * 1.2; b.rotation.z = (i ? -1 : 1) * (u.tilt + 0.2); });
  const say = talk ? 0.25 + Math.abs(s1(t * 17) * s1(t * 7.3 + 1)) * 0.95 : shape === "open" ? 0.86 : 1; u.open += (say - u.open) * ease(30); const show = talk ? (shape === "open" || shape === "smile" ? "open" : "wow") : shape;
  for (const k in u.mouths) { const o = u.mouths[k]; o.visible = k === show; o.scale.set(talk ? 1.08 - u.open * 0.14 : 1, k === "open" || k === "wow" ? Math.max(0.16, u.open) : 1, 1); }
  u.rig?.(t, dt, u);
}
/** A jump of its own accord, `h` high. */
export const jump = (m, h = 0.6) => { const u = m.userData; u.hop = 0.001; u.hopH = h; u.squashV = 3.4; };
/** A knock: negative squashes, positive stretches. */
export const kick = (m, v = -4) => { m.userData.squashV += v; };
