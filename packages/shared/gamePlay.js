// Tim chơi game và đồ nghề. Mỗi lượt vào game tốn 1 tim, 10 phút hồi 1 tim; bài và bản đồ không tốn tim.
export const MAX_HEARTS = 5;
export const HEART_MS = 10 * 60_000;
// Xem quảng cáo của Hugo Studio để đầy lọ tim: tự chọn xem, mỗi ngày (giờ VN) tối đa AD_DAILY lần.
export const AD_DAILY = 2;
export const AD_SECONDS = 15;
export const TOOLS = ["hint", "skip", "bomb", "life"]; // kính soi, vé đổi đề, bom sao (Nổ Code), pin dự phòng

/** Số tim lúc `now` từ dữ liệu lưu { hearts, at }. `at` = lúc bắt đầu đếm cho trái tim kế tiếp; `wait` = còn bao nhiêu ms. */
export function heartsNow(raw, now) {
  const had = raw?.hearts ?? MAX_HEARTS;
  if (had >= MAX_HEARTS) return { hearts: MAX_HEARTS, at: now, wait: 0 };
  const gained = Math.max(0, Math.floor((now - raw.at) / HEART_MS)), hearts = Math.min(MAX_HEARTS, had + gained);
  if (hearts >= MAX_HEARTS) return { hearts, at: now, wait: 0 };
  const at = Math.min(now, raw.at + gained * HEART_MS);
  return { hearts, at, wait: at + HEART_MS - now };
}
