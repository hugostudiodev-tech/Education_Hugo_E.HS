/* Phim quảng cáo của Hugo Studio: trang mở ra khi bấm trải nghiệm + phụ đề [giây bắt đầu, vi, en, zh], khớp giọng đọc trong /edu/ad/<name>.mp4. */
export const AD_FILMS = [
  { name: "kairo", url: "https://kairo.hugowishpax.studio", cues: [
    [0.1, "Nhiều việc quá, nhớ sao hết?", "Too much to remember?", "事情太多，记不住？"],
    [1.9, "Gõ một dòng, Kairo xếp lịch giúp bạn.", "Type one line, and Kairo plans it.", "输入一行，Kairo 帮你安排。"],
    [5.2, "Xem trọn cả tuần.", "See your whole week.", "一眼看完整周。"],
    [7.1, "Biến email thành việc cần làm.", "Turn emails into tasks.", "把邮件变成待办。"],
    [9.3, "Cất vé, có mã hoá.", "Keep tickets encrypted.", "加密保存票券。"],
    [11, "Tập trung vào một việc thôi.", "Focus on one thing.", "专注做一件事。"],
    [12.7, "Kairo, một dự án của Hugo Studio.", "Kairo. A Hugo Studio project.", "Kairo，Hugo Studio 的项目。"],
  ] },
  { name: "web", url: "https://www.hugowishpax.studio", cues: [
    [0.1, "Bạn đang có ý tưởng?", "Got an idea?", "有个想法？"],
    [1.9, "Hugo Studio biến nó thành website.", "Hugo Studio turns it into a website.", "Hugo Studio 把它变成网站。"],
    [5.3, "Một trang, hoặc bốn trang.", "One page, or four.", "一页，或者四页。"],
    [7.2, "Xem trên điện thoại và máy tính.", "On phone and laptop.", "手机和电脑都能看。"],
    [9.3, "Nhận đặt lịch trực tuyến.", "Take bookings online.", "在线接受预约。"],
    [11.3, "Bạn giữ trọn mã nguồn.", "Keep the source code.", "源代码由你保留。"],
    [12.7, "Hugo Studio. Chia sẻ ý tưởng của bạn nhé.", "Hugo Studio. Share your idea.", "Hugo Studio，说说你的想法吧。"],
  ] },
];
/** Câu phụ đề đang đọc ở giây `at`; ngôn ngữ lạ thì dùng tiếng Anh. */
export const cueAt = (cues, at, lang = "") => cues.findLast((cue) => at >= cue[0])?.[{ vi: 1, zh: 3 }[lang.slice(0, 2)] || 2] || "";
