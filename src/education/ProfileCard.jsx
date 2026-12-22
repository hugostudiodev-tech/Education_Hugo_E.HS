import { useRef } from "react";
import { babble, wake } from "../galaxy/voices.js";
import { Art, HeroLive, Island } from "./hero";
import { PersonaAvatar } from "./EduPersona";
import { useEduText } from "./eduText";
import "./game.css";

/** Sân khấu hồ sơ: nhân vật đồng hành trên đảo bay, bảng tên ở dưới. Dùng chung cho hồ sơ mình và hồ sơ công khai. */
export function ProfileStage({ hero, avatar, name, badge, code, intro, onEdit, children }) {
  const { t } = useEduText();
  const live = useRef(null);
  const hi = () => { wake(); setTimeout(() => { babble(hero.id, 1); live.current?.hop(0.6); live.current?.act({ gesture: "wave", mood: "joy", talk: true }, 1500); }, 60); };
  return (
    <div className="me-stage">
      <span className="me-rays" aria-hidden="true" />
      <button type="button" className="me-hero" onClick={hi} aria-label={t("play.hi", { name: t(`play.name.${hero.id}`) })}><HeroLive id={hero.id} item={hero.item} live={live} /><Island /></button>
      {children}
      <div className="me-name">
        <span className="me-face"><PersonaAvatar avatar={avatar} name={name} size={68} />{onEdit && <button type="button" onClick={onEdit} aria-label={t("persona.edit")}><span className="material-symbols-outlined" aria-hidden="true">edit</span></button>}</span>
        <div><h1 className="nick-font">{name}{badge}</h1>{code && <small translate="no">@{code}</small>}{intro && <p>{intro}</p>}</div>
      </div>
    </div>
  );
}

// Huy chương: cấp = số mốc đã vượt; vòng ngoài là đường tới mốc kế.
const MEDALS = [
  ["trail", "chest-shut", [1, 6, 12, 18, 24, 30]],
  ["steps", "planet-2", [1, 5, 10, 20, 40, 80]],
  ["friends", "duel", [1, 3, 5, 10, 25, 50]],
  ["gems", "gem", [100, 500, 1000, 2000, 5000, 10000]],
];
export function Medals({ values }) {
  const { t } = useEduText();
  return (
    <ul className="me-medals">
      {MEDALS.filter(([key]) => values[key] !== undefined).map(([key, art, goals]) => {
        const cur = values[key] || 0, level = goals.filter((g) => cur >= g).length, goal = goals[Math.min(level, goals.length - 1)];
        return (
          <li key={key} className={`is-${level > 3 ? "gold" : level > 1 ? "silver" : level ? "bronze" : "none"}`} style={{ "--p": Math.min(1, cur / goal) }} aria-label={t(`friends.achHint.${key}`, { cur, goal })}>
            <span><Art name={art} />{level > 0 && <i>{level}</i>}</span><b>{t(`friends.ach.${key}`)}</b><small>{cur}/{goal}</small>
          </li>
        );
      })}
    </ul>
  );
}
