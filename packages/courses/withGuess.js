// Gắn câu "đoán dòng cuối" (scripts/generate-guess.mjs) vào slide có ô Python. Thiếu tệp thì bỏ qua.
import { readFileSync } from "node:fs";

export function withGuess(url) {
  let all = {};
  try { all = JSON.parse(readFileSync(url, "utf8")); } catch { /* chưa sinh */ }
  return (step) => ({ ...step, slides: step.slides.map((s, i) => (all[step.id]?.[i] ? { ...s, py: { ...s.py, guess: all[step.id][i] } } : s)) });
}
