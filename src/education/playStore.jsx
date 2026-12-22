import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../config/apiBase";
import { HEART_MS, MAX_HEARTS, heartsNow } from "../../packages/shared/gamePlay.js";
import { notify } from "../lib/notify";
import { playEduSound } from "./eduSound";
import { GemIcon } from "./gems";
import { Art } from "./hero";
import { useEduText } from "./eduText";
import "./game.css";

/* Tim + đồ nghề chơi game. Máy chủ giữ số; ở đây chỉ hiện và đếm ngược. `empty` = đang mở bảng "hết tim". */
let state = { hearts: MAX_HEARTS, at: 0, tools: {}, shop: [], ready: false, empty: false };
const listeners = new Set();
const set = (next) => { state = { ...state, ...next }; listeners.forEach((fn) => fn()); };
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const setPlay = (p) => p && set({ hearts: p.hearts, at: Date.now() - (p.wait ? HEART_MS - p.wait : 0), tools: p.tools || state.tools, shop: p.shop || state.shop, ready: true });
export const usePlay = () => useSyncExternalStore(subscribe, () => state, () => state);
export const noHearts = () => set({ empty: true });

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

/** Hết tim: chờ, đổi Ngọc lấy tim, hoặc ghé bản đồ (bài không tốn tim). */
export function NoHearts({ onGems }) {
  const { t } = useEduText();
  const navigate = useNavigate();
  const { empty, shop } = usePlay();
  const [busy, setBusy] = useState(false);
  if (!empty) return null;
  const close = () => set({ empty: false });
  const buy = async (id) => { setBusy(true); try { await buyItem(id, onGems); close(); } catch (error) { notify.error(error.message); } finally { setBusy(false); } };
  return createPortal(
    <div className="sheet" role="dialog" aria-modal="true" aria-label={t("play.hearts.out")} onClick={close}>
      <div className="sheet-in" onClick={(e) => e.stopPropagation()}>
        <Art name="heart-off" className="sheet-art" />
        <h2>{t("play.hearts.out")}</h2>
        <HeartBar />
        <p>{t("play.hearts.rule")}</p>
        <div className="sheet-packs">{shop.filter((p) => p.kind === "hearts").map((p) => <button key={p.id} type="button" disabled={busy} onClick={() => buy(p.id)}><span><Art name="heart" />×{p.value}</span><b><GemIcon size={24} />{p.price}</b></button>)}</div>
        <button type="button" className="edu-btn" onClick={() => { close(); navigate("/learn"); }}>{t("play.hearts.map")}</button>
        <button type="button" className="talk-link" onClick={close}>{t("play.close")}</button>
      </div>
    </div>, document.querySelector(".edu") || document.body);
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
