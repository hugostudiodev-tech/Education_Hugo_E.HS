import { clearCache } from "../lib/offlineCache";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { PersonaAvatar, PersonaGate, PersonaInfoForm } from "./EduPersona";
import { notify } from "../lib/notify";
import { playEduSound } from "./eduSound";
import { GemIcon, gemText } from "./gems";
import { detectInstallTarget } from "../config/platform";
import { useCoderLessons } from "../hooks/useCoderLessons";
import { API_BASE } from "../config/apiBase";
import { GEMS_PER_CORRECT } from "../../packages/shared/coderProgression";
import { canPromptInstall, promptInstall } from "./eduHead";
import { rich, useEduText } from "./eduText";
import { useEduCourse } from "./useEduCourse";
import { legalFor } from "./legalText";
import { supportMailUrl } from "./eduSupport";
import EduTopBar, { useEduInbox } from "./EduTopBar";
import AnimIcon from "../components/icons/animated/AnimIcon";
import EduSettings from "./EduSettings";
import { FeedbackHistory } from "./EduFeedback";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { EduBrand, EduInstall } from "./EduBrand";
import EduSpotlight from "./EduSpotlight";
// Trang chủ/đăng nhập chỉ cần logo + nút cài: để ở file nhỏ riêng cho gói đầu nhẹ, vẫn xuất lại ở đây.
export { EduBrand, EduInstall };

const NAV = [
  { to: "/learn", icon: "home", key: "learn" },
  { to: "/practice", icon: "sparkles", key: "practice" },
  { to: "/ads", icon: "message", key: "community" },
  { to: "/store", icon: "bag", key: "store" },
  { to: "/profile", icon: "user", key: "profile" },
];

// Mã Nhịp tải về theo chặng (public/downloads/coding) — mở khi xong chặng đó.
const CODE_ZIPS = [
  "nhip-chang1-html-css-js.zip", "nhip-chang2-php-mysql.zip", "nhip-chang3-mang-xa-hoi.zip",
  "nhip-chang4-bao-mat.zip", "nhip-chang5-hoan-thien.zip", "nhip-hoan-chinh.zip",
];


const INSTALL_STEPS = {
  ios: [["language", "install.ios1"], ["ios_share", "install.ios2"], ["add_box", "install.ios3"], ["check_circle", "install.ios4"]],
  android: [["language", "install.android1"], ["more_vert", "install.android2"], ["install_mobile", "install.android3"]],
};

/**
 * Trang cài app (/install). Điện thoại dùng trình duyệt cũng bị đưa về đây ở mọi trang
 * học: Hugo Lab chỉ học trong app (chủ dự án quyết định 31/10).
 */
export function EduInstallGate() {
  const { t, lang } = useEduText();
  const target = detectInstallTarget();
  const [os, setOs] = useState(target.android ? "android" : "ios");
  return (
    <div className="edu-gate">
      <header className="edu-gate-top">
        <EduBrand to="/" />
        <Link className="edu-gate-back" to="/" aria-label={t("install.back")}>
          <span className="material-symbols-outlined" aria-hidden="true">close</span>
        </Link>
      </header>
      <main className="edu-gate-main">
        <div className="edu-gate-phone">
          <video src={`/edu/video/install-${lang}.mp4`} poster={`/edu/video/install-${lang}.jpg`} controls autoPlay playsInline />
        </div>
        <div className="edu-gate-copy">
          <h1>{t("install.title")}</h1>
          <p className="edu-gate-lead">{t("install.lead")}</p>
          {target.inApp && <p className="edu-alert">{t("install.inApp")}</p>}
          {canPromptInstall() && <button type="button" className="edu-btn edu-btn--wide" onClick={() => promptInstall()}>{t("install.now")}</button>}
          <section className="edu-gate-card">
            <h2>{t("install.stepsTitle")}</h2>
            <div className="edu-gate-tabs" role="tablist">
              {["ios", "android"].map((id) => (
                <button key={id} type="button" role="tab" aria-selected={os === id} className={os === id ? "is-on" : ""} onClick={() => setOs(id)}>{t(`install.${id}`)}</button>
              ))}
            </div>
            <ol className="edu-gate-steps">
              {INSTALL_STEPS[os].map(([icon, key], i) => (
                <li key={key}>
                  <span className="edu-gate-num">{i + 1}</span>
                  <span>{rich(t(key))}</span>
                  <span className="material-symbols-outlined" aria-hidden="true">{icon}</span>
                </li>
              ))}
            </ol>
            <p className="edu-gate-done">{t("install.done")}</p>
          </section>
          <ul className="edu-gate-why">
            {[["home_app_logo", "why1"], ["fullscreen", "why2"], ["local_fire_department", "why3"]].map(([icon, key]) => (
              <li key={key}><span className="material-symbols-outlined" aria-hidden="true">{icon}</span>{t(`install.${key}`)}</li>
            ))}
          </ul>
          <Link className="edu-link" to="/">{t("install.back")}</Link>
        </div>
      </main>
    </div>
  );
}

/** Số liệu dùng chung cho thanh trên (điện thoại) và cột phải (máy tính). */
function useLearnerStats(learner) {
  // Số liệu theo khoá đang học (chọn ở bảng "Khoá học của bạn").
  const { courses, stages } = useCoderLessons(null, { course: useEduCourse() });
  return useMemo(() => {
    const done = new Set(learner?.completedLessons || []);
    const ids = courses.map((course) => course.id);
    const stageRows = stages.map((stage, index) => {
      const stepIds = ids.slice(stage.from, stage.to);
      const finished = stepIds.filter((id) => done.has(id)).length;
      return { ...stage, index, total: stepIds.length, finished, complete: stepIds.length > 0 && finished === stepIds.length };
    });
    const scores = ids.map((id) => learner?.scores?.[id]).filter(Boolean).map((entry) => Number(entry?.best) || 0);
    return {
      done: ids.filter((id) => done.has(id)).length,
      total: ids.length,
      current: stageRows.find((row) => !row.complete) || stageRows.at(-1) || null,
      stages: stageRows,
      average: scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : null,
    };
  }, [courses, stages, learner]);
}

export default function EduShell({ view, learner, signedIn, children }) {
  const { t } = useEduText();
  const stats = useLearnerStats(learner);
  const location = useLocation();
  const navigate = useNavigate();
  // ?streak=1 (thông báo đẩy cũ) → màn chuỗi lửa.
  useEffect(() => {
    if (new URLSearchParams(location.search).has("streak")) navigate("/streak", { replace: true });
  }, [location.search, navigate]);
  const nav = NAV.map((item) => ({ ...item, label: t(`nav.${item.key}`), to: signedIn || item.to === "/learn" ? item.to : "/login" }));

  const inbox = useEduInbox(signedIn);
  // Chạm là tab sáng ngay, không chờ trang mới dựng xong.
  const [tapped, setTapped] = useState(null);
  useEffect(() => setTapped(null), [location.pathname]);
  return (
    <div className={`edu-app edu-view-${view}`}>
      <aside className="edu-side">
        <EduBrand />
        <nav aria-label="Hugo Lab">
          {nav.map((item) => (
            <NavLink key={item.key} to={item.to} className={({ isActive }) => `edu-nav${isActive && item.to !== "/login" ? " is-active" : ""}`}>
              <AnimIcon name={item.icon} size={26} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="edu-side-foot">
          <EduInstall className="edu-nav" />
        </div>
      </aside>

      <header className="edu-top"><EduTopBar learner={learner} signedIn={signedIn} stats={stats} inbox={inbox} /></header>

      <main className="edu-main">
        {children}
      </main>

      <aside className="edu-rail">
        <Rail learner={learner} signedIn={signedIn} stats={stats} />
      </aside>

      <nav className="edu-tabs" aria-label="Hugo Lab">
        {nav.map((item) => (
          <NavLink key={item.key} to={item.to} onClick={() => item.to !== location.pathname && setTapped(item.to)} className={({ isActive }) => ((tapped ? tapped === item.to : isActive) && item.to !== "/login" ? "is-active" : "")} aria-label={item.label}>
            <AnimIcon name={item.icon} size={24} />
            <small>{item.label}</small>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

function Rail({ learner, signedIn, stats }) {
  const { t } = useEduText();
  if (!signedIn) {
    return (
      <section className="edu-card edu-card--cta">
        <img src="/edu/buddy-correct.webp" alt="" width="72" height="72" />
        <h2>{t("shell.ctaTitle")}</h2>
        <p>{t("shell.ctaBody")}</p>
        <Link className="edu-btn" to="/login">{t("shell.ctaButton")}</Link>
      </section>
    );
  }
  const { current } = stats;
  const zips = stats.stages.filter((row) => row.complete);
  const today = learner?.edu?.today;
  const streak = learner?.edu?.streak;
  // MỘT biểu đồ cho cả tình hình: 4 thanh, mỗi thanh một chỉ số 0–100%.
  const rings = [
    { key: "today", to: "/profile", color: "var(--dash-today, #58cc02)", value: today ? Math.min(1, today.done / today.goal) : 0, text: today ? `${Math.min(today.done, today.goal)}/${today.goal}` : "—" },
    { key: "stage", to: "/learn", color: "var(--dash-stage, #1cb0f6)", value: current?.total ? current.finished / current.total : 0, text: current ? `${current.finished}/${current.total}` : "—", label: current?.code },
    { key: "streak", to: "/streak", color: "var(--dash-streak, #ff9600)", value: streak?.next?.day ? Math.min(1, streak.count / streak.next.day) : 0, text: streak ? `${streak.count}/${streak.next.day}` : "0" },
    { key: "score", to: "/learn", color: "var(--dash-score, #ce82ff)", value: (stats.average || 0) / 100, text: stats.average === null ? "—" : `${stats.average}%` },
  ];
  return (
    <>
      <EduSpotlight learner={learner} />
      <section className="edu-card edu-dash">
        {/* Biểu đồ thanh: mỗi chỉ số một thanh dày cùng thang 0–100%, nhìn một lượt là thấy cả tình hình. */}
        <ul className="edu-dash-bars">
          {rings.map((ring, i) => (
            <li key={ring.key}>
              <Link to={ring.to}>
                <span>{ring.label || t(`rail.${ring.key}`)}</span>
                <b style={{ color: ring.color }}>{ring.text}</b>
                <i style={{ "--c": ring.color, "--v": ring.value, "--i": i }} />
              </Link>
            </li>
          ))}
        </ul>
        {zips.length > 0 && (
          <div className="edu-dash-zips">
            {zips.map((row) => (
              <a key={row.id} href={`/downloads/coding/${CODE_ZIPS[row.index]}`} download title={t("shell.codeTitle")}>
                <span className="material-symbols-outlined" aria-hidden="true">download</span>{row.code || t("common.stage", { n: row.phaseNumber })}
              </a>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

/** Hồ sơ: trang thông tin của người học. Cài đặt nằm ở trang riêng (bánh răng góc phải). */
const ProfileGate = lazy(() => import("./EduProfileGate"));
const ProfileInfo = lazy(() => import("./EduProfileGate").then((m) => ({ default: m.ProfileInfo })));
const ProfileSocial = lazy(() => import("./EduFriends").then((m) => ({ default: m.ProfileSocial })));

export function EduProfile({ learner, persona, onPersona }) {
  const { t, lang } = useEduText();
  const support = supportMailUrl({ lang, nickname: persona?.nickname });
  const [editing, setEditing] = useState(false);
  const [editInfo, setEditInfo] = useState(false);
  const stats = useLearnerStats(learner);
  const name = persona?.nickname || learner?.displayName || t("profile.learner");
  const hero = (
    <div className="edu-me-hero">
      {/* Sửa nhân vật: nút bút nhỏ ở góc ảnh nhân vật. */}
      <span className="edu-me-avatar">
        <PersonaAvatar avatar={persona?.avatar} name={name} size={112} />
        {onPersona && <button type="button" className="edu-me-avatar-edit" onClick={() => setEditing(true)} aria-label={t("persona.edit")}><span className="material-symbols-outlined" aria-hidden="true">edit</span></button>}
      </span>
      {editing && <PersonaGate editOnly current={persona} onDone={(saved) => { if (saved) onPersona(saved); setEditing(false); }} />}
      <b className={persona?.nickname ? "nick-font" : ""}>{name}</b>
      {persona?.intro && <p>{persona.intro}</p>}
    </div>
  );
  return (
    <section className="edu-page edu-me">
      <header className="edu-me-bar">
        <h1 className="edu-page-title">{t("profile.title")}</h1>
        <Link to="/settings" className="edu-icon-btn" aria-label={t("nav.settings")}>
          <span className="material-symbols-outlined" aria-hidden="true">settings</span>
        </Link>
      </header>
      {/* Kiểu Duolingo: dải Mã bạn | Bạn bè | Lời mời, Thêm bạn + QR, Tổng quan, Streak bạn bè, Thành tích (EduFriends, tải lười). */}
      <Suspense fallback={<>{hero}<div className="fr-skel"><span className="edu-skel is-card" /><span className="edu-skel is-card" /></div></>}>
        <ProfileSocial learner={learner} name={name} steps={stats.done} links={persona?.links} onPersona={onPersona}>{hero}</ProfileSocial>
      </Suspense>
      {/* Thông tin cá nhân: chỉ chính chủ thấy; sửa ngay tại đây hoặc trong Cài đặt. */}
      <Suspense fallback={null}>
        <ProfileInfo profile={persona?.profile} onEdit={onPersona ? () => setEditInfo(true) : null} onSaved={onPersona} />
        {editInfo && <ProfileGate editAll current={persona} onDone={(saved) => { if (saved) onPersona(saved); setEditInfo(false); }} />}
      </Suspense>
      {/* Đánh giá app (khảo sát /feedback) + phản hồi/hỗ trợ (thư soạn sẵn tới support@hugowishpax.studio) — chung một hàng. */}
      <div className="edu-me-actions">
        <Link className="edu-btn edu-btn--ghost" to="/feedback">
          <span className="material-symbols-outlined" aria-hidden="true">star</span> {t("history.write")}
        </Link>
        <a className="edu-btn edu-btn--ghost" href={support} target={support.startsWith("mailto:") ? undefined : "_blank"} rel="noopener">
          <span className="material-symbols-outlined" aria-hidden="true">support_agent</span> {t("common.support")}
        </a>
      </div>
    </section>
  );
}

/** /settings — mọi chỉnh sửa và tuỳ chọn. Nút X đóng, quay về Hồ sơ. */
export function EduSettingsPage({ learner, persona, onPersona, onSignOut, onLearnerUpdate }) {
  const { t, lang } = useEduText();
  const navigate = useNavigate();
  const legal = legalFor(lang);
  const support = supportMailUrl({ lang, nickname: persona?.nickname });
  const [installable, setInstallable] = useState(false);
  const [editInfo, setEditInfo] = useState(false);
  useEffect(() => {
    const on = () => setInstallable(true);
    window.addEventListener("edu:installable", on);
    return () => window.removeEventListener("edu:installable", on);
  }, []);
  const close = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/profile", { replace: true }));
  // Xoá tài khoản Hugo Lab: hỏi hai lần, máy chủ xoá hết dữ liệu (server/services/erase.js), rồi đăng xuất.
  const deleteAccount = async () => {
    if (!(await notify.confirm({ title: t("profile.deleteAsk"), message: t("profile.deleteBody") }))) return;
    if (!(await notify.confirm({ title: t("profile.deleteAsk2"), message: t("profile.deleteBody2") }))) return;
    try {
      const response = await fetch(`${API_BASE}/me`, { method: "DELETE", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: "DELETE" }) });
      if (!response.ok) throw new Error();
      try { localStorage.removeItem("edu.accounts"); } catch { /* bỏ qua */ }
      clearCache();
      notify.success(t("profile.deleteDone"));
      await onSignOut();
    } catch {
      notify.error(t("profile.deleteFailed"));
    }
  };

  return (
    <section className="edu-page edu-me">
      <header className="edu-me-bar">
        <h1 className="edu-page-title">{t("nav.settings")}</h1>
        <button type="button" className="edu-icon-btn" onClick={close} aria-label={t("common.close")}>
          <span className="material-symbols-outlined" aria-hidden="true">close</span>
        </button>
      </header>
      <PersonaInfoForm key={`${persona?.nickname}|${persona?.intro}`} current={persona} onSaved={onPersona} />
      <Suspense fallback={null}>
        <ProfileInfo profile={persona?.profile} onEdit={() => setEditInfo(true)} onSaved={onPersona} />
        {editInfo && <ProfileGate editAll current={persona} onDone={(saved) => { if (saved) onPersona(saved); setEditInfo(false); }} />}
      </Suspense>
      <EduSettings embedded learner={learner} onLearnerUpdate={onLearnerUpdate} />
      <dl className="edu-facts">
        <dt>{t("profile.account")}</dt>
        <dd>{t("profile.accountBody")}</dd>
      </dl>
      {(installable || detectInstallTarget().iOS) && <EduInstall />}
      {/* Phản hồi + hỗ trợ: mở app Mail (điện thoại) hoặc Gmail web (máy tính) với thư soạn sẵn thông tin thành viên. */}
      <a className="edu-btn edu-btn--ghost" href={support} target={support.startsWith("mailto:") ? undefined : "_blank"} rel="noopener">{t("common.support")}</a>
      <FeedbackHistory />
      <button type="button" className="edu-btn edu-btn--ghost" onClick={onSignOut}>{t("profile.signOut")}</button>
      <button type="button" className="edu-btn edu-btn--ghost" onClick={deleteAccount}>{t("profile.deleteAccount")}</button>
      <p className="edu-legal">
        <Link to="/terms">{legal.terms.title}</Link> · <Link to="/privacy">{legal.privacy.title}</Link> · <Link to="/guidelines">{legal.guidelines.title}</Link>
      </p>
    </section>
  );
}
