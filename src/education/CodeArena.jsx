import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Check, Delete, Rocket, RotateCcw, RotateCw, X, Zap } from "lucide-react";
import { COMMANDS, SIZE, markRound, pilotLevel, publicRound, runPilot } from "../../packages/shared/codeGames.js";
import GameEnd, { keepBest } from "./gameEnd";
import { Bug } from "./BattleLane";
import { Art, HeroLive } from "./hero";
import { useHero } from "./heroStore";
import { ToolButton } from "./playStore";
import { playClock, playEduSound } from "./eduSound";
import { useEduText } from "./eduText";
import "../components/member/hugoCoder/lessonGames.css";
import "./game.css";

/* Các ván trò chơi code. Đấu với bạn (EduVersus) và Góc trò chơi dùng chung: `onAnswer(trả lời)` một lần, `shown` = { mark, key, fix } sau khi chấm.
   Kính soi (chỉ ở Góc trò chơi): `hint` bật lên thì mỗi trò tự gợi ý theo cách của nó; `cut` = các lựa chọn sai bị loại. */
const ICON = { F: <ArrowUp aria-hidden="true" />, L: <RotateCcw aria-hidden="true" />, R: <RotateCw aria-hidden="true" />, 2: "×2", 3: "×3" };

function Pilot({ round, onAnswer, shown, hint, onBusy }) {
  const { t } = useEduText();
  const [prog, setProg] = useState([]);
  const [at, setAt] = useState({ ...round.ship, d: round.ship.d });
  const [end, setEnd] = useState("");
  const spin = useRef(round.ship.d); // góc cộng dồn để tàu không quay vòng ngược
  const [angle, setAngle] = useState(round.ship.d);
  useEffect(() => { if (hint) setProg(round.key.slice(0, Math.ceil(round.key.length / 2))); }, [hint, round]);
  const fly = async () => {
    onBusy?.();
    const { path, end: how } = runPilot(round, prog);
    setEnd("fly");
    for (const p of path.slice(1)) {
      const turn = ((p.d - spin.current) % 4 + 5) % 4 - 1; spin.current += turn; setAngle(spin.current); setAt(p);
      playEduSound(turn ? "tick" : "pop");
      await new Promise((r) => { setTimeout(r, 300); });
    }
    setEnd(how); onAnswer(prog);
  };
  const busy = Boolean(end || shown);
  return (
    <div className="ar-pilot">
      <div className={`ar-grid is-${end || "plan"}`} style={{ "--n": SIZE }}>
        {Array.from({ length: SIZE * SIZE }, (_, i) => <i key={i}>{round.rocks.includes(i) ? <Art name="rock" className="ar-rock" /> : round.star === i ? <Art name="star" className="ar-star" aria-hidden="false" alt="★" /> : null}</i>)}
        <span className="ar-ship" style={{ "--x": at.x, "--y": at.y, "--d": angle }}><Art name="ship" aria-hidden="false" alt={t("play.pilot.ship")} /></span>
      </div>
      <p className="lg-say" role="status">{shown ? "" : end && end !== "fly" ? t(`play.pilot.${end}`) : t("play.pilot.par", { n: round.par ?? round.key.length })}</p>
      <div className="ar-prog">{prog.length ? prog.map((c, i) => <b key={i} className={`is-${c}`}>{ICON[c]}</b>) : <span>{t("play.pilot.empty")}</span>}</div>
      <div className="ar-cmds">{COMMANDS.map((c) => <button key={c} type="button" className={`is-${c}`} disabled={busy || prog.length >= round.max || (/\d/.test(c) && (!prog.length || /\d/.test(prog.at(-1))))} onClick={() => { playEduSound("pop"); setProg([...prog, c]); }} aria-label={t(`play.pilot.${c}`)}>{ICON[c]}</button>)}
        <button type="button" disabled={busy || !prog.length} onClick={() => setProg(prog.slice(0, -1))} aria-label={t("play.pilot.undo")}><Delete aria-hidden="true" /></button></div>
      <button type="button" className="edu-btn" disabled={busy || !prog.length} onClick={fly}><Rocket aria-hidden="true" />{t("play.pilot.run")}</button>
    </div>
  );
}

function Flash({ round, onAnswer, shown, hint }) {
  const { t } = useEduText();
  const [look, setLook] = useState(true);
  const [picked, setPicked] = useState([]);
  useEffect(() => { setLook(true); const timer = setTimeout(() => setLook(false), 2600 + round.parts.length * 160); return () => clearTimeout(timer); }, [round, hint]);
  if (look) return <div className="ar-flash"><p>{t("play.look")}</p><code className="ar-line">{round.line}</code><i className="ar-fuse" style={{ "--t": `${2600 + round.parts.length * 160}ms` }} /></div>;
  const send = () => onAnswer(picked.map((i) => round.parts[i]));
  return (
    <div className="ar-flash">
      <p>{t("play.build")}</p>
      <div className={`ar-line is-build${shown ? (shown.mark ? " is-ok" : " is-bad") : ""}`}>{picked.map((i) => <button key={i} type="button" disabled={Boolean(shown)} onClick={() => setPicked(picked.filter((x) => x !== i))}><code>{round.parts[i]}</code></button>)}</div>
      <div className="lg-chips">{round.parts.map((p, i) => <button key={i} type="button" disabled={Boolean(shown) || picked.includes(i)} onClick={() => { playEduSound("pop"); setPicked([...picked, i]); }}><code>{p}</code></button>)}</div>
      {!shown && <button type="button" className="edu-btn" disabled={picked.length < round.parts.length} onClick={send}>{t("play.send")}</button>}
    </div>
  );
}

function Tap({ round, onAnswer, shown, cut = [] }) {
  const [mine, setMine] = useState(null);
  const pick = (v) => { if (mine === null) { setMine(v); onAnswer(v); } };
  const look = (v) => (shown ? (v === shown.key ? " is-right" : v === mine ? " is-wrong" : "") : v === mine ? " is-mine" : cut.includes(v) ? " is-cut" : "");
  if (round.game === "bug") return <ol className="lg-lines">{round.lines.map((l, i) => <li key={i}><button type="button" className={look(i)} disabled={mine !== null || Boolean(shown) || cut.includes(i)} onClick={() => pick(i)}><b>{i + 1}</b><code>{l}</code>{shown?.key === i && <Bug n={i} className="ar-found" />}</button>{shown?.key === i && <p className="lg-fix"><Check aria-hidden="true" /><code>{shown.fix?.trim()}</code></p>}</li>)}</ol>;
  return (
    <>
      <pre className="ar-code"><code>{round.game === "gap" ? <>{round.before}<mark>{shown ? shown.key : "?"}</mark>{round.after}</> : round.code}</code></pre>
      <div className={round.game === "guess" ? "ar-rocks" : "lg-chips"}>{round.options.map((o, i) => <button key={o} type="button" style={{ "--i": i }} className={look(o)} disabled={mine !== null || Boolean(shown) || cut.includes(o)} onClick={() => pick(o)}><code>{o}</code></button>)}</div>
    </>
  );
}

function Pairs({ round, onAnswer, shown }) {
  const { t } = useEduText();
  const [map, setMap] = useState({}); // tên → nghĩa
  const [from, setFrom] = useState(0);
  const link = (m) => {
    const next = Object.fromEntries(Object.entries(map).filter(([, v]) => v !== m)); next[from] = m; setMap(next); playEduSound("pop");
    const free = round.names.findIndex((_, i) => next[i] === undefined); if (free >= 0) setFrom(free);
  };
  const right = (i) => shown && map[i] === shown.key[i];
  return (
    <div className="lg-pairs ar-pairs">
      <div className="lg-stars">{round.names.map((n, i) => <button key={n} type="button" style={{ "--h": i }} disabled={Boolean(shown)} className={`${from === i && !shown ? "is-on" : ""}${map[i] !== undefined ? " is-set" : ""}${shown ? (right(i) ? " is-right" : " is-wrong") : ""}`} onClick={() => setFrom(i)}>{n}</button>)}</div>
      <div className="lg-means">{round.means.map((m, k) => { const i = Number(Object.keys(map).find((x) => map[x] === k) ?? -1); const answer = shown ? shown.key.indexOf(k) : -1; return <button key={k} type="button" style={{ "--h": i }} disabled={Boolean(shown)} className={i >= 0 ? "is-set" : ""} onClick={() => link(k)}>{(i >= 0 || answer >= 0) && <b>{round.names[shown ? answer : i]}</b>}{m}</button>; })}</div>
      {!shown && <button type="button" className="edu-btn" disabled={Object.keys(map).length < round.names.length} onClick={() => onAnswer(round.names.map((_, i) => map[i]))}>{t("play.send")}</button>}
    </div>
  );
}

/** Lật thẻ: tìm hai thẻ cùng nghĩa. Xong bàn là đúng; lật càng ít càng nhiều điểm. */
function Twins({ round, onAnswer, onSlip, shown, hint }) {
  const cards = useMemo(() => [...round.names.map((text, i) => ({ text, pair: i, name: true })), ...round.means.map((text, k) => ({ text, pair: round.key.indexOf(k) }))].map((c, i) => ({ ...c, i, o: Math.sin(i * 99.7 + round.names.join("").length) })).sort((a, b) => a.o - b.o), [round]);
  const [open, setOpen] = useState([]);
  const [done, setDone] = useState([]);
  const flips = useRef(0);
  const [peek, setPeek] = useState(false);
  useEffect(() => { if (!hint) return undefined; setPeek(true); const timer = setTimeout(() => setPeek(false), 2200); return () => clearTimeout(timer); }, [hint]);
  const flip = (i) => {
    if (shown || open.length === 2 || open.includes(i) || done.includes(cards[i].pair)) return;
    playEduSound("tick"); const next = [...open, i]; setOpen(next); flips.current += 1; if (next.length < 2) return;
    const [a, b] = next.map((x) => cards[x]);
    if (a.pair === b.pair) { const all = [...done, a.pair]; setDone(all); setOpen([]); playEduSound("right"); if (all.length === round.names.length) setTimeout(() => onAnswer(round.key), 500); } else { onSlip?.(); setTimeout(() => setOpen([]), 900); }
  };
  return <div className="ar-cards">{cards.map((c, i) => { const up = peek || Boolean(shown) || open.includes(i) || done.includes(c.pair); return <button key={c.i} type="button" className={`${up ? "is-up" : ""}${done.includes(c.pair) ? " is-done" : ""}`} aria-label={up ? c.text : "?"} onClick={() => flip(i)}><span><i><Art name="star" /></i><b className={c.name ? "is-name" : ""}>{c.text}</b></span></button>; })}</div>;
}

export function RoundView(props) {
  const { t } = useEduText();
  const { game } = props.round;
  const View = { pilot: Pilot, flash: Flash, pairs: Pairs, twins: Twins }[props.as || game] || Tap;
  return (
    <div className={`lg ar ar-${props.as || game}`}>
      <p className="lg-title"><b>{t(`play.game.${props.as || game}`)}</b><span>{t(`play.how.${props.as || game}`)}</span></p>
      <View {...props} />
      {props.shown?.mark >= 0.99 && <span className="ar-flare" aria-hidden="true" />}
      {props.shown && <p className={`ar-mark${props.shown.mark >= 0.99 ? " is-ok" : ""}`} role="status">{t(props.shown.mark >= 0.99 ? "play.right1" : "play.wrong1")}{props.shown.mark < 0.99 && ["flash"].includes(game) && <code>{props.round.line}</code>}</p>}
    </div>
  );
}

/* Luật chung: đủ `goal` sao là thắng, hết 3 pin là thua. Mỗi câu có một con bọ bò tới; hết giờ hoặc sai là bị cắn mất 1 pin. */
const RULES = { pilot: [6, 60], bug: [7, 32], flash: [6, 30], guess: [7, 32], gap: [8, 24], twins: [4, 70] }; // [sao cần, giây mỗi câu]
/** Giây cho câu thứ `k`: code dài thì thêm giờ, càng về sau càng gấp (tới chưa đầy nửa giờ ban đầu). */
const weight = (r) => String(r.code || r.lines?.join("") || r.line || r.names?.join("") || "").length;
export const secondsFor = (game, round, k) => Math.round((RULES[game][1] + weight(round) * 0.04) * Math.max(0.45, 1 - k * 0.07));

/** Một lượt ở Góc trò chơi (đã trừ 1 tim trước khi vào). Lái tàu thì màn sinh ra vô tận, khó dần; trò khác hết đề thì quay vòng. */
export default function ArcadeRun({ game, rounds, onClose, onAgain, onGems }) {
  const { t } = useEduText();
  const hero = useHero();
  const live = useRef(null);
  const lane = useRef(null);
  const goal = rounds ? Math.min(RULES[game][0], Math.max(3, rounds.length)) : RULES[game][0];
  const [on, setOn] = useState(false); // đã bấm Bắt đầu
  const [hint, setHint] = useState(false);
  const [busy, setBusy] = useState(false); // tàu đang bay
  const [k, setK] = useState(0);
  const [shown, setShown] = useState(null);
  const [score, setScore] = useState({ points: 0, energy: 3, streak: 0, stars: 0 });
  const [over, setOver] = useState(null);
  const seed = useRef(String(Math.random()));
  const left = useRef(0);
  const settled = useRef(-1); // câu đã chấm: hết giờ và bấm cùng lúc chỉ tính một
  const won = useRef(false); // đã thắng, đang chơi tiếp lập kỷ lục
  const num = useRef(null);
  const [slip, setSlip] = useState(0);
  const list = useMemo(() => rounds && [...rounds].sort((a, b) => weight(a) - weight(b)), [rounds]); // dễ trước, khó sau
  const round = useMemo(() => (list ? list[k % list.length] : pilotLevel(`${seed.current}${k}`, Math.min(5, Math.floor(k / 2)))), [list, k]);
  const total = secondsFor(game, round, k);
  const view = useMemo(() => (game === "pilot" || game === "twins" ? round : publicRound(round)), [game, round]);
  const cut = useMemo(() => { if (!hint || !(round.options || round.lines)) return undefined; const wrong = (round.options || round.lines.map((_, i) => i)).filter((v) => v !== round.key).sort(() => Math.random() - 0.5); return wrong.slice(0, Math.ceil(wrong.length / 2)); }, [hint, round]);
  const onward = () => { setShown(null); setHint(false); setBusy(false); setK((n) => n + 1); };
  const revive = () => { setOver(null); setScore((s) => ({ ...s, energy: 1 })); onward(); };
  const answer = (a, late = false) => {
    if (settled.current === k) return;
    settled.current = k;
    const mark = markRound(round, a), ok = mark >= 0.99;
    setShown({ mark, late, key: round.key, fix: round.fix });
    playEduSound(ok ? "right" : "wrong"); if (!ok) navigator.vibrate?.(120);
    const streak = ok ? score.streak + 1 : 0;
    const next = { points: score.points + (ok ? 10 + Math.round((left.current / total) * 10) + streak * 2 : 0), energy: score.energy - (ok ? 0 : 1), streak, stars: score.stars + (ok ? 1 : 0) };
    setScore(next);
    if (ok) { live.current?.act({ gesture: "point", mood: "angry", turn: 0.7 }, 420); setTimeout(() => { live.current?.hop(0.6); live.current?.act({ gesture: "cheer", mood: "joy" }, 900); }, 420); } else { live.current?.knock(-6); live.current?.act({ gesture: "flail", mood: "wow" }, 1200); }
    setTimeout(() => {
      const win = !won.current && next.stars >= goal;
      if (!win && next.energy > 0) { onward(); return; }
      if (win) won.current = true;
      setOver({ win, late: !win && late, after: !win && won.current, fresh: keepBest(game, next.points) }); playEduSound(win ? "win" : "lose");
    }, ok ? 1300 : 2600);
  };
  const late = useRef(null);
  late.current = () => answer(null, true);
  const ticking = on && !over && !shown && !busy;
  useEffect(() => { left.current = total; lane.current?.style.setProperty("--p", 0); lane.current?.classList.remove("is-hot"); if (num.current) num.current.textContent = total; }, [k, total, on]);
  useEffect(() => {
    if (!ticking) return undefined;
    const timer = setInterval(() => {
      if (document.hidden) return;
      left.current = Math.max(0, left.current - 0.25);
      lane.current?.style.setProperty("--p", 1 - left.current / total);
      if (num.current) num.current.textContent = Math.ceil(left.current);
      playClock(left.current, total);
      if (left.current <= Math.max(5, total * 0.25)) lane.current?.classList.add("is-hot");
      if (!left.current) late.current();
    }, 250);
    return () => clearInterval(timer);
  }, [ticking, total]);
  const last = !won.current && score.stars === goal - 1;

  if (!on) return (
    <div className={`arcade is-page is-${game}`} role="dialog" aria-label={t(`play.game.${game}`)}>
      <header className="blast-top"><button type="button" onClick={onClose} aria-label={t("play.close")}><X aria-hidden="true" /></button></header>
      <div className="ar-card">
        <h2>{t(`play.game.${game}`)}</h2><p>{t(`play.how.${game}`)}</p>
        <ul>
          <li><Bug n={1} /><span>{t("play.rule.bug")}</span></li>
          <li><Art name="star" /><span>{t("play.rule.win", { n: goal })}</span></li>
          <li><Zap className="is-on" aria-hidden="true" /><span>{t("play.rule.lose")}</span></li>
        </ul>
        <button type="button" className="edu-btn" onClick={() => { playEduSound("whoosh"); setOn(true); }}>{t("play.start")}</button>
      </div>
    </div>
  );
  return (
    <div className={`arcade is-${game}${over ? " is-page" : ""}`} role="dialog" aria-label={t(`play.game.${game}`)}>
      <header className="blast-top">
        <button type="button" onClick={onClose} aria-label={t("play.close")}><X aria-hidden="true" /></button>
        <span className="blast-hearts" role="img" aria-label={`${t("play.energy")} ${score.energy}/3`}>{[1, 2, 3].map((i) => <Zap key={i} className={i <= score.energy ? "is-on" : ""} aria-hidden="true" />)}</span>
        <b key={score.points} className="blast-score">{score.points}</b>
        <span className="blast-level is-stars" aria-label={t("play.rule.win", { n: goal })}><Art name="star" />{score.stars}{won.current ? "" : `/${goal}`}</span>
      </header>
      {over ? (
        <GameEnd game={game} best={game} end={over} stars={score.energy} points={score.points} short={goal - score.stars} onNext={() => { setOver(null); setScore((s) => ({ ...s, energy: 3 })); onward(); }} onRevive={revive} onAgain={onAgain} onClose={onClose} onGems={onGems} />
      ) : (
        <>
          <div ref={lane} className={`hunt${shown ? (shown.mark >= 0.99 ? " is-hit" : " is-bite") : ""}`} aria-hidden="true">
            <HeroLive id={hero.active} item={hero.wear[hero.active]} live={live} turn={0.6} className="hunt-hero" />
            <span key={k} className={`hunt-bug${last ? " is-boss" : ""}`}><Bug n={k} boss={last} /></span>
            {shown?.mark >= 0.99 && <b>{["POW!", "BOOM!", "ZAP!"][k % 3]}</b>}{shown?.late && <b className="is-late">{t("play.late")}</b>}
            {!shown && k > 0 && k % 2 === 0 && <b key={`f${k}`} className="is-fast">{t("play.faster")}</b>}{slip > 0 && !shown && <b key={`s${slip}`} className="is-slip">−2</b>}
            <span className="hunt-time" ref={num}>{total}</span>
          </div>
          <main className="arcade-main"><RoundView key={k} as={game === "twins" ? "twins" : undefined} round={view} shown={shown} hint={hint} cut={cut} onBusy={() => setBusy(true)} onSlip={() => { left.current = Math.max(0.25, left.current - 2); setSlip((n) => n + 1); }} onAnswer={answer} /></main>
          <div className="tools"><ToolButton tool="hint" disabled={hint || busy || Boolean(shown)} onUse={() => setHint(true)} onGems={onGems} /><ToolButton tool="skip" disabled={busy || Boolean(shown)} onUse={onward} onGems={onGems} /></div>
        </>
      )}
    </div>
  );
}
