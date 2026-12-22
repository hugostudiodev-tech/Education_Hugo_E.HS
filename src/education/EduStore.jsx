import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { API_BASE } from "../config/apiBase";
import { heartsNow } from "../../packages/shared/gamePlay.js";
import { notify } from "../lib/notify";
import { readCache, writeCache } from "../lib/offlineCache";
import { GemIcon, gemText } from "./gems";
import { Art } from "./hero";
import { HeartBar, buyItem, setPlay, usePlay } from "./playStore";
import { playEduSound } from "./eduSound";
import { useEduText } from "./eduText";
import "./game.css";

/**
 * Cửa hàng = một chiếc xe bán hàng đỗ giữa phố, phủ trọn màn hình và đứng yên; vuốt ngang trên kệ để xem thêm hàng.
 * Các gói cùng một món (cùng ảnh) nằm chung một chỗ trên kệ; chạm vào thì mở bảng chọn gói. Chỉ bày vật phẩm.
 */
export function EduStore({ learner, onLearnerUpdate }) {
  const { t, lang } = useEduText();
  const play = usePlay();
  const { tools } = play, { hearts } = heartsNow(play, Date.now());
  const balance = Number(learner?.gems) || 0;
  const [items, setItems] = useState(() => readCache("store"));
  const [perks, setPerks] = useState(null);
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(false);
  const [got, setGot] = useState(null);
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 700px) and (min-aspect-ratio: 1/1)").matches);
  const navigate = useNavigate();
  const shelf = useRef(null);
  const [bye, setBye] = useState(false);
  const leave = () => { setBye(true); playEduSound("whoosh"); setTimeout(() => navigate("/learn"), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 520); };
  const [page, setPage] = useState(0);
  const load = useCallback(() => fetch(`${API_BASE}/store`, { credentials: "include" }).then((r) => (r.ok ? r.json() : Promise.reject(new Error("store")))).then((d) => { setItems(d.items); writeCache("store", d.items); setPerks(d.perks); setPlay(d.perks.play); }).catch(() => setItems((cur) => cur || [])), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const m = window.matchMedia("(min-width: 700px) and (min-aspect-ratio: 1/1)"), on = () => setWide(m.matches); m.addEventListener("change", on); return () => m.removeEventListener("change", on); }, []);
  useEffect(() => { playEduSound("whoosh"); document.documentElement.classList.add("is-gaming"); return () => document.documentElement.classList.remove("is-gaming"); }, []);
  const say = (field) => field?.[lang] || field?.vi || "";

  const goods = [...new Map((items || []).map((x) => [x.image, x])).keys()].map((image) => (items || []).filter((x) => x.image === image).sort((a, b) => a.price - b.price));
  const each = wide ? 8 : 4, pages = Array.from({ length: Math.ceil(goods.length / each) }, (_, i) => goods.slice(i * each, (i + 1) * each));
  const turn = (to) => shelf.current?.scrollTo({ left: to * shelf.current.clientWidth, behavior: "smooth" });
  const hours = perks?.xpBoostUntil ? Math.max(1, Math.ceil((new Date(perks.xpBoostUntil) - Date.now()) / 3600_000)) : 0;
  const have = ({ kind }) => (kind === "streak_shield" ? perks?.shields : kind === "xp_boost" ? hours && `${hours}h` : kind === "hearts" ? hearts : tools[kind.slice(5)]) || 0;
  const name = (x) => t(`shop.short.${x.kind}${x.kind === "hearts" && x.value > 1 ? "_full" : ""}`);
  const pack = (x) => (x.kind === "xp_boost" ? `${x.value}h` : `×${x.value}`);
  const show = (group) => { setGot(null); setOpen(group[0].image); };
  const buy = async (item) => {
    setBusy(true);
    try {
      const d = await buyItem(item.id, (gems) => onLearnerUpdate({ gems }));
      setPerks(d.perks); setGot({ item, code: d.receipt.code, n: Date.now() }); navigator.vibrate?.(30);
    } catch (error) { notify.error(error.message); } finally { setBusy(false); }
  };
  const group = goods.find((g) => g[0].image === open), first = group?.[0];

  return createPortal(
    <section className="shop" aria-label={t("store.title")}>
      <header className="shop-top">
        <button type="button" className="shop-x" disabled={bye} onClick={leave} aria-label={t("play.close")}><X aria-hidden="true" /></button>
        <span className="shop-gems" aria-label={gemText(balance)}><GemIcon size={44} /><b>{gemText(balance, { unit: false })}</b></span>
        <HeartBar />
      </header>

      <div className={`truck ${wide ? "is-wide" : "is-tall"}${bye ? " is-bye" : ""}`}>
        <div className="truck-body">
        <Art name={wide ? "truck-wide" : "truck-tall"} decoding="sync" />
        <b className="truck-sign" aria-hidden="true">{[..."HUGO SHOP"].map((c, i) => <i key={i} style={{ "--i": i }}>{c === " " ? "\u00a0" : c}</i>)}</b>
        <div className="truck-shelf" ref={shelf} onScroll={(e) => setPage(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          {pages.map((list, p) => (
            <div key={p} className="truck-page">
              {list.map((g, i) => (
                <button key={g[0].image} type="button" onClick={() => show(g)} onFocus={() => p !== page && turn(p)} style={{ "--i": p * each + i }}>
                  <img className="truck-item" src={g[0].image} alt="" draggable="false" />
                  {g[0].kind !== "hearts" && have(g[0]) !== 0 && <i className="truck-have">{have(g[0])}</i>}
                  <span className="truck-tag"><b>{name(g[0])}</b><em><GemIcon size={19} />{g[0].price.toLocaleString(lang)}</em></span>
                </button>
              ))}
            </div>
          ))}
        </div>
        </div>
        {[0, 1].map((i) => <span key={i} className={`truck-wheel is-${i}`} aria-hidden="true"><Art name="wheel" decoding="sync" />{[0, 1, 2, 3].map((d) => <i key={d} style={{ "--d": d }} />)}</span>)}
        {page > 0 && <button type="button" className="truck-turn is-back" onClick={() => turn(page - 1)} aria-label={t("shop.back")}><ChevronLeft aria-hidden="true" /></button>}
        {page < pages.length - 1 && <button type="button" className="truck-turn" onClick={() => turn(page + 1)} aria-label={t("shop.next")}><ChevronRight aria-hidden="true" /></button>}
        {pages.length > 1 && <span className="truck-dots" aria-hidden="true">{pages.map((_, i) => <i key={i} className={i === page ? "is-on" : ""} />)}</span>}
      </div>

      {group && createPortal(
        <div className="sheet" role="dialog" aria-modal="true" aria-label={say(first.name)} onClick={() => setOpen(null)}>
          <div className="sheet-in" onClick={(e) => e.stopPropagation()}>
            <img key={got?.n} className={`sheet-art${got ? " is-got" : ""}`} src={first.image} alt="" />
            {got && <strong className="sheet-plus" key={`p${got.n}`}>{got.item.kind === "xp_boost" ? `+${got.item.value}h` : `+${got.item.value}`}</strong>}
            <h2>{name(first)}</h2>
            <p>{say(first.description)}</p>
            {first.kind.startsWith("tool_") && <small>{t("shop.fair")}</small>}
            <span className="sheet-have">{t("shop.have", { n: have(first) })}</span>
            <div className="sheet-packs">
              {group.map((x) => (
                <button key={x.id} type="button" disabled={busy || x.left === 0 || balance < x.price} onClick={() => buy(x)}>
                  <span>{pack(x)}</span><b>{x.left === 0 ? t("shop.soldOut") : <><GemIcon size={24} />{x.price.toLocaleString(lang)}</>}</b>
                </button>
              ))}
            </div>
            {balance < first.price && <Link to="/learn" className="edu-btn">{t("shop.more", { n: first.price - balance })}</Link>}
            {got && <small role="status">{t("shop.sent", { code: got.code })}</small>}
            <button type="button" className="talk-link" onClick={() => setOpen(null)}>{t(got ? "shop.ok" : "play.close")}</button>
          </div>
        </div>, document.querySelector(".edu") || document.body)}
    </section>, document.querySelector(".edu") || document.body);
}
