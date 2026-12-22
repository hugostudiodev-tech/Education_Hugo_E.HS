// Sinh câu "đoán dòng cuối in ra gì" cho mọi ô Python: chạy code thật lấy đáp án, rồi chạy bản sửa sai
// một chút (đổi dấu, lệch 1…) lấy mồi — mồi là nhầm lẫn có thật, không bịa chữ.
// node scripts/generate-guess.mjs → packages/courses/<khoá>/guess.json { stepId: { slide: [đúng, mồi, mồi] } }
import { execFile } from "node:child_process";
import { writeFileSync } from "node:fs";
import { shuffled } from "../packages/shared/lessonPlay.js";

const run = (code, stdin = "") => new Promise((done) => {
  const p = execFile("python3", ["-I", "-c", code], { timeout: 4000 }, (error, out) => done(error ? null : out.trimEnd()));
  p.stdin.on("error", () => {});
  p.stdin.end(stdin);
});
const last = (out) => out?.split("\n").at(-1).trim();
const SWAPS = [[/ \+ /g, " - "], [/ - /g, " + "], [/ \* /g, " + "], [/ \/\/ /g, " / "], [/ \/ /g, " // "], [/ % /g, " // "], [/ > /g, " <= "], [/ < /g, " >= "], [/ >= /g, " < "], [/ <= /g, " > "],
  [/ == /g, " != "], [/ and /g, " or "], [/ or /g, " and "], [/\bTrue\b/g, "False"], [/\bnot /g, ""], [/reverse=True/g, "reverse=False"], [/\bmax\(/g, "min("], [/\bmin\(/g, "max("], [/\bsum\(/g, "len("],
  [/\b\d+\b/g, (m) => String(Number(m) + 1)], [/\b[1-9]\d*\b/g, (m) => String(Number(m) - 1)], [/\.upper\(\)/g, ".lower()"], [/\.copy\(\)/g, ""], [/\.strip\(\)/g, ""]];

// Chữ trong nháy thường (không phải f-string) thì để yên — đổi số trong đó chỉ ra mồi ngớ ngẩn.
const inText = (code, at) => {
  const line = code.slice(code.lastIndexOf("\n", at) + 1, at);
  const open = line.match(/(f?)(["'])(?:(?!\2).)*$/);
  return Boolean(open) && (line.split(open[2]).length - 1) % 2 === 1 && !(open[1] && line.lastIndexOf("{") > line.lastIndexOf("}"));
};
const filler = (right) => (/^(True|False)$/.test(right) ? [right === "True" ? "False" : "True", "None"] : /^-?\d+$/.test(right) ? [String(+right + 1), String(+right - 1)] : []);

function* mutants(code) {
  for (const [from, to] of SWAPS) {
    for (const m of [...code.matchAll(from)].reverse()) if (!inText(code, m.index)) yield code.slice(0, m.index) + (typeof to === "string" ? to : to(m[0])) + code.slice(m.index + m[0].length);
  }
}

async function guess({ code, stdin }) {
  if (/import (os|shutil|subprocess|socket)|open\(|Path\(|input\([f"']/.test(code)) return null; // đụng tệp: không chạy bản sửa sai
  const [a, b] = await Promise.all([run(code, stdin), run(code, stdin)]);
  const right = last(a);
  if (!right || a !== b || right.length > 42 || / at 0x|\d\.\d{6}/.test(right)) return null; // đổi mỗi lần chạy / quá dài
  const outs = await Promise.all([...mutants(code)].slice(0, 12).map((c) => run(c, stdin)));
  const lines = shuffled([...new Set(a.split("\n").map((l) => l.trim()))], code);
  // Mồi cùng dạng với đáp án trước; dòng in khác của chính chương trình chỉ để bù cho đủ.
  const wrong = [...new Set([...outs.map(last), ...lines, ...filler(right)])].filter((l) => l && l !== right && l.length <= 42).slice(0, 2);
  return wrong.length === 2 ? [right, ...wrong] : null;
}

const only = process.argv[2];
for (const course of ["python", "python-advanced"].filter((c) => !only || c === only)) {
  const { WEB_COURSES } = await import(`../packages/courses/${course}/index.js`);
  const out = {};
  const jobs = WEB_COURSES.flatMap((s) => s.slides.flatMap((x, i) => (x.py?.code?.trim() && !x.py.solution ? [[s.id, i, x.py]] : [])));
  for (let i = 0; i < jobs.length; i += 4) {
    await Promise.all(jobs.slice(i, i + 4).map(async ([id, slide, py]) => {
      const g = await guess(py);
      if (g) (out[id] ||= {})[slide] = g;
    }));
  }
  const sorted = Object.fromEntries(WEB_COURSES.filter((s) => out[s.id]).map((s) => [s.id, out[s.id]]));
  writeFileSync(new URL(`../packages/courses/${course}/guess.json`, import.meta.url), `${JSON.stringify(sorted)}\n`);
  console.log(course, Object.values(out).reduce((n, o) => n + Object.keys(o).length, 0), "/", jobs.length);
}
