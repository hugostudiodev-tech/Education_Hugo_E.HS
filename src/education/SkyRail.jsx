import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { API_BASE } from "../config/apiBase";
import QuizQuestion from "../components/member/hugoCoder/QuizQuestion";
import { playEduSound } from "./eduSound";
import { useEduText } from "./eduText";
import { ChestArt, HeroLive } from "./hero";
import { setHero, useHero } from "./heroStore";
import "./game.css";

const curve = ([ax, ay], [bx, by]) => `C${ax} ${(ay + by) / 2} ${bx} ${(ay + by) / 2} ${bx} ${by}`;
const root = () => document.querySelector(".edu") || document.body;

const calm = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
/** Nhiều nét chồng nhau, mảnh dần và lệch về phía sáng: ra khối ống tròn mà vẫn chỉ là SVG. */
const TUBE = [[42, "#170b45", 0], [38, "#3b2a86", 0], [32, "#4c39a3", -1], [25, "#5d49bb", -2.5], [17, "#7461d2", -4.5], [9, "#9483e8", -7], [3.5, "#d4caff", -9]];
const LIT = [[38, "#0f56b8", 0], [32, "#1a78dd", -1], [25, "#2f9cf4", -2.5], [17, "#5cc0ff", -4.5], [9, "#9fe2ff", -7], [3.5, "#ffffff", -9]];

/** Cảnh bay toàn màn: số step nhảy theo từng cổng lao qua; chạm để bỏ qua. */
function WarpFlight({ from, to, onEnd }) {
  const { t } = useEduText();
  const hero = useHero();
  const canvas = useRef(null);
  const end = useRef(onEnd);
  end.current = onEnd;
  const [at, setAt] = useState(from);
  const [white, setWhite] = useState(false);
  useEffect(() => {
    let stop = null, gone = false, timer = 0;
    const gates = Math.min(14, to - from), finish = () => { if (gone) return; setWhite(true); timer = setTimeout(() => end.current(), 420); };
    playEduSound("whoosh");
    import("../galaxy/warp.js").then(({ warp }) => {
      if (gone) return;
      stop = warp(canvas.current, { id: hero.active, item: hero.wear[hero.active], ms: 4600 + gates * 170, gates, onGate: (k) => { setAt(from + Math.round((k / gates) * (to - from))); playEduSound(k === gates ? "right" : "count"); navigator.vibrate?.(12); }, onEnd: finish });
    }).catch(finish);
    return () => { gone = true; clearTimeout(timer); stop?.(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- một chuyến bay một lần
  return createPortal(<div className={`warp${white ? " is-white" : ""}`} role="img" aria-label={t("play.jump.title", { n: to })} onClick={() => end.current()}><canvas ref={canvas} /><span className="warp-lines" /><b key={at} className="warp-num">{at}</b></div>, root());
}

/** Ống kính nối liền mọi bệ từ step đầu tới đảo đích; đo vị trí thật nên chặng nào cũng khít. */
export function SkyRail({ box, at, trip, onArrive }) {
  const [road, setRoad] = useState(null);
  const hero = useHero();
  const flyer = useRef(null);
  const live = useRef(null);
  const arrive = useRef(onArrive);
  arrive.current = onArrive;
  useLayoutEffect(() => {
    const map = box.current;
    if (!map) return undefined;
    const measure = () => {
      const o = map.getBoundingClientRect();
      const mid = (r) => [Math.round(r.x - o.x + r.width / 2), Math.round(r.y - o.y + r.height / 2)];
      const pts = [...map.querySelectorAll(".cmap-hex")].map((n) => mid(n.getBoundingClientRect()));
      const end = map.querySelector(".cmap-finish")?.getBoundingClientRect();
      if (!pts.length || !end) return;
      pts.push([Math.round(end.x - o.x + end.width / 2), Math.round(end.y - o.y + 150)]);
      const next = { w: Math.round(o.width), h: Math.round(o.height), pts };
      setRoad((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(map);
    return () => watch.disconnect();
  }, [box, at]);

  const far = trip && (trip.big || trip.to - trip.from > 1);
  // Sang bệ kế bên: bật nhảy một vòng cung. Bay xa hoặc qua chặng: cảnh đường hầm (WarpFlight).
  useEffect(() => {
    if (!trip || !road) return undefined;
    const nodes = [...box.current.querySelectorAll(".cmap-hex")], [ax, ay] = road.pts[trip.from], [bx, by] = road.pts[trip.to];
    if (calm()) { arrive.current(); return undefined; }
    if (far) { nodes[trip.to]?.scrollIntoView({ block: "center" }); return undefined; }
    let frame = 0, start = 0;
    const tick = (now) => {
      start ||= now;
      const at = now - start - 650, p = Math.min(1, Math.max(0, at / 820)), s = p * p * (3 - 2 * p), crouch = at < 0 && at > -260 ? Math.sin(((at + 260) / 260) * Math.PI) * 0.22 : 0;
      if (flyer.current) { flyer.current.style.transform = `translate(${ax + (bx - ax) * s}px, ${ay + (by - ay) * s - Math.sin(p * Math.PI) * 92}px) rotate(${Math.sin(p * Math.PI) * (bx > ax ? 14 : -14)}deg) scale(${1 + crouch * 0.6 + Math.sin(p * Math.PI) * 0.22}, ${1 - crouch + Math.sin(p * Math.PI) * 0.3})`; flyer.current.style.setProperty("--air", String(Math.sin(p * Math.PI))); }
      if (p < 1) { frame = requestAnimationFrame(tick); return; }
      nodes[trip.to]?.classList.add("is-hit"); setTimeout(() => nodes[trip.to]?.classList.remove("is-hit"), 700); playEduSound("win"); arrive.current();
    };
    nodes[trip.to]?.scrollIntoView({ block: "center", behavior: "smooth" });
    live.current?.act({ gesture: "cheer", mood: "joy" }, 2200); const sound = setTimeout(() => playEduSound("whoosh"), 600);
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); clearTimeout(sound); };
  }, [trip, Boolean(road)]); // eslint-disable-line react-hooks/exhaustive-deps -- một chuyến chạy một lần

  if (!road) return null;
  const d = road.pts.slice(1).reduce((s, p, i) => s + curve(road.pts[i], p), `M${road.pts[0]}`);
  const lit = trip ? trip.to : at;
  const done = road.pts.slice(1, lit + 1).reduce((s, p, i) => s + curve(road.pts[i], p), `M${road.pts[0]}`);
  return (
    <>
      <svg className="rail" width={road.w} height={road.h} viewBox={`0 0 ${road.w} ${road.h}`} aria-hidden="true">
        {TUBE.map(([w, c, x], i) => <path key={i} d={d} stroke={c} strokeWidth={w} transform={`translate(${x})`} />)}
        {lit > 0 && LIT.map(([w, c, x], i) => <path key={i} d={done} stroke={c} strokeWidth={w} transform={`translate(${x})`} />)}
      </svg>
      {trip && !far && <span ref={flyer} className="flyer" style={{ transform: `translate(${road.pts[trip.from].join("px, ")}px)` }} aria-hidden="true"><i className="flyer-glow" /><HeroLive id={hero.active} item={hero.wear[hero.active]} live={live} />{[0, 1, 2, 3, 4].map((k) => <i key={k} className="flyer-star" style={{ "--k": k }}>★</i>)}</span>}
      {trip && far && !calm() && <WarpFlight from={trip.from + 1} to={trip.to + 1} onEnd={() => arrive.current()} />}
    </>
  );
}

/** Màn chúc mừng: ánh sáng toả sau lưng nhân vật, sao bay; chạm là đi tiếp. */
export function Cheer({ title, note, onClose }) {
  const { t } = useEduText();
  const hero = useHero();
  const live = useRef(null);
  const button = useRef(null);
  useEffect(() => {
    button.current?.focus();
    playEduSound("win"); navigator.vibrate?.([20, 40, 60]);
    const timer = setTimeout(() => { live.current?.hop(0.35); live.current?.act({ gesture: "cheer", mood: "joy" }, 6000); }, 500);
    return () => clearTimeout(timer);
  }, []);
  return createPortal(
    <div className="cheer" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="cheer-stage"><span className="cheer-rays" /><span className="cheer-halo" /><HeroLive id={hero.active} item={hero.wear[hero.active]} live={live} />{Array.from({ length: 14 }, (_, i) => <i key={i} className="cheer-star" style={{ "--k": i }}>★</i>)}</div>
      <h2>{title}</h2>
      {note && <p>{note}</p>}
      {hero.chests > 0 && <Link to="/crew" className="cheer-chest"><ChestArt /><b>{t("play.chest.title", { n: hero.chests })}</b></Link>}
      <button ref={button} type="button" className="edu-btn" onClick={onClose}>{t("play.jump.on")}</button>
    </div>, root(),
  );
}

async function jumpApi(path, body) {
  const res = await fetch(`${API_BASE}/practice/jump${path}`, { method: body ? "POST" : "GET", credentials: "include", headers: body ? { "Content-Type": "application/json" } : undefined, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

/** Bài bay vượt: mỗi màn một câu, nhân vật tiến dần trong ống nhiên liệu. */
export function JumpRun({ to, number, titleOf, onPassed, onClose }) {
  const { t, lang } = useEduText();
  const hero = useHero();
  const [turn, setTurn] = useState(0);
  const [test, setTest] = useState(null);
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let gone = false;
    setTest(null); setAt(0); setAnswers([]); setResult(null); setError("");
    jumpApi(`/${to}?lang=${lang}`).then((x) => !gone && setTest(x)).catch((e) => !gone && setError(e.message));
    return () => { gone = true; };
  }, [to, lang, turn]);
  const next = async () => {
    if (at < test.items.length - 1) { playEduSound("whoosh"); setAt(at + 1); return; }
    setBusy(true); setError("");
    try {
      const r = await jumpApi("", { answers: test.items.map((_, k) => answers[k] ?? null) });
      if (r.passed) { setHero(r.hero); onPassed(r); } else { playEduSound("lose"); setResult(r); }
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const total = test?.items.length || 1;
  return createPortal(
    <section className="jump" role="dialog" aria-modal="true" aria-label={t("play.jump.title", { n: number })}>
      <header><button type="button" className="jump-x" onClick={onClose} aria-label={t("play.close")}>×</button><div className="jump-tube" style={{ "--v": result ? result.score / 100 : at / total }}><i /><span><HeroLive id={hero.active} item={hero.wear[hero.active]} turn={0.5} /></span></div><b>{number}</b></header>
      {error && <p role="alert" className="jump-error">{error} <button type="button" onClick={() => setTurn(turn + 1)}>{t("play.jump.retry")}</button></p>}
      {!test && !error && <p className="jump-wait" role="status">…</p>}
      {result ? (
        <div className="jump-fail"><h2>{t("play.jump.fail")}</h2><p>{t("play.jump.failNote", { s: result.score, p: test.pass })}</p><ul>{result.weak.slice(0, 5).map((id) => <li key={id}>{titleOf(id)}</li>)}</ul>
          <button type="button" className="edu-btn" onClick={() => setTurn(turn + 1)}>{t("play.jump.retry")}</button><button type="button" className="talk-link" onClick={onClose}>{t("play.jump.back")}</button></div>
      ) : test && (
        <><div key={at} className="jump-ask"><QuizQuestion question={test.items[at]} value={answers[at]} onChange={(v) => setAnswers((a) => { const b = [...a]; b[at] = v; return b; })} reviewed={false} /></div>
          <footer><button type="button" className="edu-btn" disabled={busy || answers[at] === undefined} onClick={next}>{t(at < total - 1 ? "play.jump.next" : "play.jump.send")} {at + 1}/{total}</button></footer></>
      )}
    </section>, root(),
  );
}

/** Đường chạy giữa các mục trong một step: nhân vật chạy tới mốc vừa xong, sáng rực sau lưng. */
export function Runway({ n, total }) {
  const hero = useHero();
  const live = useRef(null);
  const [there, setThere] = useState(false);
  useEffect(() => {
    const go = setTimeout(() => { live.current?.act({ gesture: "run", mood: "joy", walk: 1.5, turn: 0.7 }, 1500); setThere(true); playEduSound("whoosh"); }, 700);
    const yay = setTimeout(() => { live.current?.hop(0.35); live.current?.act({ gesture: "cheer", mood: "joy" }, 4000); playEduSound("right"); }, 2250);
    return () => { clearTimeout(go); clearTimeout(yay); };
  }, []);
  return (
    <div className={`runway${there ? " is-there" : ""}`} style={{ "--v": (there ? n : n - 1) / total }} aria-hidden="true">
      <span className="runway-hero"><i className="cheer-halo" /><HeroLive id={hero.active} item={hero.wear[hero.active]} live={live} /></span>
      <div className="runway-tube"><i />{Array.from({ length: total + 1 }, (_, i) => <b key={i} className={i < n || (there && i === n) ? "is-on" : ""} style={{ left: `${(i / total) * 100}%` }} />)}</div>
    </div>
  );
}
