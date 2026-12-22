import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { TRAIL } from "../../packages/shared/quests.js";
import { notify } from "../lib/notify";
import { EduSkeleton } from "./EduStatus";
import { playEduSound } from "./eduSound";
import { useEduText } from "./eduText";
import { GemIcon } from "./gems";
import { Art } from "./hero";
import { loadPlay } from "./playStore";
import { claimQuest, giftsOf, loadQuests, questArt, useQuests } from "./questStore";

const WAY = { lessons: "/learn", stars: "/learn", steps: "/learn", sharp: "/learn", games: "/practice", pick: "/practice" };
const CHAPTER = 6;

/** Rương quà nổi trên bản đồ: chạm để tới trang nhiệm vụ, số đỏ = quà đang chờ. */
export function QuestFab() {
  const { t } = useEduText();
  const q = useQuests(), gifts = giftsOf(q);
  if (!q) return null;
  const done = q.today.list.filter((x) => x.done >= x.goal).length;
  return <Link to="/quests" className={`q-fab${gifts ? " is-ready" : ""}`} aria-label={gifts ? t("play.quest.waiting", { n: gifts }) : t("play.quest.title")}><Art name={q.today.chest.got ? "chest-open" : "chest-shut"} />{gifts ? <i>{gifts}</i> : <b>{done}/{q.today.list.length}</b>}</Link>;
}

/** /quests — con đường hôm nay dẫn tới rương, và chuỗi thử thách đi từng chương. */
export default function EduQuests({ onLearnerUpdate }) {
  const { t } = useEduText();
  const navigate = useNavigate();
  const q = useQuests();
  const [busy, setBusy] = useState("");
  const [prize, setPrize] = useState(null);
  useEffect(() => { loadQuests(); }, []);
  if (!q) return <EduSkeleton rows={3} />;
  const { today, trail } = q;
  const take = async (id) => {
    if (busy) return;
    setBusy(id); playEduSound("pop", { unlock: true });
    try {
      const r = await claimQuest(id);
      onLearnerUpdate?.({ gems: r.balance });
      if (r.tool) loadPlay();
      playEduSound(r.tool ? "success" : "coin"); setPrize(r);
    } catch (error) { notify.error(error.message); loadQuests(); } finally { setBusy(""); }
  };
  const nameOf = (x) => (x.id ? t(`play.quest.day.${x.id}`, { n: x.goal, game: x.game && t(`play.game.${x.game}`) }) : t(`play.quest.life.${x.kind}`, { n: x.goal }));
  const ready = (x) => x.done >= x.goal && !x.got;
  const next = today.list.find(ready) || (today.chest.ready && !today.chest.got && { id: "chest" }) || today.list.find((x) => !x.got);
  const from = Math.min(TRAIL.length - CHAPTER, Math.floor(trail.at / CHAPTER) * CHAPTER), stops = TRAIL.slice(from, from + CHAPTER), goal = TRAIL[trail.at];
  return (
    <section className="edu-page quests">
      <h1 className="sr-only">{t("play.quest.title")}</h1>

      <div className="q-day">
        <h2>{t("play.quest.today")}</h2>
        <div className="q-road">
          {today.list.map((x, i) => (
            <button key={x.id} type="button" className={`q-stop${x.got ? " is-got" : ready(x) ? " is-ready" : ""}`} style={{ "--i": i, "--p": x.done / x.goal }} disabled={x.got || busy === x.id} onClick={() => (ready(x) ? take(x.id) : navigate(WAY[x.id]))} aria-label={`${nameOf(x)}, ${x.done}/${x.goal}`}>
              <span><Art name={questArt(x)} /></span><b>{x.got ? "✓" : `${x.done}/${x.goal}`}</b>
            </button>
          ))}
          <button type="button" className={`q-stop is-chest${today.chest.got ? " is-got" : today.chest.ready ? " is-ready" : ""}`} style={{ "--i": 4 }} disabled={!today.chest.ready || today.chest.got || busy === "chest"} onClick={() => take("chest")} aria-label={t("play.quest.day.chest")}>
            <span><Art name={today.chest.got ? "chest-open" : "chest-shut"} /></span><b><GemIcon size={18} />{today.chest.gems}</b>
          </button>
        </div>
        {next ? (
          <button type="button" className="q-next" disabled={Boolean(busy)} onClick={() => (next.id === "chest" || ready(next) ? take(next.id) : navigate(WAY[next.id]))}>
            <span><b>{next.id === "chest" ? t("play.quest.day.chest") : nameOf(next)}</b>{next.gems && <small><GemIcon size={20} />+{next.gems}</small>}</span>
            <span className="edu-btn">{t(next.id === "chest" || ready(next) ? "play.quest.claim" : "play.quest.go")}</span>
          </button>
        ) : <p className="q-note">{t("play.quest.tomorrow")}</p>}
      </div>

      <div className="q-trail">
        <h2>{t("play.quest.trail")}<small>{t("play.quest.chapter", { n: from / CHAPTER + 1, total: TRAIL.length / CHAPTER })}</small></h2>
        <ol>
          {stops.map((s, i) => {
            const at = from + i, done = at < trail.at, now = at === trail.at;
            return (
              <li key={at} className={`${done ? "is-done" : now ? "is-now" : ""}${now && trail.ready ? " is-ready" : ""}`} style={{ "--i": i }}>
                <Art name={`pad-${done ? "done" : now ? "now" : "lock"}`} className="q-pad" />
                {!done && <Art name={s.tool ? "chest-shut" : questArt(s)} className="q-thing" />}
              </li>
            );
          })}
        </ol>
        {goal ? (
          <div className="q-goal" style={{ "--p": trail.done / goal.goal }}>
            <b>{nameOf(goal)}</b><small><GemIcon size={20} />+{goal.gems}</small>
            <i><em>{trail.done}/{goal.goal}</em></i>
            <button type="button" className="edu-btn" disabled={busy === "trail" || (!trail.ready && !WAY[goal.kind])} onClick={() => (trail.ready ? take("trail") : navigate(WAY[goal.kind]))}>{t(trail.ready ? "play.quest.claim" : WAY[goal.kind] ? "play.quest.go" : "play.quest.above")}</button>
          </div>
        ) : <p className="q-note">{t("play.quest.all")}</p>}
      </div>

      {prize && createPortal(
        <div className="sheet" role="dialog" aria-modal="true" aria-label={t("play.chest.gems", { gems: prize.gems })} onClick={() => setPrize(null)}>
          <div className="sheet-in q-prize">
            {prize.tool ? <Art name="chest-open" className="sheet-art is-got" /> : <GemIcon size={150} />}
            <h2>+{prize.gems}<GemIcon size={36} /></h2>
            {prize.tool && <p className="q-tool"><Art name={`t-${prize.tool}`} />{t(`play.tool.${prize.tool}`)} +1</p>}
            <button type="button" className="edu-btn" autoFocus onClick={() => setPrize(null)}>{t("play.chest.ok")}</button>
          </div>
        </div>, document.querySelector(".edu") || document.body)}
    </section>
  );
}
