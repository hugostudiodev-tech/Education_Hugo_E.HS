import { useEffect, useSyncExternalStore } from "react";
import { API_BASE } from "../config/apiBase";
import { TRAIL } from "../../packages/shared/quests.js";
import { readCache, writeCache } from "../lib/offlineCache";
import { Art } from "./hero";
import { useHero } from "./heroStore";
import { useEduText } from "./eduText";
import "./game.css";

/* Chuỗi nhiệm vụ ngày + chuỗi thử thách. Máy chủ đếm và trả thưởng; ở đây giữ bản mới nhất cho mọi trang. */
const whole = (q) => (q?.today?.list && q.today.chest && q.trail ? { today: q.today, trail: q.trail } : null); // gói rỗng (máy chủ đang khởi động lại) mà lưu vào máy thì mở lần nào cũng hỏng
let state = whole(readCache("quests"));
const listeners = new Set();
const setQuests = (next) => { state = whole(next) || state; writeCache("quests", state); listeners.forEach((fn) => fn()); };
export const useQuests = () => useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn); }, () => state, () => state);

async function call(path, body) {
  const res = await fetch(`${API_BASE}/practice/quests${path}`, { method: body ? "POST" : "GET", credentials: "include", headers: body ? { "Content-Type": "application/json" } : undefined, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => (res.ok ? Promise.reject(new Error("empty")) : {})); // gói rỗng là lỗi mạng, không phải dữ liệu
  if (!res.ok) throw new Error(data.error || res.statusText);
  setQuests(data);
  return data;
}
export const loadQuests = () => call("").catch(() => {});
export const claimQuest = (id) => call("/claim", { id });

/** Số phần quà đang chờ nhận. */
export const giftsOf = (q) => (q ? q.today.list.filter((x) => x.done >= x.goal && !x.got).length + (q.today.chest.ready && !q.today.chest.got ? 1 : 0) + (q.trail.ready ? 1 : 0) : 0);
export const questArt = (q) => ({ lessons: "planet-2", games: "pilot", pick: q.game, stars: "star", steps: "pad-done", chests: "chest-shut", sharp: "flash" })[q.id || q.kind];
export const trailNow = (q) => (q && TRAIL[q.trail.at] ? { ...TRAIL[q.trail.at], done: q.trail.done } : null);

/** Dải bốn nhiệm vụ hôm nay, hiện cuối mỗi bài: nhìn là biết vừa nhích tới đâu. */
export function QuestDots() {
  const { t } = useEduText();
  const { ready } = useHero();
  const q = useQuests();
  useEffect(() => { if (ready) loadQuests(); }, [ready]);
  if (!ready || !q) return null;
  return (
    <div className="q-dots" role="img" aria-label={`${t("play.quest.title")}: ${q.today.list.filter((x) => x.done >= x.goal).length}/${q.today.list.length}`}>
      {q.today.list.map((x) => <span key={x.id} className={x.done >= x.goal ? "is-done" : ""} style={{ "--p": x.done / x.goal }}><Art name={questArt(x)} /></span>)}
      <span className="is-chest"><Art name={q.today.chest.got ? "chest-open" : "chest-shut"} /></span>
    </div>
  );
}
