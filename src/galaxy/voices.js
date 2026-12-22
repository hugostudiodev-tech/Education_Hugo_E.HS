// All the sound of the page, made on the spot (no recordings, nobody else's characters). One soft tune plays without a
// break; everything else is fitted into it: the twelve voices sing notes of its scale, chimes ring in its key, and a
// friend who is tapped joins the band for four bars with an instrument of their own.
const BPM = 96, STEP = 60 / BPM / 4, C4 = 261.63;               // one bar = 2.5 s = one close-up in film.js
const PENTA = [0, 2, 4, 7, 9], hz = (semi) => C4 * 2 ** (semi / 12), deg = (n) => hz(PENTA[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5));
const CHORDS = [[-19, 0, 4, 9], [-20, -1, 4, 7], [-15, 0, 4, 7], [-17, -1, 2, 7], [-19, 0, 4, 9], [-20, -1, 4, 7], [-22, -3, 0, 5], [-17, -1, 2, 7]];
const TUNE = ["4..3.2..", "2...1...", "0.1.2.4.", "3.......", "4..5.4..", "2...3...", "1.2.1.0.", "1......."];

const VOWEL = { a: [860, 1500], e: [540, 2050], i: [330, 2450], o: [500, 920], u: [360, 780], y: [400, 1700] };
// note they sing around, mouth size, speed, then [hello, joy, sulk]; instrument, octave and 16-step pattern when they join in
const VOICE = {
  aries: [2, 1.12, 1.1, ["be-ba", "ba-ba-bí", "bè"], "wood", 5, "2..2..4...2.4..."],
  taurus: [-5, 0.82, 0.75, ["mu-bô", "bô-lô-mú", "mu"], "bass", -10, "0.....0.3...2..."],
  geminus: [4, 1.18, 1.25, ["bi-bô", "tí-ta-tí", "bô"], "bell", 5, "0...4...2...5..."],
  cancer: [1, 1.05, 1.25, ["ca-kí", "ka-kí-ka", "kù"], "click", 0, "x..x..x...x.x..."],
  leo: [-4, 0.86, 0.9, ["goa-wa", "wa-wa-wá", "gu"], "drum", 0, "0..2..0...0.2.3."],
  virgo: [5, 1.22, 0.95, ["la-lí", "li-la-lí", "lu"], "harp", 5, "0.1.2.4.5.4.2.1."],
  libra: [0, 1, 0.9, ["đô-mi", "mi-đô-mí", "đô"], "keys", 0, "0...2...4...2..."],
  scorpius: [-1, 0.95, 1.3, ["zi-zá", "za-zi-zá", "zu"], "wood", 0, "0.4.0.3.0.4.2.3."],
  sagittarius: [2, 1.02, 1.1, ["hi-há", "ha-hi-há", "hu"], "click", 0, "x.xxx.xxx.xxx.xx"],
  capricornus: [3, 1.12, 0.95, ["mê-lê", "lê-mê-lí", "mê"], "keys", 5, "..2...4...5...4."],
  aquarius: [1, 1.08, 1.05, ["bơ-lúp", "lu-lu-bí", "blu"], "drop", 5, "0..3....4..2...."],
  pisces: [4, 1.15, 0.8, ["pu-pí", "bô-bi-pí", "bu"], "hum", 0, "4.......2......."],
};
const plain = (s) => s.normalize("NFD").replace(/\u031b/g, "").replace(/[\u0300\u0302\u0303\u0306\u0309\u0323]/g, "");

let ctx, out, hall, noise, tune, timer, step = 0, next = 0, born = 0, full = 1, nod = () => {}, on = (() => { try { return localStorage.getItem("lab.sound") !== "off"; } catch { return true; } })();
const band = {}, LOUD = 1.6;
let level = 0.32; // the tune under the app is quiet; the film and the block game turn it up
export function volume(v) { level = v; if (tune) tune.gain.setTargetAtTime(v, ctx.currentTime, 0.4); }
export const soundOn = () => on;
export function setSound(v) { on = v; try { localStorage.setItem("lab.sound", v ? "on" : "off"); } catch { /* this visit only */ } if (out) out.gain.setTargetAtTime(v ? LOUD : 0, ctx.currentTime, 0.08); }
export function wake() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = on ? LOUD : 0; const press = ctx.createDynamicsCompressor(); press.threshold.value = -18; press.ratio.value = 5; out.connect(press).connect(ctx.destination);
    const n = ctx.sampleRate; noise = ctx.createBuffer(1, n, n); const d = noise.getChannelData(0); for (let i = 0; i < n; i += 1) d[i] = Math.random() * 2 - 1;
    const room = ctx.createBuffer(2, n * 2, n); for (let c = 0; c < 2; c += 1) { const r = room.getChannelData(c); let low = 0; for (let i = 0; i < r.length; i += 1) { low += (Math.random() * 2 - 1 - low) * 0.32; r[i] = low * (1 - i / r.length) ** 3; } }
    hall = ctx.createGain(); hall.gain.value = 0.55; const echo = ctx.createConvolver(); echo.buffer = room; hall.connect(echo).connect(out);
  }
  if (ctx.state !== "running") ctx.resume().catch(() => {});
  return ctx;
}
// A sleeping context would keep every sound and let them all out at once later, so nothing is played into one.
const ready = () => on && wake()?.state === "running";
export const rest = (v) => { if (!ctx) return; if (v) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); };
export const closeSound = () => { const old = ctx; clearInterval(timer); timer = null; if (out) out.gain.setTargetAtTime(0, ctx.currentTime, 0.4); ctx = out = tune = null; if (old) setTimeout(() => old.close(), 1800); };
/** Beats since the tune began, for everything that dances; without sound the same pace goes on in silence. */
export const beat = () => (timer && ctx?.state === "running" ? (ctx.currentTime - born) / (STEP * 4) : performance.now() / 1000 / (STEP * 4));
/** The next sixteenth, so that whatever a visitor does lands in time. */
const soon = () => { const now = ctx.currentTime + 0.01; return timer && now > born ? born + Math.ceil((now - born) / STEP) * STEP : now; };

function ring(f, at, long, loud, { type = "sine", to = out, wet = 0.5, attack = 0.008, slide, dull } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (slide) o.frequency.exponentialRampToValueAtTime(slide[0], at + slide[1]);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + long); let tail = g;
  if (dull) { tail = ctx.createBiquadFilter(); tail.type = "lowpass"; tail.frequency.value = dull; g.connect(tail); }
  o.connect(g); tail.connect(to); if (wet) { const w = ctx.createGain(); w.gain.value = wet; tail.connect(w).connect(hall); } o.start(at); o.stop(at + long + 0.02);
}
function air(at, long, freq, loud, to = out, attack = 0.004) { const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = noise; n.loop = true; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 0.8; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + long); n.connect(f).connect(g).connect(to); n.start(at, Math.random() * 0.5); n.stop(at + long + 0.02); }

const PLAY = {
  keys: (f, at, v, to) => { ring(f, at, 1.1, 0.13 * v, { to }); ring(f * 2, at, 0.45, 0.035 * v, { to }); ring(f * 4, at, 0.09, 0.02 * v, { to, wet: 0 }); },
  bell: (f, at, v, to) => { ring(f, at, 1.5, 0.08 * v, { to, wet: 0.9 }); ring(f * 2.76, at, 0.4, 0.014 * v, { to }); },
  harp: (f, at, v, to) => ring(f, at, 0.7, 0.09 * v, { to, type: "triangle", dull: 2600, wet: 0.8 }),
  wood: (f, at, v, to) => { ring(f, at, 0.28, 0.15 * v, { to }); ring(f * 3.9, at, 0.05, 0.03 * v, { to, wet: 0 }); },
  bass: (f, at, v, to) => ring(f, at, 0.55, 0.26 * v, { to, type: "triangle", dull: 420, wet: 0, attack: 0.015 }),
  drum: (f, at, v, to) => ring(f * 0.62, at, 0.3, 0.2 * v, { to, slide: [f * 0.36, 0.14], wet: 0.4 }),
  drop: (f, at, v, to) => ring(f, at, 0.2, 0.13 * v, { to, slide: [f * 1.7, 0.09], wet: 0.9 }),
  hum: (f, at, v, to) => ring(f, at, 1.2, 0.12 * v, { to, attack: 0.18, wet: 0.9 }),
  click: (_, at, v, to) => air(at, 0.045, 5200, 0.09 * v, to),
};

/* The tune. Notes are written a moment ahead of time, so a busy screen never makes it stumble. */
function write(s, at) {
  const bar = Math.floor(s / 16) % 8, i = s % 16, [low, ...chord] = CHORDS[bar], late = i % 2 ? STEP * 0.14 : 0, t = at + late;
  if (i === 0) chord.forEach((n) => ring(hz(n), at, STEP * 19, 0.034, { to: tune, type: "triangle", dull: 900, attack: 0.7, wet: 0.7 }));
  if (i % 4 === 2 || i === 8) PLAY.keys(hz(chord[(i >> 2) % 3]), t, 0.34, tune);
  if (full >= 1) { if (i === 0 || i === 10) { PLAY.bass(hz(low + (i ? 7 : 0)), t, 0.8, tune); ring(110, at, 0.2, 0.26, { to: tune, slide: [48, 0.1], wet: 0 }); } if (i === 8) { air(at, 0.14, 1500, 0.07, tune); } }
  if (full >= 2) { if (i % 2 === 0) air(t, 0.05, 7200, i % 4 ? 0.034 : 0.018, tune); if (i % 2 === 0 && TUNE[bar][i / 2] !== ".") PLAY.bell(deg(+TUNE[bar][i / 2] + 5), t, 0.75, tune); }
  if (full >= 3 && i % 2) PLAY.harp(hz(chord[(i >> 1) % 3] + 12), t, 0.3, tune);
  const members = Object.keys(band); members.forEach((id) => {
    if (s >= band[id]) { delete band[id]; return; } const [, , , , kind, up, notes] = VOICE[id], c = notes[i]; if (c === ".") return;
    PLAY[kind](deg((+c || 0) + up), t, 1.15 / Math.sqrt(members.length), tune); setTimeout(() => nod(id), Math.max(0, (t - ctx.currentTime) * 1000));
  });
}
function pump() {
  if (!on || ctx?.state !== "running") return; const now = ctx.currentTime;
  if (next < now) { const skip = Math.ceil((now - next) / STEP); step += skip; next += skip * STEP; }
  while (next < now + 0.28) { write(step, next); step += 1; next += STEP; }
}
/** Starts the tune if it is not running; with `again`, from its first bar. */
export function playTune(again = false) {
  if (!wake() || (timer && !again)) return; clearInterval(timer); Object.keys(band).forEach((id) => delete band[id]);
  if (tune) { const old = tune; old.gain.setTargetAtTime(0, ctx.currentTime, 0.2); setTimeout(() => old.disconnect(), 1500); }
  tune = ctx.createGain(); tune.gain.value = level; tune.connect(out); step = 0; born = next = ctx.currentTime + 0.06; timer = setInterval(pump, 60); pump();
}
/** How many play along: 0 chords alone, 1 bass and drum, 2 the melody, 3 the harp. */
export const fill = (n) => { full = n; };
export const onNod = (fn) => { nod = fn; };
/** A friend plays along for four bars. */
export function join(id) { if (timer) band[id] = step + 64; }

/** `mood`: 0 hello, 1 joy, 2 sulk. Returns how long it sings, in seconds, so the mouth can follow. */
export function babble(id, mood = 0) {
  if (!ready()) return 0.6;
  const [home, size, speed, words] = VOICE[id] || VOICE.geminus, said = plain(words[mood]).toLowerCase().split("-"), start = soon(); let at = start;
  if (tune) { tune.gain.setTargetAtTime(level * 0.66, start, 0.05); tune.gain.setTargetAtTime(level, start + 0.7, 0.35); }
  said.forEach((s, i) => {
    const mouth = VOWEL[[...s].reverse().find((c) => VOWEL[c]) || "u"], last = i === said.length - 1, long = (last ? 0.34 : 0.17) / speed, f = deg(home + (s.includes("\u0301") ? 2 : i % 2) - (mood === 2 ? 1 : 0));
    const o = ctx.createOscillator(), sub = ctx.createOscillator(), sway = ctx.createOscillator(), depth = ctx.createGain(), env = ctx.createGain(), soft = ctx.createBiquadFilter(), wet = ctx.createGain(), body = ctx.createGain();
    o.type = "sawtooth"; sub.type = "sine"; for (const x of [o, sub]) { x.frequency.setValueAtTime(f * 0.92, at); x.frequency.exponentialRampToValueAtTime(f, at + 0.06); if (last && mood === 2) x.frequency.exponentialRampToValueAtTime(f * 0.8, at + long); }
    sway.frequency.value = 5.5; depth.gain.value = f * 0.012; sway.connect(depth); depth.connect(o.frequency); depth.connect(sub.frequency);
    env.gain.setValueAtTime(0.0001, at); env.gain.exponentialRampToValueAtTime(0.2, at + 0.035); env.gain.setValueAtTime(0.2, at + long * 0.55); env.gain.exponentialRampToValueAtTime(0.0001, at + long);
    soft.type = "lowpass"; soft.frequency.value = 2300 * size; env.connect(soft).connect(out); wet.gain.value = 0.35; soft.connect(wet).connect(hall);
    mouth.forEach((m, k) => { const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = "bandpass"; b.Q.value = 4 + k * 2; b.frequency.setValueAtTime(m * size * 0.65, at); b.frequency.linearRampToValueAtTime(m * size, at + 0.07); g.gain.value = [0.95, 0.4][k]; o.connect(b).connect(g).connect(env); });
    body.gain.value = 0.55; sub.connect(body).connect(env); for (const x of [o, sub, sway]) { x.start(at); x.stop(at + long + 0.03); } at += long * 0.94;
  });
  return at - start;
}

/** Small sounds of the scenes, all in the key of the tune. */
export function chime(kind = "star", n = 0) {
  if (!ready()) return; const t = ctx.currentTime + 0.005, s = soon();
  if (kind === "star") PLAY.bell(deg(5 + n), s, 0.9);
  else if (kind === "strum") PLAY.harp(deg(3 + n), t, 0.8);
  else if (kind === "right") [5, 7, 9, 12].forEach((k, i) => PLAY.bell(deg(k), s + i * STEP, 0.8));
  else if (kind === "drip") { ring(420, t, 0.35, 0.2, { slide: [1400, 0.09], wet: 1 }); [0, 2, 4, 5, 7].forEach((k, i) => PLAY.bell(deg(k + 3), t + 0.12 + i * STEP, 0.9)); air(t, 1.8, 900, 0.05, out, 0.5); }
  else if (kind === "boom") { PLAY.bell(deg(n + 3), t, 0.8); air(t, 0.35, 900 + n * 120, 0.05); }
  else if (kind === "thud") ring(130, t, 0.24, 0.26, { slide: [50, 0.14], wet: 0.2 });
  else if (kind === "fire") { air(t, 1.1, 480, 0.16, out, 0.06); [0, 1, 2, 3].forEach((i) => air(t + 0.1 + i * 0.17, 0.03, 2600, 0.05)); }
  else if (kind === "hiss") air(t, 1.4, 4200, 0.1, out, 0.05);
  else if (kind === "pour") [0, 2, 1, 3, 2, 4].forEach((k, i) => PLAY.drop(deg(k + 5), t + i * 0.11, 0.6));
  else if (kind === "warp") { air(t, 1.4, 1800, 0.12, out, 0.9); [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].forEach((k) => PLAY.harp(deg(k + 2), t + k * 0.09, 0.9)); }
}
