// Phần "chơi" của bài: cắt chữ dài thành miếng nhỏ và dựng trò chơi từ CHÍNH code của bài.
// Hàm thuần, không phụ thuộc trình duyệt — scripts/checks/check-lesson-play.mjs chạy trên mọi slide.

const FENCE = /^(~{3,}|`{3,})/;
const CITE = /^>\s*.+\((?:\d{4}|n\.d\.)\)/m;
const words = (s) => s.split(/\s+/).filter(Boolean).length;

/** Tách markdown thành khối (đoạn, mục danh sách cấp một, khối mã nguyên vẹn). */
function blocks(md) {
  const out = [];
  let now = [];
  let fence = ""; // dấu mở đang dở: khối ```` chứa ~~~ bên trong không bị cắt
  const flush = () => { if (now.length) out.push(now.join("\n")); now = []; };
  for (const line of md.split("\n")) {
    const mark = line.match(FENCE)?.[1];
    if (mark && (!fence || line.trim() === fence)) {
      if (!fence) flush();
      now.push(line);
      fence = fence ? "" : mark;
      if (!fence) flush();
    } else if (fence) now.push(line);
    else if (!line.trim()) flush();
    else {
      if (/^(-|\d+\.)\s/.test(line)) flush();
      now.push(line);
    }
  }
  flush();
  return out;
}
const isItem = (b) => /^(-|\d+\.)\s/.test(b);
const join = (list) => list.reduce((s, b, i) => s + (i ? (isItem(b) && isItem(list[i - 1]) ? "\n" : "\n\n") : "") + b, "");

/** { bites: [markdown…], sources: markdown } — trích dẫn tách riêng để gấp lại, chữ dài chia từng miếng. */
export function splitBites(md = "", max = 45) {
  const all = blocks(md);
  const cites = all.filter((b) => CITE.test(b));
  const text = all.filter((b) => !CITE.test(b));
  if (!text.length) return { bites: [md], sources: "" };
  const bites = [];
  let cur = [];
  let n = 0;
  for (const b of text) {
    const w = FENCE.test(b) ? 20 : words(b);
    const opener = cur.length && /[:：]\**$/.test(cur.at(-1).trim()); // "Gồm có:" không đứng một mình
    if (cur.length && n + w > max && !opener) { bites.push(cur); cur = []; n = 0; }
    cur.push(b);
    n += w;
  }
  if (bites.length && n < 14) bites.at(-1).push(...cur); else bites.push(cur);
  return { bites: bites.map(join), sources: cites.join("\n\n") };
}

/** Xáo có hạt giống: cùng một slide thì lần nào mở cũng ra cùng thứ tự. */
export function shuffled(list, seed = "") {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9;
    const j = (h >>> 0) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Mảnh hay bị khoét. Cùng một dòng = dễ thay cho nhau, không bao giờ đem ra làm mồi của nhau.
const POOL = {
  php: ["password_hash password_verify", "htmlspecialchars", "session_start session_regenerate_id", "prepare execute", "beginTransaction commit rollBack", "fetchAll fetch fetchColumn",
    "header", "http_response_code", "json_encode json_decode", "random_bytes bin2hex", "hash_equals", "file_put_contents file_get_contents", "require include", "foreach", "function", "return", "isset", "trim",
    "array_map", "preg_match_all preg_replace_callback preg_match", "in_array", "mb_strlen", "finfo", "move_uploaded_file", "strtotime", "implode", "lastInsertId", "filter_input", "ini_set", "new"],
  sql: ["PRIMARY", "FOREIGN REFERENCES", "UNIQUE", "WHERE HAVING", "GROUP", "ORDER", "LIMIT OFFSET", "LEFT JOIN", "COUNT SUM AVG", "INSERT", "UPDATE", "DELETE", "RECURSIVE", "COMMIT ROLLBACK", "SELECT", "INDEX", "CASCADE"],
  css: ["display", "padding margin", "gap", "border-bottom border", "color background", "flex", "font-weight", "max-width min-width width", "hover", "media", "var"],
  html: ["label", "textarea", "button", "href", "alt", "action", "method", "lang", "charset", "viewport", "time", "aria-pressed", "enctype", "confirm", "name"],
  js: ["querySelector querySelectorAll", "addEventListener", "preventDefault", "createElement", "textContent", "append", "closest", "fetch", "await", "const let", "return", "filter find", "map", "sort", "JSON.stringify JSON.parse", "typeof", "function"],
  bash: ["init", "add", "commit", "push", "clone", "install", "branch"],
};
POOL.python = ["import", "def", "return", "class", "for", "while", "if", "with", "print", "assert", "yield", "try"];

const LANG = { php: "php", sql: "sql", css: "css", html: "html", js: "js", javascript: "js", bash: "bash", python: "python" };
const COMMENT = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|(?:^|\s)#[^\n{]*$|--\s[^\n]*|<!--[\s\S]*?-->/gm;
const wordAt = (code, word) => code.search(new RegExp(`(?<![\\w$-])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`));

/** Khoét một mảnh của khối mã đầu tiên: { lang, code, before, after, answer, options } hoặc null. */
export function gapOf(slide) {
  const found = [...(slide.body || "").matchAll(/^~~~(\w+)\n([\s\S]*?)^~~~/gm)].find((m) => LANG[m[1]]);
  if (!found) return null;
  const code = found[2].replace(/\n$/, "");
  const bare = code.replace(COMMENT, (m) => m.replace(/[^\n]/g, " ")); // giữ nguyên vị trí
  const groups = POOL[LANG[found[1]]].map((g) => g.split(" "));
  const inside = groups.flatMap((g) => g.filter((w) => wordAt(bare, w) >= 0).map((w) => ({ w, g })));
  if (!inside.length) return null;
  const said = `${slide.title} ${(slide.body || "").replace(found[0], "")}`;
  const pick = inside.find(({ w }) => (slide.title || "").includes(w)) || inside.find(({ w }) => said.includes(`\`${w}`)) || inside[0];
  const others = groups.filter((g) => g !== pick.g && !inside.some((x) => x.g === g)).map((g) => g[0]);
  if (others.length < 2) return null;
  const at = wordAt(bare, pick.w);
  return {
    lang: found[1], code, answer: pick.w,
    before: code.slice(0, at), after: code.slice(at + pick.w.length),
    options: shuffled([pick.w, ...shuffled(others, code).slice(0, 2)], slide.title),
  };
}

/** Các dòng để xếp lại (3–6 dòng, không trùng, đã xáo khác thứ tự gốc) hoặc null. */
export function orderOf(code = "", seed = "") {
  const lines = code.split("\n").filter((l) => l.trim() && !/^\s*(#|--|\/\/)/.test(l));
  if (lines.length < 3 || lines.length > 6 || new Set(lines).size !== lines.length || lines.some((l) => l.length > 60)) return null;
  const mixed = shuffled(lines, seed);
  return mixed.every((l, i) => l === lines[i]) ? [...mixed.slice(1), mixed[0]] : mixed;
}

/** Ba lựa chọn cho "câu này ra mấy dòng?" — số thật đứng đầu. */
export const rowGuess = (n, seed) => [n, ...shuffled([...new Set([n + 1, n + 2, n * 2, Math.max(0, n - 1), 0])].filter((x) => x !== n), seed).slice(0, 2)].map(String);

const plain = (s) => s.replace(/\*\*|`|\\/g, "").replace(/\*([^*]+)\*/g, "$1").trim();
/** Rút cặp "tên ↔ nghĩa" từ danh sách và bảng của chính bài: [[tên, nghĩa]…] (3–4 cặp) hoặc null. */
export function pairsOf(slides = [], seed = "") {
  const found = new Map();
  for (const { body = "" } of slides) {
    const text = body.replace(/^~~~[\s\S]*?^~~~/gm, "").replace(/^>.*$/gm, "");
    for (const line of text.split("\n")) {
      const m = line.match(/^(?:-|\d+\.)\s+(\*\*.{1,24}?\*\*|`[^`]{1,24}`)(?:\s*\([^)]*\))?\s*(?:—|–|:|：|→|=)\s*(.+)$/)
        || line.match(/^\|\s*(\*\*[^|]{1,24}\*\*|`[^`|]{1,24}`|[^|]{1,24}?)\s*\|\s*([^|]+?)\s*\|/);
      if (!m || /^[:\s-]+$/.test(m[1])) continue;
      const name = plain(m[1]).replace(/[:：]$/, "");
      let mean = plain(m[2]);
      if (mean.length > 62) mean = mean.split(/[.;。；(（]|, | — /)[0].trim();
      if (mean.length < 4 || mean.length > 62 || mean.toLowerCase().includes(name.toLowerCase())) continue;
      if (![...found.values()].includes(mean) && !found.has(name)) found.set(name, mean);
    }
  }
  // Dòng đầu bảng ("Thẻ | Nghĩa") là nhãn cột, không phải cặp.
  for (const { body = "" } of slides) for (const m of body.matchAll(/^\|([^|\n]+)\|[^\n]*\n\|[\s:|-]+\|$/gm)) found.delete(plain(m[1]));
  return found.size < 3 ? null : shuffled([...found], seed).slice(0, 4);
}

// Mỗi cách làm hỏng một dòng: đúng những lỗi người mới hay gõ. Trả dòng hỏng hoặc null.
const BREAK = {
  python: [(l) => (/^\s*(def|if|elif|else|for|while|class|with|try)\b.*:$/.test(l) ? l.slice(0, -1) : null), (l) => (/\)$/.test(l) ? l.slice(0, -1) : null), (l) => (/^[^"]*"[^"]*"[^"]*$/.test(l) ? l.replace(/"([^"]*)$/, "$1") : null)],
  js: [(l) => (/\);?$/.test(l) && !/^\s*\}/.test(l) ? l.replace(/\)(;?)$/, "$1") : null), (l) => (/^[^"]*"[^"]*"[^"]*$/.test(l) ? l.replace(/"([^"]*)$/, "$1") : null)],
  php: [(l) => (/^\s*\$\w+ = .*;$/.test(l) ? l.replace("$", "") : null), (l) => (/^[^'"]*'[^'"]*'[^'"]*$/.test(l) ? l.replace(/'([^']*)$/, "$1") : null), (l) => (/[^\s{}];$/.test(l) ? l.slice(0, -1) : null)],
  sql: [(l) => (/^\s*FROM\b/.test(l) ? l.replace("FROM", "FORM") : null), (l) => (/^\s*SELECT\b/.test(l) ? l.replace("SELECT", "SELETC") : null), (l) => (/^\s*WHERE\b/.test(l) ? l.replace("WHERE", "WERE") : null)],
  css: [(l) => (/^\s+[\w-]+:\s/.test(l) ? l.replace(":", "") : null)],
  html: [(l) => (/^\s*<(\w+)[^>]*>[^<]+<\/\1>$/.test(l) ? l.replace("</", "<") : null), (l) => (/^[^"]*"[^"]*"[^"]*$/.test(l) ? l.replace(/"([^"]*)$/, "$1") : null)],
};
/** Thả một con bọ vào code: { lines, at, fix } hoặc null. Bỏ qua code có chuỗi nhiều dòng. */
export function bugOf(code = "", lang = "", seed = "") {
  const rules = BREAK[LANG[lang]];
  let lines = code.split("\n").filter((l) => l.trim());
  if (lines.length > 8) { const from = shuffled([...Array(lines.length - 5).keys()], seed)[0]; lines = lines.slice(from, from + 6); } // tệp dài: một khúc 6 dòng
  if (!rules || lines.length < 3 || /"""|'''|`[^`]*\n/.test(code)) return null;
  const spots = shuffled(lines.map((_, i) => i), seed);
  for (const rule of rules) for (const at of spots) {
    const bare = lines[at].replace(COMMENT, "").trimEnd();
    const bad = rule(bare);
    if (bad !== null && bad !== bare) return { lines: lines.map((l, i) => (i === at ? bad : l)), at, fix: bare, lang: LANG[lang] };
  }
  return null;
}

const cellOf = (s) => (s.py && !s.py.solution && s.py.guess ? { kind: "py", code: s.py.code, stdin: s.py.stdin || "", lang: "python" }
  : s.live?.js ? { kind: "js", code: s.live.js, lang: "js" }
    : s.sql?.query && !s.sql.solution && /^\s*(SELECT|WITH)\b[^;]*;?\s*$/i.test(s.sql.query) ? { kind: "sql", code: s.sql.query, setup: s.sql.setup || "", lang: "sql" } : null);

/**
 * Trò kết bài `n`, dựng từ chính các slide của bài. Không đủ chất liệu thì ôn lại những bài ĐÃ học của step;
 * bài mở đầu chưa có gì để ôn thì cho đoán thử một đoạn code sắp gặp. `parts` = stepLessons(slides).
 */
export function bonusGame(slides, parts, n, seed) {
  const of = (list) => list.flatMap((p) => p.slides || []).map((i) => slides[i]);
  const own = gameFrom(of([parts[n]]), n, seed) || (n > 0 && gameFrom(of(parts.slice(0, n)), n + 1, seed));
  if (own) return own;
  const ahead = of(parts.slice(n + 1));
  const s = ahead.find((x) => (x.py?.guess && !x.py.solution) || x.live?.guess);
  if (s) return { game: "peek", code: s.live?.js || s.py.code, options: s.live?.guess || s.py.guess };
  const later = gameFrom(ahead, 2, seed);
  return ["bug", "gap"].includes(later?.game) ? later : null;
}
function gameFrom(slides, n, seed = "") {
  const plan = [["pairs", "bug", "order", "gap"], ["order", "pairs", "bug", "gap"], ["bug", "order", "gap", "pairs"], ["gap", "bug", "pairs", "order"]][n % 4];
  for (const g of plan) { const got = makers(slides, seed)[g](); if (got) return got; }
  return null;
}
/** Từng trò một, dựng từ các slide đưa vào. Đấu bạn và Góc trò chơi (codeGames.js) cũng dùng. */
export function makers(slides, seed = "") {
  return {
    order: () => {
      for (const s of [...slides].reverse()) {
        const cell = cellOf(s);
        const mixed = cell && orderOf(cell.code, seed);
        if (mixed) return { game: "order", ...cell, mixed };
      }
      return null;
    },
    bug: () => {
      for (const s of slides) {
        const cell = cellOf(s);
        const fence = (s.body || "").match(/^~~~(\w+)\n([\s\S]*?)^~~~/m);
        const got = (cell && bugOf(cell.code, cell.lang, seed)) || (s.py && bugOf(s.py.code, "python", seed)) || (fence && bugOf(fence[2], fence[1], seed)) || (s.code && bugOf(s.code.content, s.code.lang, seed));
        if (got) return { game: "bug", ...got };
      }
      return null;
    },
    gap: () => {
      for (const s of slides) {
        const [lang, code] = s.sql ? ["sql", s.sql.query] : s.py ? ["python", s.py.code] : [];
        const gap = code && !s.py?.solution && !s.sql?.solution && code.length < 400 && gapOf({ title: s.title, body: `~~~${lang}\n${code}\n~~~` });
        if (gap) return { game: "gap", gap };
      }
      return null;
    },
    pairs: () => { const pairs = pairsOf(slides, seed); return pairs && { game: "pairs", pairs }; },
  };
}
