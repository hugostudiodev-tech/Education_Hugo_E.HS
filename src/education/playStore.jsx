import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../config/apiBase";
import { AD_SECONDS, HEART_MS, MAX_HEARTS, heartsNow } from "../../packages/shared/gamePlay.js";
import { notify } from "../lib/notify";
import { playEduSound } from "./eduSound";
import { GemIcon } from "./gems";
import { Art } from "./hero";
import HugoDrop from "../components/system/HugoDrop";
import { useEduText } from "./eduText";
import "./game.css";

/* Tim + đồ nghề chơi game. Máy chủ giữ số; ở đây chỉ hiện và đếm ngược. `jar` = lọ tim đang mở: "open" (tự bấm xem) hoặc "empty" (vừa hết tim giữa chừng). */
let state = { hearts: MAX_HEARTS, at: 0, tools: {}, shop: [], ads: 0, ready: false, jar: null };
const listeners = new Set();
const set = (next) => { state = { ...state, ...next }; listeners.forEach((fn) => fn()); };
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const setPlay = (p) => p && set({ hearts: p.hearts, at: Date.now() - (p.wait ? HEART_MS - p.wait : 0), tools: p.tools || state.tools, shop: p.shop || state.shop, ads: p.ads ?? state.ads, ready: true });
export const usePlay = () => useSyncExternalStore(subscribe, () => state, () => state);
export const noHearts = () => set({ jar: "empty" });
export const openJar = () => { set({ jar: "open" }); loadPlay(); };

async function call(path, body) {
  const res = await fetch(`${API_BASE}${path}`, { method: body ? "POST" : "GET", credentials: "include", headers: body ? { "Content-Type": "application/json" } : undefined, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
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
  return createPortal(ad ? <AdSpot onClose={() => setAd(false)} /> : (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={t("play.hearts.title")} onClick={close}>
      <div className="sheet-in jar-sheet" onClick={(e) => e.stopPropagation()}>
        <h2>{t(full ? "play.hearts.full" : hearts ? "play.hearts.title" : "play.hearts.out")}</h2>
        <Jar hearts={hearts} wait={wait} />
        <p>{t("play.hearts.rule")}</p>
        {!full && <>
          <button type="button" className="ad-go" disabled={busy || !ads} onClick={() => run(async () => { setPlay(await call("/practice/ad", {})); playEduSound("pop"); setAd(true); })}>
            <Art name="tv" /><span><b>{t("play.ad.watch")}</b><small>{ads ? t("play.ad.left", { n: ads }) : t("play.ad.none")}</small></span><Art name="hearts" />
          </button>
          <div className="sheet-packs">{packs.map((p) => <button key={p.id} type="button" disabled={busy} onClick={() => run(async () => { await buyItem(p.id, onGems); if (jar === "empty") close(); })}><span><Art name="heart" />×{p.value}</span><b><GemIcon size={24} />{p.price}</b></button>)}</div>
        </>}
        {jar === "empty" && !full && <button type="button" className="edu-btn" onClick={() => { close(); navigate("/learn"); }}>{t("play.hearts.map")}</button>}
        <button type="button" className="talk-link" onClick={close}>{t("play.close")}</button>
      </div>
    </div>), document.querySelector(".edu") || document.body);
}

/**
 * Quảng cáo của chính Hugo Studio, chỉ mở khi người dùng tự bấm. Luôn ghi rõ "Quảng cáo" và luôn đóng được ngay; đóng sớm thì không nhận tim.
 * ponytail: đoạn chữ này là bản tạm, có phim thật thì thay phần .ad-stage.
 */
function AdSpot({ onClose }) {
  const { t } = useEduText();
  const [left, setLeft] = useState(AD_SECONDS);
  const [state, setState] = useState("play");
  useEffect(() => { const timer = setInterval(() => { if (!document.hidden) setLeft((n) => Math.max(0, n - 1)); }, 1000); return () => clearInterval(timer); }, []);
  const take = async () => {
    setState("busy");
    try { setPlay(await call("/practice/ad", { done: true })); playEduSound("success"); setState("got"); setTimeout(onClose, 2200); } catch (error) { notify.error(error.message); onClose(); }
  };
  const lines = t("play.ad.spot"), at = Math.min(lines.length - 1, Math.floor(((AD_SECONDS - left) / AD_SECONDS) * lines.length));
  return (
    <div className="ad" role="dialog" aria-modal="true" aria-label={t("play.ad.label")}>
      <header><b>{t("play.ad.label")}</b><button type="button" onClick={onClose} aria-label={t("play.close")}>×</button></header>
      {state === "got" ? <div className="ad-stage"><Jar hearts={MAX_HEARTS} /><h2>{t("play.hearts.full")}</h2></div> : <div className="ad-stage"><HugoDrop mode="fill" className="ad-drop" label="" /><h2 key={at}>{lines[at]}</h2></div>}
      <footer>
        <i style={{ "--p": 1 - left / AD_SECONDS }} />
        {state !== "got" && <button type="button" className="edu-btn" disabled={left > 0 || state === "busy"} onClick={take}>{left > 0 ? t("play.ad.wait", { n: left }) : t("play.ad.take")}</button>}
      </footer>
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
