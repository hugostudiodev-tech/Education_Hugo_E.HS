// Words of the opening voyage, in three languages. It shares; it never claims to teach, certify or be a school.
const vi = {
  tag: "Thuộc hệ sinh thái Hugo Studio", login: "Đăng nhập", soundOn: "Bật tiếng", soundOff: "Tắt tiếng",
  hero: ["Đêm nay,", "bầu trời", "biết viết code."], heroBody: "Góc chia sẻ miễn phí. Chạm từng bạn để cả nhóm hoà nhạc.", join: "Tạo tài khoản", roam: "Bay cùng cả nhóm",
  who: { aries: ["Bạch Dương", "Gõ mã thật, bấm chạy là thấy ngay."], taurus: ["Kim Ngưu", "Mỗi bài vài phút. Dở dang thì mai mở lại đúng chỗ."], geminus: ["Song Tử", "Chào bạn! Đây là Hugo Lab, góc chia sẻ lập trình miễn phí."], cancer: ["Cự Giải", "Vấp câu nào, mình cất vào sổ để bạn làm lại."], leo: ["Sư Tử", "Ghé mỗi ngày, Lửa Nhỏ của bạn cháy mãi."], virgo: ["Xử Nữ", "Không quảng cáo, không theo dõi. Sạch sẽ!"], libra: ["Thiên Bình", "Thách bạn bè đấu 1–1, xem ai chắc tay hơn."], scorpius: ["Bọ Cạp", "Mỗi ngày một nhiệm vụ nhỏ, xong thì có Ngọc."], sagittarius: ["Nhân Mã", "Gom XP, chạy đua bảng tuần cùng bạn bè."], capricornus: ["Ma Kết", "Có bản đồ từng bước, cứ thế mà leo."], aquarius: ["Bảo Bình", "Lỡ một ngày? Dùng Ngọc phá băng cho Lửa Nhỏ."], pisces: ["Song Ngư", "Cài lên màn hình chính, tới giờ mình nhắc."] },
  perks: [["cloud_done", "Tiến độ mọi máy"], ["diamond", "Ngọc, Cửa hàng"], ["group", "Bạn bè, đấu 1–1"], ["local_fire_department", "Giữ Lửa Nhỏ"]],
  shows: [
    { name: "Gõ một dòng, chạy ngay", line: "Viết code và thấy kết quả tức thì, ngay trên điện thoại.", code: 'print("Chào Lửa Nhỏ!")', out: "Chào Lửa Nhỏ!", run: "Chạy", done: "Chuỗi 1 ngày. Lửa Nhỏ đã cháy!" },
    { name: "Đi từng bước nhỏ", line: "Mỗi chủ đề là một tấm bản đồ. Dừng ở đâu, mai mở lại đúng chỗ đó.", topics: ["Web", "SQL", "Python", "Python nâng cao"] },
    { name: "Nhặt Ngọc dọc đường", line: "Ngọc đổi được đồ trong Cửa hàng, hoặc phá băng khi lỡ hẹn với Lửa Nhỏ." },
    { name: "Có bạn thì vui hơn", line: "Kết bạn bằng mã QR, giữ lửa cùng nhau, xem tuần này ai chạy hăng nhất." },
  ], again: "Diễn lại",
  film: "Xem lại phim", skip: "Bỏ qua", drop: "Chạm vào giọt nước", up: "Vuốt lên",
  endTitle: ["Cổng mở rồi.", "Cả nhóm đang đợi."], enter: "Tạo tài khoản miễn phí", peek: "Xem trước", tryFirst: "Xem trước, chưa cần tài khoản", one: "Một tài khoản Hugo Studio cho mọi ứng dụng.",
  note: "Hugo Lab là dự án cá nhân, phi lợi nhuận, chia sẻ ghi chép và trải nghiệm tự tìm hiểu. Đây không phải cơ sở đào tạo, không cấp văn bằng hay chứng chỉ.",
  loginTitle: "Lên tàu thôi", loginBody: "Dùng tài khoản Hugo Studio. Chưa có thì tạo ngay ở bước sau.", loginGo: "Tiếp tục với Hugo Studio", loginMore: "Cách khác",
};
const en = {
  tag: "Part of the Hugo Studio ecosystem", login: "Sign in", soundOn: "Sound on", soundOff: "Sound off",
  hero: ["Tonight", "the sky", "writes code."], heroBody: "A free corner for sharing. Tap the friends to start a band.", join: "Create an account", roam: "Fly with the crew",
  who: { aries: ["Aries", "Type real code, press run, see it happen."], taurus: ["Taurus", "A few minutes each. Stop and resume right where you were."], geminus: ["Gemini", "Hi! This is Hugo Lab, a free corner for sharing code."], cancer: ["Cancer", "Whatever trips you up goes in my book, to try again."], leo: ["Leo", "Drop by daily and Little Flame keeps burning."], virgo: ["Virgo", "No ads, no tracking. Spotless!"], libra: ["Libra", "Challenge a friend, one on one."], scorpius: ["Scorpio", "One small quest a day, gems when it's done."], sagittarius: ["Sagittarius", "Gather XP and race the weekly board with friends."], capricornus: ["Capricorn", "There's a map, step by step. Just keep climbing."], aquarius: ["Aquarius", "Missed a day? Gems will thaw Little Flame."], pisces: ["Pisces", "Add it to your home screen and I'll nudge you."] },
  perks: [["cloud_done", "Every device"], ["diamond", "Gems and Store"], ["group", "Friends and duels"], ["local_fire_department", "Your Little Flame"]],
  shows: [
    { name: "Type a line, run it", line: "Write code and see the result at once, right on your phone.", code: 'print("Hi, Little Flame!")', out: "Hi, Little Flame!", run: "Run", done: "A 1-day streak. Little Flame is lit!" },
    { name: "One small step at a time", line: "Every topic is a map. Stop anywhere and pick up from the same spot tomorrow.", topics: ["Web", "SQL", "Python", "Advanced Python"] },
    { name: "Gems along the way", line: "Trade them in the Store, or thaw Little Flame after a missed day." },
    { name: "Better with friends", line: "Add friends by QR code, keep the fire going together and follow the weekly board." },
  ], again: "Play it again",
  film: "Replay the film", skip: "Skip", drop: "Touch the drop", up: "Swipe up",
  endTitle: ["The gate is open.", "The crew is waiting."], enter: "Create a free account", peek: "Look around", tryFirst: "Look around first, no account", one: "One Hugo Studio account for every app.",
  note: "Hugo Lab is a personal, non-profit project that shares notes and self-study experience. It is not a training institution and issues no degrees or certificates.",
  loginTitle: "All aboard", loginBody: "Use your Hugo Studio account. No account yet? Make one on the next screen.", loginGo: "Continue with Hugo Studio", loginMore: "Other ways",
};
const zh = {
  tag: "Hugo Studio 生态的一部分", login: "登录", soundOn: "开启声音", soundOff: "关闭声音",
  hero: ["今晚，", "星空", "会写代码。"], heroBody: "免费的分享角落。点点朋友们，一起合奏。", join: "创建账户", roam: "和大家一起飞",
  who: { aries: ["白羊座", "写真正的代码，一按就运行。"], taurus: ["金牛座", "每节几分钟，停下来也能从原处继续。"], geminus: ["双子座", "你好！这里是 Hugo Lab，免费的编程分享角落。"], cancer: ["巨蟹座", "做错的题我帮你收进本子，随时再练。"], leo: ["狮子座", "每天来看看，小火苗就不会灭。"], virgo: ["处女座", "没有广告，没有跟踪，干干净净！"], libra: ["天秤座", "和朋友一对一挑战。"], scorpius: ["天蝎座", "每天一个小任务，完成就有宝石。"], sagittarius: ["射手座", "攒 XP，和朋友一起冲周榜。"], capricornus: ["摩羯座", "有一步一步的地图，往上爬就行。"], aquarius: ["水瓶座", "错过一天？用宝石为小火苗解冻。"], pisces: ["双鱼座", "装到主屏幕，到点我来提醒。"] },
  perks: [["cloud_done", "进度全设备同步"], ["diamond", "宝石与商店"], ["group", "好友与对战"], ["local_fire_department", "守护小火苗"]],
  shows: [
    { name: "写一行，马上运行", line: "在手机上写代码，立刻看到结果。", code: 'print("你好，小火苗！")', out: "你好，小火苗！", run: "运行", done: "连续 1 天，小火苗点燃了！" },
    { name: "一小步一小步走", line: "每个主题都是一张地图。停在哪里，明天就从哪里继续。", topics: ["网页", "SQL", "Python", "Python 进阶"] },
    { name: "一路捡宝石", line: "可以在商店兑换物品，错过一天时也能为小火苗解冻。" },
    { name: "有朋友更有趣", line: "扫码加好友，一起守住火苗，看看本周谁最有劲。" },
  ], again: "再演一次",
  film: "重看影片", skip: "跳过", drop: "点一下水滴", up: "向上滑",
  endTitle: ["大门已开。", "大家都在等你。"], enter: "免费创建账户", peek: "先看看", tryFirst: "先看看，不用账户", one: "一个 Hugo Studio 账户，通用于所有应用。",
  note: "Hugo Lab 是个人的非营利项目，分享笔记与自学经验。它不是培训机构，也不颁发任何学位或证书。",
  loginTitle: "一起出发", loginBody: "使用 Hugo Studio 账户。还没有？下一步即可创建。", loginGo: "使用 Hugo Studio 继续", loginMore: "其他方式",
};
export const VOYAGE = { vi, en, zh };
