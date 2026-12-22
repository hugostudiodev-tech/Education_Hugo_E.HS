// Trò chơi trong bài: chạy trên MỌI slide của cả bốn khoá (vi/en/zh). Đáp án phải đúng thật, mồi phải khác đáp án,
// ô JavaScript chạy ra đúng dòng đã ghi, câu SQL chạy được, chia miếng không làm rơi chữ.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import vm from "node:vm";
import initSqlJs from "sql.js";
import { COURSES } from "../../packages/courses/index.js";
import { stepLessons } from "../../packages/courses/coding/lessons.js";
import { HAT_SEED } from "../../packages/courses/sql/seed.js";
import { bonusGame, bugOf, gapOf, orderOf, rowGuess, splitBites } from "../../packages/shared/lessonPlay.js";

const SQL = await initSqlJs();
const count = {};
const tick = (k) => { count[k] = (count[k] || 0) + 1; };
const squash = (s) => s.replace(/\s+/g, "");
const show = (v) => (typeof v === "string" ? v : JSON.stringify(v) ?? String(v));
const py = [];

for (const [key, { WEB_COURSES, localize }] of Object.entries(COURSES)) for (const base of WEB_COURSES.filter((s) => !s.draft)) {
  for (const lang of ["vi", "en", "zh"]) {
    const step = localize ? localize(base, lang) : base;
    assert.equal(stepLessons(step.slides).length, stepLessons(base.slides).length, `${step.id} ${lang}: số bài lệch máy chủ`);
    for (const [i, s] of step.slides.entries()) {
      const at = `${step.id}[${i}] ${lang}`;
      const { bites, sources } = splitBites(s.body || "");
      if (s.body) assert.equal([...squash(bites.join("") + sources)].sort().join(""), [...squash(s.body)].sort().join(""), `${at}: chia miếng làm rơi chữ`);
      for (const b of bites) if (!/^`{3,}/m.test(b)) assert.equal((b.match(/^\s*~~~/gm) || []).length % 2, 0, `${at}: cắt ngang khối mã`);
      const gap = gapOf(s);
      if (gap) {
        assert.equal(gap.before + gap.answer + gap.after, gap.code, at);
        assert.equal(new Set(gap.options).size, 3, at);
        assert.ok(gap.options.includes(gap.answer), at);
        tick(`${key}.lắp mảnh`);
      }
    }
    const parts = stepLessons(step.slides);
    for (const [n, part] of parts.entries()) {
      if (part.quiz) continue;
      const g = bonusGame(step.slides, parts, n, `${step.id}${n}`);
      tick(`${key}.${g ? g.game : "không có trò"}`);
      if (g?.game === "bug") assert.ok(g.lines[g.at] !== g.fix && g.lines.length >= 3, step.id);
      if (g?.game === "pairs") assert.equal(new Set(g.pairs.map((p) => p[1])).size, g.pairs.length);
    }
  }
  for (const [i, s] of base.slides.entries()) {
    const at = `${base.id}[${i}]`;
    if (s.live?.js) {
      const out = [];
      vm.runInNewContext(s.live.js, { console: { log: (...a) => out.push(a.map(show).join(" ")) }, Date }, { timeout: 1000 });
      assert.equal(out.at(-1), s.live.guess[0], `${at}: đáp án đoán sai`);
      assert.equal(new Set(s.live.guess).size, 3, at);
    }
    if (s.live?.html) assert.ok(!new RegExp(s.live.goal).test(s.live.html), `${at}: thử thách đã xong sẵn`);
    if (s.live) for (const l of ["vi", "en", "zh"]) assert.ok(s.live.tip[l], at);
    if (key === "coding" && s.sql) { const db = new SQL.Database(); db.exec(HAT_SEED + s.sql.setup); assert.ok(db.exec(s.sql.query).at(-1).values.length, at); db.close(); tick("coding.ô SQL"); }
    if (s.py?.guess) { assert.equal(new Set(s.py.guess).size, 3, at); py.push([at, s.py]); }
  }
}
for (const n of [0, 1, 2, 5]) assert.equal(new Set(rowGuess(n, "x")).size, 3);
assert.equal(orderOf("a\nb"), null);
assert.notDeepEqual(orderOf("a\nb\nc", "s"), ["a", "b", "c"]);
assert.equal(bugOf("def f():\n    x = 1\n    return x", "python").lines[0], "def f()");
// Đáp án Python: một lượt python3 chạy tất cả, mỗi ô một không gian tên riêng.
const script = "import sys,json,io,contextlib\nr=[]\nfor c,i in json.load(sys.stdin):\n o=io.StringIO();sys.stdin=io.StringIO(i)\n with contextlib.redirect_stdout(o): exec(c,{'__name__':'__main__'})\n r.append(o.getvalue().rstrip().split('\\n')[-1].strip())\nprint(json.dumps(r))";
const res = spawnSync("python3", ["-I", "-c", script], { input: JSON.stringify(py.map(([, p]) => [p.code, p.stdin || ""])), encoding: "utf8", timeout: 60000 });
assert.equal(res.status, 0, res.stderr);
JSON.parse(res.stdout).forEach((line, i) => assert.equal(line, py[i][1].guess[0], `${py[i][0]}: chạy lại scripts/generate-guess.mjs`));
console.log("Trò chơi trong bài — đạt.", { ...count, "câu đoán Python": py.length });
