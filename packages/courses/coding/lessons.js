// Một step chia thành các BÀI NHỎ (kiểu Duolingo) theo đúng ranh giới phần có sẵn của slide —
// không phải soạn lại nội dung, bản dịch en/zh dùng nguyên. Bài cuối luôn là trắc nghiệm.
// Client (trình phát, bản đồ) và máy chủ (/api/learn/lesson) cùng gọi hàm này.
// Thứ tự: thấy → làm → làm tiếp + chuyện hậu trường → áp dụng. Lý thuyết đứng SAU khi đã chạy thử.
// Số bài không phụ thuộc số slide (chỉ phụ thuộc phần nào có mặt), nên bản dịch thêm slide vẫn khớp máy chủ.
export function stepLessons(slides = []) {
  const at = (...sections) => slides.flatMap((s, i) => (sections.includes(s.section) ? [i] : []));
  const known = ["intro", "visual", "research", "ideate", "apply"];
  const core = slides.flatMap((s, i) => (known.includes(s.section) ? [] : [i]));
  const half = Math.ceil(core.length / 2);
  const groups = [at("intro", "visual"), core.slice(0, half), [...core.slice(half), ...at("research")], [...at("ideate"), ...at("apply")]];
  return [...groups.filter((g) => g.length).map((g) => ({ slides: g })), { quiz: true }];
}

/** Bài đầu tiên chưa học (bài trắc nghiệm nếu đã học hết phần slide). */
export function nextLesson(total, done = []) {
  for (let i = 0; i < total - 1; i += 1) if (!done.includes(i)) return i;
  return total - 1;
}
