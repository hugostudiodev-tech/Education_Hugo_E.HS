// Tim và đồ nghề chơi game (packages/shared/gamePlay.js). Máy chủ giữ số, trình duyệt chỉ hiện.
import { Learner, Product } from '../models.js';
import { fail } from '../lib/limits.js';
import { vnClock } from '../../packages/shared/eduPrefs.js';
import { addGems } from './gems.js';
import { AD_DAILY, AD_GEMS, AD_SECONDS, MAX_HEARTS, TOOLS, WIN_DAILY, WIN_SECONDS, heartsNow } from '../../packages/shared/gamePlay.js';

const toolsOf = (raw) => Object.fromEntries(TOOLS.map((k) => [k, raw?.tools?.[k] || 0]));
const view = (raw, now = Date.now()) => ({ ...heartsNow(raw, now), max: MAX_HEARTS, tools: toolsOf(raw), ad: raw?.ad, run: raw?.run, wins: raw?.wins });
const adsSeen = (ad) => (ad?.day === vnClock().day ? ad.n : 0);
const gemSeen = (ad) => ad?.day === vnClock().day && Boolean(ad.gem);
const shown = ({ hearts, wait, max, tools, ad }) => ({ hearts, wait, max, tools, ads: AD_DAILY - adsSeen(ad), gemAd: !gemSeen(ad) });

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
    const saved = await Learner.updateOne({ email, 'play.rev': rev || null }, { $set: { play: { hearts: next.hearts, at: next.at, tools: next.tools, ...(next.ad ? { ad: next.ad } : {}), ...(next.run ? { run: next.run } : {}), ...(next.wins ? { wins: next.wins } : {}), rev: rev + 1 } } });
    if (saved.modifiedCount) return shown(view(next));
  }
  throw fail(409, 'BUSY', 'Bạn thao tác nhanh quá, thử lại nhé.');
}

export const spendHeart = (email, game) => change(email, (p) => {
  if (p.hearts < 1) throw fail(409, 'NO_HEART', 'Hết tim rồi. Cứ 10 phút hồi 1 tim nhé!');
  return { ...p, hearts: p.hearts - 1, ...(game ? { run: { game, at: Date.now() } } : {}) };
});
/**
 * Thắng ván vừa vào: 1–3 Ngọc theo số pin còn lại. Mỗi lượt vào (1 tim) chỉ nhận một lần.
 * ponytail: máy chủ không chấm lại từng câu, chỉ tin kết quả máy khách trong khung: đã trả tim, đủ thời gian, tối đa WIN_DAILY ván/ngày.
 * Muốn chặt hơn thì gửi đáp án về chấm bằng markRound.
 */
export async function winGame(email, game, stars) {
  let gems = 0, left = 0;
  const play = await change(email, (p) => {
    if (!p.run?.at || p.run.game !== game) throw fail(409, 'NO_RUN', 'Ván này đã nhận thưởng rồi.');
    if (Date.now() - p.run.at < WIN_SECONDS * 1000) throw fail(409, 'TOO_SOON', 'Ván này kết thúc hơi nhanh nên chưa có thưởng.');
    const { day } = vnClock(), n = p.wins?.day === day ? p.wins.n : 0;
    gems = n < WIN_DAILY ? Math.min(3, Math.max(1, Math.floor(Number(stars)) || 1)) : 0;
    left = Math.max(0, WIN_DAILY - n - 1);
    return { ...p, run: { game, at: 0 }, wins: { day, n: n + 1 } };
  });
  if (!gems) return { ...play, gems, left };
  const { balance } = await addGems(email, gems, 'game', { note: 'Thắng trò chơi', refId: game });
  return { ...play, gems, left, balance };
}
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

/** Lượt xem hôm nay: n = số lần nhận tim, gem = đã nhận Ngọc. */
const adToday = (ad) => ({ day: vnClock().day, n: adsSeen(ad), gem: gemSeen(ad), at: 0 });
/** Bắt đầu xem quảng cáo để nhận tim hoặc Ngọc (`gem`): ghi giờ máy chủ, chưa cộng gì. */
export const startAd = (email, gem = false) => change(email, (p) => {
  if (!gem && p.hearts >= MAX_HEARTS) throw fail(409, 'FULL', 'Lọ tim đang đầy rồi!');
  if (gem ? gemSeen(p.ad) : adsSeen(p.ad) >= AD_DAILY) throw fail(409, 'NO_ADS', 'Hôm nay bạn xem đủ rồi, mai mình gặp lại nhé!');
  return { ...p, ad: { ...adToday(p.ad), at: Date.now(), forGem: gem } };
});
/** Thoát giữa chừng: huỷ lượt đang xem (không tính vào số lượt trong ngày), không nhận được nữa. */
export const stopAd = (email) => change(email, (p) => ({ ...p, ad: adToday(p.ad) }));
/** Xem hết thì được 1 tim hoặc AD_GEMS Ngọc, đúng loại đã chọn lúc bắt đầu. Thời gian do máy chủ đo; mỗi lần bắt đầu chỉ nhận được một lần. */
export async function finishAd(email) {
  let gem = false;
  const play = await change(email, (p) => {
    const past = Date.now() - (p.ad?.at || 0);
    gem = Boolean(p.ad?.forGem);
    if (!p.ad?.at || past > 5 * 60_000 || (gem ? gemSeen(p.ad) : adsSeen(p.ad) >= AD_DAILY)) throw fail(409, 'NO_AD', 'Lượt xem này đã hết hạn, bạn xem lại giúp mình nhé.');
    if (past < (AD_SECONDS - 1) * 1000) throw fail(409, 'TOO_SOON', 'Bạn xem hết rồi mới nhận quà được nha.');
    const ad = adToday(p.ad);
    return gem ? { ...p, ad: { ...ad, gem: true } } : { ...p, hearts: Math.min(MAX_HEARTS, p.hearts + 1), ad: { ...ad, n: ad.n + 1 } };
  });
  if (!gem) return play;
  const { balance } = await addGems(email, AD_GEMS, 'ad', { note: 'Xem quảng cáo', refId: `ad-${vnClock().day}` });
  return { ...play, balance };
}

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
