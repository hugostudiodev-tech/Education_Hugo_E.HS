import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, RotateCw, Volume2, VolumeX, X, Zap } from "lucide-react";
import { COLS, DECKS, JOKER, ROWS, cellsOf, dealGoal, emptyGrid, findRuns, fits, settle } from "../../packages/shared/codeBlast.js";
import { powerOf } from "../../packages/shared/heroes.js";
import { babble, chime, fill, join, playTune, setSound, soundOn, volume, wake } from "../galaxy/voices.js";
import { Art, HeroLive } from "./hero";
import { useHero } from "./heroStore";
import { AgainButton, ToolButton, startGame } from "./playStore";
import GameEnd, { bestOf, keepBest } from "./gameEnd";
import { playClock } from "./eduSound";
import Talk from "./Talk";
import { useEduText } from "./eduText";
import "./game.css";

const GOAL = 12; // đủ chừng này câu lệnh là thắng, sau đó muốn chơi tiếp tính kỷ lục cũng được
const BANK = 60; // bình thời gian (giây): mỗi câu lệnh nổ được cộng thêm, cấp càng cao cộng càng ít; cạn là thua
const LANGS = [["py", "Python"], ["web", "Web"], ["sql", "SQL"]];

/** Màu theo vai trò của mảnh, giống trình soạn code: từ khoá tím, tên xanh, số cam, chuỗi xanh lá, dấu bạc, thẻ hồng. */
const toneOf = (t) => (t === JOKER ? "joker" : /^"|^Xin|^Mèo/.test(t) ? "text" : /^\d/.test(t) ? "num" : /^</.test(t) ? "tag" : /^[A-Z]{2}|^(print|if|for|in|while|let|color|alert)$/.test(t) ? "key" : /^[a-z]/.test(t) ? "name" : "sign");
const calm = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export default function CodeBlast({ onClose, onGems }) {
  const { t } = useEduText();
  const hero = useHero();
  const [lang, setLang] = useState(null);
  const [run, setRun] = useState(0);
  const [muted, setMuted] = useState(!soundOn());
  useEffect(() => { document.documentElement.classList.add("is-gaming"); volume(0.9); return () => { document.documentElement.classList.remove("is-gaming"); fill(1); volume(0.32); }; }, []);
  const mute = () => { setSound(muted); setMuted(!muted); };
  const starting = useRef(false);
  const go = async (id) => {
    if (starting.current) return;
    starting.current = true; wake(); // mở tiếng ngay trong cú chạm, rồi mới hỏi máy chủ trừ tim
    const ok = await startGame("blast"); starting.current = false; if (!ok) return;
    fill(1); playTune(true); join(hero.active); babble(hero.active, 1); setLang(id); setRun((n) => n + 1);
  };
  if (lang) return <Board key={run} lang={lang} hero={hero} muted={muted} onMute={mute} onExit={() => setLang(null)} onAgain={() => go(lang)} onGems={onGems} />;
  return (
    <div className="blast is-menu" role="dialog" aria-label={t("play.game.blast")}>
      <button type="button" className="blast-x" onClick={onClose} aria-label={t("play.close")}><X aria-hidden="true" /></button>
      <h1 className="blast-logo" aria-hidden="true">{[...t("play.game.blast")].map((c, i) => <span key={i} style={{ "--i": i }}>{c === " " ? "\u00a0" : c}</span>)}</h1>
      <Talk say={t("play.pickLang")} mate={hero.active}><p>{t("play.how.blast")} {t("play.rule.blast", { n: GOAL })}</p></Talk>
      <div className="blast-worlds">
        {LANGS.map(([id, name], i) => <button key={id} type="button" className={`is-${id}`} style={{ "--i": i }} onClick={() => go(id)}><Art name={`planet-${i + 1}`} /><b>{name}</b>{bestOf(`blast.${id}`) > 0 && <small>{t("play.best", { n: bestOf(`blast.${id}`) })}</small>}</button>)}
      </div>
    </div>
  );
}

let uid = 0;
const tile = (text) => ({ id: (uid += 1), t: text });

function Board({ lang, hero, muted, onMute, onExit, onAgain, onGems }) {
  const { t } = useEduText();
  const [, paint] = useReducer((n) => n + 1, 0);
  const level0 = hero.level[hero.active] || 1;
  const need = 15 - level0 * 2; // cấp càng cao, tuyệt chiêu nạp càng nhanh
  const g = useRef(null);
  g.current ||= { grid: emptyGrid(), piece: null, queue: [], level: 1, lines: 0, score: 0, energy: 3, charge: 0, chain: 0, phase: "fall", left: BANK, boom: new Set(), next: 0, slow: 0, tips: 0 };
  const live = useRef(null);
  const field = useRef(null);
  const sky = useRef(null);
  const clock = useRef(null);
  const timers = useRef([]);
  const [say, setSay] = useState(() => ({ n: 1, text: bestOf(`blast.${lang}`) ? t("play.tips")[1] : t("play.tips").join(" ") }));
  const [over, setOver] = useState(null);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };
  const pace = () => Math.max(300, 1150 - (g.current.level - 1) * 85) * (performance.now() < g.current.slow ? 2.6 : 1);

  /** Mảnh vỡ bắn ra từ một ô. */
  const shatter = (r, c, tone) => {
    if (calm() || !sky.current) return;
    for (let i = 0; i < 9; i += 1) {
      const b = document.createElement("i"); b.className = `spark is-${tone}`;
      b.style.left = `${((c + 0.5) / COLS) * 100}%`; b.style.top = `${((r + 0.5) / ROWS) * 100}%`; sky.current.append(b);
      const a = Math.random() * 6.28, far = 40 + Math.random() * 90, x = Math.cos(a) * far, y = Math.sin(a) * far - 40;
      b.animate([{ transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { transform: `translate(${x}px,${y}px) scale(.9) rotate(${far * 4}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${x * 1.25}px,${y + 120}px) scale(0) rotate(${far * 7}deg)`, opacity: 0 }], { duration: 650 + Math.random() * 350, easing: "cubic-bezier(.15,.7,.4,1)" }).onfinish = () => b.remove();
    }
  };

  const spawn = useCallback(() => {
    const s = g.current;
    while (s.queue.length < 3) { const { goal, pieces } = dealGoal(lang, s.level, Math.random, s.last); s.last = goal.join(" "); s.queue.push(...pieces.map((toks) => ({ toks, goal }))); }
    const { toks, goal } = s.queue.shift();
    if (s.goal !== goal) s.peek = false;
    s.goal = goal; s.piece = { toks: toks.map(tile), r: 0, c: 2, rot: 0 };
    s.phase = "fall"; s.next = performance.now() + pace();
    if (!fits(s.grid, s.piece)) overflow();
    paint();
  }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps -- mọi thứ khác nằm trong ref

  const explode = (cells, after) => {
    const s = g.current;
    s.phase = "boom"; s.boom = new Set(cells.map(([r, c]) => s.grid[r][c]?.id).filter(Boolean)); paint();
    later(() => cells.forEach(([r, c]) => s.grid[r][c] && shatter(r, c, toneOf(s.grid[r][c].t))), 190);
    later(() => { cells.forEach(([r, c]) => { s.grid[r][c] = null; }); s.boom = new Set(); s.grid = settle(s.grid); paint(); later(after, 260); }, 420);
  };

  function overflow() {
    const s = g.current;
    s.piece = null; s.energy -= 1; chime("thud"); babble(hero.active, 2); live.current?.knock(-6); live.current?.act({ gesture: "flail", mood: "wow" }, 1200); navigator.vibrate?.(120);
    if (s.energy <= 0) { s.phase = "over"; const fresh = keepBest(`blast.${lang}`, s.score); later(() => { setOver({ fresh, after: s.won }); chime("warp"); }, 700); paint(); return; }
    setSay({ n: Date.now(), text: t("play.heart") });
    explode(Array.from({ length: 5 }, (_, r) => Array.from({ length: COLS }, (_, c) => [r, c])).flat(), resolve);
  }

  /** Cạn bình thời gian. Chỉ gọi khi mảnh đang rơi để không cắt ngang lúc đang nổ. */
  function timeUp() {
    const s = g.current;
    s.phase = "over"; live.current?.knock(-6); live.current?.act({ gesture: "flail", mood: "wow" }, 1200); navigator.vibrate?.(120);
    setOver({ fresh: keepBest(`blast.${lang}`, s.score), late: true, after: s.won }); chime("warp"); paint();
  }

  /** Đủ GOAL câu lệnh: thắng. Bấm chơi tiếp thì ván này chạy vô tận để lập kỷ lục. */
  function win() {
    const s = g.current;
    s.won = true; s.phase = "over"; const fresh = keepBest(`blast.${lang}`, s.score); setOver({ fresh, win: true }); paint();
    chime("right"); babble(hero.active, 2); live.current?.hop(0.9); live.current?.act({ gesture: "cheer", mood: "joy" }, 4000);
  }

  /** Pin dự phòng: ván vừa hết năng lượng bay tiếp với một vạch, năm hàng trên được dọn. */
  const revive = () => { const s = g.current; s.energy = Math.max(1, s.energy); s.left = Math.max(30, s.left); setOver(null); explode(Array.from({ length: 5 }, (_, r) => Array.from({ length: COLS }, (_, c) => [r, c])).flat(), resolve); };
  /** Bom sao: nổ ba hàng dưới cùng. Mua xong mà mảnh đang đáp thì chờ đáp xong. */
  const bomb = () => {
    const s = g.current; if (s.phase === "over") return; if (s.phase !== "fall") { later(bomb, 120); return; }
    chime("warp"); navigator.vibrate?.(80);
    explode([1, 2, 3].flatMap((k) => Array.from({ length: COLS }, (_, c) => [ROWS - k, c])).filter(([r, c]) => s.grid[r][c]), resolve);
  };

  function resolve() {
    const s = g.current;
    const runs = findRuns(lang, s.grid);
    if (!runs.length) { s.chain = 0; if (s.piece) { s.phase = "fall"; s.next = performance.now() + pace(); paint(); } else spawn(); return; }
    s.chain += 1; s.lines += runs.length; s.left = Math.min(BANK, s.left + Math.max(7, 14 - s.level) * runs.length);
    const gain = runs.reduce((n, r) => n + r.toks.length * 10 * (r.toks.length >= 5 ? 2 : 1), 0) * s.chain;
    s.score += gain; s.charge = Math.min(need, s.charge + runs.reduce((n, r) => n + r.toks.length, 0));
    const up = 1 + Math.floor(s.lines / 4); if (up > s.level) { s.level = up; fill(up > 4 ? 3 : up > 2 ? 2 : 1); chime("warp"); }
    const { kind, toks } = runs[0];
    setSay({ n: Date.now(), code: toks.join(" "), text: t(`play.means.${kind}`, { a: toks[0], b: toks[1], d: toks[3], z: kind === "limit" ? toks.at(-3) : toks.at(-1) }), gain, chain: s.chain });
    chime("boom", s.chain * 2 + toks.length); chime("right"); navigator.vibrate?.(s.chain > 1 ? [30, 30, 60] : 35);
    if (!calm()) field.current?.animate([{ transform: "none" }, { transform: `translate(${4 + s.chain * 2}px,-3px)` }, { transform: `translate(-${4 + s.chain * 2}px,4px)` }, { transform: "none" }], { duration: 260, delay: 170 });
    live.current?.hop(0.4 + s.chain * 0.15); live.current?.act({ gesture: "cheer", mood: "joy" }, 1100); if (s.chain > 1 || s.lines % 3 === 1) babble(hero.active, 1);
    explode(runs.flatMap((r) => Array.from({ length: r.to - r.from }, (_, i) => [r.row, r.from + i])), () => (s.lines >= GOAL && !s.won ? win() : resolve()));
  }

  const lock = () => {
    const s = g.current;
    const spilt = cellsOf(s.piece).some(([r]) => r < 0);
    cellsOf(s.piece).forEach(([r, c, i]) => { if (r >= 0) s.grid[r][c] = s.piece.toks[i]; });
    s.piece = null; s.grid = settle(s.grid); s.phase = "settle"; chime("thud"); paint();
    later(spilt ? overflow : resolve, 170);
  };
  const move = (dc) => { const s = g.current; if (s.phase !== "fall") return false; const next = { ...s.piece, c: s.piece.c + dc }; if (!fits(s.grid, next)) return false; s.piece = next; chime("strum", s.piece.c); paint(); return true; };
  const turn = () => {
    const s = g.current; if (s.phase !== "fall" || s.piece.toks.length < 2) return;
    const rot = (s.piece.rot + 1) % 4;
    const next = [[0, 0], [0, -1], [1, 0], [1, -1]].map(([dr, dc]) => ({ ...s.piece, rot, r: s.piece.r + dr, c: s.piece.c + dc })).find((p) => fits(s.grid, p));
    if (next) { s.piece = next; chime("star", rot); paint(); }
  };
  const drop = () => { const s = g.current; if (s.phase !== "fall") return; while (fits(s.grid, { ...s.piece, r: s.piece.r + 1 })) s.piece = { ...s.piece, r: s.piece.r + 1 }; paint(); lock(); };
  const power = () => {
    const s = g.current; if (s.phase !== "fall" || s.charge < need) return;
    s.charge = 0; const kind = powerOf(hero.active); chime("warp"); babble(hero.active, 1);
    live.current?.act({ gesture: "point", mood: "angry", turn: 0.4 }, 900);
    setSay({ n: Date.now(), text: t(`play.powers.${kind}`) });
    if (kind === "slow") { s.slow = performance.now() + 12000; s.next = performance.now() + pace(); paint(); return; }
    if (kind === "joker") { s.piece = { toks: [tile(JOKER)], r: s.piece.r, c: s.piece.c, rot: 0 }; paint(); return; }
    const height = (c) => s.grid.filter((row) => row[c]).length;
    const cells = kind === "row"
      ? [ROWS - 1, ROWS - 2].flatMap((r) => Array.from({ length: COLS }, (_, c) => [r, c]))
      : [...Array(COLS).keys()].map((c) => [c, height(c)]).sort((a, b) => b[1] - a[1]).slice(0, 2).flatMap(([c]) => Array.from({ length: ROWS }, (_, r) => [r, c]));
    explode(cells.filter(([r, c]) => s.grid[r][c]), resolve);
  };

  useEffect(() => {
    let raf = 0, was = performance.now();
    const tick = (now) => {
      const s = g.current;
      const gone = Math.min(0.1, (now - was) / 1000); was = now; // rời tab thì đồng hồ đứng
      if (s.phase !== "over" && !document.hidden && now > s.slow) {
        const q = Math.ceil(s.left * 4); s.left = Math.max(0, s.left - gone);
        if (Math.ceil(s.left * 4) !== q) { playClock(q / 4, BANK); const el = clock.current; if (el) { el.lastChild.textContent = Math.ceil(s.left); el.style.setProperty("--p", s.left / BANK); el.classList.toggle("is-hot", s.left <= 15); } }
        if (!s.left && s.phase === "fall") timeUp();
      }
      if (s.phase === "fall" && !document.hidden && now > s.next) {
        const down = { ...s.piece, r: s.piece.r + 1 };
        if (now - s.next > 1500) s.next = now + pace(); // vừa quay lại tab
        else if (fits(s.grid, down)) { s.piece = down; s.next = now + pace(); paint(); } else lock();
      }
      raf = requestAnimationFrame(tick);
    };
    spawn(); raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); timers.current.forEach(clearTimeout); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- một vòng lặp cho cả ván
  useEffect(() => {
    const onKey = (e) => {
      const act = { ArrowLeft: () => move(-1), ArrowRight: () => move(1), ArrowUp: turn, ArrowDown: () => { g.current.next = performance.now() - 1; }, " ": drop, Enter: power, Escape: onExit }[e.key];
      if (act && !over) { e.preventDefault(); act(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Ngón tay trên bàn: kéo ngang = di chuyển theo ngón, chạm = xoay, vuốt xuống nhanh = thả.
  const touch = useRef(null);
  const down = (e) => { touch.current = { x: e.clientX, y: e.clientY, at: performance.now(), moved: 0 }; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const drag = (e) => { const p = touch.current; if (!p) return; const w = field.current.clientWidth / COLS, want = Math.trunc((e.clientX - p.x) / (w * 0.8)); while (want !== p.moved) { const dir = Math.sign(want - p.moved); p.moved += dir; p.slid = true; if (!move(dir)) { p.x += dir * w * 0.8; p.moved -= dir; break; } } };
  const up = (e) => { const p = touch.current; touch.current = null; if (!p) return; const dy = e.clientY - p.y, dx = Math.abs(e.clientX - p.x); if (dy > 45 && dy > dx * 1.3) drop(); else if (!p.slid && dx < 12 && Math.abs(dy) < 12) turn(); };

  const s = g.current;
  let ghost = s.piece; while (ghost && fits(s.grid, { ...ghost, r: ghost.r + 1 })) ghost = { ...ghost, r: ghost.r + 1 };
  const tiles = [...s.grid.flatMap((row, r) => row.map((x, c) => x && { ...x, r, c })).filter(Boolean), ...(s.piece ? cellsOf(s.piece).map(([r, c, i]) => ({ ...s.piece.toks[i], r, c, fly: true })) : [])].sort((a, b) => a.id - b.id);
  const goalText = s.goal?.join(" ");
  const kind = s.goal && DECKS[lang].rules.find(([, ok]) => ok(s.goal))?.[0];
  const hide = s.level > 3 && !s.peek; // lên cấp 4 thì chỉ còn ý nghĩa, tự nhớ cú pháp; chạm để xem lại
  const ready = s.charge >= need;
  return (
    <div className={`blast is-${lang}${performance.now() < s.slow ? " is-slow" : ""}${s.phase !== "over" && s.grid.slice(0, 4).some((row) => row.some(Boolean)) ? " is-danger" : ""}`} role="dialog" aria-label={t("play.game.blast")}>
      <header className="blast-top">
        <button type="button" onClick={onExit} aria-label={t("play.exit")}><X aria-hidden="true" /></button>
        <span className="blast-hearts" role="img" aria-label={`${t("play.energy")} ${s.energy}/3`}>{[1, 2, 3].map((i) => <Zap key={i} className={i <= s.energy ? "is-on" : ""} aria-hidden="true" />)}</span>
        <b key={s.score} className="blast-score">{s.score}</b>
        <span className="blast-level is-stars">{s.won ? t("play.level", { n: s.level }) : <><Art name="star" />{s.lines}/{GOAL}</>}</span>
        <button type="button" onClick={onMute} aria-label={t("play.sound")} aria-pressed={!muted}>{muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}</button>
      </header>
      <button type="button" className={`blast-goal${hide ? " is-hidden" : ""}`} onClick={() => { s.peek = !s.peek; paint(); }}>
        {s.goal && <><small>{t(`play.means.${kind}`, { a: s.goal[0], b: s.goal[1], d: s.goal[3], z: kind === "limit" ? s.goal.at(-3) : s.goal.at(-1) })}</small><code>{hide ? s.goal.map(() => "•").join(" ") : goalText}</code></>}
      </button>
      <span className="blast-clock" ref={clock} role="timer" aria-label={t("play.clock")}><i aria-hidden="true" /><b>{Math.ceil(s.left)}</b></span>
      <div className="blast-field" ref={field} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={() => { touch.current = null; }}>
        <i className="blast-frame" aria-hidden="true" />
        {ghost && s.phase === "fall" && cellsOf(ghost).map(([r, c], i) => r >= 0 && <i key={`g${i}`} className="tile-ghost" style={{ "--r": r, "--c": c }} />)}
        {tiles.map((x) => <span key={x.id} className={`tile is-${toneOf(x.t)}${x.fly ? " is-fly" : ""}${s.boom.has(x.id) ? " is-boom" : ""}`} style={{ "--r": x.r, "--c": x.c }}><b style={{ "--len": Math.max(3, x.t.length) }}>{x.t}</b></span>)}
        <div className="blast-sky" ref={sky} aria-hidden="true" />
        {say && <div key={say.n} className={`blast-say${say.code ? "" : " is-note"}`} role="status">{say.chain > 1 && <em>{t("play.chain", { n: say.chain })}</em>}{say.code && <code>{say.code}</code>}<span>{say.text}</span>{say.gain && <i>+{say.gain}</i>}</div>}
        {over && (
          <div className="blast-over"><GameEnd game="blast" best={`blast.${lang}`} end={over} stars={s.energy} points={s.score} short={GOAL - s.lines} onNext={() => { s.energy = 3; s.left = BANK; setOver(null); resolve(); }} onRevive={revive} onAgain={onAgain} onClose={onExit} onGems={onGems} /></div>
        )}
      </div>
      <footer className="blast-pad">
        <ToolButton tool="bomb" disabled={Boolean(over) || !s.grid.some((row) => row.some(Boolean))} onUse={bomb} onGems={onGems} />
        <button type="button" className={`blast-hero${ready ? " is-ready" : ""}`} style={{ "--p": s.charge / need }} onClick={power} aria-label={`${t("play.power")}: ${t(`play.powers.${powerOf(hero.active)}`)}`}><HeroLive id={hero.active} item={hero.wear[hero.active]} live={live} turn={0.25} />{ready && <em>{t("play.power")}</em>}</button>
        <span className="blast-next" aria-hidden="true">{s.queue[0]?.toks.map((x, i) => <b key={i} className={`is-${toneOf(x)}`}>{x}</b>)}</span>
        <button type="button" onClick={() => move(-1)} aria-label={t("play.left")}><ArrowLeft aria-hidden="true" /></button>
        <button type="button" onClick={turn} aria-label={t("play.turn")}><RotateCw aria-hidden="true" /></button>
        <button type="button" onClick={() => move(1)} aria-label={t("play.right")}><ArrowRight aria-hidden="true" /></button>
        <button type="button" className="is-drop" onClick={drop} aria-label={t("play.drop")}><ArrowDown aria-hidden="true" /></button>
      </footer>
    </div>
  );
}
