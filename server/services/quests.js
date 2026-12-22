// Chuỗi nhiệm vụ ngày + chuỗi thử thách (packages/shared/quests.js): đếm tiến độ và trả thưởng, mỗi chặng đúng một lần.
import { Activity, Learner } from '../models.js';
import { fail } from '../lib/limits.js';
import { addGems } from './gems.js';
import { giveItem } from './play.js';
import { cleanEduPrefs, clockIn, dayStartIn } from '../../packages/shared/eduPrefs.js';
import { TRAIL, dayView, trailTool, trailView } from '../../packages/shared/quests.js';

const FIELDS = 'prefs quests trail gamesPlayed dayChests completed lessonsDone scores';

async function read(email) {
  const doc = (await Learner.findOne({ email }).select(FIELDS).lean()) || {};
  const zone = cleanEduPrefs(doc.prefs).timeZone;
  const { day: today } = clockIn(new Date(), zone);
  // Ngày chỉ đi tới: đổi múi giờ lùi lại không mở được chuỗi ngày thêm lần nữa.
  const day = doc.quests?.day > today ? doc.quests.day : today;
  const rows = await Activity.find({ email, createdAt: { $gte: dayStartIn(today, zone) } }).select('kind stepId lesson score passed game').lean();
  return { doc, today: dayView(day, rows, doc.quests?.day === day ? doc.quests.got : []) };
}
const view = ({ doc, today }) => ({ today, trail: trailView(doc) });
export const questView = async (email) => view(await read(email));

/** Nhận thưởng một chặng: id của chặng ngày, "chest", hoặc "trail". Bấm đôi hay hai máy cùng bấm cũng chỉ trả một lần. */
export async function claimQuest(email, id) {
  const now = await read(email);
  if (id === 'trail') {
    const { at, ready } = trailView(now.doc);
    if (!ready) throw fail(409, 'NOT_READY', 'Thử thách này chưa xong.');
    const saved = await Learner.updateOne({ email, trail: at || { $in: [null, 0] } }, { $set: { trail: at + 1 } });
    if (!saved.modifiedCount) throw fail(409, 'CLAIMED', 'Phần thưởng này đã nhận rồi.');
    return pay(email, TRAIL[at].gems, TRAIL[at].tool && trailTool(at), `trail-${at}`, `Thử thách ${at + 1}`);
  }
  const { day, list, chest } = now.today;
  const quest = id === 'chest' ? chest : list.find((q) => q.id === id);
  if (!quest) throw fail(404, 'NOT_FOUND', 'Không có nhiệm vụ này.');
  if (id === 'chest' ? !chest.ready : quest.done < quest.goal) throw fail(409, 'NOT_READY', 'Nhiệm vụ này chưa xong.');
  await Learner.updateOne({ email, $or: [{ 'quests.day': null }, { 'quests.day': { $lt: day } }] }, { $set: { quests: { day, got: [] } } });
  const saved = await Learner.updateOne({ email, 'quests.day': day, 'quests.got': { $ne: id } }, { $push: { 'quests.got': id }, ...(id === 'chest' ? { $inc: { dayChests: 1 } } : {}) });
  if (!saved.modifiedCount) throw fail(409, 'CLAIMED', 'Phần thưởng này đã nhận rồi.');
  return pay(email, quest.gems, quest.tool, `quest-${day}-${id}`, `Nhiệm vụ ngày ${day}`);
}

async function pay(email, gems, tool, refId, note) {
  const { balance } = await addGems(email, gems, 'quests', { note, refId });
  if (tool) await giveItem(email, `tool_${tool}`, 1);
  return { gems, tool: tool || null, balance, ...(await questView(email)) };
}
