/**
 * Máy khoẻ thì đủ chuyển động; máy yếu gắn `html.lite`: bớt chuyển động trang trí, nhân vật 3D vẽ 30 hình/giây (game.css, galaxy/hero.js).
 * Không đoán theo tên máy: đo nhịp vẽ thật trong lúc dùng. Chỉ nhớ trong phiên, nên một lần máy bận không bị phạt mãi.
 */
const root = document.documentElement, KEY = "hugo-lite";
export const isLite = () => root.classList.contains("lite");
/**
 * Nhịp giữa các hình (ms) có đuối không. Máy khoẻ đang tiết kiệm pin chạy đều 30 hình/giây thì vẫn ổn;
 * đuối là khi giật cục (hơn 1/5 số hình trễ gấp rưỡi nhịp tốt của chính máy đó) hoặc chậm hẳn dưới 25 hình/giây.
 */
export function isSlow(gaps) {
  if (gaps.length < 12) return false;
  const g = [...gaps].sort((a, b) => a - b), best = Math.max(g[Math.floor(g.length / 10)], 8);
  return g[g.length >> 1] > 40 || g.filter((x) => x > best * 1.5).length > g.length / 5;
}

function measure() {
  return new Promise((done) => {
    const gaps = [], start = performance.now(); let last = 0;
    const step = (at) => { if (last) gaps.push(at - last); last = at; if (at - start < 1500) requestAnimationFrame(step); else done(!document.hidden && isSlow(gaps)); };
    requestAnimationFrame(step);
  });
}

export function watchDevice() {
  const lite = () => { root.classList.add("lite"); try { sessionStorage.setItem(KEY, "1"); } catch { /* chế độ riêng tư */ } };
  let known = false; try { known = sessionStorage.getItem(KEY) === "1"; } catch { /* chế độ riêng tư */ }
  // deviceMemory/saveData chỉ có trên Chrome: máy ≤ 2 GB hoặc đang bật tiết kiệm dữ liệu thì giảm ngay, khỏi chờ đo.
  if (known || navigator.deviceMemory <= 2 || navigator.connection?.saveData) { lite(); return; }
  // Đo dày lúc đầu rồi thưa dần; máy lúc được lúc không vẫn cộng dồn, máy khoẻ thì điểm tự trừ về 0.
  let bad = 0, n = 0;
  const check = async () => {
    n += 1;
    if (!document.hidden) bad = Math.max(0, bad + ((await measure()) ? 1 : -0.5));
    if (bad >= 2) lite(); else setTimeout(check, n < 8 ? 2500 : 30_000);
  };
  setTimeout(check, 3500);
}
