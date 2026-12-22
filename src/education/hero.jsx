import { useCallback, useEffect, useRef, useState } from "react";
import { unlockedAt } from "../../packages/shared/heroes.js";
import { playEduSound } from "./eduSound";
import { useEduText } from "./eduText";
import { heroApi, useHero } from "./heroStore";
import "./game.css";

const calm = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Nhân vật 3D sống trên khung của mình; ảnh tĩnh đứng thay tới khi mô hình sẵn sàng (hoặc máy không có WebGL).
 * `live.current` có act/hop/knock để màn chơi điều khiển.
 */
export function HeroLive({ id, item, live, turn = 0, className = "" }) {
  const canvas = useRef(null);
  const [on, setOn] = useState(false);
  const inner = useRef(null);
  useEffect(() => {
    let gone = false;
    setOn(false);
    import("../galaxy/hero.js").then(({ liveHero }) => {
      if (gone || !canvas.current) return;
      try { inner.current = liveHero(canvas.current, { id, item, turn, still: calm() }); } catch { return; }
      if (live) live.current = inner.current;
      setOn(true);
    }).catch(() => {});
    return () => { gone = true; inner.current?.stop(); inner.current = null; if (live) live.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- đổi đồ thì mặc lại ở dưới, không dựng lại nhân vật
  }, [id]);
  useEffect(() => { inner.current?.wear(item); }, [item]);
  // Khung vẽ mới cho mỗi nhân vật: WebGL đã đóng thì không mở lại được trên khung cũ.
  return <span className={`hero-live ${className}`} aria-hidden="true"><canvas key={id} ref={canvas} className={on ? "is-on" : ""} />{!on && <img src={`/edu/zodiac/3d/${id}.webp`} alt="" />}</span>;
}

/** Ảnh một nhân vật (kèm đồ) cho danh sách. */
export function HeroPic({ id, item = "", size = 88, className = "" }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let gone = false;
    import("../galaxy/hero.js").then(({ snapshot }) => { if (!gone) setSrc(snapshot(id, item)); }).catch(() => {});
    return () => { gone = true; };
  }, [id, item]);
  return <img className={className} src={src || `/edu/zodiac/3d/${id}.webp`} width={size} height={size} alt="" />;
}

/** Vật thể 3D kết xuất sẵn (scripts/art/world.js). */
export const Art = ({ name, className = "", ...rest }) => <img className={`art ${className}`} src={`/edu/world/${name}.webp`} alt="" aria-hidden="true" draggable="false" decoding="async" {...rest} />;
export const ChestArt = ({ open }) => <Art name={open ? "chest-open" : "chest-shut"} className={`chest-art${open ? " is-open" : ""}`} />;

/** Mở rương: chạm → rung → bật nắp → nhân vật khoe món mới. */
export function ChestOpener({ onBalance }) {
  const { t } = useEduText();
  const hero = useHero();
  const [prize, setPrize] = useState(null);
  const [phase, setPhase] = useState("shut");
  const [error, setError] = useState("");
  const live = useRef(null);
  const open = async () => {
    if (phase === "shake") return;
    setPhase("shake"); setPrize(null); setError("");
    playEduSound("count", { unlock: true });
    try {
      const [got] = await Promise.all([heroApi("/chest", {}), new Promise((r) => { setTimeout(r, 700); })]);
      setPrize(got.prize); setPhase("open");
      if (Number.isFinite(got.balance)) onBalance?.(got.balance);
      playEduSound("win"); navigator.vibrate?.([20, 40, 60]);
      setTimeout(() => { live.current?.hop(0.7); live.current?.act({ gesture: "cheer", mood: "joy" }, 2600); }, 250);
    } catch (e) { setError(e.message); setPhase("shut"); }
  };
  if (!prize && !hero.chests) return null;
  const who = prize?.hero || hero.active;
  const name = t(`play.name.${who}`);
  return (
    <div className={`chest is-${phase}`}>
      {prize ? (
        <>
          <span className="chest-rays" aria-hidden="true" />
          <HeroLive id={who} item={hero.wear[who]} live={live} className="chest-hero" />
          <b className="chest-say" role="status">{prize.type === "level" ? t("play.chest.level", { name, n: prize.level }) : prize.type === "wear" ? t("play.chest.wear", { item: t(`play.item.${prize.item}`) }) : t("play.chest.gems", { gems: prize.gems })}</b>
          {prize.type === "level" && <Stars n={prize.level} />}
        </>
      ) : (
        <button type="button" className="chest-tap" onClick={open} aria-label={t("play.chest.open")}><ChestArt open={phase === "open"} /></button>
      )}
      {error && <p role="alert">{error}</p>}
      {(!prize || hero.chests > 0) && <button type="button" className="edu-btn chest-btn" disabled={phase === "shake"} onClick={open}>{t(prize ? "play.chest.next" : "play.chest.open")}{hero.chests > 1 && <i>{hero.chests}</i>}</button>}
    </div>
  );
}

export const Stars = ({ n }) => <span className="hero-stars" aria-label={`${n}/5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= n ? "is-on" : ""}>★</i>)}</span>;

/** Vừa qua một step: tải lại kho, giới thiệu bạn mới nhập đoàn (nếu có) rồi đưa rương ra. */
export function StepReward() {
  const { t } = useEduText();
  const hero = useHero();
  const before = useRef(hero.steps);
  const [joined, setJoined] = useState(null);
  const load = useCallback(() => heroApi("").then((view) => setJoined(unlockedAt(view.steps).filter((id) => !unlockedAt(before.current).includes(id)).at(-1) || null)).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);
  if (!hero.ready) return null;
  return (
    <div className="step-reward">
      {joined && <div className="step-joined"><HeroLive id={joined} className="chest-hero" /><b>{t("play.joined", { name: t(`play.name.${joined}`) })}</b></div>}
      <ChestOpener />
    </div>
  );
}

/** Đảo bay dưới chân nhân vật. */
export const Island = () => <Art name="home" className="island" />;
/** Đích của bản đồ: đảo có đài thiên văn. */
export const FinishIsland = () => <Art name="finish" className="finish-island" loading="lazy" />;
