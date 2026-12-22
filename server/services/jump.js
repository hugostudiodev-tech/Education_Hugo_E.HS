// Bay vượt: trả lời câu hỏi lấy từ CHÍNH các step muốn vượt; đúng từ 80% thì các step đó được tính là đã qua.
// Bộ câu giữ ở máy chủ và chỉ chấm một lần: muốn thử lại phải lấy bộ mới, và lời giải không được gửi về.
import { Activity, Learner } from '../models.js';
import { fail } from '../lib/limits.js';
import { noteStepDone, noteStudy } from './learning.js';
import { PASS_PERCENT } from './grading.js';
import { heroes } from './heroes.js';
import { addXp, XP_REVIEW } from './social.js';
import { findStep } from '../../packages/courses/index.js';
import { localizeCourse } from '../../packages/courses/coding/localize.js';
import { pickJump } from '../../packages/shared/jump.js';
import { presentQuiz, publicQuiz } from '../../packages/shared/stepQuiz.js';
import { isQuizAnswerCorrect } from '../../packages/shared/quizKinds.js';

/** Các step chưa qua đứng trước step đích. */
function skippedOf(to, completed) {
  const found = findStep(to);
  if (!found || found.step.draft) throw fail(400, 'BAD_STEP', 'Step không hợp lệ.');
  const done = new Set(completed);
  const steps = found.course.WEB_COURSES.slice(0, found.index).filter((s) => !done.has(s.id));
  if (!steps.length || done.has(to)) throw fail(409, 'NOTHING_TO_JUMP', 'Step này mở sẵn rồi.');
  if (steps.some((s) => s.draft || !s.quiz?.length)) throw fail(409, 'STEP_NOT_READY', 'Có step ở giữa đang được soạn.');
  return { found, steps };
}

export async function startJump(email, to, lang) {
  const doc = await Learner.findOne({ email }).select('completed').lean();
  const { found, steps } = skippedOf(to, doc?.completed || []);
  const picks = pickJump(steps.map((s) => [s.id, s.quiz.length]));
  await Learner.updateOne({ email }, { $set: { jump: { to, picks } } });
  const quiz = new Map(steps.map((s) => [s.id, publicQuiz((found.course.localize || localizeCourse)(s, lang).quiz)]));
  return { to, steps: steps.length, pass: PASS_PERCENT, items: picks.map(([id, i]) => quiz.get(id)[i]) };
}

export async function finishJump(email, answers) {
  const doc = await Learner.findOneAndUpdate({ email, jump: { $exists: true } }, { $unset: { jump: 1 } }).lean();
  if (!doc?.jump) throw fail(409, 'NO_JUMP', 'Lượt bay này đã chấm rồi. Lấy lượt mới nhé.');
  const { to, picks } = doc.jump;
  if (!Array.isArray(answers) || answers.length !== picks.length) throw fail(400, 'BAD_ANSWERS', 'Câu trả lời không hợp lệ.');
  const { steps } = skippedOf(to, doc.completed || []);
  const marks = new Map(steps.map((s) => [s.id, { right: 0, total: 0, wrong: [] }]));
  picks.forEach(([id, i], k) => {
    const mark = marks.get(id);
    if (!mark) return; // vừa qua step này ở máy khác
    mark.total += 1;
    if (isQuizAnswerCorrect(presentQuiz(findStep(id).step.quiz)[i], answers[k])) mark.right += 1; else mark.wrong.push(i);
  });
  const list = [...marks.values()];
  const right = list.reduce((n, m) => n + m.right, 0);
  const score = Math.round((right / Math.max(1, list.reduce((n, m) => n + m.total, 0))) * 100);
  const passed = score >= PASS_PERCENT;
  Activity.create({ email, kind: 'jump', stepId: to, score, passed }).catch(() => {});
  if (!passed) return { passed, score, weak: steps.filter((s) => marks.get(s.id).wrong.length).map((s) => s.id) };
  // Điểm từng step lấy đúng từ các câu của step đó; câu sai vào sổ để ôn. Không cộng Ngọc: Ngọc chỉ dành cho step xem đủ.
  const set = {}, wrong = {};
  for (const [id, m] of marks) {
    const s = Math.round((m.right / Math.max(1, m.total)) * 100);
    if (!doc.scores?.[id]) set[`scores.${id}`] = { best: s, firstTry: s, last: s, attempts: 1, at: new Date().toISOString(), jump: true };
    if (m.wrong.length) wrong[`mistakes.${id}`] = { $each: m.wrong };
  }
  const ids = [...marks.keys()];
  await Learner.updateOne({ email }, { ...(Object.keys(set).length ? { $set: set } : {}), $addToSet: { completed: { $each: ids }, ...wrong } });
  noteStepDone(email).catch(() => {});
  addXp(email, right * XP_REVIEW).catch(() => {});
  const eduStreak = await noteStudy(email).catch(() => null);
  const fresh = await Learner.findOne({ email }).select('completed scores').lean();
  return { passed, score, steps: ids.length, completed: fresh.completed, scores: fresh.scores, eduStreak, hero: await heroes(email) };
}
