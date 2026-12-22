// Phi hành đoàn: bắt đầu với Song Tử, đi qua step thì có thêm bạn đồng hành và rương quà.
// Mỗi step đã qua = một rương (lẻ: nâng cấp, chẵn: quần áo). Không bán, không đổi bằng Ngọc, nên không có may rủi trả tiền.
export const MAX_LEVEL = 5;
export const HEROES = [ // [nhân vật, số step cần qua, tuyệt chiêu trong Nổ Code]
  ["geminus", 0, "joker"], ["aries", 1, "row"], ["leo", 3, "column"], ["aquarius", 5, "slow"],
  ["cancer", 8, "column"], ["taurus", 12, "row"], ["libra", 16, "joker"], ["sagittarius", 21, "column"],
  ["pisces", 27, "slow"], ["virgo", 34, "joker"], ["capricornus", 42, "row"], ["scorpius", 50, "slow"],
];
export const CLOTHES = ["cap", "glasses", "headphones", "crown", "scarf", "helmet", "wizard", "bow", "shades", "chef", "cape", "santa"];

export const unlockedAt = (steps) => HEROES.filter(([, need]) => steps >= need).map(([id]) => id);
export const powerOf = (id) => HEROES.find((h) => h[0] === id)?.[2] || "joker";
export const nextHero = (steps) => HEROES.find(([, need]) => need > steps) || null;

/** Dữ liệu lưu → trạng thái sạch; nhân vật đang chọn phải là nhân vật đã mở. */
export function heroView(raw, steps) {
  const open = unlockedAt(steps);
  const opened = Math.min(steps, raw?.opened || 0);
  return { steps, active: open.includes(raw?.active) ? raw.active : "geminus", level: raw?.level || {}, items: raw?.items || [], wear: raw?.wear || {}, opened, chests: steps - opened };
}
const levelOf = (view, id) => view.level[id] || 1;

/** Rương kế tiếp chứa gì: { type: "level", hero, level } | { type: "wear", item } | { type: "gems", gems }. `pick` 0–1 chọn món đồ. */
export function chestPrize(view, pick = 0) {
  const left = CLOTHES.filter((c) => !view.items.includes(c));
  const wear = left.length ? { type: "wear", item: left[Math.floor(pick * left.length)] } : null;
  const grow = [view.active, ...unlockedAt(view.steps)].find((id) => levelOf(view, id) < MAX_LEVEL);
  const level = grow ? { type: "level", hero: grow, level: levelOf(view, grow) + 1 } : null;
  return (view.opened % 2 ? wear || level : level || wear) || { type: "gems", gems: 5 };
}
