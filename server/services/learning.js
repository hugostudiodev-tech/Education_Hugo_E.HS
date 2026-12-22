// Học tập: ảnh chụp người học khi mở app, bài nhỏ, trắc nghiệm cuối step, mục tiêu ngày, nhắc theo giờ.
import { Activity, GemTxn, Learner } from '../models.js';
import { addGems, GEMS_PER_CORRECT } from './gems.js';
import { addXp, XP_PER_CORRECT, XP_PER_LESSON, XP_REVIEW } from './social.js';
import { notify } from '../lib/notify.js';
import { fail } from '../lib/limits.js';
import { cleanEduPrefs, clockIn, dayStartIn } from '../../packages/shared/eduPrefs.js';

// Ngày của người học theo múi giờ thiết bị (prefs.timeZone): mục tiêu ngày, nhắc học.
const zoneOf = (doc) => cleanEduPrefs(doc?.prefs).timeZone;
async function todayOf(email) {
  const doc = await Learner.findOne({ email }).select('prefs').lean();
  return clockIn(new Date(), zoneOf(doc)).day;
}
import { addDays } from '../../packages/shared/eduNotes.js';
import { heroView } from '../../packages/shared/heroes.js';
import { findStep } from '../../packages/courses/index.js';
import { stepLessons } from '../../packages/courses/coding/lessons.js';
import { STAGE_REWARDS } from '../../packages/courses/coding/index.js';
import { getCoderLessonGate } from '../../packages/shared/coderProgression.js';
import { gradeStepQuiz, PASS_PERCENT } from './grading.js';

const DAY_MS = 86_400_000;
const REVIEW_COOLDOWN_DAYS = 7;

const learnerOf = (email) => Learner.findOneAndUpdate({ email }, { $setOnInsert: { email } }, { upsert: true, new: true, setDefaultsOnInsert: true }).lean();

/** Mở app: ghi lần hoạt động, trả hồ sơ học + cài đặt + mục tiêu hôm nay. */
export async function snapshot(email, user) {
  const doc = await Learner.findOneAndUpdate(
    { email },
    { $set: { lastActiveAt: new Date(), ...(user?.name ? { name: user.name } : {}), ...(user?.image ? { image: user.image } : {}) }, $setOnInsert: { email } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
  if (!doc.welcomedAt) {
    Learner.updateOne({ email, welcomedAt: { $exists: false } }, { $set: { welcomedAt: new Date() } })
      .then((r) => r.modifiedCount && notify(email, { key: 'welcome', url: '/learn', tag: 'edu-welcome' }))
      .catch(() => {});
  }
  const { day } = clockIn(new Date(), zoneOf(doc));
  return {
    edu: {
      prefs: cleanEduPrefs(doc.prefs),
      today: { done: doc.day === day ? doc.dayDone : 0, goal: cleanEduPrefs(doc.prefs).dailyGoal },
      lessons: doc.lessonsDone || {},
    },
    learner: {
      email,
      displayName: doc.name || email.split('@')[0],
      avatarUrl: doc.image || '',
      completedLessons: doc.completed || [],
      scores: doc.scores || {},
      gems: doc.gems || 0,
      hero: heroView(doc.hero, doc.completed?.length || 0),
      consentV: doc.consent?.v || 0,
      communityJoined: Boolean(doc.communityRewardAt),
    },
  };
}

/** Ôn lại một step/bài: tính một lần mỗi 7 ngày (chống nộp script để cày XP). */
async function freshReview(email, id) {
  const day = await todayOf(email), key = `reviewedOn.${id}`;
  const claimed = await Learner.updateOne(
    { email, $or: [{ [key]: { $exists: false } }, { [key]: { $lte: addDays(day, -REVIEW_COOLDOWN_DAYS) } }] },
    { $set: { [key]: day } },
  );
  return claimed.modifiedCount === 1;
}

export async function savePrefs(email, input) {
  const doc = await learnerOf(email);
  const prefs = cleanEduPrefs(input, cleanEduPrefs(doc.prefs));
  await Learner.updateOne({ email }, { $set: { prefs } });
  return prefs;
}

export async function noteStepDone(email) {
  const day = await todayOf(email);
  const reset = await Learner.updateOne({ email, day: { $ne: day } }, { $set: { day, dayDone: 1 } });
  if (!reset.matchedCount) await Learner.updateOne({ email }, { $inc: { dayDone: 1 } });
}

/** Xong một bài nhỏ trong step (bài cuối là trắc nghiệm, nộp qua submitQuiz). */
export async function finishLesson(email, lessonId, lesson, stars) {
  const step = findStep(lessonId)?.step;
  if (!step || step.draft) throw fail(400, 'BAD_STEP', 'Step không hợp lệ.');
  const total = stepLessons(step.slides).length;
  if (!Number.isInteger(lesson) || lesson < 0 || lesson >= total - 1) throw fail(400, 'BAD_LESSON', 'Bài không hợp lệ.');
  const doc = await learnerOf(email);
  const stepDone = (doc.completed || []).includes(lessonId);
  if (!stepDone && !getCoderLessonGate(doc.completed || [], lessonId).unlocked) throw fail(409, 'STEP_LOCKED', 'Step này chưa mở.');
  const have = doc.lessonsDone?.[lessonId] || [];
  if (!stepDone && lesson > 0 && !have.includes(lesson - 1)) throw fail(409, 'LESSON_ORDER', 'Xem bài trước trước đã.');
  const added = await Learner.updateOne({ email }, { $addToSet: { [`lessonsDone.${lessonId}`]: lesson } });
  const fresh = added.modifiedCount === 1 && !stepDone;
  const grade = Math.min(3, Math.max(1, Math.trunc(Number(stars)) || 1));
  await Activity.create({ email, kind: 'lesson', stepId: lessonId, lesson, score: grade }).catch(() => {}); // chờ ghi xong: màn cuối bài đọc nhiệm vụ ngay sau đó
  Learner.updateOne({ email }, { $set: { lastStep: lessonId } }).catch(() => {}); // riêng: giữ modifiedCount ở trên chỉ đo bài mới
  if (!fresh) freshReview(email, `${lessonId}_l${lesson}`).catch(() => {});
  if (fresh) addXp(email, XP_PER_LESSON).catch(() => {});
  // Mỗi bài nhỏ thưởng một lần: 3 Ngọc, thêm 1–2 theo số sao. Sao do trình duyệt đếm nên phần chênh giữ nhỏ.
  const gems = fresh ? 2 + grade : 0;
  const paid = gems ? await addGems(email, gems, 'lesson', { note: `Xong bài ${lesson + 1} · ${lessonId}`, refId: `lesson-${lessonId}-${lesson}` }) : null;
  return { success: true, gems, lessons: [...new Set([...have, lesson])].sort((a, b) => a - b), balance: paid?.balance };
}

/** Sổ câu sai: giữ các câu sai ở lần làm gần nhất (chỉ số câu trong đề; xáo chỉ đổi thứ tự phương án). */
const noteMistakes = (email, stepId, review) => {
  const wrong = review.flatMap((item, i) => (item.correct ? [] : [i]));
  return Learner.updateOne({ email }, wrong.length ? { $set: { [`mistakes.${stepId}`]: wrong } } : { $unset: { [`mistakes.${stepId}`]: 1 } }).catch(() => {});
};

/** Nộp trắc nghiệm cuối step: máy chủ chấm lại, ghi điểm, mở step kế, thưởng Ngọc + XP lần đầu. */
export async function submitQuiz(email, lessonId, answers) {
  const found = findStep(lessonId);
  if (!found) throw fail(400, 'BAD_STEP', 'Step không hợp lệ.');
  const doc = await learnerOf(email);
  const completed = doc.completed || [];

  if (completed.includes(lessonId)) {
    const review = gradeStepQuiz(lessonId, answers);
    if (review) {
      noteMistakes(email, lessonId, review.review);
      Activity.create({ email, kind: 'review', stepId: lessonId, score: review.score, passed: review.passed }).catch(() => {});
    }
    if (review?.passed && await freshReview(email, lessonId).catch(() => false)) addXp(email, XP_REVIEW).catch(() => {});
    return { success: true, alreadyCompleted: true, balance: doc.gems, ...review, passPercent: PASS_PERCENT };
  }
  const gate = getCoderLessonGate(completed, lessonId);
  if (!gate.unlocked) throw fail(409, gate.code, `Hoàn thành các step trước theo thứ tự. Step đầu tiên còn thiếu: ${gate.missingLessons[0]}.`);
  const need = stepLessons(found.step.slides).length - 1;
  if ((doc.lessonsDone?.[lessonId] || []).length < need) throw fail(409, 'LESSONS_FIRST', 'Xem xong các bài trong step rồi mới làm trắc nghiệm.');

  const graded = gradeStepQuiz(lessonId, answers);
  if (!graded) throw fail(409, 'STEP_NOT_READY', 'Step này đang được soạn.');
  const prev = doc.scores?.[lessonId] || {};
  await Learner.updateOne({ email }, { $set: { [`scores.${lessonId}`]: {
    best: Math.max(Number(prev.best || 0), graded.score), firstTry: prev.firstTry ?? graded.score,
    last: graded.score, attempts: Number(prev.attempts || 0) + 1, at: new Date().toISOString(),
  } } });
  await Activity.create({ email, kind: 'quiz', stepId: lessonId, score: graded.score, passed: graded.passed }).catch(() => {});
  noteMistakes(email, lessonId, graded.review);
  if (!graded.passed) {
    return { code: 'QUIZ_BELOW_PASS', ...graded, passPercent: PASS_PERCENT, error: `Đạt ${graded.score}%, cần từ ${PASS_PERCENT}%. Ôn lại phần chưa vững rồi làm lại.` };
  }
  // $addToSet chỉ thêm một lần: hai máy nộp cùng lúc không nhận thưởng đôi.
  const added = await Learner.updateOne({ email }, { $addToSet: { completed: lessonId } });
  let balance = doc.gems || 0;
  let gemsEarned = 0;
  if (added.modifiedCount === 1) {
    noteStepDone(email).catch(() => {});
    addXp(email, graded.correct * XP_PER_CORRECT).catch(() => {});
    if (graded.correct > 0) {
      ({ balance } = await addGems(email, graded.correct * GEMS_PER_CORRECT, 'quiz', { note: `Qua ${lessonId}: ${graded.correct}/${graded.total}`, refId: lessonId }));
      gemsEarned = graded.correct * GEMS_PER_CORRECT;
    }
  }
  // Qua đủ mọi step của một chặng có thưởng → trả một lần (refId chặn trả đôi).
  let stageReward = null;
  const stage = found.course.STAGES?.find((s) => found.index >= s.from && found.index < s.to);
  if (added.modifiedCount === 1 && STAGE_REWARDS[stage?.id] && found.course.WEB_COURSES.slice(stage.from, stage.to).every((s) => s.id === lessonId || completed.includes(s.id))) {
    const refId = `stage-${stage.id}`;
    if (!(await GemTxn.exists({ email, refId }))) {
      ({ balance } = await addGems(email, STAGE_REWARDS[stage.id], 'stage', { note: `Hoàn thành chặng ${stage.code || stage.id}`, refId }));
      stageReward = { stage: stage.id, gems: STAGE_REWARDS[stage.id] };
    }
  }
  return { success: true, balance, gemsEarned, stageReward, ...graded, passPercent: PASS_PERCENT };
}

/**
 * Chạy mỗi giờ: nhắc đúng giờ ĐỊA PHƯƠNG người học chọn (prefs.timeZone), mỗi ngày một lần, bỏ qua người hôm nay đã ghé làm bài.
 * ponytail: lọc giờ địa phương trong JS, quét tối đa 5000 người hoạt động mỗi giờ — đủ cho quy mô hiện tại;
 * đông hơn thì lưu sẵn thời điểm UTC của lượt nhắc kế tiếp để lọc bằng index.
 */
export async function runReminders(now = new Date()) {
  const people = await Learner.find({ lastActiveAt: { $gte: new Date(now - 30 * DAY_MS) } }).select('email prefs completed remindedDay').limit(5000).lean();
  let sent = 0;
  for (const doc of people) {
    const prefs = cleanEduPrefs(doc.prefs);
    const { day, hour } = clockIn(now, prefs.timeZone);
    if (!prefs.reminder || hour !== prefs.reminderHour || doc.remindedDay === day) continue;
    if (await Activity.exists({ email: doc.email, kind: { $in: ['lesson', 'quiz', 'review', 'game', 'challenge'] }, createdAt: { $gte: dayStartIn(day, prefs.timeZone) } })) continue;
    await notify(doc.email, { key: doc.completed?.length ? 'remind' : 'remindNew', vars: { v: Number(day.replaceAll('-', '')) }, url: '/learn', tag: 'edu-reminder' });
    await Learner.updateOne({ _id: doc._id }, { $set: { remindedDay: day } });
    sent += 1;
  }
  return { sent };
}
