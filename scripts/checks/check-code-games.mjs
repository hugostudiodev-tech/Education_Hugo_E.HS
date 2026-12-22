import assert from 'node:assert';
import { arcadeRounds, duelRounds, markRound, pilotLevel, publicRound, runPilot, solvePilot } from '../../packages/shared/codeGames.js';
import { DECKS, ROWS, cellsOf, emptyGrid, findRuns, fits, match, settle, dealGoal } from '../../packages/shared/codeBlast.js';
import { CLOTHES, HEROES, chestPrize, heroView } from '../../packages/shared/heroes.js';
import { COURSES } from '../../packages/courses/index.js';
import { localizeCourse } from '../../packages/courses/coding/localize.js';

// Màn lái tàu: luôn giải được trong giới hạn, lời giải đúng là ngắn nhất, đề công khai không lộ lời giải.
const pars = {};
for (let hard = 0; hard < 6; hard += 1) for (let n = 0; n < 40; n += 1) {
  const level = pilotLevel(`t${n}`, hard);
  assert.equal(runPilot(level, level.key).end, 'star');
  assert.ok(level.key.length <= level.max && !level.rocks.includes(level.star));
  assert.equal(solvePilot(level).length, level.key.length);
  assert.equal(markRound(level, level.key), 1);
  assert.equal(markRound(level, []), 0);
  (pars[hard] ||= []).push(level.key.length);
}
// Lặp lệnh: F,3 = tiến 3 ô.
assert.equal(runPilot({ ship: { x: 0, y: 4, d: 0 }, star: 5, rocks: [] }, ['F', '3']).end, 'star');
assert.equal(runPilot({ ship: { x: 0, y: 0, d: 0 }, star: 24, rocks: [] }, ['F']).end, 'crash');

// Nổ Code: mọi câu mẫu tự khớp luật của nó; câu sai cú pháp thì không nổ; rơi xuống có thể nổ dây chuyền.
for (const [lang, deck] of Object.entries(DECKS)) for (const goal of deck.goals.flat()) assert.ok(match(lang, goal), `${lang}: ${goal.join(' ')}`);
const no = (lang, code) => assert.equal(match(lang, code.split(' ')), null, code);
const yes = (lang, code) => assert.ok(match(lang, code.split(' ')), code);
['x = =', '5 = x', 'print x )', 'print ( x', 'if x >', 'x = "a" + 1', 'for 3 in data :', 'if > 3 :', 'x + 2'].forEach((c) => no('py', c));
['x = "a" + "b"', 'if x :', 'print ( )', 'print ( ★ )', 'while y == 3 :'].forEach((c) => yes('py', c));
['SELECT FROM users', 'SELECT name users', 'FROM users SELECT *', 'SELECT name , FROM users', 'UPDATE users SET 3 = age'].forEach((c) => no('sql', c));
['<b> Mèo </p>', '<p> <b> Mèo </p> </b>', '</b> Mèo <b>', 'color red : ;', 'let = x 5'].forEach((c) => no('web', c));
{
  const g = emptyGrid(); let id = 0; const put = (r, c, t) => { g[r][c] = { id: (id += 1), t }; };
  ['x', '=', '5'].forEach((t, c) => put(ROWS - 1, c, t)); ['print', '(', 'x'].forEach((t, c) => put(ROWS - 2, c, t)); put(ROWS - 1, 3, ')');
  const [run] = findRuns('py', g);
  assert.deepEqual([run.row, run.from, run.to], [ROWS - 1, 0, 3]);
  for (let c = run.from; c < run.to; c += 1) g[run.row][c] = null;
  assert.equal(findRuns('py', settle(g))[0].kind, 'print'); // nổ dây chuyền
  assert.ok(!fits(settle(g), { toks: ['a'], r: ROWS - 1, c: 0, rot: 0 }));
  assert.deepEqual(cellsOf({ toks: ['a', 'b'], r: 3, c: 2, rot: 2 }), [[3, 2, 1], [3, 3, 0]]);
}
for (let n = 0; n < 300; n += 1) { const { goal, pieces } = dealGoal('py', 1 + (n % 9)); const got = pieces.flat(); assert.ok(goal.every((t) => got.includes(t))); }
// Phi hành đoàn: ban đầu chỉ có Song Tử; mỗi step một rương; mở hết không trùng đồ, không vượt cấp.
assert.deepEqual([heroView(undefined, 0).active, heroView(undefined, 0).chests, heroView({ active: 'leo' }, 2).active], ['geminus', 0, 'geminus']);
{
  let raw = {};
  for (let steps = 1; steps <= 90; steps += 1) {
    const view = heroView(raw, steps); assert.equal(view.chests, 1);
    const prize = chestPrize(view, 0.99); raw = { ...raw, opened: view.opened + 1 };
    if (prize.type === 'level') { assert.ok(prize.level <= 5); raw.level = { ...raw.level, [prize.hero]: prize.level }; }
    if (prize.type === 'wear') { assert.ok(!raw.items?.includes(prize.item)); raw.items = [...(raw.items || []), prize.item]; }
  }
  assert.equal(raw.items.length, CLOTHES.length); assert.equal(HEROES.length, 12);
}

const count = {};
for (const [key, course] of Object.entries(COURSES)) {
  const steps = course.WEB_COURSES.filter((s) => !s.draft && s.quiz?.length);
  for (const step of steps) for (const lang of ['vi', 'en', 'zh']) {
    const { slides } = (course.localize || localizeCourse)(step, lang);
    const rounds = duelRounds(slides, `d${step.id}`);
    assert.equal(rounds.length, 5, step.id);
    assert.deepEqual(rounds, duelRounds(slides, `d${step.id}`)); // cùng hạt giống = cùng đề cho hai bạn
    for (const r of rounds) {
      assert.equal(markRound(r, r.key), 1, `${step.id} ${r.game}`);
      assert.equal(markRound(r, undefined), 0);
      const seen = publicRound(r);
      assert.ok(!('key' in seen) && !('fix' in seen));
      count[r.game] = (count[r.game] || 0) + 1;
    }
  }
  const all = steps.flatMap((s) => s.slides);
  for (const game of ['bug', 'flash', 'guess', 'gap', 'twins']) (count[`arcade ${game}`] ||= []).push(`${key}:${arcadeRounds(game, all, 'x').length}`);
}
console.log('Trò chơi code — đạt.', Object.fromEntries(Object.entries(pars).map(([k, v]) => [k, `${Math.min(...v)}–${Math.max(...v)}`])), count);

// Bay vượt: mọi step bị vượt đều có câu, không trùng câu, đủ ít nhất 8 câu.
{
  const { pickJump } = await import("../../packages/shared/jump.js");
  for (const n of [1, 2, 5, 25, 40]) {
    const picks = pickJump(Array.from({ length: n }, (_, i) => [`s${i}`, 10]));
    if (new Set(picks.map(([id]) => id)).size !== n || new Set(picks.map(String)).size !== picks.length || picks.length < 8) throw new Error(`pickJump ${n}`);
  }
}

// Tim: 10 phút hồi 1, không vượt 5, không lùi khi đồng hồ lệch.
{
  const { HEART_MS, heartsNow } = await import("../../packages/shared/gamePlay.js");
  const T = 1e12, at = (hearts, ago) => heartsNow({ hearts, at: T - ago }, T);
  assert.equal(heartsNow(undefined, T).hearts, 5);
  assert.deepEqual(at(2, 0), { hearts: 2, at: T, wait: HEART_MS });
  assert.deepEqual(at(2, HEART_MS - 1), { hearts: 2, at: T - HEART_MS + 1, wait: 1 });
  assert.deepEqual(at(2, HEART_MS + 5), { hearts: 3, at: T - 5, wait: HEART_MS - 5 });
  assert.deepEqual(at(0, HEART_MS * 99), { hearts: 5, at: T, wait: 0 });
  assert.equal(at(3, -HEART_MS).hearts, 3);
}
console.log("Bay vượt và tim — đạt.");
process.exit(0);
