import { useEffect, useRef, useState } from "react";
import { CLOTHES, HEROES, powerOf, unlockedAt } from "../../packages/shared/heroes.js";
import { notify } from "../lib/notify";
import { babble, wake } from "../galaxy/voices.js";
import { ChestOpener, HeroLive, HeroPic, Island, Stars } from "./hero";
import { heroApi, useHero } from "./heroStore";
import { useEduText } from "./eduText";
import "./game.css";

/** Phi hành đoàn: nhân vật đang đi cùng, rương quà, tủ đồ và 12 bạn (chưa mở thì là bóng). */
export default function EduCrew({ onLearnerUpdate }) {
  const { t } = useEduText();
  const hero = useHero();
  const [view, setView] = useState(hero.active);
  const live = useRef(null);
  const open = unlockedAt(hero.steps);
  useEffect(() => { heroApi("").catch(() => {}); }, []);
  const wearing = hero.wear[view] || "";
  const save = async (id, item) => {
    try { await heroApi("/dress", item === undefined ? { id } : { id, item }); live.current?.hop(0.5); live.current?.act({ gesture: "cheer", mood: "joy" }, 1400); } catch (e) { notify.error(e.message); }
  };
  const meet = (id) => { setView(id); wake(); setTimeout(() => { babble(id, 0); live.current?.act({ gesture: "wave", mood: "joy", talk: true }, 1300); }, 350); };
  const name = t(`play.name.${view}`);
  return (
    <section className="edu-page crew">
      <h1 className="edu-page-title">{t("play.crew")}</h1>
      <div className="crew-stage">
        <button type="button" className="crew-big" onClick={() => meet(view)} aria-label={t("play.hi", { name })}><HeroLive id={view} item={wearing} live={live} /><Island /></button>
        <div className="crew-who"><b>{name}</b><Stars n={hero.level[view] || 1} /><small>{t(`play.powers.${powerOf(view)}`)}</small>
          <button type="button" className="edu-btn" disabled={hero.active === view} onClick={() => save(view)}>{t(hero.active === view ? "play.leading" : "play.lead")}</button></div>
      </div>
      {hero.chests > 0 && <div className="crew-chest"><ChestOpener onBalance={(gems) => onLearnerUpdate?.({ gems })} /></div>}
      <h2 className="practice-h">{t("play.wardrobe")}</h2>
      {hero.items.length ? (
        <div className="crew-items">
          {CLOTHES.filter((c) => hero.items.includes(c)).map((c) => <button key={c} type="button" className={wearing === c ? "is-on" : ""} aria-pressed={wearing === c} aria-label={t(`play.item.${c}`)} onClick={() => save(view, wearing === c ? "" : c)}><HeroPic id={view} item={c} size={84} /></button>)}
        </div>
      ) : <p className="practice-empty">{t("play.wardrobeEmpty")}</p>}
      <h2 className="practice-h">{t("play.crewHint", { n: open.length })}</h2>
      <div className="crew-grid">
        {HEROES.map(([id, need]) => {
          const has = open.includes(id);
          return <button key={id} type="button" disabled={!has} className={`${has ? "" : "is-locked"}${view === id ? " is-on" : ""}`} onClick={() => meet(id)}><HeroPic id={id} item={has ? hero.wear[id] : ""} size={92} /><b>{has ? t(`play.name.${id}`) : "?"}</b>{has ? <Stars n={hero.level[id] || 1} /> : <small>{t("play.need", { n: need - hero.steps })}</small>}</button>;
        })}
      </div>
    </section>
  );
}
