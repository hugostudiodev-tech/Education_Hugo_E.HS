// Phi hành đoàn (packages/shared/heroes.js): máy chủ giữ nhân vật, cấp, quần áo và số rương đã mở.
import { Learner } from '../models.js';
import { fail } from '../lib/limits.js';
import { addGems } from './gems.js';
import { chestPrize, heroView, unlockedAt } from '../../packages/shared/heroes.js';

async function read(email) {
  const doc = await Learner.findOne({ email }).select('completed hero').lean();
  return heroView(doc?.hero, doc?.completed?.length || 0);
}
export const heroes = read;

/** Mở một rương. Điều kiện theo `opened` cũ: bấm đôi hay hai máy cùng mở cũng chỉ được một món. */
export async function openChest(email) {
  const view = await read(email);
  if (view.chests < 1) throw fail(409, 'NO_CHEST', 'Chưa có rương nào. Qua một step là có ngay!');
  const prize = chestPrize(view, Math.random());
  const set = { 'hero.opened': view.opened + 1 };
  if (prize.type === 'level') set[`hero.level.${prize.hero}`] = prize.level;
  if (prize.type === 'wear') set[`hero.wear.${view.active}`] = prize.item; // mặc luôn cho nhân vật đang đi cùng
  const saved = await Learner.updateOne(
    { email, 'hero.opened': view.opened || { $in: [null, 0] } },
    { $set: set, ...(prize.type === 'wear' ? { $addToSet: { 'hero.items': prize.item } } : {}) },
  );
  if (!saved.modifiedCount) throw fail(409, 'BUSY', 'Rương này vừa được mở rồi.');
  const paid = prize.type === 'gems' ? await addGems(email, prize.gems, 'chest', { note: 'Rương quà' }) : {};
  return { prize, hero: await read(email), balance: paid.balance };
}

/** Chọn nhân vật đi cùng và món đồ đang mặc (item rỗng = cởi). */
export async function dressHero(email, id, item) {
  const view = await read(email);
  if (!unlockedAt(view.steps).includes(id)) throw fail(409, 'LOCKED', 'Nhân vật này chưa nhập đoàn.');
  if (item && !view.items.includes(item)) throw fail(409, 'LOCKED', 'Bạn chưa có món đồ này.');
  await Learner.updateOne({ email }, { $set: { 'hero.active': id, ...(item === undefined ? {} : { [`hero.wear.${id}`]: item || '' }) } });
  return { hero: await read(email) };
}
