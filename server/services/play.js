// Tim và đồ nghề chơi game (packages/shared/gamePlay.js). Máy chủ giữ số, trình duyệt chỉ hiện.
import { Learner, Product } from '../models.js';
import { fail } from '../lib/limits.js';
import { vnClock } from '../../packages/shared/eduPrefs.js';
import { AD_DAILY, AD_SECONDS, MAX_HEARTS, TOOLS, heartsNow } from '../../packages/shared/gamePlay.js';

const toolsOf = (raw) => Object.fromEntries(TOOLS.map((k) => [k, raw?.tools?.[k] || 0]));
const view = (raw, now = Date.now()) => ({ ...heartsNow(raw, now), max: MAX_HEARTS, tools: toolsOf(raw), ad: raw?.ad });
const adsSeen = (ad) => (ad?.day === vnClock().day ? ad.n : 0);
const shown = ({ hearts, wait, max, tools, ad }) => ({ hearts, wait, max, tools, ads: AD_DAILY - adsSeen(ad) });

export async function playState(email) {
  return shown(view((await Learner.findOne({ email }).select('play').lean())?.play));
}

/** Đổi có điều kiện theo `rev`: hai máy bấm cùng lúc thì một bên đọc lại rồi tính tiếp, không ai tiêu một trái tim hai lần. */
async function change(email, edit) {
  for (let i = 0; i < 6; i += 1) {
    const doc = await Learner.findOne({ email }).select('play').lean();
    if (!doc) throw fail(404, 'NOT_FOUND', 'Không tìm thấy hồ sơ.');
    const now = view(doc.play);
    const next = edit({ ...now, tools: { ...now.tools } });
    const rev = doc.play?.rev || 0;
    const saved = await Learner.updateOne({ email, 'play.rev': rev || null }, { $set: { play: { hearts: next.hearts, at: next.at, tools: next.tools, ...(next.ad ? { ad: next.ad } : {}), rev: rev + 1 } } });
    if (saved.modifiedCount) return shown(view(next));
  }
  throw fail(409, 'BUSY', 'Bạn thao tác nhanh quá, thử lại nhé.');
}

export const spendHeart = (email) => change(email, (p) => {
  if (p.hearts < 1) throw fail(409, 'NO_HEART', 'Hết tim rồi. Cứ 10 phút hồi 1 tim nhé!');
  return { ...p, hearts: p.hearts - 1 };
});
export const giveHeart = (email) => change(email, (p) => ({ ...p, hearts: Math.min(MAX_HEARTS, p.hearts + 1) }));
export async function needHeart(email) {
  if ((await playState(email)).hearts < 1) throw fail(409, 'NO_HEART', 'Hết tim rồi. Cứ 10 phút hồi 1 tim nhé!');
}
export const useTool = (email, tool) => change(email, (p) => {
  if (!TOOLS.includes(tool)) throw fail(400, 'BAD_TOOL', 'Không có món này.');
  if (p.tools[tool] < 1) throw fail(409, 'NO_TOOL', 'Bạn hết món này rồi.');
  p.tools[tool] -= 1;
  return p;
});

/** Bắt đầu xem quảng cáo: ghi giờ máy chủ, chưa cộng gì. */
export const startAd = (email) => change(email, (p) => {
  if (p.hearts >= MAX_HEARTS) throw fail(409, 'FULL', 'Lọ tim đang đầy rồi!');
  if (adsSeen(p.ad) >= AD_DAILY) throw fail(409, 'NO_ADS', 'Hôm nay bạn xem đủ rồi, mai mình gặp lại nhé!');
  return { ...p, ad: { day: vnClock().day, n: adsSeen(p.ad), at: Date.now() } };
});
/** Xem hết thì đầy lọ. Thời gian do máy chủ đo; mỗi lần bắt đầu chỉ nhận được một lần. */
export const finishAd = (email) => change(email, (p) => {
  const past = Date.now() - (p.ad?.at || 0);
  if (!p.ad?.at || past > 10 * 60_000 || adsSeen(p.ad) >= AD_DAILY) throw fail(409, 'NO_AD', 'Lượt xem này đã hết hạn, bạn xem lại giúp mình nhé.');
  if (past < (AD_SECONDS - 1) * 1000) throw fail(409, 'TOO_SOON', 'Bạn xem hết rồi mới nhận tim được nha.');
  return { ...p, hearts: MAX_HEARTS, ad: { day: vnClock().day, n: adsSeen(p.ad) + 1, at: 0 } };
});

/** Cửa hàng giao đồ. Trả false khi tim đang đầy để hoàn Ngọc. */
export async function giveItem(email, kind, value) {
  let ok = true;
  await change(email, (p) => {
    if (kind === 'hearts') { ok = p.hearts < MAX_HEARTS; return { ...p, hearts: Math.min(MAX_HEARTS, p.hearts + value) }; }
    p.tools[kind.slice(5)] = Math.min(999, p.tools[kind.slice(5)] + value);
    return p;
  });
  return ok;
}

/** Trạng thái + những món game đang bán, để mua ngay trong lúc chơi. */
export async function playView(email) {
  const [state, items] = await Promise.all([playState(email), Product.find({ active: true, kind: { $in: ['hearts', ...TOOLS.map((k) => `tool_${k}`)] } }).sort({ price: 1 }).lean()]);
  return { ...state, shop: items.map((p) => ({ id: String(p._id), kind: p.kind, value: p.value || 1, price: p.price })) };
}
