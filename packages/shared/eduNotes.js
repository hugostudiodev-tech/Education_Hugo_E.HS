// Chữ thông báo của Hugo Lab và vài phép tính ngày dùng chung cho máy chủ và giao diện.

// ── Ngày dạng "YYYY-MM-DD" ─────────────────────────────
const DAY_MS = 86400000;
const toUTC = (day) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)));
export const addDays = (day, n) => new Date(toUTC(day) + n * DAY_MS).toISOString().slice(0, 10);

/**
 * Chữ push Hugo Lab kiểu Duolingo: Hugo tự xưng, ngắn, vui. KHÔNG emoji bàn phím (quy ước toàn hệ thống: chỉ đồ hoạ riêng). Mỗi khoá có
 * vài câu xoay vòng (`vars.v` = số thứ tự, máy chủ đặt theo ngày) để nhắc mỗi ngày không lặp.
 * Máy chủ chọn ngôn ngữ theo từng thiết bị; hộp thông báo dựng lại từ khoá + vars đã lưu.
 */
export const EDU_PUSH = {
  vi: {
    update: [['Hugo Lab có bản mới!', 'Mình vừa làm lại cả bầu trời: bản đồ thiên hà, các bạn cung hoàng đạo 3D và trò chơi nhỏ trong từng bài. Ghé chơi với mình nhé!']],
    remind: [
      ['Chào bạn! Hugo đây.', 'Tới giờ khám phá rồi. Chuỗi nhiệm vụ hôm nay vừa mở, có rương quà ở cuối đường!'],
      ['Nghỉ tay chút không?', 'Lọ tim đầy rồi, vào chơi một ván cho vui nha.'],
      ['Chào bạn! Hugo đây.', 'Cho thời gian dùng điện thoại đáng giá hơn nào — xem một bài nhỏ ngay nhé!'],
      ['Rương hôm nay chưa mở', 'Vài nhiệm vụ nhỏ là tới rương quà. Đi cùng mình nhé!'],
    ],
    remindNew: [
      ['Chào bạn! Hugo đây.', 'Một bài nhỏ 5 phút là bạn mở được phần quà đầu tiên.'],
      ['Bắt đầu nhỏ thôi', 'Một bài nhỏ hôm nay, một chặng đường dài ngày mai.'],
      ['Hugo nhớ bạn đó', 'Code không tự viết được đâu nha. Mở một bài nhỏ nhé!'],
    ],
    purchase: [['Hoá đơn {code} · -{price} Ngọc', 'Vật phẩm: {name}. Đã trừ: {price} Ngọc. Số dư: {before} → {balance} Ngọc. Thời gian: {at}.']],
    security: [['Có đăng nhập mới', 'Tài khoản vừa đăng nhập trên {device}. Không phải bạn? Mở Hồ sơ Hugo Studio để đăng xuất máy lạ.']],
    friendRequest: [['Lời mời kết bạn', '{name} muốn kết bạn với bạn. Mở Bạn bè để đồng ý.']],
    challenge: [['{name} thách đấu bạn!', 'Trắc nghiệm «{step}»: ai điểm cao hơn nhận Ngọc. Mở Game để nhận lời.']],
    challengeDone: [['Thách đấu có kết quả', '{name} đã làm xong thách đấu. Mở Game xem ai thắng!']],
    friendAccepted: [['Đã thành bạn bè', '{name} đã đồng ý kết bạn. Cùng thi đua tuần này nhé!']],
    welcome: [['Chào bạn! Hugo đây.', 'Chào mừng tới Hugo Lab — góc chia sẻ miễn phí cho học sinh – sinh viên mọi ngành, Hugo đồng hành cùng bạn trong từng bài. Bắt đầu bài đầu tiên nhé!']],
  },
  en: {
    update: [['Hugo Lab has a new look!', 'A galaxy map, 3D zodiac friends and small games inside the steps. Come and play!']],
    remind: [
      ["Hi! It's Hugo.", "Today's quest trail is open, with a chest waiting at the end!"],
      ['Ready for a break?', "Your heart jar is full. Come and play a round!"],
      ["Hi! It's Hugo.", 'Make your screen time count. Take a quick lesson now!'],
      ["Today's chest is still shut", 'A few small quests and it opens. Come along!'],
    ],
    remindNew: [
      ["Hi! It's Hugo.", 'One 5-minute lesson opens your first gift.'],
      ['Start small', 'One small lesson today, a long way tomorrow.'],
      ['Hugo misses you', "Code won't write itself. Open a quick lesson!"],
    ],
    purchase: [['Receipt {code} · -{price} gems', 'Item: {name}. Charged: {price} gems. Balance: {before} → {balance} gems. Date: {at}.']],
    security: [['New sign-in', "Your account just signed in on {device}. Not you? Open Profile Hugo Studio to sign out unknown devices."]],
    friendRequest: [['Friend request', '{name} wants to be your study buddy. Open Friends to accept.']],
    challenge: [['{name} challenged you!', 'Quiz “{step}”: higher score wins Gems. Open Games to accept.']],
    challengeDone: [['Challenge result is in', '{name} finished the challenge. Open Games to see who won!']],
    friendAccepted: [['You are now friends', '{name} accepted your request. Race each other this week!']],
    welcome: [['Hi! Hugo here.', 'Welcome to Hugo Lab: free courses for students in every field, and Hugo is with you in every lesson. Start your first lesson!']],
  },
  zh: {
    update: [['Hugo Lab 焕然一新！', '银河地图、3D 星座伙伴，每一步里还有小游戏。来玩玩吧！']],
    remind: [
      ['嗨！我是 Hugo。', '今天的任务路线开放啦，终点有宝箱等着你！'],
      ['想休息一下吗？', '爱心罐满啦，来玩一局吧！'],
      ['嗨！我是 Hugo。', '让屏幕时间更有价值——现在就学一节小课吧！'],
      ['今天的宝箱还没打开', '完成几个小任务就能打开，一起来吧！'],
    ],
    remindNew: [
      ['嗨！我是 Hugo。', '5 分钟一节小课，就能打开第一份礼物。'],
      ['从小处开始', '今天一节小课，明天走得更远。'],
      ['Hugo 想你了', '代码可不会自己写出来。打开一节小课吧！'],
    ],
    purchase: [['收据 {code} · -{price} 宝石', '道具：{name}。扣除：{price} 宝石。余额：{before} → {balance} 宝石。时间：{at}。']],
    security: [['新的登录', '你的账户刚在 {device} 上登录。不是你？打开 个人资料 Hugo Studio 退出陌生设备。']],
    friendRequest: [['好友请求', '{name} 想和你成为学习伙伴。打开好友页面同意。']],
    challenge: [['{name} 向你发起挑战！', '测验「{step}」：分高者得宝石。打开游戏页面应战。']],
    challengeDone: [['挑战有结果了', '{name} 完成了挑战。打开游戏页面看看谁赢了！']],
    friendAccepted: [['已成为好友', '{name} 同意了你的请求。本周一起比拼吧！']],
    welcome: [['你好！我是 Hugo。', '欢迎来到 Hugo Lab：为各专业学生提供的免费课程，Hugo 陪你学好每一课。开始第一课吧！']],
  },
};

/** `vars.v` chọn câu trong các biến thể (xoay vòng); thiếu thì câu đầu. */
export function eduPush(lang, key, vars = {}) {
  const variants = (EDU_PUSH[lang] || EDU_PUSH.vi)[key] || EDU_PUSH.vi[key];
  if (!variants) return null;
  const [title, body] = variants[Math.abs(Number(vars.v) || 0) % variants.length];
  const fill = (text) => text.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return { title: fill(title), body: fill(body) };
}

/** Nhân vật đi kèm từng loại thông báo Edu — hộp thông báo và thư (apps/web/public/edu/<tên>.svg, bản PNG cho thư ở edu/mail/). */
export const EDU_CAST = { update: "cast-1", welcome: "cast-1", remind: "cast-1", remindNew: "buddy-learn", purchase: "cast-5", security: "buddy-exam", friendRequest: "cast-6", friendAccepted: "cast-7", challenge: "cast-6", challengeDone: "buddy-done" };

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
