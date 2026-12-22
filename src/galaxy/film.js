// The opening film, about forty seconds, cut like a trailer. Hugo Studio's drop falls and opens the galaxy, twelve comets come
// in from far away and burst, then every friend gets a close-up of their own, each one throwing the last out of the picture;
// at the end all twelve rain down together.
import * as THREE from "three";
import { COLORS } from "./mascots";

const DROP = 1.15, COMETS = 2.5, CAST = 7, GAP = 2.5, IN = 0.55;
export const ENTRANCE = ["geminus", "aries", "taurus", "cancer", "leo", "virgo", "libra", "sagittarius", "scorpius", "capricornus", "aquarius", "pisces"];
const GROUP = CAST + 12 * GAP;
export const FILM = GROUP + 3.6;
// For each: where they come from [x, y, z], pose while arriving, then pose while talking, camera [from angle, to angle, height, roll].
const SHOT = {
  geminus: [[0, 7, 3.4], { gesture: "flail", mood: "wow" }, { gesture: "wave", mood: "joy" }, [0, 0.16, 0.2, 0]],
  aries: [[-5, 0, 4], { gesture: "run", mood: "angry", walk: 1.8 }, { gesture: "type", mood: "joy" }, [-0.5, 0.2, 0.1, -0.12]],
  taurus: [[0, 8, 0], { gesture: "rest", mood: "doze" }, { gesture: "shrug", mood: "calm" }, [0.3, 0.05, -0.7, 0.05]],
  cancer: [[6, 0, 0], { gesture: "snip", mood: "happy", walk: 2 }, { gesture: "snip", mood: "joy" }, [0.35, -0.3, 0.5, 0.1]],
  leo: [[0, 0, -16], { gesture: "fly", mood: "angry", pitch: 0.6 }, { gesture: "push", mood: "angry", pitch: -0.1 }, [-0.2, 0.25, -0.5, -0.06]],
  virgo: [[1.5, 6, -2], { gesture: "rest", mood: "proud" }, { gesture: "rub", mood: "proud" }, [0.5, -0.1, 0.5, 0]],
  libra: [[-1, 8, 0], { gesture: "flail", mood: "wow" }, { gesture: "point", mood: "joy" }, [-0.25, 0.3, 0.2, 0.14]],
  sagittarius: [[7, 0, -3], { gesture: "run", mood: "joy", walk: 2 }, { gesture: "run", mood: "joy", walk: 1.8 }, [0.75, 0.55, -0.2, -0.08]],
  scorpius: [[-6, 0, 1], { gesture: "snip", mood: "angry", walk: 1.8 }, { gesture: "snip", mood: "proud" }, [-0.4, 0.15, 0.3, 0.1]],
  capricornus: [[-3, -5, 0], { gesture: "cheer", mood: "joy" }, { gesture: "cheer", mood: "proud" }, [0.2, -0.35, -0.6, 0]],
  aquarius: [[5, 0, 2], { gesture: "run", mood: "wow", walk: 1.7 }, { gesture: "cheer", mood: "joy" }, [-0.3, 0.3, 0.2, 0.08]],
  pisces: [[4, 3, -8], { gesture: "swim", mood: "joy" }, { gesture: "swim", mood: "joy" }, [0.4, -0.4, 0.3, -0.1]],
};
const S = new THREE.Vector3(), T = new THREE.Vector3(), P = new THREE.Vector3(), done = new Set(); let comets = null, rings = null, last = 99;
const out3 = (u) => 1 - (1 - u) ** 3, back = (u) => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;

export function direct(t, dt, a) {
  const { cast, put, seat, SIZE, wide, clamp, lerp, smoothstep, sky, spot, look } = a, u01 = (x) => clamp(x, 0, 1), once = (key, when, fn) => { if (t >= when && !done.has(key)) { done.add(key); fn(); } }, rnd = (n) => (Math.random() - 0.5) * 2 * n;
  if (t < last) { done.clear(); [...(comets || []), ...(rings || [])].forEach((s) => a.scene.remove(s)); comets = rings = null; } last = t;
  if (!comets) {
    comets = ENTRANCE.map((id) => { const s = a.sprite(COLORS[id], 1.5, 0.9); s.visible = false; a.scene.add(s); return s; });
    rings = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.955, 1, 72, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.visible = false; m.userData.life = 0; a.scene.add(m); return m; });
  }
  const wave = (p, color, reach = 6, tilt = 1.25, long = 0.8) => { const m = rings.find((x) => x.userData.life <= 0) || rings[0]; m.userData = { life: 1, reach, long }; m.position.copy(p); m.rotation.set(-tilt, 0, 0); m.material.color.set(color).multiplyScalar(1.5); };
  rings.forEach((m) => { const u = m.userData; u.life -= dt / (u.long || 1); m.visible = u.life > 0; if (m.visible) { m.scale.setScalar(0.3 + out3(1 - u.life) * u.reach); m.material.opacity = u.life ** 1.6; } });

  /* 1. The drop touches the surface: the splash turns into a galaxy. */
  const open = u01((t - DROP) / 2.6), grow = out3(open);
  once("splash", DROP, () => { a.onCue("splash"); a.flash(0.55); a.shake(0.12); P.set(0, 0, 0); wave(P, "#39c3ff", 9, 1.1, 1.5); for (let i = 0; i < 90; i += 1) { const r = Math.random() * 6.283; a.puff(new THREE.Vector3(0, 0, 0.5), new THREE.Vector3(Math.cos(r) * 3 * Math.random(), 2 + Math.random() * 4, Math.sin(r) * 2), [a.tone("#eafcff"), a.tone("#39c3ff"), a.tone("#1246b8")], { big: 0.22, fade: 1.2, fall: 7, drag: 0.2 }); } });
  once("ripple", DROP + 0.25, () => wave(P.set(0, 0, 0), "#8a5bff", 12, 1.1, 1.7));
  sky.shell.material.uniforms.open.value = grow; [sky.spiral, sky.core, sky.halo].forEach((m) => { m.visible = open > 0; }); sky.spiral.material.uniforms.grow.value = sky.arms.material.uniforms.grow.value = Math.max(0.001, grow);
  sky.core.material.opacity = 0.2 * grow + 1.2 * open * (1 - open); sky.halo.material.opacity = 0.12 * grow; sky.far.material.opacity = grow; sky.dust.material.uniforms.loud.value = grow; sky.gas.forEach((m) => { m.material.opacity = 0.15 * grow; });

  /* 2. Twelve comets: a far flock, a wheel round the core, then one burst after another. */
  const wx = wide() ? 4.4 : 1.95, wy = wide() ? 2.5 : 3;
  comets.forEach((s, i) => {
    const u = u01((t - COMETS - i * 0.06) / 2.7), boom = COMETS + 2.85 + i * 0.09; s.visible = u > 0 && t < boom; if (!s.visible) { if (t >= boom && t < boom + 1) once(`boom${i}`, boom, () => { a.burst(s.position, COLORS[ENTRANCE[i]], 34, 5); a.onCue("boom", i); a.shake(0.06); if (i % 4 === 0) wave(s.position, COLORS[ENTRANCE[i]], 3, 0.2, 0.6); if (i === 11) a.flash(0.7); }); return; }
    const e = u * u * (3 - 2 * u), ang = (i / 12) * Math.PI * 2 + (1 - e) * 7.5, far = 1 - e, r = 1 + far * 3.4 - 0.75 * smoothstep(u, 0.75, 0.93) * (1 - smoothstep(u, 0.94, 1)); s.position.set(Math.cos(ang) * wx * r + Math.sin(u * 6 + i) * far * 3, Math.sin(ang) * wy * r + 0.5 + far * 4, -62 * far ** 1.4); s.scale.setScalar(1 + Math.sin(t * 20 + i) * 0.15);
    for (let k = 0; k < 2; k += 1) a.puff(s.position, new THREE.Vector3(rnd(0.2), rnd(0.2), rnd(0.2)), [a.tone(COLORS[ENTRANCE[i]]), a.tone(COLORS[ENTRANCE[i]])], { big: 0.46, grow: -0.36, fade: 0.62 });
  });

  /* 3. Close-ups. */
  const n = Math.floor((t - CAST) / GAP), big = wide() ? 1.5 : 1.62, base = wide() ? -0.75 : -0.55; sky.shell.material.uniforms.dye.value += ((n >= 0 && n < 12 ? 0.5 : 0) - sky.shell.material.uniforms.dye.value) * (1 - Math.exp(-4 * dt));
  if (n >= 0 && n < 12) {
    const id = ENTRANCE[n], c = cast[id], t0 = CAST + n * GAP, s = t - t0, [from, coming, stay] = SHOT[id], u = u01(s / IN), color = COLORS[id]; sky.shell.material.uniforms.tint.value.lerp(a.tone(color), 1 - Math.exp(-5 * dt));
    const e = id === "geminus" || id === "taurus" || id === "libra" ? u * u : out3(u); T.set(lerp(from[0], 0, e), lerp(from[1], 0, e) + base, lerp(from[2], 0, e)); let want = u < 1 ? coming : stay, turn = u < 1 && Math.abs(from[0]) > 3 && id !== "cancer" ? (from[0] < 0 ? 1.2 : -1.2) * (1 - u * 0.6) : 0;
    once(`in${n}`, t0 + 0.05, () => { a.onCue("name", id); if (n) c.spin = 0; });
    once(`hit${n}`, t0 + IN, () => { a.kick(c.body, id === "taurus" ? -9 : -5.5); a.onCue("land", id); P.set(0, base + 0.05, 0); wave(P, color, id === "taurus" ? 9 : 5); a.burst(P, color, id === "taurus" ? 80 : 40, 4); a.shake(id === "taurus" ? 0.4 : id === "aries" ? 0.32 : 0.14); if (id === "aries" || id === "leo") a.flash(0.4); if (id === "taurus") wave(P, "#ffffff", 13, 1.25, 1.2); });
    if (u < 1) for (let k = 0; k < 3; k += 1) a.puff(P.copy(T).add(S.set(rnd(0.5), 0.6 + rnd(0.6), rnd(0.3))), new THREE.Vector3(rnd(0.3), rnd(0.3), rnd(0.3)), [a.tone("#ffffff"), a.tone(color)], { big: 0.4, grow: -0.3, fade: 0.5 });
    const act = s - IN, mid = P.set(0, base + 0.75 * big, 0).clone();
    // Everybody's own effect shows what they are talking about.
    if (act > 0) {
      if (id === "geminus") { once("g2", t0 + 1.3, () => { a.jump(c.body, 0.45); wave(mid, "#ff86aa", 5, 0.1); }); }
      else if (id === "aries") { if (Math.random() < 0.5) a.puff(S.set(rnd(1.6), base + 0.4, 0.8).clone(), new THREE.Vector3(rnd(0.2), 2.4, 0), [a.tone("#eafff6"), a.tone("#39ffb0")], { big: 0.16, fade: 1.2, drag: 0.3 }); once("a2", t0 + 1.35, () => { a.jump(c.body, 0.4); a.burst(mid, "#39ffb0", 60, 5); }); }
      else if (id === "cancer") { T.x += Math.sin(act * 4) * 0.35; if (Math.floor(act * 3) !== Math.floor((act - dt) * 3)) a.burst(S.set(T.x + 0.9, base + 1.7, 0.4), "#ff6a4d", 18, 2.6); want = { ...stay, walk: 1.2 }; }
      else if (id === "leo") { a.shake(act < 0.9 ? 0.07 : 0); for (let k = 0; k < 4; k += 1) { const r = Math.random() * 6.283, q = 1.5 + rnd(0.15); a.flame(S.set(Math.cos(r) * q, base + 1 + Math.sin(r) * q, -0.3).clone(), 0.95); } once("l2", t0 + IN + 0.1, () => wave(mid, "#ff7a1e", 8, 0.05, 0.9)); }
      else if (id === "virgo") { turn = Math.sin(act * 2.4) * 0.5; for (let k = 0; k < 2; k += 1) { const r = act * 5 + k * Math.PI; a.puff(S.set(Math.cos(r) * 1.35, base + 0.2 + act * 1.1, Math.sin(r) * 1.35).clone(), new THREE.Vector3(0, 0.3, 0), [a.tone("#ffffff"), a.tone("#c18cff")], { big: 0.34, grow: -0.24, fade: 1 }); } }
      else if (id === "libra") { want = { ...stay, lean: Math.sin(act * 7) * 0.26 }; for (const k of [-1, 1]) { const x = k * (1.7 - Math.abs(Math.sin(act * 3.1)) * 1.6); a.puff(S.set(x, base + 2.7, 0.2).clone(), new THREE.Vector3(rnd(0.2), rnd(0.2), 0), [a.tone(k < 0 ? "#7be04a" : "#ff6a4d"), a.tone(k < 0 ? "#7be04a" : "#ff6a4d")], { big: 0.6, grow: -0.5, fade: 0.35 }); } once("b2", t0 + IN + 1.01, () => { a.burst(S.set(0, base + 2.7, 0.2), "#ffd23f", 60, 5); a.shake(0.12); }); }
      else if (id === "sagittarius") { turn = -0.12; for (let k = 0; k < 5; k += 1) a.puff(new THREE.Vector3(-4.5, base + Math.random() * 3.4 - 0.6, rnd(2)), new THREE.Vector3(16, 0, 0), [a.tone("#ffffff"), a.tone(color)], { big: 0.2, fade: 0.55, drag: 0 }); }
      else if (id === "scorpius") { if (Math.random() < 0.55) a.puff(new THREE.Vector3(rnd(0.3), base + 2.3, 0), new THREE.Vector3(rnd(2.6), 3 + Math.random() * 2.4, rnd(1)), [a.tone("#ffffff"), a.tone(["#7fffd4", "#8fe0ff", "#ffcf3a"][Math.floor(Math.random() * 3)])], { big: 0.34, fade: 1.3, fall: 7, drag: 0.1 }); }
      else if (id === "capricornus") { const hop = act * 2.2; T.y += Math.abs(Math.sin(hop * Math.PI)) * 0.55; if (Math.floor(hop) !== Math.floor(hop - dt * 2.2)) wave(S.set(0, base, 0), color, 2.6, 1.25, 0.6); }
      else if (id === "aquarius") for (let k = 0; k < 5; k += 1) { const r = act * 7 + k * 1.257; a.water(new THREE.Vector3(Math.cos(r) * 0.3, base + 2.1, Math.sin(r) * 0.3), new THREE.Vector3(Math.cos(r) * 2.1, 3.6, Math.sin(r) * 2.1)); }
      else if (id === "pisces") { const r = act * 3.4; T.x += Math.sin(r) * 0.55; T.y += Math.sin(r * 2) * 0.22 + 0.2; turn = Math.cos(r) * 0.7; want = { ...stay, lean: -Math.cos(r) * 0.25 }; for (let k = 0; k < 2; k += 1) a.puff(P.copy(T).add(S.set(rnd(0.6), 0.8 + rnd(0.6), -0.3)), new THREE.Vector3(rnd(0.3), 0.8, 0), [a.tone("#e3d8ff"), a.tone("#8a6bff")], { big: 0.3, fade: 1 }); }
    }
    put(c, T.x, T.y, T.z, turn, want, big);
    // The one before is knocked out of the picture by whoever just came in.
    if (n && s > IN * 0.55 - 0.25) { const p = cast[ENTRANCE[n - 1]], q = s - IN * 0.55 + 0.25, dir = from[0] > 0 ? -1 : from[0] < 0 ? 1 : n % 2 ? 1 : -1; if (q < 0.75) { if (q < 0.04) p.spin = dir * 16; put(p, dir * q * 11, base + q * 7 - q * q * 5, q * 3.4, 0, { gesture: "flail", mood: "wow" }, big); } } else if (n) put(cast[ENTRANCE[n - 1]], 0, base, 0, 0, { gesture: "rest", mood: "happy" }, big);
    const [a0, a1, high, roll] = SHOT[id][3], g = s / GAP, ang = lerp(a0, a1, g * g * (3 - 2 * g)), d = (wide() ? 6.8 : 8.4) * lerp(1.16, 0.95, back(u01(s / 1.2))); spot.set(Math.sin(ang) * d, base + 1.3 + high * (1 - g * 0.5), Math.cos(ang) * d); look.set(0, base + (wide() ? 0.75 : 0.5) * big, 0); a.twist(roll * (1 - g));
    return 48 + 14 * (1 - u01(s / 0.5)) ** 2;
  }

  /* 4. All twelve come down at once. */
  const home = a.stops()[0]; a.twist(0);
  if (t >= GROUP) {
    once("rain", GROUP + 0.75, () => { a.onCue("all"); a.flash(0.75); a.shake(0.3); wave(P.set(0, 0.4, 0), "#ffe2a8", 13, 0.05, 1.3); wave(P.set(0, -0.8, 0), "#8a5bff", 16, 1.25, 1.8); ENTRANCE.forEach((id) => { seat(id, S); a.burst(S.clone().setY(S.y + 0.5), COLORS[id], 22, 4.4); a.kick(cast[id].body, -7); }); });
    ENTRANCE.forEach((id, i) => { seat(id, S); const u = u01((t - GROUP - i * 0.018) / 0.75), r = (i / 12) * 6.283, k = 1 - u * u; put(cast[id], S.x + Math.cos(r) * 5 * k, S.y + 9 * k, S.z + 5 * k, k * 7, u < 1 ? { gesture: "fly", mood: "joy" } : { gesture: "cheer", mood: "joy" }, SIZE()); cast[id].pad = u >= 1 ? 1 : 0; if (u >= 1 && Math.random() < 0.02) a.jump(cast[id].body, 0.3); });
    const e = smoothstep(t, GROUP, GROUP + 3); look.set(0, 0.3, 0).lerp(home.to, e); spot.set(Math.sin((1 - e) * 0.9) * 9, 0.5 - (1 - e) * 2, 9 + e * 3).lerp(home.at, e); return 48;
  }
  // Before the cast: a wide, slowly turning view of the galaxy being born, then a dive towards its heart.
  const v = smoothstep(t, DROP, CAST - 0.4), dive = smoothstep(t, CAST - 1.1, CAST); look.set(0, 0, 0).lerp(sky.spiral.position, v * (1 - dive)); spot.set(Math.sin(v * 1.1) * 5 * (1 - dive), 0.2 + v * 5.4 * (1 - dive), lerp(12, 14, v) - dive * 4); a.twist(Math.sin(v * Math.PI) * 0.22);
  return 48 + dive * 24;
}
