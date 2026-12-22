// Ngày theo múi giờ người dùng, bảng tuần, biệt danh, nhân vật, bài nhỏ, và luật chuỗi nhiệm vụ (packages/shared/quests.js).
import assert from "node:assert/strict";
import { cleanEduPrefs, clockIn, dayStartIn, vnClock } from "../../packages/shared/eduPrefs.js";
import { checkNickname } from "../../packages/persona/nickname.js";
import { checkAvatar, randomAvatar } from "../../packages/persona/avatar.js";
import { WEB_COURSES } from "../../packages/courses/coding/index.js";
import { nextLesson, stepLessons } from "../../packages/courses/coding/lessons.js";
import { leagueTimeLeft } from "../../packages/shared/eduNotes.js";
import { TRAIL, dayQuests, dayView, trailView } from "../../packages/shared/quests.js";

// 1. Ranh giới ngày = 00:00 Asia/Ho_Chi_Minh (UTC+7) = 17:00 UTC hôm trước.
assert.equal(vnClock(new Date("2026-11-01T16:59:59Z")).day, "2026-11-01");
assert.equal(vnClock(new Date("2026-11-01T17:00:00Z")).day, "2026-11-02");

// 1a. Ngày theo múi giờ THIẾT BỊ của người học: cùng một thời điểm, New York còn hôm qua, Tokyo đã sang mai.
const at = new Date("2026-11-02T03:30:00Z");
assert.equal(clockIn(at, "Asia/Ho_Chi_Minh").day, "2026-11-02");
assert.equal(clockIn(at, "America/New_York").day, "2026-11-01");
assert.equal(clockIn(at, "America/New_York").hour, 22);
assert.equal(clockIn(at, "Asia/Tokyo").hour, 12);
assert.equal(dayStartIn("2026-11-02", "Asia/Ho_Chi_Minh").toISOString(), "2026-11-01T17:00:00.000Z");
assert.equal(dayStartIn("2026-03-08", "America/New_York").toISOString(), "2026-03-08T05:00:00.000Z"); // ngày đổi sang giờ mùa hè
assert.equal(dayStartIn("2026-07-01", "Europe/Paris").toISOString(), "2026-06-30T22:00:00.000Z");
assert.equal(cleanEduPrefs({ timeZone: "Europe/Paris" }).timeZone, "Europe/Paris");
assert.equal(cleanEduPrefs({ timeZone: "Mars/Olympus" }).timeZone, "Asia/Ho_Chi_Minh"); // tên sai → giữ mặc định
assert.equal(cleanEduPrefs({}, cleanEduPrefs({ timeZone: "Asia/Tokyo" })).timeZone, "Asia/Tokyo"); // không gửi → giữ múi đã lưu

// 1b. Bảng thi đua làm mới 00:00 thứ Hai giờ VN (= 17:00 UTC Chủ nhật).
assert.deepEqual(leagueTimeLeft(new Date("2026-11-08T16:00:00Z")), { d: 0, h: 1 });   // CN 23:00 VN
assert.deepEqual(leagueTimeLeft(new Date("2026-11-08T17:00:00Z")), { d: 7, h: 0 });   // T2 00:00 VN: tuần mới
assert.deepEqual(leagueTimeLeft(new Date("2026-11-11T05:00:00Z")), { d: 4, h: 12 });  // T4 12:00 VN

// 2. Chuỗi nhiệm vụ ngày: làm lại cùng một bài chỉ tính một; rương chỉ mở khi đã nhận đủ các chặng; trận đấu cũng là một ván.
const day = "2026-12-22", [need] = dayQuests(day), pick = dayQuests(day).find((q) => q.id === "pick").game;
const same = Array.from({ length: 5 }, () => ({ kind: "lesson", stepId: "step1", lesson: 0, score: 1 }));
let v = dayView(day, same);
assert.equal(v.list[0].done, 1);
assert.equal(v.list[3].done, 0);
const all = [...Array.from({ length: need.goal }, (_, lesson) => ({ kind: "lesson", stepId: "step1", lesson, score: 3 })), { kind: "game", game: pick }, { kind: "challenge" }, { kind: "challenge" }];
v = dayView(day, all);
assert.ok(v.list.every((q) => q.done === q.goal));
assert.equal(v.chest.ready, false);
assert.equal(dayView(day, all, v.list.map((q) => q.id)).chest.ready, true);
for (let n = 0; n < 40; n += 1) assert.ok(dayQuests(new Date(Date.UTC(2026, 11, 1 + n)).toISOString().slice(0, 10)).every((q) => q.goal > 0 && (q.id !== "pick" || q.game)));

v = dayView(day, [{ kind: "quiz", stepId: "step1", score: 100, passed: true }, { kind: "quiz", stepId: "step2", score: 40, passed: false }]);
assert.deepEqual([v.list[0].done, v.list[3].done], [1, 1]);

// 3. Chuỗi thử thách: 30 chặng, dữ liệu cũ thiếu trường không làm sập, hết đường thì không còn gì để nhận.
assert.equal(TRAIL.length, 30);
assert.deepEqual(trailView({}), { at: 0, done: 0, ready: false });
assert.equal(trailView({ lessonsDone: { step1: [0] } }).ready, true);
assert.equal(trailView({ trail: 30, gamesPlayed: 999 }).ready, false);

// 9. Biệt danh bảng thi đua: chỉ chữ (mọi ngôn ngữ) + emoji, 2–20 ký tự.
for (const ok of ["Huy", "Lê Gia Huy", "火苗", "Huy 🔥", "Thảo Vy 👩‍💻"]) assert.equal(checkNickname(ok).ok, true, ok);
for (const bad of ["H", "Huy123", "Huy!", "huy_le", "<b>x", "a".repeat(21), "Huy\u200b", "@huy", "Huy\u202eabc"]) assert.equal(checkNickname(bad).ok, false, bad);
assert.equal(checkNickname("  Lê   Huy ").value, "Lê Huy");

// 10. Nhân vật Persona: chỉ nhận mã trong danh sách, thiếu/thừa/lạ đều bị từ chối.
const av = randomAvatar();
assert.equal(checkAvatar(av).ok, true);
assert.deepEqual(Object.keys(checkAvatar({ ...av, evil: "<svg>" }).value), Object.keys(av));
for (const bad of [null, "x", { ...av, hair: "<script>" }, { ...av, skinColor: "#000000" }, { ...av, hat: undefined }]) assert.equal(checkAvatar(bad).ok, false);

// 11. Bài nhỏ: mỗi step 2–5 bài, bài cuối là trắc nghiệm, mọi slide thuộc đúng một bài.
for (const c of WEB_COURSES.filter((x) => !x.draft)) {
  const plan = stepLessons(c.slides);
  assert.ok(plan.length >= 2 && plan.length <= 5, c.id);
  assert.equal(plan.at(-1).quiz, true);
  assert.deepEqual(plan.slice(0, -1).flatMap((l) => l.slides).sort((a, b) => a - b), c.slides.map((_, i) => i), c.id);
}
assert.equal(nextLesson(5, [0, 1]), 2);
assert.equal(nextLesson(5, [0, 1, 2, 3]), 4);

console.log("Bài nhỏ: mỗi step 2–5 bài, đủ slide, trắc nghiệm cuối — đạt.");
console.log("Biệt danh: chỉ chữ + emoji · nhân vật: chỉ mã trong danh sách — đạt.");
console.log("Nhiệm vụ: ngày theo múi giờ, không đếm trùng, rương mở đúng lúc, 30 thử thách — đạt.");
