import { useState } from "react";
import { Link } from "react-router-dom";
import { setSound, soundOn } from "../galaxy/voices.js";
import { LinkButtons, LinksEditor, QrSheet, useSocial } from "./EduFriends";
import { PersonaAvatar, PersonaGate } from "./EduPersona";
import ProfileGate, { ProfileInfo } from "./EduProfileGate";
import { Medals, ProfileStage } from "./ProfileCard";
import { supportMailUrl } from "./eduSupport";
import { useEduText } from "./eduText";
import { GemIcon, gemText } from "./gems";
import { Art } from "./hero";
import { useHero } from "./heroStore";

const Icon = ({ name }) => <span className="material-symbols-outlined" aria-hidden="true">{name}</span>;

/** /profile — sân khấu nhân vật, ba con số, huy chương, bạn đồng hành, vài nét về mình. Tuỳ chọn khác nằm ở /settings. */
export default function EduProfile({ learner, persona, onPersona }) {
  const { t, lang } = useEduText();
  const hero = useHero();
  const { data } = useSocial();
  const [open, setOpen] = useState(null); // "face" | "info" | "links" | "qr"
  const [music, setMusic] = useState(soundOn);
  const name = persona?.nickname || learner?.displayName || t("profile.learner");
  const support = supportMailUrl({ lang, nickname: persona?.nickname });
  const friends = (data?.friends || []).filter((r) => !r.me).sort((a, b) => b.xp - a.xp);
  const rank = (data?.league || []).findIndex((r) => r.me) + 1, asks = data?.requestsIn?.length || 0, steps = learner?.completedLessons?.length || 0;
  const links = persona?.links || {}, linked = Object.values(links).some(Boolean);
  const saved = (next) => { if (next) onPersona(next); setOpen(null); };
  return (
    <section className="edu-page me">
      <ProfileStage hero={{ id: hero.active, item: hero.wear[hero.active] }} avatar={persona?.avatar} name={name} code={data?.code} intro={persona?.intro} onEdit={() => setOpen("face")}>
        <nav className="me-tools">
          <button type="button" aria-pressed={music} aria-label={t("settings.music")} onClick={() => { setSound(!music); setMusic(!music); }}><Icon name={music ? "music_note" : "music_off"} /></button>
          <span />
          {data?.code && <button type="button" onClick={() => setOpen("qr")} aria-label={t("friends.myQr")}><Icon name="qr_code_2" /></button>}
          <Link to="/settings" aria-label={t("nav.settings")}><Icon name="settings" /></Link>
        </nav>
        <Link to="/crew" className="me-crew" aria-label={t("play.crew")}><Icon name="checkroom" />{hero.chests > 0 && <i>{hero.chests}</i>}</Link>
      </ProfileStage>

      <div className="me-nums">
        <Link to="/store"><GemIcon size={44} /><b>{gemText(learner?.gems || 0, { unit: false })}</b><small>{t("friends.ach.gemsShort")}</small></Link>
        <Link to="/learn"><Art name="pad-done" /><b>{steps}</b><small>step</small></Link>
        <Link to="/friends?tab=league"><Art name="star" /><b>{data?.me?.xp || 0}</b><small>{rank ? t("friends.rankShort", { n: rank }) : "XP"}</small></Link>
      </div>

      <h2>{t("friends.achievements")}</h2>
      <Medals values={{ trail: data?.me?.trail || 0, steps, friends: friends.length, gems: learner?.gems || 0 }} />

      <h2>{t("friends.crewmates")}<Link to="/friends">{t("friends.seeAll")}{asks > 0 && <i>{asks}</i>}</Link></h2>
      <div className="rivals">
        <Link to="/friends/find"><span className="rival-face is-plus" aria-hidden="true">+</span><b>{t("play.next.add")}</b></Link>
        {friends.slice(0, 12).map((f) => <Link key={f.code} to={`/u/${f.code}`}><span className="rival-face"><PersonaAvatar avatar={f.avatar} name={f.name} size={62} /></span><b className="nick-font">{f.name}</b></Link>)}
      </div>

      <ProfileInfo profile={persona?.profile} onEdit={() => setOpen("info")} onSaved={onPersona} />
      <div className="me-links">
        <LinkButtons links={links} />
        <button type="button" onClick={() => setOpen("links")}><Icon name={linked ? "edit" : "add_link"} />{!linked && t("friends.links.add")}</button>
      </div>

      <div className="me-foot">
        <Link to="/feedback"><Icon name="star" />{t("history.write")}</Link>
        <a href={support} target={support.startsWith("mailto:") ? undefined : "_blank"} rel="noopener"><Icon name="support_agent" />{t("common.support")}</a>
      </div>

      {open === "face" && <PersonaGate editOnly current={persona} onDone={saved} />}
      {open === "info" && <ProfileGate editAll current={persona} onDone={saved} />}
      {open === "links" && <LinksEditor links={links} onSaved={onPersona} onClose={() => setOpen(null)} />}
      {open === "qr" && <QrSheet name={name} code={data.code} onClose={() => setOpen(null)} />}
    </section>
  );
}
