// Nổ Code: mảnh code rơi xuống, một hàng đọc từ trái sang phải thành câu lệnh đúng cú pháp thì nổ.
// Hàm thuần (không vẽ, không tiếng) — màn chơi ở src/education/CodeBlast.jsx.
export const COLS = 6;
export const ROWS = 8;
const has = (list) => (t) => list.includes(t);
const isNum = (t) => /^\d+$/.test(t);
const isStr = (t) => /^"/.test(t);
const eq = (toks, ...want) => toks.length === want.length && want.every((w, i) => (typeof w === "function" ? w(toks[i]) : w === toks[i]));

const pyVar = has(["x", "y", "data"]);
const pyAtom = (t) => pyVar(t) || isNum(t) || isStr(t);
function pyExpr(toks) {
  if (toks.length === 1) return pyAtom(toks[0]);
  const [a, op, b] = toks;
  if (toks.length !== 3 || !pyAtom(a) || !pyAtom(b)) return false;
  if (op === "+") return isStr(a) === isStr(b) || pyVar(a) || pyVar(b); // "a" + 1 viết được nhưng chạy là hỏng: không tính
  if (op === "*") return !(isStr(a) && isStr(b));
  return op === "-" && !isStr(a) && !isStr(b);
}
const pyTest = (toks) => pyExpr(toks) || toks.some((t, i) => [">", "<", "=="].includes(t) && pyExpr(toks.slice(0, i)) && pyExpr(toks.slice(i + 1)));
const PY = [
  ["set", (k) => pyVar(k[0]) && k[1] === "=" && pyExpr(k.slice(2))],
  ["add", (k) => pyVar(k[0]) && k[1] === "+=" && pyExpr(k.slice(2))],
  ["print", (k) => k[0] === "print" && k[1] === "(" && k.at(-1) === ")" && (k.length === 3 || pyExpr(k.slice(2, -1)))],
  ["if", (k) => k[0] === "if" && k.at(-1) === ":" && pyTest(k.slice(1, -1))],
  ["while", (k) => k[0] === "while" && k.at(-1) === ":" && pyTest(k.slice(1, -1))],
  ["for", (k) => eq(k, "for", pyVar, "in", pyVar, ":")],
];

const col = has(["name", "age"]);
const table = has(["users", "pets"]);
const cols = (k) => eq(k, "*") || eq(k, "COUNT(*)") || eq(k, col) || eq(k, col, ",", col);
const SQL = [
  ["limit", (k) => k.at(-2) === "LIMIT" && isNum(k.at(-1)) && SQL[1][1](k.slice(0, -2))],
  ["select", (k) => k[0] === "SELECT" && k.at(-2) === "FROM" && table(k.at(-1)) && cols(k.slice(1, -2))],
  ["update", (k) => eq(k, "UPDATE", table, "SET", col, "=", isNum)],
  ["delete", (k) => eq(k, "DELETE", "FROM", table)],
];

const TAG = { "<b>": "</b>", "<p>": "</p>", "<h1>": "</h1>" };
const text = has(["Xin chào", "Mèo"]);
/** Bên trong thẻ: chữ hoặc thẻ con đóng mở đúng cặp. */
function inside(toks) {
  if (!toks.length) return true;
  if (text(toks[0])) return inside(toks.slice(1));
  const close = TAG[toks[0]];
  return Boolean(close) && toks.some((t, i) => t === close && inside(toks.slice(1, i)) && inside(toks.slice(i + 1)));
}
const WEB = [
  ["tag", (k) => TAG[k[0]] && TAG[k[0]] === k.at(-1) && inside(k.slice(1, -1))],
  ["let", (k) => k[0] === "let" && eq(k.at(-1) === ";" ? k.slice(1, -1) : k.slice(1), "x", "=", (t) => isNum(t) || isStr(t))],
  ["css", (k) => eq(k, "color", ":", has(["red", "blue"]), ";")],
  ["alert", (k) => eq(k.at(-1) === ";" ? k.slice(0, -1) : k, "alert", "(", (t) => isNum(t) || isStr(t) || t === "x", ")")],
];

const line = (s) => s.split(" ").map((t) => t.replace("_", " "));
/** `goals`: câu mẫu theo độ khó; mảnh phát ra đều lấy từ đây nên lúc nào cũng ghép được. */
export const DECKS = {
  py: { rules: PY, goals: [["x = 5", 'print ( "hi" )', "print ( x )", "y = 2"], ["x = 2 + 3", "x += 1", "if x > 3 :", "print ( x * 2 )", 'x = "hi"'], ["for x in data :", "while x < 9 :", "if x == y :", "y = x * 2", "print ( x + y )"]] },
  sql: { rules: SQL, goals: [["SELECT * FROM users", "SELECT name FROM users"], ["SELECT age FROM pets", "SELECT COUNT(*) FROM users", "DELETE FROM pets"], ["SELECT name , age FROM users", "SELECT name FROM pets LIMIT 3", "UPDATE users SET age = 9"]] },
  web: { rules: WEB, goals: [["<b> Mèo </b>", "<p> Xin_chào </p>", "<h1> Mèo </h1>"], ["color : red ;", "let x = 5 ;", "<h1> Xin_chào </h1>"], ["<p> <b> Mèo </b> </p>", 'alert ( "hi" ) ;', "color : blue ;"]] },
};
for (const d of Object.values(DECKS)) { d.goals = d.goals.map((list) => list.map(line)); d.tokens = [...new Set(d.goals.flat(2))]; }

export const JOKER = "★"; // thay được mọi mảnh (tuyệt chiêu của một số nhân vật)
/** Tên mẫu câu nếu các mảnh thành một câu lệnh trọn vẹn, không thì null. */
export function match(lang, toks) {
  if (toks.length < 3) return null;
  const j = toks.indexOf(JOKER);
  if (j >= 0) {
    for (const t of DECKS[lang].tokens) { const got = match(lang, toks.with ? toks.with(j, t) : toks.map((x, i) => (i === j ? t : x))); if (got) return got; }
    return null;
  }
  return DECKS[lang].rules.find(([, ok]) => ok(toks))?.[0] || null;
}

/** Bàn chơi: mảng ROWS hàng (0 = trên cùng), ô = { id, t } hoặc null. */
export const emptyGrid = () => Array.from({ length: ROWS }, () => Array(COLS).fill(null));

/** Câu dài nhất trong mỗi hàng: [{ row, from, to, kind, toks }]. Từ 5 mảnh trở lên thì nổ cả hàng. */
export function findRuns(lang, grid) {
  return grid.flatMap((cells, row) => {
    for (let len = COLS; len >= 3; len -= 1) for (let from = 0; from + len <= COLS; from += 1) {
      const part = cells.slice(from, from + len);
      if (!part.every(Boolean)) continue;
      const toks = part.map((c) => c.t);
      const kind = match(lang, toks);
      if (kind) return [{ row, from: len >= 5 ? 0 : from, to: len >= 5 ? COLS : from + len, kind, toks }];
    }
    return [];
  });
}

/** Mọi mảnh rơi xuống hết khoảng trống bên dưới. */
export function settle(grid) {
  const next = emptyGrid();
  for (let c = 0; c < COLS; c += 1) {
    let r = ROWS - 1;
    for (let k = ROWS - 1; k >= 0; k -= 1) if (grid[k][c]) { next[r][c] = grid[k][c]; r -= 1; }
  }
  return next;
}

/** Ô mà khối đang chiếm: xoay 0 ngang, 1 dọc, 2 ngang ngược, 3 dọc ngược. */
export const cellsOf = ({ toks, r, c, rot }) => (toks.length === 1 ? [[r, c, 0]] : rot % 2 ? [[r - 1, c, rot === 1 ? 0 : 1], [r, c, rot === 1 ? 1 : 0]] : [[r, c, rot ? 1 : 0], [r, c + 1, rot ? 0 : 1]]);
export const fits = (grid, piece) => cellsOf(piece).every(([r, c]) => c >= 0 && c < COLS && r < ROWS && (r < 0 || !grid[r][c]));
export const tierOf = (level) => Math.min(2, Math.floor((level - 1) / 2));

/** Một mẻ mảnh cho một câu mẫu: khối 1–2 mảnh; càng lên cấp càng xáo thứ tự và lẫn mảnh lạc. */
export function dealGoal(lang, level, rnd = Math.random, last = "") {
  const pool = DECKS[lang].goals.slice(0, tierOf(level) + 1).flat().filter((g) => g.join(" ") !== last);
  const goal = pool[Math.floor(rnd() * pool.length)];
  const pieces = [];
  for (let i = 0; i < goal.length;) { const n = i + 1 < goal.length && rnd() < 0.5 ? 2 : 1; pieces.push(goal.slice(i, i + n)); i += n; }
  if (level > 2) for (let i = pieces.length - 1; i > 0; i -= 1) { const k = Math.floor(rnd() * (i + 1)); [pieces[i], pieces[k]] = [pieces[k], pieces[i]]; }
  if (level > 1 && rnd() < Math.min(0.5, level * 0.07)) pieces.splice(Math.floor(rnd() * pieces.length), 0, [DECKS[lang].tokens[Math.floor(rnd() * DECKS[lang].tokens.length)]]);
  return { goal, pieces };
}
