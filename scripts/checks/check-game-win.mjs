// Thưởng thắng trò chơi: đúng game, đủ giây, một lần mỗi lượt vào, tối đa WIN_DAILY ván/ngày.
import assert from 'node:assert';
import { Learner, GemTxn } from '../../server/models.js';
import { winGame } from '../../server/services/play.js';
import { WIN_DAILY } from '../../packages/shared/gamePlay.js';

let play = {}, gems = 0;
const q = (v) => ({ select: () => q(v), lean: async () => v });
Learner.findOne = () => q({ play, gems });
Learner.updateOne = async (_f, { $set }) => { play = $set.play; return { modifiedCount: 1 }; };
Learner.findOneAndUpdate = (_f, { $inc }) => q({ gems: (gems += $inc.gems) });
GemTxn.create = async () => {};
const start = (game, ago) => { play = { ...play, run: { game, at: Date.now() - ago } }; };
const code = (p) => p.then(() => 'ok', (e) => e.code);

start('gap', 3000); assert.equal(await code(winGame('a', 'gap', 3)), 'TOO_SOON');
start('gap', 60000); assert.equal(await code(winGame('a', 'bug', 3)), 'NO_RUN');
assert.equal((await winGame('a', 'gap', 99)).gems, 3);
assert.equal(await code(winGame('a', 'gap', 3)), 'NO_RUN');
for (let i = 1; i < WIN_DAILY; i += 1) { start('bug', 60000); assert.equal((await winGame('a', 'bug', 'x')).gems, 1); }
start('bug', 60000); assert.equal((await winGame('a', 'bug', 3)).gems, 0);
assert.equal(gems, 3 + WIN_DAILY - 1);
console.log('game win ok');
process.exit(0);
