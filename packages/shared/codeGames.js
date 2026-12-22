// Trò chơi code dùng cho Đấu với bạn và Góc trò chơi. Hàm thuần: máy chủ ra đề + chấm, trình duyệt vẽ.
// Một ván: { game, ...phần ai cũng thấy, key: lời giải }. publicRound() bỏ lời giải trước khi gửi đi.
import { makers, shuffled } from "./lessonPlay.js";

// —— Lái tàu: viết một chương trình nhỏ đưa tàu tới ngôi sao ——
export const SIZE = 5;
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // lên, phải, xuống, trái
export const COMMANDS = ["F", "L", "R", "2", "3"]; // tiến, quay trái, quay phải, lặp lệnh trước 2 / 3 lần
const at = (x, y) => y * SIZE + x;

/** Chạy chương trình: { path: [{x,y,d}], end: "star" | "crash" | "lost" }. */
export function runPilot(level, program = []) {
  let { x, y, d } = level.ship;
  const path = [{ x, y, d }];
  let last = null;
  const one = (c) => {
    if (c === "L" || c === "R") d = (d + (c === "R" ? 1 : 3)) % 4;
    else {
      x += DIR[d][0]; y += DIR[d][1];
      const out = x < 0 || y < 0 || x >= SIZE || y >= SIZE || level.rocks.includes(at(x, y));
      path.push({ x, y, d });
      return out ? "crash" : at(x, y) === level.star ? "star" : null;
    }
    path.push({ x, y, d });
    return null;
  };
  for (const c of program) {
    const times = c === "2" || c === "3" ? Number(c) - 1 : 1; // lệnh trước đã chạy một lần
    const act = c === "2" || c === "3" ? last : c;
    if (!act) continue;
    for (let i = 0; i < times; i += 1) { const end = one(act); if (end) return { path, end }; }
    last = act;
  }
  return { path, end: "lost" };
}

/** Chương trình ngắn nhất tới sao (đếm theo số thẻ lệnh). BFS trên (ô, hướng, lệnh trước). */
export function solvePilot(level, max = 10) {
  const seen = new Set();
  let edge = [[]];
  for (let n = 0; n <= max && edge.length; n += 1) {
    const next = [];
    for (const prog of edge) for (const c of COMMANDS) {
      if ((c === "2" || c === "3") && (!prog.length || !["F"].includes(prog.at(-1)))) continue;
      const all = [...prog, c];
      const { path, end } = runPilot(level, all);
      if (end === "star") return all;
      const p = path.at(-1);
      const id = `${p.x},${p.y},${p.d},${c}`;
      if (end === "crash" || seen.has(id)) continue;
      seen.add(id);
      next.push(all);
    }
    edge = next;
  }
  return null;
}

/** Màn chơi từ hạt giống; `hard` 0–5: càng cao càng nhiều đá và đường càng dài. */
export function pilotLevel(seed, hard = 0) {
  const want = [2, 4, 5, 6, 7, 7][Math.min(5, hard)];
  let best = null;
  for (let k = 0; k < 80; k += 1) {
    const cells = shuffled([...Array(SIZE * SIZE).keys()], `${seed}:${k}`);
    const [ship, star] = cells;
    const level = { ship: { x: ship % SIZE, y: Math.floor(ship / SIZE), d: cells[2] % 4 }, star, rocks: cells.slice(3, 5 + Math.min(6, hard + 1)) };
    const key = solvePilot(level);
    if (!key) continue;
    if (!best || Math.abs(key.length - want) < Math.abs(best.key.length - want)) best = { ...level, key };
    if (best.key.length === want) break;
  }
  return { game: "pilot", ...best, max: best.key.length + 3 };
}

// —— Nháy mắt: nhìn một dòng code vài giây rồi ráp lại từ các mảnh ——
const PIECES = /"[^"]*"|'[^']*'|[$@#.]?[\p{L}\p{N}_-]+|[^\s\p{L}\p{N}_"']+/gu;
export function flashOf(code = "", seed = "") {
  const lines = code.split("\n").map((l) => l.trim()).filter((l) => l.length >= 12 && l.length <= 44 && !/^(#|--|\/\/|<!--|\/\*|\*)/.test(l));
  for (const line of shuffled(lines, seed)) {
    const parts = line.match(PIECES) || [];
    if (parts.length < 4 || parts.length > 8 || parts.join("") !== line.replace(/\s+/g, "")) continue;
    const mixed = shuffled(parts, `${seed}f`);
    if (mixed.join("") !== parts.join("")) return { line, parts: mixed, key: parts };
  }
  return null;
}

const codesOf = (s) => [s.py?.code, s.sql?.query, s.live?.js, s.code?.content, (s.body || "").match(/^~~~\w+\n([\s\S]*?)^~~~/m)?.[1]].filter(Boolean);

/** Dựng một ván của trò `game` từ các slide (đã xáo theo hạt giống), hoặc null. */
export function makeRound(game, slides, seed = "") {
  if (game === "pilot") return pilotLevel(seed, 1);
  const list = shuffled(slides, `${seed}${game}`);
  if (game === "guess") {
    const s = list.find((x) => (x.py?.guess && !x.py.solution && x.py.code.length < 420) || x.live?.guess);
    if (!s) return null;
    const options = s.live?.guess || s.py.guess;
    return { game, title: s.title, code: s.live?.js || s.py.code, options: shuffled(options, seed), key: options[0] };
  }
  if (game === "flash") {
    for (const s of list) for (const code of codesOf(s)) { const got = flashOf(code, seed); if (got) return { game, title: s.title, ...got }; }
    return null;
  }
  for (const s of list) {
    const got = makers([s], seed)[game]?.();
    if (!got) continue;
    if (game === "bug") return { game, title: s.title, lang: got.lang, lines: got.lines, key: got.at, fix: got.fix };
    if (game === "gap") return { game, title: s.title, before: got.gap.before, after: got.gap.after, options: got.gap.options, key: got.gap.answer };
    if (game === "pairs") {
      const order = shuffled(got.pairs.map((_, i) => i), `${seed}m`);
      return { game, title: s.title, names: got.pairs.map((p) => p[0]), means: order.map((i) => got.pairs[i][1]), key: got.pairs.map((_, i) => order.indexOf(i)) };
    }
  }
  return null;
}

/** Năm ván của một trận: ba trò lấy từ step hai bạn cùng qua, xen hai màn lái tàu (màn sau khó hơn). */
export function duelRounds(slides, seed) {
  const picks = [];
  for (const game of shuffled(["bug", "gap", "guess", "flash", "pairs"], seed)) {
    const round = picks.length < 3 && makeRound(game, slides, seed);
    if (round) picks.push(round);
  }
  while (picks.length < 3) picks.push(pilotLevel(`${seed}x${picks.length}`, picks.length));
  return [picks[0], pilotLevel(`${seed}a`, 1), picks[1], picks[2], pilotLevel(`${seed}b`, 3)];
}

export const publicRound = ({ key, fix, ...rest }) => (rest.game === "pilot" ? { ...rest, par: key.length } : rest); // eslint-disable-line no-unused-vars

/** Chấm một ván: 0 → 1. Trả lời lạ hoặc bỏ qua = 0. */
export function markRound(round, answer) {
  const { game, key } = round;
  if (game === "pilot") return Array.isArray(answer) && answer.length <= round.max && answer.every((c) => COMMANDS.includes(c)) && runPilot(round, answer).end === "star" ? 1 : 0;
  if (game === "pairs") return Array.isArray(answer) ? key.filter((k, i) => answer[i] === k).length / key.length : 0;
  if (game === "flash") return Array.isArray(answer) && answer.join("") === key.join("") ? 1 : 0;
  return answer === key ? 1 : 0;
}

export const ARCADE = ["pilot", "bug", "flash", "guess", "gap", "twins"];
/** Một loạt ván cho Góc trò chơi: mỗi slide tối đa một ván, không lặp lại code. "Lật thẻ" (twins) dùng các cặp tên ↔ nghĩa. */
export function arcadeRounds(game, slides, seed, count = 15) {
  const out = [];
  const seen = new Set();
  for (const [i, s] of shuffled(slides, seed).entries()) {
    const round = makeRound(game === "twins" ? "pairs" : game, [s], `${seed}${i}`);
    const id = round && JSON.stringify(round.line || round.code || round.lines || round.before || round.names);
    if (!round || seen.has(id)) continue;
    seen.add(id);
    out.push(round);
    if (out.length >= count) break;
  }
  return out;
}
