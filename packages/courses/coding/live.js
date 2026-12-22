// Ô chạy thử của khoá Web: { step: { chỉ số slide: ô } }. index.js gắn vào slide nên bản dịch dùng chung.
//   live.js   — chạy trong Web Worker, `guess` = [dòng cuối in ra, hai mồi].
//   live.html — xem trước tức thì, `goal` = biểu thức báo đã làm xong thử thách.
//   sql       — SqlPlayground trên bản thu nhỏ của cơ sở dữ liệu Nhịp.
// `tip` là việc nhỏ để thử, [vi, en, zh].
const js = (code, guess, vi, en, zh) => ({ live: { js: code, guess, tip: { vi, en, zh } } });
const html = (code, goal, vi, en, zh) => ({ live: { html: code, goal, tip: { vi, en, zh } } });

const NHIP = `
CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE);
CREATE TABLE posts (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, parent_id INTEGER REFERENCES posts(id), body TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE likes (user_id INTEGER NOT NULL REFERENCES users(id), post_id INTEGER NOT NULL REFERENCES posts(id), PRIMARY KEY (user_id, post_id));
INSERT INTO users VALUES (1,'lan.code'),(2,'minh.dev'),(3,'an.ui');
INSERT INTO posts VALUES (1,1,NULL,'Hello Nhịp','2026-10-27 08:00'),(2,2,NULL,'Flexbox!','2026-10-27 09:10'),(3,1,NULL,'Box model','2026-10-27 09:45'),(4,3,2,'+1','2026-10-27 09:50'),(5,2,4,'Thanks','2026-10-27 09:55');
INSERT INTO likes VALUES (1,2),(3,2),(2,1);`;
const sql = (query) => ({ sql: { setup: NHIP, query } });

const POSTS = `const posts = [
  { id: 1, author: "lan", likes: 3 },
  { id: 2, author: "minh", likes: 5 },
  { id: 3, author: "lan", likes: 1 },
];
`;

export const LIVE = {
  step1: {
    13: js(`let likes = 0;\nlikes = likes + 1;\nlikes = likes + 1;\nconsole.log(likes);`, ["2", "0", "11"], "Thả thêm một tim nữa.", "Add one more like.", "再加一个赞。"),
    14: js(`const text = "Nhịp";\nif (text.length === 0) {\n  console.log("empty");\n} else {\n  console.log("ok");\n}`, ["ok", "empty", "Nhịp"], "Xoá chữ trong ngoặc kép rồi chạy lại.", "Empty the quotes and run again.", "清空引号里的文字再运行。"),
    15: js(`const posts = ["A", "B", "C"];\nfor (const post of posts) {\n  console.log("Post " + post);\n}`, ["Post C", "Post A", "Post 3"], "Thêm \"D\" vào danh sách.", "Add \"D\" to the list.", "在列表里加上 \"D\"。"),
    16: js(`function checkPost(text) {\n  if (text.length === 0) return "empty";\n  if (text.length > 5) return "too long";\n  return "ok";\n}\nconsole.log(checkPost("Hi"));\nconsole.log(checkPost("Hello!!"));`, ["too long", "ok", "empty"], "Nới giới hạn 5 thành 10.", "Raise the limit from 5 to 10.", "把上限从 5 改成 10。"),
  },
  step3: {
    11: html(`<h1>Nhịp</h1>\n<p>Hello!</p>\n<a href="#">lan.code</a>`, "<h2", "Thêm một thẻ <h2> bên dưới.", "Add an <h2> below.", "在下面加一个 <h2>。"),
    12: html(`<label for="c">Post</label>\n<textarea id="c"></textarea>\n<button>Send</button>`, "placeholder=", "Thêm placeholder=\"…\" cho textarea.", "Give the textarea a placeholder=\"…\".", "给 textarea 加上 placeholder=\"…\"。"),
    13: html(`<a href="#">Lan</a>\n<button>Like</button>`, "aria-label=", "Thêm aria-label=\"Like\" cho nút.", "Add aria-label=\"Like\" to the button.", "给按钮加上 aria-label=\"Like\"。"),
  },
  step4: {
    10: html(`<style>\n.post { padding: 12px; }\n.like { color: gray; }\n</style>\n<div class="post">Hello <b class="like">♥</b></div>`, "\\.like\\s*\\{[^}]*color:\\s*(crimson|red)", "Đổi tim sang màu crimson.", "Turn the heart crimson.", "把爱心改成 crimson。"),
    11: html(`<style>\n.post p { color: teal; }\np { color: red; }\n</style>\n<div class="post"><p>Which colour wins?</p></div>`, "!important", "Thêm !important vào luật dưới để thấy nó lật kèo.", "Add !important to the second rule and watch it win.", "给第二条规则加 !important，看它反超。"),
    12: html(`<style>\n.box { width: 100%; max-width: 160px; background: gold; padding: 8px; }\n</style>\n<div class="box">160px</div>`, "max-width:\\s*(2[4-9]\\d|[3-9]\\d\\d)px", "Nới max-width lên 260px.", "Widen max-width to 260px.", "把 max-width 放宽到 260px。"),
    13: html(`<style>\n.row { display: flex; gap: 4px; }\n.row b { background: gold; padding: 12px; }\n</style>\n<div class="row"><b>1</b><b>2</b><b>3</b></div>`, "justify-content:\\s*(center|space)", "Thêm justify-content: center;", "Add justify-content: center;", "加上 justify-content: center;"),
    14: html(`<style>\n:root { --accent: royalblue; }\nbutton { background: var(--accent); color: white; }\na { color: var(--accent); }\n</style>\n<button>Post</button> <a href="#">Lan</a>`, "--accent:\\s*(?!royalblue)[#\\w]{3,}", "Đổi một biến, xem cả hai cùng đổi màu.", "Change one variable; both change.", "改一个变量，两处一起变色。"),
  },
  step5: {
    9: js(`console.log("5" - 1);\nconsole.log("5" + 1);`, ["51", "6", "4"], "Bọc Number(\"5\") rồi chạy lại.", "Wrap it as Number(\"5\") and rerun.", "改成 Number(\"5\") 再运行。"),
    10: js("const name = \"Lan\";\nconst text = \"  code  \";\nconsole.log(text.trim().length);\nconsole.log(`Hi ${name}!`);", ["Hi Lan!", "Hi ${name}!", "Hi name!"], "Đổi dấu huyền thành ngoặc kép xem sao.", "Swap the backticks for quotes and see.", "把反引号换成引号看看。"),
    11: js(`const tags = ["html", "css"];\ntags.push("js");\nconsole.log(tags.length);\nconsole.log(tags[1]);`, ["css", "html", "js"], "In phần tử cuối cùng.", "Print the last item.", "打印最后一个元素。"),
    12: js(`const post = { id: 1, likes: 0 };\nconst liked = { ...post, likes: post.likes + 1 };\nconsole.log(liked.likes);\nconsole.log(post.likes);`, ["0", "1", "undefined"], "Sửa thẳng post.likes = 9 rồi in lại.", "Set post.likes = 9 directly, then print.", "直接写 post.likes = 9 再打印。"),
    13: js(`const add = (a, b) => a + b;\nconst twice = (n) => add(n, n);\nconsole.log(twice(4));`, ["8", "44", "4"], "Viết thêm hàm triple.", "Write a triple function.", "再写一个 triple 函数。"),
    14: js(`${POSTS}const mine = posts.filter((p) => p.author === "lan");\nconsole.log(mine.length);\nconsole.log(posts.map((p) => p.likes).join("-"));`, ["3-5-1", "1-3-5", "3-1"], "Lọc những bài từ 3 tim trở lên.", "Keep posts with 3 likes or more.", "筛选 3 个赞以上的帖子。"),
    15: js(`const a = new Date("2026-10-27T09:00:00");\nconst b = new Date("2026-10-27T09:30:00");\nconsole.log((b - a) / 60000);`, ["30", "1800", "0.5"], "Đổi 60000 thành 1000 để ra giây.", "Use 1000 instead of 60000 to get seconds.", "把 60000 换成 1000 得到秒。"),
  },
  step6: {
    14: js(`const state = [{ id: 1, likes: 2 }];\nconst saved = JSON.stringify(state);\nconsole.log(typeof saved);\nconsole.log(JSON.parse(saved)[0].likes);`, ["2", "[object Object]", "undefined"], "In thử biến saved.", "Print the saved variable.", "打印 saved 变量看看。"),
  },
  step9: {
    8: sql("INSERT INTO users (username) VALUES ('hoa');\nSELECT id, username FROM users;"),
    9: sql("SELECT posts.id, users.username\nFROM posts\nJOIN users ON users.id = posts.user_id;"),
  },
  step10: {
    8: sql("SELECT id, body\nFROM posts\nWHERE parent_id IS NULL\nORDER BY created_at DESC;"),
    9: sql("SELECT p.id, u.username\nFROM posts AS p\nJOIN users AS u ON u.id = p.user_id\nWHERE u.id = 1;"),
    10: sql("SELECT p.id, COUNT(l.user_id) AS likes\nFROM posts AS p\nLEFT JOIN likes AS l ON l.post_id = p.id\nGROUP BY p.id;"),
    13: sql("SELECT u.username, COUNT(*) AS n\nFROM posts AS p\nJOIN users AS u ON u.id = p.user_id\nGROUP BY u.username\nHAVING COUNT(*) >= 2;"),
    14: sql("SELECT id, body\nFROM posts\nORDER BY id DESC\nLIMIT 2 OFFSET 2;"),
    15: sql("UPDATE posts SET body = 'New'\nWHERE id = 3 AND user_id = 1;\nSELECT id, body FROM posts WHERE user_id = 1;"),
  },
  step15: {
    11: sql("WITH RECURSIVE thread(id, body, depth) AS (\n  SELECT id, body, 0 FROM posts WHERE id = 2\n  UNION ALL\n  SELECT p.id, p.body, t.depth + 1\n  FROM posts AS p JOIN thread AS t ON p.parent_id = t.id\n)\nSELECT * FROM thread;"),
  },
};
