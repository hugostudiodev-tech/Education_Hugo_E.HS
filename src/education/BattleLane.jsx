import { useEffect, useRef, useState } from "react";
import { playEduSound } from "./eduSound";
import { Art, HeroLive } from "./hero";
import { useHero } from "./heroStore";
import "./game.css";

/** Bọ lỗi: nhân vật phản diện của Hugo Lab. `n` đổi màu, `boss` đội vương miện. */
export const Bug = ({ n = 0, boss, className = "" }) => <Art name={`bug-${boss ? "b" : n % 4}`} className={`bug ${className}`} />;

/**
 * Làn chiến đấu trên đầu mỗi bài: xem xong một màn thì nhân vật tiến lên và hạ một con bọ; trả lời đúng thì bắn liên tiếp,
 * sai thì bọ nhảy tới gần. Con cuối đội vương miện. `shot` = { n, kind: "step" | "right" | "wrong" | "win" | "lose" }.
 */
export default function BattleLane({ left, total, shot, muted }) {
  const hero = useHero();
  const live = useRef(null);
  const [fx, setFx] = useState(null);
  const [near, setNear] = useState(0);
  const level = hero.level[hero.active] || 1;
  const seen = useRef(shot?.n);
  useEffect(() => {
    if (!shot || shot.n === seen.current) return undefined;
    seen.current = shot.n;
    const h = live.current;
    const { kind } = shot;
    if (kind === "wrong" || kind === "lose") {
      setNear((v) => Math.min(3, v + 1)); setFx({ n: shot.n, kind });
      h?.knock(-5); h?.act({ gesture: "shrug", mood: "wow", lean: -0.2 }, 900);
    } else {
      setNear((v) => (kind === "step" ? 0 : Math.max(0, v - 1))); setFx({ n: shot.n, kind });
      h?.act({ gesture: "point", mood: "angry", turn: 0.7, lean: -0.08 }, 420);
      if (!muted && kind === "step") playEduSound("whoosh");
      const after = setTimeout(() => {
        if (kind === "step") h?.act({ gesture: "run", mood: "joy", walk: 1.5 }, 900);
        else { h?.hop(kind === "win" ? 0.8 : 0.45); h?.act({ gesture: "cheer", mood: "joy" }, kind === "win" ? 3000 : 900); }
      }, 430);
      return () => clearTimeout(after);
    }
    return undefined;
  }, [shot, muted]);
  const crowd = Array.from({ length: Math.min(5, left) }, (_, i) => i);
  return (
    <div className={`lane${fx ? ` is-${fx.kind}` : ""}`} aria-hidden="true">
      <span className="lane-ground" style={{ "--gone": total - left }} />
      <HeroLive id={hero.active} item={hero.wear[hero.active]} live={live} turn={0.45} className="lane-hero" />
      {fx && ["right", "win", "step"].includes(fx.kind) && <b key={`p${fx.n}`} className="lane-pow">{["POW!", "BOOM!", "ZAP!"][fx.n % 3]}</b>}
      {fx && !["wrong", "lose"].includes(fx.kind) && <i key={`s${fx.n}`} className="lane-shot" style={{ "--p": level }} />}
      <div className="lane-bugs" style={{ "--near": near }}>
        {/* Khoá theo thứ tự thật: hạ con đầu thì các con sau dồn lên. */}
        {crowd.map((i) => { const at = total - left + i; return <span key={at} className={`lane-bug${at === total - 1 ? " is-boss" : ""}`} style={{ "--i": i }}><Bug n={at} boss={at === total - 1} /></span>; })}
      </div>
      {fx?.kind === "step" && <span key={`d${fx.n}`} className="lane-down"><Bug n={total - left - 1} />{[0, 1, 2, 3, 4, 5, 6, 7].map((k) => <b key={k} style={{ "--k": k }} />)}</span>}
    </div>
  );
}
