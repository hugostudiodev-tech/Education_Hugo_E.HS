import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import HugoLogo from "../components/HugoLogo";
import { STUDIO_SOCIAL_LINKS } from "../config/studioSocialLinks";
import { CATALOG } from "../../packages/courses/catalog";
import { VOYAGE } from "../galaxy/copy";
import { babble, chime, closeSound, fill, join, onNod, playTune, rest, setSound, soundOn, volume, wake } from "../galaxy/voices";
import { EduBrand, EduInstall } from "./EduBrand";
import { useEduText } from "./eduText";
import { EDU_LANGS } from "./eduCopy";
import { changeAppLanguage } from "../i18n/config";
import "../galaxy/galaxy.css";

/**
 * Trang giới thiệu Hugo Lab — một thước phim rồi một chuyến bay. Một canvas three.js nằm yên phía sau
 * (src/galaxy/scene.js, phim ở film.js); mỗi <section> là một chặng: cả nhóm → trong điện thoại → 3 hành tinh → cổng.
 * Phim chỉ tự chạy một lần mỗi phiên, bỏ qua được. Không có WebGL thì còn nền sao tĩnh, mọi nút vẫn dùng được.
 */
const SEEN = "lab.film";
const seen = () => { try { return sessionStorage.getItem(SEEN) === "1"; } catch { return true; } };
const COLOR = { aries: "#ffd9a0", taurus: "#ffc84f", geminus: "#a99bff", cancer: "#ff8a70", leo: "#ffb055", virgo: "#d0adff", libra: "#9bee6e", scorpius: "#ffdb63", sagittarius: "#efb27a", capricornus: "#ffa3c6", aquarius: "#7cc8ff", pisces: "#c2abff" };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Lời của nhân vật đang nói; chưa ai nói thì là câu có sẵn. */
const Said = ({ id, w, rest, className = "gx-said" }) => <p className={className} key={id || "rest"} aria-live="polite">{id ? <><b style={{ color: COLOR[id] }}>{w.who[id][0]}</b>{w.who[id][1]}</> : rest}</p>;

/** Một chặng: tên, một câu, và cảnh tự diễn khi tới nơi. Chặng đầu tự gõ một dòng code rồi chạy. */
function Stop({ index, w, arrived, show, onNext }) {
  const p = w.shows[index], [typed, setTyped] = useState(0), [ran, setRan] = useState(false), played = useRef(false);
  const run = () => { setTyped(p.code?.length || 0); setRan(true); show(index); };
  useEffect(() => {
    if (!arrived || played.current) return undefined;
    if (!p.code || calm()) { played.current = true; const id = setTimeout(run, 350); return () => clearTimeout(id); }
    let n = 0; const id = setInterval(() => { n += 1; setTyped(n); if (n >= p.code.length + 7) { clearInterval(id); if (!played.current) { played.current = true; run(); } } }, 62);
    return () => clearInterval(id);
  }, [arrived]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className={`gx-stop gx-show${index % 2 ? " is-right" : ""}`}>
      <div className="gx-panel">
        <h2>{p.name}</h2>
        <p>{p.line}</p>
        {p.code && (
          <div className="gx-code">
            <pre aria-label={p.code}><code>{p.code.slice(0, typed)}<i /></code></pre>
            <button type="button" className={typed >= p.code.length && !ran ? "is-ready" : ""} onClick={() => { played.current = true; run(); }}><span className="material-symbols-outlined" aria-hidden="true">play_arrow</span>{p.run}</button>
            <output className={ran ? "is-on" : ""}>{p.out}</output>
          </div>
        )}
        {p.done && <p className={`gx-lit${ran ? " is-on" : ""}`}><span className="material-symbols-outlined" aria-hidden="true">celebration</span>{p.done}</p>}
        {p.topics && <nav className="gx-topics">{p.topics.map((label, i) => <Link key={label} to={`/courses/${CATALOG[i].id}`}>{label}</Link>)}</nav>}
        <div className="gx-foot"><button type="button" className="gx-link" onClick={run}>{w.again}</button><button type="button" className="gx-up" onClick={onNext}><span className="material-symbols-outlined" aria-hidden="true">keyboard_arrow_up</span>{w.up}</button></div>
      </div>
    </section>
  );
}

// ── Chân trang kiểu Duolingo: cột tiêu đề + liên kết, chỉ những trang Hugo Studio đang có ──
const WWW = "https://www.hugowishpax.studio";
// [khoá tiêu đề, [[khoá chữ, đường dẫn]]] — chữ ở eduCopy (footer.*); "/…" là trang trong Edu.
const FOOTER = [
  [["learn", [["start", "/learn"], ["common.login", "/login"], ["store", "/store"]]]],
  [["about", [["member", `${WWW}/member`], ["web", `${WWW}/`], ["portfolio", "https://portfolio.hugowishpax.studio"]]]],
  [["help", [["faq", `${WWW}/#faq`], ["request", `${WWW}/support`]]]],
  [
    ["legal", [["common.terms", "/terms"], ["common.privacy", "/privacy"]]],
    ["social", STUDIO_SOCIAL_LINKS.map((s) => [s.labelKey === "socialGroupChat" ? "groupChat" : `=${s.fallbackLabel}`, s.href])],
  ],
];
// Khoá có dấu chấm là khoá đầy đủ; "=Tên" là tên riêng giữ nguyên (TikTok, Instagram…).
const footerLabel = (t, key) => (key.startsWith("=") ? key.slice(1) : t(key.includes(".") ? key : `footer.${key}`));

function EduFooter() {
  const { t, lang } = useEduText();
  return (
    <footer className="edu-footer">
      <div className="edu-footer-cols">
        {FOOTER.map((column, i) => (
          <div key={i}>
            {column.map(([title, links]) => (
              <section key={title}>
                <h3>{t(`footer.${title}`)}</h3>
                {links.map(([label, href]) => href.startsWith("/")
                  ? <Link key={label} to={href}>{footerLabel(t, label)}</Link>
                  : <a key={label} href={href} target="_blank" rel="noopener">{footerLabel(t, label)}</a>)}
              </section>
            ))}
          </div>
        ))}
      </div>
      {/* Như Duolingo: hàng ngôn ngữ hiển thị — mỗi ngôn ngữ một địa chỉ riêng (/, /en, /zh) để chia sẻ và Google đọc được. */}
      <div className="edu-footer-langs">
        <b>{t("footer.language")}</b>
        <nav>
          {EDU_LANGS.map(({ code, label, path }) => (
            <Link key={code} to={path} lang={code} aria-current={code === lang ? "true" : undefined} onClick={() => changeAppLanguage(code)}>{label}</Link>
          ))}
        </nav>
      </div>
      <div className="edu-footer-bottom">
        <b>HUGO LAB</b>
        <span>{t("footer.of")} <HugoLogo className="h-4 w-4" aria-hidden="true" /> Hugo Studio · {t("footer.nonprofit")} · © {new Date().getFullYear()}</span>
        <small className="edu-footer-note">{VOYAGE[lang].note}</small>
      </div>
    </footer>
  );
}

export default function EduLanding() {
  const { lang } = useEduText(), w = VOYAGE[lang], navigate = useNavigate();
  const canvas = useRef(null), root = useRef(null), scene = useRef(null), cue = useRef(null), timers = useRef([]), hold = useRef(false);
  // gate: chờ chạm giọt nước · fall: giọt rơi · film: phim chạy · done: trang bình thường
  const [stage, setStage] = useState(() => (seen() || calm() || window.scrollY > 40 ? "done" : "gate"));
  const [loud, setLoud] = useState(soundOn), [arrived, setArrived] = useState(0), [state, setState] = useState("loading"), [leaving, setLeaving] = useState(false), [line, setLine] = useState(null);

  hold.current = stage === "gate";

  const speak = (id, mood = 0) => { const secs = babble(id, mood); scene.current?.say(id, secs); };
  cue.current = (kind, extra) => {
    if (kind === "arrive") setArrived(extra); else if (kind === "splash") { chime("drip"); setStage("film"); cue.met = 0; } else if (kind === "boom") chime("boom", extra); else if (kind === "land") chime("thud");
    else if (kind === "name") { cue.met += 1; fill(Math.min(3, 1 + cue.met / 4)); setLine(extra); speak(extra, extra === "leo" ? 1 : 0); } else if (kind === "all") { setLine(null); ["geminus", "leo", "pisces"].forEach((id, i) => setTimeout(() => speak(id, 1), i * 90)); }
    else if (kind === "leo") { chime("fire"); speak("leo", 1); } else if (kind === "panic") { if (cue.last !== extra) { cue.last = extra; speak("leo", 1); } } else if (kind === "aquarius") { speak("aquarius", 1); timers.current.push(setTimeout(() => chime("pour"), 950)); } else if (kind === "hiss") chime("hiss"); else if (kind === "laugh") ["leo", "aquarius", "capricornus"].forEach((id, i) => setTimeout(() => speak(id, 1), i * 160));
  };
  const drop = () => { if (stage !== "gate" || state !== "ready") return; volume(0.9); fill(0); playTune(true); setStage("fall"); };
  const finish = () => { fill(2); setLine(null); setStage("done"); try { sessionStorage.setItem(SEEN, "1"); } catch { /* plays again next time */ } };
  const go = (step) => { const el = root.current.querySelectorAll(".gx-stop")[step]; window.scrollTo({ top: el.offsetTop + el.offsetHeight - window.innerHeight, behavior: calm() ? "auto" : "smooth" }); };
  const show = (i) => { chime(i ? "right" : "fire"); scene.current?.show(i); const who = ["leo", "capricornus", "pisces", "geminus"][i]; setTimeout(() => speak(who, 1), 240); };
  // Cú nhảy ánh sáng rồi mới sang màn đăng nhập; không có cảnh 3D thì sang thẳng.
  const enter = (event) => {
    event.preventDefault(); if (leaving) return;
    if (!scene.current) { navigate("/login"); return; }
    chime("warp"); setLeaving(true); scene.current.warp(() => navigate("/login"));
  };

  // Màn chờ giọt nước: không ai chạm thì tự rơi (không tiếng, vì trình duyệt chỉ cho phát tiếng sau khi chạm).
  useEffect(() => {
    if (state !== "ready") return undefined;
    if (stage === "gate") { const id = setTimeout(() => setStage("fall"), 5000); return () => clearTimeout(id); }
    if (stage === "fall") scene.current.play();
    return undefined;
  }, [stage, state]);
  const locked = stage !== "done" && state !== "flat";
  useEffect(() => { document.documentElement.style.overflow = locked ? "hidden" : ""; return () => { document.documentElement.style.overflow = ""; }; }, [locked]);

  useEffect(() => {
    let off = false, clean = () => {}; const waits = timers.current;
    import("../galaxy/scene").then(async ({ createGalaxy }) => {
      await new Promise((r) => setTimeout(r, 60));                   // cho màn chờ kịp vẽ trước khi máy bận dựng hình
      if (off) return;
      const g = createGalaxy(canvas.current, { still: calm(), onCue: (...a) => cue.current(...a), onEnd: () => cue.end() });
      scene.current = g; if (hold.current) g.hold(); if (import.meta.env.DEV) window.__galaxy = g;
      const stops = [...root.current.querySelectorAll(".gx-stop")], foot = root.current.querySelector("footer");
      // Mỗi chặng "đứng yên" khi khung của nó đã nằm trọn trong màn hình, rồi mới bay sang chặng sau.
      const scroll = () => {
        const y = window.scrollY, h = window.innerHeight, ends = stops.map((el) => el.offsetTop + el.offsetHeight - h); let v = 0;
        for (let i = 1; i < stops.length; i += 1) { const from = Math.max(ends[i - 1], 0), full = stops[i].offsetTop + Math.max(0, stops[i].offsetHeight - h) * 0.35; v += Math.min(1, Math.max(0, (y - from) / (full - from))); }
        // Chữ chỉ hiện khi đã tới nơi, để không bao giờ nằm đè lên cảnh đang bay.
        stops.forEach((el, i) => { const o = Math.max(0, Math.min(1, 1.35 - Math.abs(v - i) * 3.2)), box = el.firstElementChild; box.style.opacity = o; box.style.visibility = o < 0.05 ? "hidden" : ""; });
        if (!g.playing && !hold.current) fill(v > 1.5 && v < 4.5 ? 3 : 2); g.travel(v); root.current.classList.toggle("is-foot", foot.getBoundingClientRect().top < 90); g.sleep(document.hidden || foot.getBoundingClientRect().top < 0); rest(document.hidden);
      };
      let drag = null;
      // Trình duyệt chỉ cho phát tiếng sau cú chạm đầu tiên: từ đó nhạc chạy liên tục.
      const music = () => { if (!hold.current) { volume(0.9); playTune(); } }; onNod((id) => g.nod(id));
      const down = (e) => { music(); drag = { x: e.clientX, y: e.clientY, moved: false, free: !e.target.closest("a,button,.gx-panel,footer,header") }; };
      const move = (e) => { g.look(e.clientX, e.clientY); if (!drag?.free) return; const dx = e.clientX - (drag.last ?? drag.x); drag.last = e.clientX; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 9) drag.moved = true; if (!drag.moved) return; g.spin(dx); const string = Math.floor((e.clientX / window.innerWidth) * 12); if (string !== drag.string) { drag.string = string; chime("strum", string); g.glitter(e.clientX, e.clientY); } };
      const up = (e) => { music(); if (drag?.free && !drag.moved && !hold.current) { const id = g.playing ? null : g.tap(e.clientX, e.clientY); if (g.playing) g.glitter(e.clientX, e.clientY); if (id) { join(id); g.say(id, babble(id, Math.random() < 0.5 ? 0 : 1)); setLine(id); } else chime("star", Math.floor((e.clientX / window.innerWidth) * 8)); } drag = null; };
      const lost = () => { drag = null; }, resize = () => { g.size(); scroll(); };
      const on = [[window, "scroll", scroll], [window, "resize", resize], [document, "visibilitychange", scroll], [window, "pointerdown", down], [window, "pointermove", move], [window, "pointerup", up], [window, "pointercancel", lost]];
      on.forEach(([el, type, fn]) => el.addEventListener(type, fn, { passive: true })); scroll();
      clean = () => { on.forEach(([el, type, fn]) => el.removeEventListener(type, fn)); g.destroy(); scene.current = null; };
      setState("ready");
    }).catch((error) => { console.warn("Hugo Lab: no 3D sky here.", error?.message); if (!off) { setState("flat"); setStage("done"); } });
    return () => { off = true; clean(); waits.forEach(clearTimeout); closeSound(); volume(0.32); };
  }, []);
  cue.end = finish;

  return (
    <div ref={root} className={`gx${leaving ? " is-leaving" : ""}`} data-sky={state} data-stage={stage} lang={lang}>
      <canvas ref={canvas} className="gx-sky" aria-hidden="true" />
      <div className="gx-veil" aria-hidden="true" />
      <div className="gx-load" role="status" aria-label="Hugo Lab"><i /><i /><i /><i /><i /></div>

      {stage !== "done" && (
        <div className="gx-film">
          <button type="button" className="gx-drop" onClick={drop} aria-label={w.drop}><b>Hugo</b><HugoLogo aria-hidden="true" /><b>Studio</b></button>
          <p className="gx-hint">{w.drop}</p>
          <Said id={line} w={w} rest="" className="gx-line" />
          {state === "ready" && <button type="button" className="gx-skip" onClick={() => { scene.current.skip(); finish(); }}>{w.skip}</button>}
        </div>
      )}

      <header className="gx-top">
        <EduBrand to="/" />
        <button type="button" className="gx-round" aria-pressed={loud} aria-label={loud ? w.soundOff : w.soundOn} onClick={() => { wake(); playTune(); setSound(!loud); setLoud(!loud); if (!loud) babble("geminus"); }}>
          <span className="material-symbols-outlined" aria-hidden="true">{loud ? "volume_up" : "volume_off"}</span>
        </button>
        <Link className="gx-btn gx-btn--quiet" to="/login">{w.login}</Link>
      </header>

      <main inert={locked ? "" : undefined}>
        <section className="gx-stop gx-open">
          <div className="gx-text">
            <h1>{w.hero.map((text) => <span key={text}>{text}</span>)}</h1>
            <Said id={line} w={w} rest={w.heroBody} />
            <div className="gx-row">
              <a className="gx-btn" href="/login" onClick={enter}>{w.join}</a>
              <button type="button" className="gx-btn gx-btn--quiet" onClick={() => go(1)}>{w.roam}</button>
            </div>
            {state === "ready" && <button type="button" className="gx-link" onClick={() => { fill(0); playTune(true); setStage("fall"); }}>{w.film}</button>}
          </div>
        </section>

        {w.shows.map((_, i) => <Stop key={i} index={i} w={w} arrived={arrived === i + 1} show={show} onNext={() => go(i + 2)} />)}

        <section className="gx-stop gx-gate">
          <div className="gx-text">
            <h2>{w.endTitle.map((text) => <span key={text}>{text}</span>)}</h2>
            <ul className="gx-perks">{w.perks.map(([icon, text]) => <li key={icon}><span className="material-symbols-outlined" aria-hidden="true">{icon}</span>{text}</li>)}</ul>
            <a className="gx-btn" href="/login" onClick={enter}>{w.enter}</a>
            <div className="gx-row"><Link className="gx-btn gx-btn--quiet" to="/learn">{w.peek}</Link><EduInstall className="gx-btn gx-btn--quiet" /></div>
            <Said id={line} w={w} rest={w.one} />
          </div>
        </section>
      </main>

      <EduFooter />
    </div>
  );
}
