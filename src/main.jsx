// Hugo Lab — điểm vào. API là máy chủ riêng (server/), gọi cùng origin qua rewrite /api trong vercel.json.
import React, { Suspense, lazy } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { LazyMotion, MotionConfig } from "framer-motion";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import "./index.css";
import "./i18n/config.js";
import { installApiAuthInterceptor } from "./services/api/core/authInterceptor";
import { liquidPress } from "./lib/liquidGlass/LiquidPressEngine";
import { queryClient } from "./lib/queryClient";
import { isStandalone, subscribeDisplayMode } from "./config/platform";
import ErrorBoundary, { tryChunkReload } from "./components/ErrorBoundary";
import StatusScreen from "./components/system/StatusScreen";
import ServerStatusBanner from "./components/system/ServerStatusBanner";
import PWAUpdatePrompt from "./components/ui/PWAUpdatePrompt";

const EducationApp = lazy(() => import("./education/EducationApp"));
// /admin: trang quản trị riêng, không đi qua vỏ người học (cổng cài app, hồ sơ, chuỗi ngày).
const EduAdmin = lazy(() => import("./education/admin/EduAdmin"));
const IS_ADMIN = window.location.pathname === "/admin" || window.location.pathname.startsWith("/admin/");
const loadMotionFeatures = () => import("./config/motionFeatures").then((mod) => mod.default);
const IOS_SPRING = { type: "spring", visualDuration: 0.42, bounce: 0.18 };

const syncStandaloneMode = () => {
  const standalone = isStandalone();
  document.documentElement.classList.toggle("standalone-pwa", standalone);
  document.body.classList.toggle("standalone-pwa", standalone);
};
syncStandaloneMode();
subscribeDisplayMode(syncStandaloneMode);

// Bản mới vừa deploy: file JS cũ đã bị thay → tải lại sang bản mới thay vì báo lỗi.
// (Tên sự kiện đúng của Vite là "vite:preloadError" — tên cũ "vite:preload-error" không bao giờ chạy.)
window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault();
  tryChunkReload();
});

// Phông biểu tượng tải xong mới hiện icon, để không lộ tên tiếng Anh của chúng (cosmos.css).
window.addEventListener("load", () => document.fonts?.load('24px "Material Symbols Outlined"').finally(() => document.documentElement.classList.add("icons-ready")));

installApiAuthInterceptor();
liquidPress.start();

// Sáng/Tối: useEduPrefs đặt data-theme; "system" thì theo máy; chưa chọn gì là bầu trời đêm.
const root = document.documentElement;
const media = window.matchMedia("(prefers-color-scheme: dark)");
const syncTheme = () => {
  const forced = root.dataset.theme;
  root.classList.toggle("dark", forced === "system" ? media.matches : forced !== "light");
};
syncTheme();
media.addEventListener("change", syncTheme);
new MutationObserver(syncTheme).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <LazyMotion features={loadMotionFeatures}>
          <MotionConfig reducedMotion="user" transition={IOS_SPRING}>
            <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <Suspense fallback={<StatusScreen kind="loading" />}>{IS_ADMIN ? <EduAdmin /> : <EducationApp />}</Suspense>
              <PWAUpdatePrompt />
              <ServerStatusBanner />
              <Toaster
                position="top-center"
                containerStyle={{ top: "calc(env(safe-area-inset-top, 24px) + 24px)" }}
                toastOptions={{
                  duration: 4000,
                  className: "hugo-hot-toast",
                  style: { maxWidth: "min(420px, calc(100vw - 24px))", borderRadius: "20px", background: "rgba(255,255,255,.96)", color: "#0f172a", boxShadow: "0 22px 58px rgba(15,23,42,.20)", padding: "13px 16px", fontSize: "13px", fontWeight: 850 },
                }}
              />
            </BrowserRouter>
          </MotionConfig>
        </LazyMotion>
      </ErrorBoundary>
    </QueryClientProvider>
  </React.StrictMode>,
);
