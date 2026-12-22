import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../config/apiBase";
import { isStandalone } from "../config/platform";
import { AD_GEMS, AD_SECONDS, HEART_MS, MAX_HEARTS, heartsNow } from "../../packages/shared/gamePlay.js";
import { notify } from "../lib/notify";
import { playEduSound } from "./eduSound";
import { GemIcon } from "./gems";
import { AD_FILMS, cueAt } from "./adFilms";
import { Art } from "./hero";
import { useEduText } from "./eduText";
import "./game.css";

/* Tim + đồ nghề chơi game. Máy chủ giữ số; ở đây chỉ hiện và đếm ngược. `jar` = lọ tim đang mở: "open" (tự bấm xem), "empty" (vừa hết tim giữa chừng), hoặc "gem" (đang xem phim nhận Ngọc). */
let state = { hearts: MAX_HEARTS, at: 0, tools: {}, shop: [], ads: 0, gemAd: false, ready: false, jar: null };
const listeners = new Set();
const set = (next) => { state = { ...state, ...next }; listeners.forEach((fn) => fn()); };
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const setPlay = (p) => p && set({ hearts: p.hearts, at: Date.now() - (p.wait ? HEART_MS - p.wait : 0), tools: p.tools || state.tools, shop: p.shop || state.shop, ads: p.ads ?? state.ads, gemAd: p.gemAd ?? state.gemAd, ready: true });
export const usePlay = () => useSyncExternalStore(subscribe, () => state, () => state);
export const noHearts = () => set({ jar: "empty" });
export const openJar = () => { set({ jar: "open" }); loadPlay(); };

async function call(path, body) {
  const res = await fetch(`${API_BASE}${path}`, { method: body ? "POST" : "GET", credentials: "include", headers: body ? { "Content-Type": "application/json" } : undefined, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => (res.ok ? Promise.reject(new Error("empty")) : {})); // gói rỗng là lỗi mạng, không phải dữ liệu
  if (!res.ok) throw Object.assign(new Error(data.error || res.statusText), { code: data.code });
  return data;
}
export const loadPlay = () => call("/practice/play").then(setPlay).catch(() => {});

/** Vào một lượt: trừ 1 tim ở máy chủ rồi trả đề. Hết tim thì mở bảng chờ và trả null. */
export async function startGame(game, lang) {
  try { const d = await call("/practice/play", { game, lang }); setPlay(d.play); return d; } catch (error) {
    if (error.code === "NO_HEART") { loadPlay(); noHearts(); } else notify.error(error.message);
    return null;
  }
}
/** Báo thắng ván vừa chơi; máy chủ quyết định thưởng mấy Ngọc. */
export async function winGame(game, stars) { const d = await call("/practice/play/win", { game, stars }); setPlay(d); return d; }
/** Mua ở cửa hàng; `onGems(số dư)` để cập nhật ví. */
export async function buyItem(id, onGems) {
  const d = await call(`/store/${id}/buy`, {});
  setPlay(d.perks.play); onGems?.(d.balance); playEduSound("coin");
  return d;
}

const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
/** Năm trái tim; trái đang hồi đầy dần kèm đồng hồ. */
export function HeartBar() {
  const { t } = useEduText();
  const raw = usePlay();
  const [, tick] = useState(0);
  const { hearts, wait } = heartsNow(raw, Date.now());
  useEffect(() => { if (!wait) return undefined; const timer = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(timer); }, [wait === 0]); // eslint-disable-line react-hooks/exhaustive-deps -- chỉ chạy khi còn đang hồi
  if (!raw.ready) return <div className="hearts" />;
  return (
    <div className="hearts" role="img" aria-label={t("play.hearts.have", { n: hearts, max: MAX_HEARTS })}>
      {Array.from({ length: MAX_HEARTS }, (_, i) => <span key={i}><Art name="heart-off" />{i <= hearts && i < MAX_HEARTS && <Art name="heart" style={i === hearts ? { clipPath: `inset(${(wait / HEART_MS) * 100}% 0 0)` } : undefined} />}</span>)}
      {wait > 0 && <b>{clock(wait)}</b>}
    </div>
  );
}

const SLOTS = [[8, 62], [50, 62], [7, 34], [51, 34], [29, 8]]; // % trong lòng lọ
/** Lọ thuỷ tinh: tim rơi vào từng trái; trái đang hồi dâng đầy dần. */
export function Jar({ hearts, wait = 0 }) {
  return (
    <span className="jar" aria-hidden="true">
      <span className="jar-in">{SLOTS.map(([x, y], i) => i <= hearts && i < MAX_HEARTS && <Art key={i} name="heart" className={i === hearts ? "is-next" : ""} style={{ left: `${x}%`, top: `${y}%`, "--i": i, "--r": `${[14, -16, 24, -20, 4][i]}deg`, ...(i === hearts ? { clipPath: `inset(${(wait / HEART_MS) * 100}% 0 0)` } : {}) }} />)}</span>
      <Art name="jar" />
    </span>
  );
}

/** Trong bảng Ngọc: mỗi ngày một lượt xem phim nhận Ngọc. Phim chiếu ở HeartJar (gắn sẵn trong app). */
export function GemAdButton({ onOpen }) {
  const { t } = useEduText();
  const { gemAd, ready } = usePlay();
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    try { setPlay(await call("/practice/ad", { gem: true })); playEduSound("pop"); set({ jar: "gem" }); onOpen?.(); } catch (error) { notify.error(error.message); loadPlay(); setBusy(false); }
  };
  if (!ready) return null;
  return <button type="button" className="edu-btn ad-go" disabled={busy || !gemAd} onClick={start}>{gemAd ? <><span aria-hidden="true">▶</span>{t("play.ad.watchGem", { n: AD_GEMS })}</> : t("play.ad.none")}</button>;
}

/** Ô trên thanh đầu app: lọ tim nhỏ và số tim đang có. */
export function HeartChip() {
  const { t } = useEduText();
  const raw = usePlay();
  const [, tick] = useState(0);
  const { hearts, wait } = heartsNow(raw, Date.now());
  useEffect(() => { if (!raw.ready) loadPlay(); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- tải một lần khi vào app
  useEffect(() => { if (!wait) return undefined; const timer = setTimeout(() => tick((n) => n + 1), wait + 50); return () => clearTimeout(timer); }, [wait, hearts]);
  return <button type="button" className="edu-chip heart-chip" onClick={openJar} aria-label={t("play.hearts.have", { n: hearts, max: MAX_HEARTS })}><Jar hearts={hearts} /><b>{raw.ready ? hearts : ""}</b></button>;
}

/** Lọ tim mở to: chờ hồi, xem quảng cáo của Hugo Studio, đổi Ngọc, hoặc ghé bản đồ (bài không tốn tim). */
export function HeartJar({ onGems }) {
  const { t } = useEduText();
  const navigate = useNavigate();
  const raw = usePlay();
  const { jar, shop, ads } = raw;
  const { hearts, wait } = heartsNow(raw, Date.now());
  const [busy, setBusy] = useState(false);
  const [ad, setAd] = useState(false);
  if (!jar) return null;
  const close = () => set({ jar: null });
  const run = async (fn) => { setBusy(true); try { await fn(); } catch (error) { notify.error(error.message); loadPlay(); } finally { setBusy(false); } };
  const full = hearts >= MAX_HEARTS, packs = shop.filter((p) => p.kind === "hearts");
  return createPortal(jar === "gem" ? <AdSpot gem onGems={onGems} onClose={close} /> : ad ? <AdSpot onClose={() => setAd(false)} /> : (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={t("play.hearts.title")} onClick={close}>
      <div className="sheet-in jar-sheet" onClick={(e) => e.stopPropagation()}>
        <h2>{t(full ? "play.hearts.full" : hearts ? "play.hearts.title" : "play.hearts.out")}</h2>
        <Jar hearts={hearts} wait={wait} />
        <p>{t("play.hearts.rule")}</p>
        {!full && <>
          <button type="button" className="edu-btn ad-go" disabled={busy || !ads} onClick={() => run(async () => { setPlay(await call("/practice/ad", {})); playEduSound("pop"); setAd(true); })}>
            {ads ? <><span aria-hidden="true">▶</span>{t("play.ad.watch")}</> : t("play.ad.none")}
          </button>
          <div className="sheet-packs">{packs.map((p) => <button key={p.id} type="button" disabled={busy} onClick={() => run(async () => { await buyItem(p.id, onGems); if (jar === "empty") close(); })}><span><Art name="heart" />×{p.value}</span><b><GemIcon size={24} />{p.price}</b></button>)}</div>
        </>}
        {jar === "empty" && !full && <button type="button" className="edu-btn" onClick={() => { close(); navigate("/learn"); }}>{t("play.hearts.map")}</button>}
        <button type="button" className="talk-link" onClick={close}>{t("play.close")}</button>
      </div>
    </div>), document.querySelector(".edu") || document.body);
}

/** Rời app cài trên máy, mở trang bằng trình duyệt chính của thiết bị (iPhone: Safari, Android: trình duyệt mặc định). */
function openOutside(url) {
  const app = isStandalone(), ios = Number(/(?:iPhone|iPad).*? OS (\d+)_/.exec(navigator.userAgent)?.[1] || 0);
  if (app && ios >= 17) window.location.href = `x-safari-${url}`;
  else if (app && /Android/.test(navigator.userAgent)) window.location.href = `intent://${url.slice(8)}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${encodeURIComponent(url)};end`;
  else window.open(url, "_blank", "noopener");
  // Trình duyệt đã hiện lên thì đóng app; máy nào không cho trang tự đóng thì app chỉ nằm nền.
  if (app) setTimeout(() => { if (document.hidden) window.close(); }, 1500);
}

/**
 * Quảng cáo của chính Hugo Studio (phim 15 giây: Kairo, làm website), chỉ mở khi người dùng tự bấm. Luôn ghi rõ "Quảng cáo" và luôn đóng được ngay.
 * Đồng hồ chạy theo phim thật: dừng phim là dừng đếm, không tua được. Thoát giữa chừng thì máy chủ huỷ lượt đó, không nhận quà.
 */
function AdSpot({ gem, onGems, onClose }) {
  const { t, lang } = useEduText();
  const [{ name, url, cues }] = useState(() => AD_FILMS[Math.floor(Math.random() * AD_FILMS.length)]);
  const [cue, setCue] = useState("");
  const film = useRef(null), seen = useRef(0), done = useRef(false);
  const [left, setLeft] = useState(AD_SECONDS);
  const [step, setStep] = useState("play");
  const quit = () => { if (!done.current) fetch(`${API_BASE}/practice/ad`, { method: "POST", credentials: "include", keepalive: true, headers: { "Content-Type": "application/json" }, body: '{"stop":true}' }).catch(() => {}); };
  const close = () => { quit(); onClose(); };
  const play = () => { const v = film.current; if (v && !document.hidden && !v.ended) v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); };
  useEffect(() => {
    let music = null, gone = false;
    import("../galaxy/voices.js").then((m) => { if (gone) return; music = m; m.volume(0); if (!m.soundOn() && film.current) film.current.muted = true; }).catch(() => {});
    const turn = () => (document.hidden ? film.current?.pause() : play());
    play();
    document.addEventListener("visibilitychange", turn);
    window.addEventListener("pagehide", quit);
    return () => { gone = true; document.removeEventListener("visibilitychange", turn); window.removeEventListener("pagehide", quit); music?.volume(0.32); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- một lượt xem một lần
  const watch = (event) => {
    const v = event.currentTarget;
    if (v.currentTime > seen.current + 1.5) { v.currentTime = seen.current; return; }
    seen.current = Math.max(seen.current, v.currentTime);
    setCue(cueAt(cues, v.currentTime + 0.2, lang)); // trình duyệt chỉ báo giờ 4 lần mỗi giây nên đón trước một nhịp
    setLeft(Math.max(1, Math.ceil(AD_SECONDS - seen.current)));
  };
  const take = async () => {
    setStep("busy"); done.current = true;
    try { const got = await call("/practice/ad", { done: true }); setPlay(got); if (gem) onGems?.(got.balance); playEduSound("success"); setStep("got"); setTimeout(onClose, 2200); } catch (error) { notify.error(error.message); onClose(); }
  };
  return (
    <div className="ad" role="dialog" aria-modal="true" aria-label={t("play.ad.label")}>
      <video ref={film} className={left ? undefined : "is-end"} src={`/edu/ad/${name}.mp4`} poster={`/edu/ad/${name}.jpg`} playsInline preload="auto" onClick={play} onTimeUpdate={watch} onRateChange={(event) => { if (event.currentTarget.playbackRate !== 1) event.currentTarget.playbackRate = 1; }}
        onEnded={(event) => { if (seen.current > AD_SECONDS - 1.5) setLeft(0); else { event.currentTarget.currentTime = seen.current; play(); } }} onError={() => { notify.error(t("play.ad.broken")); close(); }} />
      <header><b>{t("play.ad.label")}</b>{left > 0 && <b className="ad-left" aria-label={t("play.ad.wait", { n: left })}>{left}</b>}<button type="button" onClick={close} aria-label={t("play.close")}>×</button></header>
      {cue && left > 0 && <p className="ad-cue"><span lang={lang}>{cue}</span></p>}
      {step === "got" && <div className="ad-stage">{gem ? <GemIcon size={170} /> : <Jar hearts={state.hearts} wait={HEART_MS} />}<h2>{gem ? t("play.ad.gotGem", { n: AD_GEMS }) : t("play.ad.got")}</h2></div>}
      {/* Xem xong mới hiện: bấm trải nghiệm thì nhận tim luôn rồi mới rời app, không mất phần nào. */}
      {left === 0 && step !== "got" && <footer>
        <button type="button" className="ad-try" disabled={step === "busy"} onClick={() => { take(); openOutside(url); }}>{t(`play.ad.${name}`)}<span aria-hidden="true">↗</span></button>
        <button type="button" className="edu-btn is-soft" disabled={step === "busy"} onClick={take}>{t(gem ? "play.ad.takeGem" : "play.ad.take")}</button>
      </footer>}
    </div>
  );
}

/** Chơi lại: ghi rõ tốn 1 tim. */
export function AgainButton({ onAgain }) {
  const { t } = useEduText();
  const [busy, setBusy] = useState(false);
  return <button type="button" className="edu-btn again" disabled={busy} onClick={async () => { setBusy(true); await onAgain(); setBusy(false); }}>{t("play.again")}<span><Art name="heart" />1</span></button>;
}

/** Nút đồ nghề trong game: có thì dùng; hết thì chạm lần một hiện giá, chạm lần hai mua. */
export function ToolButton({ tool, onUse, onGems, disabled, wide }) {
  const { t } = useEduText();
  const { tools, shop } = usePlay();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const have = tools[tool] || 0, pack = shop.find((p) => p.kind === `tool_${tool}`);
  useEffect(() => { if (!ask) return undefined; const timer = setTimeout(() => setAsk(false), 4000); return () => clearTimeout(timer); }, [ask]);
  const tap = async () => {
    if (!have && !ask) { if (pack) { setAsk(true); playEduSound("pop"); } return; }
    setBusy(true);
    try {
      if (have) { setPlay(await call("/practice/tool", { tool })); playEduSound("coin"); onUse(); } else { await buyItem(pack.id, onGems); setAsk(false); }
    } catch (error) { notify.error(error.message); } finally { setBusy(false); }
  };
  return (
    <button type="button" className={`tool is-${tool}${wide ? " is-wide" : ""}${ask ? " is-ask" : ""}`} disabled={disabled || busy || (!have && !pack)} onClick={tap} aria-label={`${t(`play.tool.${tool}`)}: ${have}`}>
      <Art name={`t-${tool}`} />
      {wide && <span>{t(`play.tool.${tool}`)}</span>}
      {ask && !have ? <i className="is-price"><GemIcon size={18} />{pack.price}</i> : <i>{have || "+"}</i>}
    </button>
  );
}
