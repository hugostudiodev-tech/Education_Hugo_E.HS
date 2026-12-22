import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { API_BASE } from "../config/apiBase";
import { notify } from "../lib/notify";
import { readCache, writeCache } from "../lib/offlineCache";
import { playEduSound } from "./eduSound";
import { GemIcon } from "./gems";
import { localizeStepTitle, useEduText } from "./eduText";
import { PersonaAvatar } from "./EduPersona";
import QuizQuestion from "../components/member/hugoCoder/QuizQuestion";
import "../styles/hugoCoderLearning.css";
import EduSpotlight from "./EduSpotlight";
import EduVersus from "./EduVersus";
import CodeBlast from "./CodeBlast";
import ArcadeRun from "./CodeArena";
import { Art, ChestArt, HeroLive, Island } from "./hero";
import { HeartBar, NoHearts, loadPlay, noHearts, setPlay, startGame } from "./playStore";
import { useHero } from "./heroStore";
import { unlockedAt } from "../../packages/shared/heroes.js";


async function api(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: body ? "POST" : "GET",
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || res.statusText), { code: data.code });
  return data;
}

/**
 * Luyện tập: nhiệm vụ hôm nay, nên ôn hôm nay, sổ câu sai, thách đấu bạn bè.
 * Máy chủ tính hết (server/services/practice.js); trang này chỉ vẽ và gửi câu trả lời.
 */
export default function EduPractice({ learner, onLearnerUpdate }) {
  const { t, lang } = useEduText();
  const navigate = useNavigate();
  const [data, setData] = useState(() => readCache("practice"));
  const [failed, setFailed] = useState(false);
  const [social, setSocial] = useState(() => readCache("social"));
  const all = Array.isArray(social?.friends) ? social.friends : [], friends = all.filter((f) => !f.me), me = all.find((f) => f.me) || null;
  const [versus, setVersus] = useState(null);
  const [run, setRun] = useState(null);
  const [game, setGame] = useState(null);
  const [busy, setBusy] = useState(false);
  const stepTitle = (item) => localizeStepTitle(item.title, item.index, lang, item.course);

  const load = useCallback(() => api("/practice").then((next) => { setData(next); writeCache("practice", next); setFailed(false); }).catch(() => setFailed(!readCache("practice"))), []);
  useEffect(() => { load(); loadPlay(); }, [load]);
  useEffect(() => {
    api("/social").then((s) => { setSocial(s); writeCache("social", s); }).catch(() => {});
  }, []);

  const act = async (fn) => {
    setBusy(true);
    try { await fn(); } catch (error) { if (error.code === "NO_HEART") { loadPlay(); noHearts(); } else notify.error(error.message || t("practice.failed")); } finally { setBusy(false); }
  };
  const onGems = (gems) => onLearnerUpdate?.({ gems });
  // Trừ tim trong cú chạm chứ không trong effect: StrictMode chạy effect hai lần sẽ trừ hai tim.
  const startRun = (id) => act(async () => { const d = await startGame(id, lang); if (d) setGame({ id, rounds: d.rounds, n: Date.now() }); });

  const claim = () => act(async () => {
    const r = await api("/practice/quests/claim", {});
    onLearnerUpdate?.({ gems: r.balance });
    playEduSound("coin");
    notify.success(t("practice.claimedToast", { gems: r.gems }));
    await load();
  });

  const startMistakes = () => act(async () => {
    const { items } = await api(`/practice/mistakes?lang=${lang}`);
    if (!items.length) return;
    setRun({
      title: t("practice.mistakesTitle"),
      items: items.map((item) => ({ ...item, label: stepTitle(item) })),
      submit: async (answers) => {
        const r = await api("/practice/mistakes", { answers: items.map((item, k) => ({ stepId: item.stepId, i: item.i, answer: answers[k] })) });
        return { ...r, summary: t("practice.mistakesDone", { correct: r.correct, total: r.total, left: r.left }) };
      },
    });
  });

  // Thách đấu một chạm: vào thẳng màn VS rồi làm bài, không qua bước "gửi lời thách" riêng.
  const versusFor = async (id, opponent) => {
    const quiz = await api(`/practice/challenges/${id}/quiz?v=2&lang=${lang}`);
    setPlay(quiz.play);
    setVersus({
      opponent,
      title: stepTitle(quiz),
      questions: quiz.questions,
      rounds: quiz.rounds,
      marks: quiz.marks,
      play: async (k, answer) => {
        const r = await api(`/practice/challenges/${id}/round`, { k, answer, lang });
        if (Number.isFinite(r.balance)) onLearnerUpdate?.({ gems: r.balance });
        if (r.mine === undefined) return r;
        const line = r.won === null ? t("practice.resultWait", { score: r.mine }) : t(r.won > 0 ? "practice.resultWon" : r.won < 0 ? "practice.resultLost" : "practice.resultTie", { mine: r.mine, theirs: r.theirs });
        return { ...r, summary: `${line} ${t("play.time", { n: Math.round(r.ms / 1000) })}${r.theirMs ? ` – ${t("play.time", { n: Math.round(r.theirMs / 1000) })}` : ""}${r.reward ? `. ${t("practice.gemsLine", { gems: r.reward })}` : ""}` };
      },
      submit: async (answers) => {
        try {
          const r = await api(`/practice/challenges/${id}`, { answers });
          if (Number.isFinite(r.balance)) onLearnerUpdate?.({ gems: r.balance });
          const vars = { mine: r.mine, theirs: r.theirs, name: opponent.name };
          const line = r.theirs === null ? t("practice.resultWait", { score: r.mine })
            : t(r.mine > r.theirs ? "practice.resultWon" : r.mine < r.theirs ? "practice.resultLost" : "practice.resultTie", vars);
          return { ...r, summary: r.reward ? `${line} ${t("practice.gemsLine", { gems: r.reward })}` : line };
        } catch (error) { notify.error(error.message || t("practice.failed")); throw error; }
      },
    });
  };
  const fight = (friend) => { playEduSound("pop", { unlock: true }); return act(async () => {
    const { id } = await api("/practice/challenges", { code: friend.code });
    await versusFor(id, { name: friend.name, avatar: friend.avatar });
  }); };
  const play = (c) => { playEduSound("pop", { unlock: true }); return act(() => versusFor(c.id, c.opponent)); };
  // Nút lớn "Đấu ngay": ưu tiên lời thách đang chờ, không có thì tự chọn một bạn có step chung.
  const quickFight = () => {
    playEduSound("pop", { unlock: true });
    const waiting = data?.challenges.find((c) => c.mine === null);
    if (waiting) return play(waiting);
    if (!friends.length) return navigate("/friends");
    return fight(friends[Math.floor(Math.random() * friends.length)]);
  };

  // Màn chơi phủ cả trang: đặt ở gốc app, vì khung nội dung có chuyển động nên `fixed` bên trong chỉ phủ được khung.
  const full = (view) => createPortal(view, document.querySelector(".edu") || document.body);
  if (versus) {
    return full(<EduVersus {...versus} me={{ name: me?.name || learner?.nickname || t("friends.social.you"), avatar: me?.avatar }} onClose={() => { setVersus(null); load(); }} />);
  }
  if (game) return <>{full(game.id === "blast" ? <CodeBlast onGems={onGems} onClose={() => setGame(null)} /> : <ArcadeRun key={game.n} game={game.id} rounds={game.rounds} onGems={onGems} onAgain={() => startRun(game.id)} onClose={() => setGame(null)} />)}<NoHearts onGems={onGems} /></>;
  if (run) return <QuizRun {...run} onClose={() => { setRun(null); load(); }} />;
  if (failed) return <section className="edu-page"><p>{t("practice.failed")}</p></section>;
  if (!data) return <section className="edu-page"><p className="practice-muted">…</p></section>;

  const { quests, reviews, mistakes, challenges } = data;
  const pending = challenges.filter((c) => c.mine === null).length;
  const undone = quests.list.filter((q) => q.done < q.goal);
  // Tự chọn việc đáng làm lúc này: quà đang chờ → lời thách → câu từng sai → step sắp quên → nhiệm vụ còn dở. Xong việc nào, việc đó biến mất.
  const waiting = challenges.find((c) => c.mine === null), old = [...reviews].sort((x, y) => (x.best ?? 101) - (y.best ?? 101))[0], quest = undone[0];
  const questGo = { lessons: () => navigate("/learn"), quiz: () => navigate("/learn"), review: quickFight };
  const [main, ...more] = [
    quests.complete && !quests.claimed && { id: "claim", art: "chest-shut", name: t("play.next.gift"), cta: t("practice.claim", { gems: quests.gems }), go: claim },
    waiting && { id: "duel", art: "duel", name: t("practice.from", { name: waiting.opponent.name }), cta: t("practice.arenaCta"), go: () => play(waiting) },
    mistakes > 0 && { id: "bugs", art: "bug-1", name: t("play.next.bugs", { n: Math.min(10, mistakes) }), note: t("play.next.bugsWhy"), cta: t("play.next.catch"), go: startMistakes },
    old && { id: "old", art: "planet-1", name: stepTitle(old), note: old.best === null ? t("play.next.untested") : t("play.next.fading", { p: old.best }), cta: t("play.next.fly"), go: () => navigate(`/learn/${old.stepId}`, { state: { part: old.part } }) },
    quest && !quests.claimed && { id: "quest", art: "chest-shut", name: t(`practice.quest.${quest.id}`), note: t("practice.questsLeft", { n: undone.length, gems: quests.gems }), cta: t("play.next.fly"), go: questGo[quest.id] || quickFight },
  ].filter(Boolean);
  const rest = more.slice(0, 3);
  return (
    <section className="edu-page practice world">
      <h1 className="sr-only">{t("practice.title")}</h1>
      <NoHearts onGems={onGems} />
      <World pending={pending} busy={busy} onDuel={quickFight} onPlay={(id) => { playEduSound("pop", { unlock: true }); if (id === "blast") setGame({ id }); else startRun(id); }}>
        {main && (
          <button key={main.id} type="button" className={`next-main is-${main.id}`} disabled={busy} onClick={main.go}>
            <Art name={main.art} /><span className="next-say"><small>{t("play.next.now")}</small><b>{main.name}</b>{main.note && <i>{main.note}</i>}</span><span className="edu-btn">{main.cta}</span>
          </button>
        )}
      </World>

      {rest.length > 0 && <div className="next-rest">{rest.map((x) => <button key={x.id} type="button" disabled={busy} onClick={x.go}><Art name={x.art} /><b>{x.name}</b></button>)}</div>}

      <div className="rivals">
        {friends.map((f) => {
          const last = challenges.find((c) => c.opponent.code === f.code), live = last?.mine === null;
          const state = !last ? null : live ? "!" : last.theirs === null ? "…" : `${last.mine}–${last.theirs}`;
          return (
            <button key={f.code} type="button" className={live ? "is-live" : ""} disabled={busy} onClick={() => (live ? play(last) : fight(f))} aria-label={`${t("practice.challengeSend")} ${f.name}`}>
              <span className="rival-face"><PersonaAvatar avatar={f.avatar} name={f.name} size={62} />{state && <i className={last.won > 0 ? "is-win" : last.won < 0 ? "is-lose" : ""}>{state}</i>}</span>
              <b className="nick-font">{f.name}</b>
            </button>
          );
        })}
        <Link to="/friends"><span className="rival-face is-plus" aria-hidden="true">+</span><b>{t("play.next.add")}</b></Link>
        <Link to="/friends?tab=league"><span className="rival-face is-plus"><Art name="star" /></span><b>{t("practice.leagueTile")}</b></Link>
      </div>

      {/* Điện thoại không có cột phải: gợi ý tính năng hiện ở đây. Máy tính đã có trong Rail. */}
      <div className="edu-spot-mobile"><EduSpotlight learner={learner} /></div>
    </section>
  );
}

const GAMES = ["pilot", "bug", "flash", "guess", "gap", "twins"];

/** Một trò chơi = một hòn đảo bay. */
const Orb = ({ id, name, i, big, children, ...rest }) => <button type="button" className={`orb${big ? " is-big" : ""}`} style={{ "--i": i }} {...rest}><Art name={id} /><b>{name}</b>{children}</button>;

/** Luyện tập là một góc trời: nhân vật đứng giữa trên đảo bay, mỗi trò chơi là một hòn đảo trôi quanh. */
function World({ pending, busy, onDuel, onPlay, children }) {
  const { t } = useEduText();
  const hero = useHero();
  return (
    <div className="world-sky">
      <Orb id="duel" name={t("practice.arenaTitle")} i={0} big disabled={busy} onClick={onDuel}>{pending > 0 && <i className="orb-badge">{pending}</i>}</Orb>
      <Link to="/crew" className="world-hero" aria-label={t("play.crew")}>
        <HeroLive id={hero.active} item={hero.wear[hero.active]} /><Island />
        {hero.chests > 0 ? <span className="crew-gift"><ChestArt /><i>{hero.chests}</i></span> : <small>{unlockedAt(hero.steps).length}/12</small>}
      </Link>
      <HeartBar />
      {children}
      <Orb id="blast" name={t("play.game.blast")} i={1} big onClick={() => onPlay("blast")} />
      {GAMES.map((id, i) => <Orb key={id} id={id} disabled={busy} name={t(`play.game.${id}`)} i={i + 2} onClick={() => onPlay(id)} />)}
    </div>
  );
}

/** Làm một lượt câu hỏi (sổ câu sai hoặc thách đấu): trả lời hết rồi nộp, máy chủ chấm và trả lời giải. */
function QuizRun({ title, items, submit, onClose }) {
  const { t } = useEduText();
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      const r = await submit(items.map((_, k) => answers[k]));
      setResult(r);
      playEduSound(r.review?.every((x) => x.correct) ? "success" : "pop");
    } catch (error) {
      notify.error(error.message || t("practice.failed"));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="edu-page practice">
      <h1 className="edu-page-title">{title}</h1>
      {items.map((item, k) => (
        <div key={k} className="edu-card">
          {item.label && <small className="practice-muted">{item.label}</small>}
          <QuizQuestion question={item.question} value={answers[k]} onChange={(v) => !result && setAnswers((a) => ({ ...a, [k]: v }))} reviewed={false} />
          {result?.review?.[k] && (
            <p className={result.review[k].correct ? "practice-win" : "practice-lose"}>
              {result.review[k].correct ? t("player.right") : t("player.answer", { a: result.review[k].answer })}
              {result.review[k].why ? ` — ${result.review[k].why}` : ""}
            </p>
          )}
        </div>
      ))}
      {result ? (
        <div className="edu-card">
          <b>{result.summary}</b>
          <button type="button" className="edu-btn" onClick={onClose}>{t("practice.close")}</button>
        </div>
      ) : (
        <div className="practice-actions">
          <button type="button" className="edu-btn edu-btn--ghost" onClick={onClose}>{t("practice.close")}</button>
          <button type="button" className="edu-btn" disabled={busy || Object.keys(answers).length < items.length} onClick={send}>{t("practice.submit")}</button>
        </div>
      )}
    </section>
  );
}
