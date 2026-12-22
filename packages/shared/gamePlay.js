// Tim chơi game và đồ nghề. Mỗi lượt vào game tốn 1 tim, 10 phút hồi 1 tim; bài và bản đồ không tốn tim.
export const MAX_HEARTS = 5;
export const HEART_MS = 10 * 60_000;
// Xem quảng cáo của Hugo Studio để nhận 1 tim mỗi phim: tự chọn xem, mỗi ngày (giờ VN) tối đa AD_DAILY lần.
export const AD_DAILY = 2;
// Riêng Ngọc: mỗi ngày một lượt xem, được AD_GEMS Ngọc.
export const AD_GEMS = 3;
export const AD_SECONDS = 15;
// Thắng một ván ở Góc trò chơi: 1–3 Ngọc theo số pin còn lại, mỗi ngày (giờ VN) thưởng tối đa WIN_DAILY ván.
export const WIN_DAILY = 5;
export const WIN_SECONDS = 15; // ván nào xong nhanh hơn thế thì không phải người chơi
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
