// Chuỗi lửa của Hugo Lab — "điểm danh bằng việc học". Hàm thuần, máy chủ
// (EduLearner) và giao diện (lịch, câu chuyện) dùng chung một luật.
//
// Luật (yêu cầu của chủ dự án, 31/10/2026):
//  - Ngày tính chuỗi = ngày (giờ VN) có qua ít nhất một bài trắc nghiệm step.
//  - Lỡ một ngày: ngày đó ĐÓNG BĂNG, chuỗi chưa mất nhưng không tăng.
//  - "Lửa phá băng" THAW_PRICE Ngọc: phá băng một ngày đã đóng → ngày đó tính như đã học.
//  - Một tháng có quá MAX_FREEZES ngày đóng băng (chưa phá) → mất chuỗi, đếm lại từ 0.
//  - Thưởng Ngọc ở các mốc STREAK_MILESTONES; sau 150 cứ mỗi 25 ngày thêm một mốc.

export const THAW_PRICE = 250;
export const MAX_FREEZES = 3;
const KEEP_DAYS = 400; // lịch giữ ~13 tháng gần nhất

// Thưởng tăng dần nhưng mỗi ngày giữ lửa vẫn chỉ "đáng" 10–20 Ngọc, để chuỗi là
// niềm vui chứ không thành chỗ cày Ngọc.
export const STREAK_MILESTONES = [
  [3, 30], [7, 70], [14, 150], [21, 220], [30, 350],
  [50, 600], [75, 900], [100, 1300], [125, 1600], [150, 2000],
];
const AFTER_150 = 2000;

export function milestoneGems(count) {
  const hit = STREAK_MILESTONES.find(([day]) => day === count);
  if (hit) return hit[1];
  return count > 150 && (count - 150) % 25 === 0 ? AFTER_150 : 0;
}

export function nextMilestone(count) {
  const hit = STREAK_MILESTONES.find(([day]) => day > count);
  if (hit) return { day: hit[0], gems: hit[1] };
  const day = 150 + Math.ceil((count - 149) / 25) * 25;
  return { day, gems: AFTER_150 };
}

// ── Ngày dạng "YYYY-MM-DD" (lịch VN, không giờ) ─────────────────────────────
const DAY_MS = 86400000;
const toUTC = (day) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)));
export const addDays = (day, n) => new Date(toUTC(day) + n * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.round((toUTC(to) - toUTC(from)) / DAY_MS);


export function cleanStreak(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const days = (list) => (Array.isArray(list) ? list.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)) : []);
  return {
    count: Math.max(0, Number(s.count) || 0),
    best: Math.max(0, Number(s.best) || 0),
    start: s.start || '',
    last: s.last || '',
    studied: days(s.studied),
    frozen: days(s.frozen),
    thawed: days(s.thawed),
    paid: Array.isArray(s.paid) ? s.paid.map(Number).filter(Boolean) : [],
    lostOn: s.lostOn || '',
  };
}

const trim = (list, today) => list.filter((d) => daysBetween(d, today) <= KEEP_DAYS);

/** Số ngày đóng băng (chưa phá) trong tháng `month` ("YYYY-MM") của chuỗi đang chạy. */
export function freezesInMonth(state, month) {
  return state.frozen.filter((d) => d.startsWith(month) && state.start && d >= state.start).length;
}

/**
 * Đưa chuỗi tới hôm nay: những ngày lỡ giữa lần học cuối và hôm nay thành ngày
 * đóng băng; tháng nào quá MAX_FREEZES thì mất chuỗi. Không đổi gì nếu chưa có chuỗi.
 */
export function settleStreak(raw, today) {
  const s = cleanStreak(raw);
  if (!s.count || !s.last || s.last >= today) return s;
  const frozen = new Set(s.frozen);
  for (let d = addDays(s.last, 1); d < today; d = addDays(d, 1)) {
    if (!s.studied.includes(d) && !s.thawed.includes(d)) frozen.add(d);
  }
  s.frozen = trim([...frozen].sort(), today);
  const months = new Set(s.frozen.filter((d) => d >= s.start).map((d) => d.slice(0, 7)));
  const lost = [...months].some((month) => freezesInMonth(s, month) > MAX_FREEZES);
  if (lost) {
    // Ngày mất chuỗi = ngày đóng băng thứ (MAX_FREEZES + 1) của tháng đầu tiên vượt.
    const month = [...months].sort().find((m) => freezesInMonth(s, m) > MAX_FREEZES);
    s.lostOn = s.frozen.filter((d) => d.startsWith(month) && d >= s.start)[MAX_FREEZES];
    s.count = 0;
    s.start = '';
    s.paid = [];
  }
  return s;
}

function bump(s) {
  s.count += 1;
  s.best = Math.max(s.best, s.count);
  const gems = s.paid.includes(s.count) ? 0 : milestoneGems(s.count);
  if (gems) s.paid = [...s.paid, s.count];
  return gems ? { day: s.count, gems } : null;
}

/** Qua một bài hôm nay. Trả { state, milestone } — milestone khi vừa chạm mốc thưởng. */
export function studyToday(raw, today) {
  const s = settleStreak(raw, today);
  if (s.studied.includes(today)) return { state: s, milestone: null };
  s.studied = trim([...s.studied, today], today);
  if (!s.count) { s.start = today; s.lostOn = ''; }
  s.last = today;
  const milestone = bump(s);
  return { state: s, milestone };
}

/** Phá băng ngày `day`. Ném lỗi có `code` nếu không hợp lệ. */
export function thawDay(raw, day, today) {
  const s = settleStreak(raw, today);
  if (!s.count) throw Object.assign(new Error('Chuỗi đã tắt, không còn ngày nào để phá băng.'), { code: 'STREAK_LOST' });
  if (!s.frozen.includes(day) || day < s.start) throw Object.assign(new Error('Ngày này không bị đóng băng.'), { code: 'NOT_FROZEN' });
  s.frozen = s.frozen.filter((d) => d !== day);
  s.thawed = trim([...s.thawed, day].sort(), today);
  const milestone = bump(s);
  return { state: s, milestone };
}

/** Bản gửi xuống client: trạng thái đã tính tới hôm nay + vài con số tiện vẽ. */
export function streakView(raw, today) {
  const s = settleStreak(raw, today);
  const month = today.slice(0, 7);
  return {
    ...s,
    today,
    studiedToday: s.studied.includes(today),
    // Hôm qua bị đóng băng = lửa đang nằm trong băng, chờ học hoặc phá băng.
    frozenNow: s.count > 0 && s.frozen.includes(addDays(today, -1)),
    freezesThisMonth: s.count ? freezesInMonth(s, month) : 0,
    next: nextMilestone(s.count),
    stage: stageOf(s.count),
  };
}

// ── Câu chuyện "Lửa Nhỏ" ────────────────────────────────────────────────────
// Mỗi chặng của ngọn lửa là một chương; ngọn lửa lớn dần khi chuỗi dài ra.
export const FLAME_STAGES = [
  { from: 0, id: 'ember' }, { from: 1, id: 'spark' }, { from: 3, id: 'candle' }, { from: 7, id: 'campfire' },
  { from: 14, id: 'torch' }, { from: 21, id: 'lantern' }, { from: 30, id: 'bonfire' }, { from: 50, id: 'lighthouse' },
  { from: 75, id: 'phoenix' }, { from: 100, id: 'sun' }, { from: 150, id: 'star' },
];
export function stageOf(count) {
  return [...FLAME_STAGES].reverse().find((stage) => count >= stage.from).id;
}

/**
 * Chữ push Hugo Lab kiểu Duolingo: Hugo tự xưng, ngắn, vui. KHÔNG emoji bàn phím (quy ước toàn hệ thống: chỉ đồ hoạ riêng). Mỗi khoá có
 * vài câu xoay vòng (`vars.v` = số thứ tự, máy chủ đặt theo ngày) để nhắc mỗi ngày không lặp.
 * Máy chủ chọn ngôn ngữ theo từng thiết bị; hộp thông báo dựng lại từ khoá + vars đã lưu.
 */
export const STREAK_PUSH = {
  vi: {
    update: [['Hugo Lab có bản mới!', 'Mình vừa làm lại cả bầu trời: bản đồ thiên hà, các bạn cung hoàng đạo 3D và trò chơi nhỏ trong từng bài. Ghé chơi với mình nhé!']],
    remind: [
      ['Chào bạn! Hugo đây.', 'Tới giờ khám phá rồi. Chỉ 5 phút cho một bài nhỏ là chuỗi {n} ngày cháy thêm một ngày.'],
      ['Nghỉ tay chút không?', 'Lửa Nhỏ đang ngóng bạn đó nha. Chuỗi {n} ngày đang chờ bạn.'],
      ['Chào bạn! Hugo đây.', 'Cho thời gian dùng điện thoại đáng giá hơn nào — xem một bài nhỏ ngay nhé!'],
      ['Lửa Nhỏ đang đợi bạn', 'Chuỗi {n} ngày — một bài nhỏ hôm nay là đủ giữ lửa.'],
    ],
    remindNew: [
      ['Chào bạn! Hugo đây.', 'Nhóm đốm lửa đầu tiên nhé — một bài nhỏ 5 phút là Lửa Nhỏ thức dậy.'],
      ['Bắt đầu nhỏ thôi', 'Một bài nhỏ hôm nay, một chuỗi dài ngày mai.'],
      ['Hugo nhớ bạn đó', 'Code không tự viết được đâu nha. Mở một bài nhỏ nhé!'],
    ],
    nearMilestone: [['Sắp tới mốc {m} ngày!', 'Xem một bài nhỏ hôm nay để nhận {gems} Ngọc ở mốc {m} ngày.']],
    lastCall: [
      ['Còn vài giờ thôi!', 'Lửa Nhỏ sắp đóng băng — một bài ngắn là giữ được chuỗi {n} ngày.'],
      ['Hugo đang lo đó', 'Chuỗi {n} ngày sắp tắt. 5 phút thôi, cứu lửa nào!'],
    ],
    purchase: [['Hoá đơn {code} · -{price} Ngọc', 'Vật phẩm: {name}. Đã trừ: {price} Ngọc. Số dư: {before} → {balance} Ngọc. Thời gian: {at}.']],
    shield: [['Khiên lửa đã cứu chuỗi!', 'Hôm qua bạn lỡ hẹn, Khiên lửa tự phá băng giúp bạn. Chuỗi {n} ngày vẫn cháy — còn {s} khiên.']],
    frozen: [['Lửa Nhỏ bị đóng băng rồi', 'Hôm qua bạn lỡ hẹn. Ghé hôm nay để sưởi ấm, hoặc phá băng bằng 250 Ngọc. Đã đóng băng {f}/3 lần tháng này.']],
    milestone: [['Mốc {n} ngày!', 'Lửa Nhỏ lớn thêm rồi — bạn nhận {gems} Ngọc. Mở lịch lửa để xem chương mới.']],
    security: [['Có đăng nhập mới', 'Tài khoản vừa đăng nhập trên {device}. Không phải bạn? Mở Hồ sơ Hugo Studio để đăng xuất máy lạ.']],
    friendRequest: [['Lời mời kết bạn', '{name} muốn kết bạn với bạn. Mở Bạn bè để đồng ý.']],
    challenge: [['{name} thách đấu bạn!', 'Trắc nghiệm «{step}»: ai điểm cao hơn nhận Ngọc. Mở Luyện tập để nhận lời.']],
    challengeDone: [['Thách đấu có kết quả', '{name} đã làm xong thách đấu. Mở Luyện tập xem ai thắng!']],
    friendAccepted: [['Đã thành bạn bè', '{name} đã đồng ý kết bạn. Cùng thi đua tuần này nhé!']],
    welcome: [['Chào bạn! Hugo đây.', 'Chào mừng tới Hugo Lab — góc chia sẻ miễn phí cho học sinh – sinh viên mọi ngành, Hugo đồng hành cùng bạn trong từng bài. Bắt đầu bài đầu tiên nhé!']],
  },
  en: {
    update: [['Hugo Lab has a new look!', 'A galaxy map, 3D zodiac friends and small games inside the steps. Come and play!']],
    remind: [
      ["Hi! It's Hugo.", "It's time for your daily lesson. Take 5 minutes now to keep your {n}-day streak burning."],
      ['Ready for a break?', "Your lessons won't take themselves. Your {n}-day streak is waiting."],
      ["Hi! It's Hugo.", 'Make your screen time count. Take a quick lesson now!'],
      ['Little Flame is waiting', '{n}-day streak — one short lesson today keeps it burning.'],
    ],
    remindNew: [
      ["Hi! It's Hugo.", 'Light your first spark — one 5-minute lesson wakes Little Flame up.'],
      ['Start small', 'One small lesson today, a long streak tomorrow.'],
      ['Hugo misses you', "Code won't write itself. Open a quick lesson!"],
    ],
    nearMilestone: [['Almost at {m} days!', 'Take one lesson today to earn {gems} gems at {m} days.']],
    lastCall: [
      ['Only a few hours left!', 'Little Flame is about to freeze — one short lesson keeps your {n}-day streak.'],
      ["Hugo's getting worried", 'Your {n}-day streak is about to go out. 5 minutes to save it!'],
    ],
    purchase: [['Receipt {code} · -{price} gems', 'Item: {name}. Charged: {price} gems. Balance: {before} → {balance} gems. Date: {at}.']],
    shield: [['Streak Shield saved you!', 'You missed yesterday, so a Streak Shield thawed it. Your {n}-day streak lives on — {s} shield(s) left.']],
    frozen: [['Little Flame got frozen', 'You missed yesterday. Learn today to warm it up, or thaw it for 250 gems. Frozen {f}/3 times this month.']],
    milestone: [['{n}-day milestone!', 'Little Flame grew — you earned {gems} gems. Open the flame calendar for a new chapter.']],
    security: [['New sign-in', "Your account just signed in on {device}. Not you? Open Profile Hugo Studio to sign out unknown devices."]],
    friendRequest: [['Friend request', '{name} wants to be your study buddy. Open Friends to accept.']],
    challenge: [['{name} challenged you!', 'Quiz “{step}”: higher score wins Gems. Open Practice to accept.']],
    challengeDone: [['Challenge result is in', '{name} finished the challenge. Open Practice to see who won!']],
    friendAccepted: [['You are now friends', '{name} accepted your request. Race each other this week!']],
    welcome: [['Hi! Hugo here.', 'Welcome to Hugo Lab: free courses for students in every field, and Hugo is with you in every lesson. Start your first lesson!']],
  },
  zh: {
    update: [['Hugo Lab 焕然一新！', '银河地图、3D 星座伙伴，每一步里还有小游戏。来玩玩吧！']],
    remind: [
      ['嗨！我是 Hugo。', '到学习时间啦。花 5 分钟学一节小课，让 {n} 天连续记录继续燃烧。'],
      ['想休息一下吗？', '课程可不会自己学完哦。你的 {n} 天连续记录在等你。'],
      ['嗨！我是 Hugo。', '让屏幕时间更有价值——现在就学一节小课吧！'],
      ['小火苗在等你', '已连续 {n} 天——今天一节小课就能守住火苗。'],
    ],
    remindNew: [
      ['嗨！我是 Hugo。', '点亮第一朵火花吧——5 分钟一节小课，小火苗就会醒来。'],
      ['从小处开始', '今天一节小课，明天一段长长的连续记录。'],
      ['Hugo 想你了', '代码可不会自己写出来。打开一节小课吧！'],
    ],
    nearMilestone: [['快到 {m} 天里程碑了！', '今天学一节小课，即可在第 {m} 天获得 {gems} 宝石。']],
    lastCall: [
      ['只剩几个小时！', '小火苗快要结冰了——一节短课就能保住 {n} 天连续记录。'],
      ['Hugo 有点担心', '{n} 天连续记录快熄灭了。5 分钟救救火苗！'],
    ],
    purchase: [['收据 {code} · -{price} 宝石', '道具：{name}。扣除：{price} 宝石。余额：{before} → {balance} 宝石。时间：{at}。']],
    shield: [['火焰护盾救了你的连胜！', '你昨天没学习，护盾自动为你破冰。{n} 天连胜继续燃烧——剩余 {s} 个护盾。']],
    frozen: [['小火苗被冻住了', '你昨天没学习。今天学习来温暖它，或花 250 宝石 破冰。本月已结冰 {f}/3 次。']],
    milestone: [['{n} 天里程碑！', '小火苗长大了——你获得 {gems} 宝石。打开火焰日历看新的章节。']],
    security: [['新的登录', '你的账户刚在 {device} 上登录。不是你？打开 个人资料 Hugo Studio 退出陌生设备。']],
    friendRequest: [['好友请求', '{name} 想和你成为学习伙伴。打开好友页面同意。']],
    challenge: [['{name} 向你发起挑战！', '测验「{step}」：分高者得宝石。打开练习页面应战。']],
    challengeDone: [['挑战有结果了', '{name} 完成了挑战。打开练习页面看看谁赢了！']],
    friendAccepted: [['已成为好友', '{name} 同意了你的请求。本周一起比拼吧！']],
    welcome: [['你好！我是 Hugo。', '欢迎来到 Hugo Lab：为各专业学生提供的免费课程，Hugo 陪你学好每一课。开始第一课吧！']],
  },
};

/** `vars.v` chọn câu trong các biến thể (xoay vòng); thiếu thì câu đầu. */
export function streakPush(lang, key, vars = {}) {
  const variants = (STREAK_PUSH[lang] || STREAK_PUSH.vi)[key] || STREAK_PUSH.vi[key];
  if (!variants) return null;
  const [title, body] = variants[Math.abs(Number(vars.v) || 0) % variants.length];
  const fill = (text) => text.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return { title: fill(title), body: fill(body) };
}

/** Nhân vật đi kèm từng loại thông báo Edu — hộp thông báo và thư (apps/web/public/edu/<tên>.svg, bản PNG cho thư ở edu/mail/). */
export const EDU_CAST = { update: "cast-1", welcome: "cast-1", remind: "cast-1", remindNew: "buddy-learn", nearMilestone: "cast-3", lastCall: "cast-2", frozen: "buddy-wrong", shield: "cast-2", purchase: "cast-5", milestone: "buddy-done", security: "buddy-exam", friendRequest: "cast-6", friendAccepted: "cast-7", challenge: "cast-6", challengeDone: "buddy-done" };

/**
 * Thời gian còn lại tới khi bảng thi đua tuần làm mới (00:00 thứ Hai giờ VN, UTC+7 không đổi giờ).
 * Trả { d, h } để giao diện hiện "Còn d ngày h giờ".
 */
export function leagueTimeLeft(now = new Date()) {
  const vn = now.getTime() + 7 * 3600_000;
  const d = new Date(vn);
  const toMonday = (8 - d.getUTCDay()) % 7 || 7;
  const ms = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + toMonday) - vn;
  return { d: Math.floor(ms / DAY_MS), h: Math.floor((ms % DAY_MS) / 3600_000) };
}
