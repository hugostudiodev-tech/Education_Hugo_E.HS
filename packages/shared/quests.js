// Chuỗi nhiệm vụ mỗi ngày và chuỗi thử thách dài hơi. Hàm thuần: máy chủ tính và trả thưởng, giao diện chỉ vẽ.
import { TOOLS } from "./gamePlay.js";
import { ARCADE } from "./codeGames.js";

const DAY_GAMES = ["blast", ...ARCADE];
const turn = (day) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
export const CHEST_GEMS = 20;

/** Bốn chặng của một ngày; đổi số lượng và trò theo ngày. Người mới tinh cũng làm được hết. */
export function dayQuests(day) {
  const n = turn(day);
  return [
    { id: "lessons", goal: 1 + (n % 3), gems: 5 },
    { id: "games", goal: 2 + (n % 2), gems: 5 },
    { id: "pick", goal: 1, gems: 10, game: DAY_GAMES[n % DAY_GAMES.length] },
    { id: "stars", goal: 1, gems: 10 },
  ];
}
/** Rương cuối chuỗi ngày: Ngọc kèm một món đồ nghề, xoay vòng. */
export const dayChest = (day) => ({ gems: CHEST_GEMS, tool: TOOLS[turn(day) % TOOLS.length] });

/** Đếm từ nhật ký hôm nay. `done` = các chặng đã nhận thưởng. */
export function dayView(day, rows, got = []) {
  const plays = rows.filter((r) => r.kind === "game" || r.kind === "challenge");
  const count = {
    // Trắc nghiệm cuối step cũng là một bài; đúng hết là 3 sao (như màn cuối bài).
    lessons: new Set(rows.filter((r) => r.kind === "lesson" || (r.kind === "quiz" && r.passed)).map((r) => `${r.stepId}:${r.lesson ?? "quiz"}`)).size,
    games: plays.length,
    stars: rows.filter((r) => (r.kind === "lesson" ? r.score >= 3 : (r.kind === "quiz" || r.kind === "review") && r.score >= 100)).length,
  };
  const list = dayQuests(day).map((q) => ({ ...q, done: Math.min(q.goal, q.id === "pick" ? plays.filter((r) => r.game === q.game).length : count[q.id]), got: got.includes(q.id) }));
  return { day, list, chest: { ...dayChest(day), ready: list.every((q) => q.got), got: got.includes("chest") } };
}

// Chuỗi thử thách: đi lần lượt, đếm từ thành tích trọn đời. Chặng cuối mỗi chương là rương lớn.
const CHAPTERS = [
  [10, 50, ["lessons", 1], ["games", 1], ["lessons", 3], ["games", 3], ["chests", 1], ["steps", 1]],
  [15, 80, ["lessons", 8], ["games", 8], ["sharp", 1], ["chests", 3], ["lessons", 12], ["steps", 3]],
  [20, 120, ["games", 15], ["lessons", 20], ["sharp", 3], ["chests", 5], ["games", 25], ["steps", 6]],
  [30, 200, ["lessons", 35], ["chests", 10], ["sharp", 6], ["games", 50], ["lessons", 50], ["steps", 12]],
  [40, 300, ["lessons", 80], ["games", 100], ["chests", 20], ["sharp", 12], ["lessons", 120], ["steps", 24]],
];
export const TRAIL = CHAPTERS.flatMap(([gems, big, ...stops]) => stops.map(([kind, goal], i) => (i === stops.length - 1 ? { kind, goal, gems: big, tool: true } : { kind, goal, gems })));
export const trailTool = (at) => TOOLS[Math.floor(at / 6) % TOOLS.length];

/** Thành tích trọn đời từ hồ sơ người học. */
export function lifeOf(doc) {
  const scores = Object.values(doc?.scores || {});
  return {
    lessons: Object.values(doc?.lessonsDone || {}).reduce((n, l) => n + (Array.isArray(l) ? l.length : 0), 0),
    steps: doc?.completed?.length || 0,
    games: doc?.gamesPlayed || 0,
    chests: doc?.dayChests || 0,
    sharp: scores.filter((s) => Number(s?.best) >= 90).length,
  };
}
export function trailView(doc) {
  const at = Math.min(TRAIL.length, doc?.trail || 0), life = lifeOf(doc), now = TRAIL[at];
  return { at, done: now ? Math.min(now.goal, life[now.kind]) : 0, ready: Boolean(now) && life[now.kind] >= now.goal };
}
