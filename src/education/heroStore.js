import { useSyncExternalStore } from "react";
import { API_BASE } from "../config/apiBase";
import { heroView } from "../../packages/shared/heroes.js";

/* Nhân vật đang đi cùng: một chỗ giữ chung cho bản đồ, bài, trò chơi. `ready` = đã đăng nhập và có dữ liệu máy chủ. */
let state = { ...heroView(null, 0), ready: false };
const listeners = new Set();
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const setHero = (view) => { if (!view) return; state = { ...view, ready: true }; listeners.forEach((fn) => fn()); };
export const useHero = () => useSyncExternalStore(subscribe, () => state, () => state);

export async function heroApi(path, body) {
  const res = await fetch(`${API_BASE}/practice/heroes${path}`, { method: body ? "POST" : "GET", credentials: "include", headers: body ? { "Content-Type": "application/json" } : undefined, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => (res.ok ? Promise.reject(new Error("empty")) : {})); // gói rỗng là lỗi mạng, không phải dữ liệu
  if (!res.ok) throw new Error(data.error || res.statusText);
  setHero(data.hero || data);
  return data;
}
