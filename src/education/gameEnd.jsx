import { useEffect, useRef, useState } from "react";
import { Bug } from "./BattleLane";
import { Art, HeroLive } from "./hero";
import { useHero } from "./heroStore";
import { AgainButton, ToolButton, winGame } from "./playStore";
import { playEduSound } from "./eduSound";
import { useEduText } from "./eduText";

const KEY = (key) => `edu.best.${key}`;
export const bestOf = (key) => { try { return Number(localStorage.getItem(KEY(key))) || 0; } catch { return 0; } };
/** Lưu kỷ lục trên máy; trả true khi vừa phá kỷ lục. */
export const keepBest = (key, n) => { const had = bestOf(key); if (n > had) try { localStorage.setItem(KEY(key), String(n)); } catch { /* chỉ mất kỷ lục */ } return n > had; };

/**
 * Thẻ cuối ván dùng chung. `end` = { win, fresh, late, after }: thắng thì chúc mừng + nhận Ngọc rồi chơi tiếp miễn phí (`onNext`) hoặc về;
 * thua thì hiện vì sao, điểm cao nhất, bay tiếp bằng pin hoặc chơi lại. `after` = thua khi đang chơi tiếp sau trận thắng.
 */
export default function GameEnd({ game, best, end, stars, points, short, onNext, onRevive, onAgain, onClose, onGems }) {
  const { t } = useEduText();
  const hero = useHero();
  const live = useRef(null);
  const asked = useRef(false);
  const [prize, setPrize] = useState(null);
  useEffect(() => {
    if (!end.win || asked.current) return;
    asked.current = true;
    winGame(game, stars).then((d) => { setPrize({ gems: d.gems, text: d.gems ? "" : t("play.prize.full") }); if (d.gems) { onGems?.(d.balance); setTimeout(() => playEduSound("coin"), 500); } }).catch(() => { /* mất mạng hoặc ván không hợp lệ: chỉ không có thưởng, vẫn chơi tiếp được */ });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- mỗi thẻ chỉ xin thưởng một lần
  useEffect(() => { if (!end.win) return undefined; const timer = setTimeout(() => { live.current?.hop(0.8); live.current?.act({ gesture: "cheer", mood: "joy" }, 5000); }, 300); return () => clearTimeout(timer); }, [end.win]);
  return (
    <div className={`ar-card is-end${end.win ? " is-win" : " is-lose"}`}>
      {(end.win || end.fresh) && <span className="ar-party" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ "--i": i, "--x": (i * 37) % 100, "--h": (i * 67) % 360 }} />)}</span>}
      {end.win ? <HeroLive id={hero.active} item={hero.wear[hero.active]} live={live} className="chest-hero" /> : <Bug boss />}
      <h2 role="status">{t(end.win ? "play.won" : end.after ? "play.after" : "play.lost")}</h2>
      {end.win ? <span className="ar-stars" role="img" aria-label={`${stars}/3`}>{[1, 2, 3].map((i) => <Art key={i} name="star" className={i <= stars ? "is-on" : ""} style={{ "--i": i }} />)}</span>
        : <p>{end.late && <b>{t("play.late")} </b>}{!end.after && t("play.short", { n: short })}</p>}
      <dl><div><dt>{t("play.score")}</dt><dd>{points}</dd></div><div className={end.fresh ? "is-new" : ""}><dt>{t(end.fresh ? "play.newBest" : "play.top")}</dt><dd>{Math.max(points, bestOf(best))}</dd></div></dl>
      {end.win ? prize && <p className="ar-prize" role="status">{prize.gems ? <><Art name="gem" />+{prize.gems}</> : prize.text}</p> : !end.after && <p className="ar-prize is-off"><Art name="gem" />{t("play.prize.miss")}</p>}
      {end.win ? <button type="button" className="edu-btn" onClick={onNext}>{t("play.goOn")}</button> : <><ToolButton tool="life" wide onUse={onRevive} onGems={onGems} /><AgainButton onAgain={onAgain} /></>}
      <button type="button" className="talk-link" onClick={onClose}>{t("play.home")}</button>
    </div>
  );
}
