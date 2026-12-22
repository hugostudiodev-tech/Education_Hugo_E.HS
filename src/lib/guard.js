/**
 * Hugo Lab không cho phóng to và không cho chép nội dung bài. Ô nhập và khung viết code của người dùng thì vẫn chọn, chép, dán bình thường;
 * nút "Sao chép" trong app (mã mời, mã nguồn API) đi qua clipboard nên không bị ảnh hưởng. Trang cho lập trình viên và trang quản trị được miễn.
 * ponytail: chỉ chặn thao tác thường; chụp màn hình hay công cụ của trình duyệt thì web không chặn được.
 */
const MINE = 'input, textarea, select, [contenteditable="true"], .cm-editor';
const free = (event) => /^\/(admin|developers|partners)(\/|$)/.test(location.pathname) || Boolean((event.target?.closest ? event.target : event.target?.parentElement)?.closest(MINE));

export function guardPage() {
  const stop = (event) => { if (!free(event)) event.preventDefault(); };
  for (const type of ["copy", "cut", "contextmenu", "dragstart", "selectstart"]) document.addEventListener(type, stop);
  // Safari bỏ qua user-scalable=no ngoài app cài: chặn chụm hai ngón; máy tính: chặn chụm trên bàn di và Ctrl + lăn chuột.
  for (const type of ["gesturestart", "gesturechange"]) document.addEventListener(type, (event) => event.preventDefault(), { passive: false });
  document.addEventListener("touchmove", (event) => { if (event.touches.length > 1 && event.cancelable) event.preventDefault(); }, { passive: false });
  document.addEventListener("wheel", (event) => { if (event.ctrlKey) event.preventDefault(); }, { passive: false });
}
