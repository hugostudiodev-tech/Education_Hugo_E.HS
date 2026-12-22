// Nhạc nền của app: dùng lại bản nhạc tổng hợp ở galaxy/voices.js, mở khe khẽ từ cú chạm đầu tiên (trình duyệt không cho phát trước đó).
// Cứ 40 giây đổi bè một lần cho đỡ lặp; rời tab thì nghỉ. Bật/tắt: nút nốt nhạc ở Hồ sơ hoặc Cài đặt.
const PARTS = [1, 2, 0, 2, 1, 3];
export function installEduMusic() {
  let voices = null, gone = false, part = 0;
  import("../galaxy/voices.js").then((m) => { if (!gone) voices = m; }).catch(() => {});
  const gaming = () => document.documentElement.classList.contains("is-gaming");
  const start = () => { if (voices?.soundOn() && !gaming()) { voices.playTune(); } };
  const hide = () => voices?.rest(document.hidden);
  const turn = setInterval(() => { if (voices && !gaming() && !document.hidden) voices.fill(PARTS[part = (part + 1) % PARTS.length]); }, 40_000);
  for (const type of ["pointerdown", "click", "keydown"]) document.addEventListener(type, start, { passive: true });
  document.addEventListener("visibilitychange", hide);
  return () => { gone = true; clearInterval(turn); for (const type of ["pointerdown", "click", "keydown"]) document.removeEventListener(type, start); document.removeEventListener("visibilitychange", hide); voices?.closeSound(); };
}
