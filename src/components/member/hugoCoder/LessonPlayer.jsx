import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { asset } from "../../../config/partner";
import { createPortal } from "react-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, ArrowRight, BookOpen, Check, ClipboardCopy, GraduationCap, Image, Library, Lightbulb, Gamepad2, MessageSquareWarning, RotateCcw, Sparkles, Star, Target, Volume2, VolumeX, Wrench, X, ZoomIn, ZoomOut, Maximize2 } from "lucide-react";
import confetti from "canvas-confetti";
import { notify } from "../../../lib/notify";
import { useArcadeSound } from "../../../hooks/useArcadeSound";
import QuizQuestion from "./QuizQuestion";
import LessonBuddy from "./LessonBuddy";
import BattleLane from "../../../education/BattleLane";
import { Art, HeroLive, StepReward } from "../../../education/hero";
import { QuestDots } from "../../../education/questStore";
import { GemIcon } from "../../../education/GemIcon";
import { Runway } from "../../../education/SkyRail";
import { useHero } from "../../../education/heroStore";
import CodingVisual from "./CodingVisual";
// SQLite wasm chỉ tải khi slide có ô SQL.
const SqlPlayground = lazy(() => import("./SqlPlayground"));
const PyPlayground = lazy(() => import("./PyPlayground"));
import { BugGame, GapCode, LiveLab, OrderGame, PairsGame, PeekGame, GapGame } from "./LessonGames";
import { bonusGame, gapOf, splitBites } from "../../../../packages/shared/lessonPlay.js";
import { playEduSound } from "../../../education/eduSound";
import "../../../styles/hugoCoderLearning.css";
import { CODER_STORAGE_KEYS } from "./workspaceUtils";
import { useEduText } from "../../../education/eduText";

/**
 * Trình phát step — mỗi lần một slide, màn hình cố định.
 *
 * Một step gồm các slide theo bảy phần (giới thiệu, minh hoạ, học thuật, lên ý
 * tưởng, kiến thức chính, áp dụng, trắc nghiệm). Trắc nghiệm cuối step KHÔNG
 * chấm ở đây: đề xuống từ máy chủ đã xáo và không mang đáp án, người học trả lời
 * hết rồi mới nộp, máy chủ chấm và trả lời giải.
 */
const API = import.meta.env.VITE_API_URL || "/api";

// Bước đang học, để tải lại trang không ném người học về đầu bài. Chỉ giữ MỘT
// bài: bỏ dở rồi mở bài khác thì con trỏ cũ vô nghĩa.
const STEP_KEY = "student_ide_lesson_step";
const SOUND_KEY = "coding.sound";

function readStep(lessonId) {
  try {
    const [id, at] = String(localStorage.getItem(STEP_KEY) || "").split(":");
    return id === lessonId ? Math.max(0, Number(at) || 0) : 0;
  } catch {
    return 0;
  }
}

// `part` = một bài nhỏ của step (packages/courses/coding/lessons.js): phần slide HOẶC trắc nghiệm.
function buildSteps(course, t, plan, lesson) {
  const part = plan?.[lesson] || null;
  if (course.draft) return [];
  const slides = part?.quiz ? [] : part ? part.slides.map((i) => course.slides[i]) : course.slides || [];
  const steps = slides.map((slide) => ({ kind: slide.section, ...slide }));
  // Mỗi bài nhỏ khép lại bằng một trò chơi dựng từ chính các slide vừa xem.
  const game = part && !part.quiz && bonusGame(course.slides, plan, lesson, `${course.id}${lesson}`);
  if (game) steps.push({ kind: "game", title: t("games.title"), game });
  if (part && !part.quiz) return steps;
  (course.quiz || []).forEach((question, index) => {
    steps.push({ kind: "check", index, title: t("player.question", { n: index + 1, total: course.quiz.length }), question });
  });
  if (course.quiz?.length) steps.push({ kind: "result", title: t("player.resultTitle") });
  return steps;
}

/**
 * Mỗi loại bước một màu và một biểu tượng riêng.
 *
 * Quy ước 'một màu nhấn' của portal áp cho vỏ ứng dụng; trong bài học thì mỗi
 * bước là một CHẾ ĐỘ khác nhau — đang đọc, đang gõ, đang bị nhắc lỗi, đang bị
 * hỏi — và người học cần nhận ra ngay mình đang ở chế độ nào. Vẫn màu đặc,
 * không gradient.
 */
const KIND = {
  intro: { icon: Sparkles, tone: "#0a84ff" },
  visual: { icon: Image, tone: "#30a46c" },
  research: { icon: Library, tone: "#5856d6" },
  ideate: { icon: Lightbulb, tone: "#f76b15" },
  core: { icon: BookOpen, tone: "#0a7ea4" },
  apply: { icon: Wrench, tone: "#12a594" },
  game: { icon: Gamepad2, tone: "#d6409f" },
  check: { icon: Target, tone: "#8e4ec6" },
  result: { icon: GraduationCap, tone: "#c2410c" },
};

/** Thay khối mã của trò "Lắp mảnh" bằng null, giữ chữ trước và sau. Miếng không chứa khối đó thì để nguyên. */
const splitGap = (md, gap) => {
  const block = gap && `~~~${gap.lang}\n${gap.code}\n~~~`;
  const at = block ? md.indexOf(block) : -1;
  return at < 0 ? [md] : [md.slice(0, at), null, md.slice(at + block.length)].filter((p) => p === null || p.trim());
};
/** Chú thích canh cột bằng dải cách dài thì tràn khỏi màn điện thoại: rút còn hai dấu cách. */
const tight = (md) => md.replace(/ {3,}(?=\/\/|<!--|\/\*|-- |# )/g, "  ");

/** Ô góp ý — mở từ icon ở góc, gửi thẳng về Telegram của người vận hành. */
function FeedbackSheet({ course, step, stepIndex, onClose }) {
  const { t } = useEduText();
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (message.trim().length < 5 || sending) return;
    setSending(true);
    try {
      const response = await fetch(`${API}/lessons/${course.id}/feedback`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stepIndex, stepKind: step.kind, message: message.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || t("player.feedbackFailed"));
      notify.success(t("player.feedbackSent"));
      onClose();
    } catch (error) {
      notify.error(error.message || t("player.feedbackFailed"));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="lesson-feedback-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="lesson-feedback" onClick={(event) => event.stopPropagation()}>
        <h3>{t("player.feedbackTitle")}</h3>
        <p>{t("player.feedbackBody")}</p>
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          maxLength={2000}
          placeholder={t("player.feedbackPlaceholder")}
          autoFocus
        />
        <div className="lesson-feedback-actions">
          <button type="button" className="is-ghost" onClick={onClose}>{t("player.cancel")}</button>
          <button type="button" onClick={send} disabled={message.trim().length < 5 || sending}>
            {sending ? t("player.sending") : t("player.send")}
          </button>
        </div>
      </div>
    </div>
  );
}



/**
 * Card mã mẫu kiểu cửa sổ soạn thảo.
 *
 * Học viên gõ code ở máy mình, nên chỗ này không phải nơi để sửa — nó là khung
 * để NHÌN và CHÉP. Thanh tiêu đề giả lập cửa sổ soạn thảo cho biết đây là mã
 * nguồn chứ không phải một khối chữ; tên tệp lấy từ chính bài học.
 */
function CodeCard({ code, file }) {
  const { t } = useEduText();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      notify.success(t("player.copied"));
    } catch {
      notify.error(t("player.copyFailed"));
    }
  };

  return (
    <div className="lesson-ide">
      <div className="lesson-ide-bar">
        <span className="lesson-ide-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="lesson-ide-file">{file || "starter.js"}</span>
        <button type="button" onClick={copy} aria-label={t("player.copyAria")}>
          <ClipboardCopy aria-hidden="true" />
          <span>{t("player.copy")}</span>
        </button>
      </div>
      <pre className="lesson-ide-code"><code>{code}</code></pre>
    </div>
  );
}

/**
 * Màn chúc mừng sau khi đi hết bài.
 *
 * Hình vẽ bằng SVG nội tuyến chứ không phải tệp ảnh: nó ăn theo màu của chặng,
 * đổi theme là đổi theo, và không tốn thêm một lượt tải nào. Hai lối ra đặt
 * ngang nhau vì cả hai đều hợp lệ — học tiếp hay dừng ở đây là quyền người học,
 * không phải thứ giao diện nên hối thúc.
 */
function LessonDone({ course, reward, play, onExit, onNext, lessonLabel, nextLabel }) {
  const { t } = useEduText();
  const hero = useHero();
  const live = useRef(null);
  useEffect(() => { const timer = setTimeout(() => { live.current?.hop(0.7); live.current?.act({ gesture: "cheer", mood: "joy" }, 4000); }, 500); return () => clearTimeout(timer); }, []);
  return (
    <div className="lesson-done">
      {/* Phần chúc mừng ở giữa, nút ở đáy (vùng ngón cái): nút chính trên, nút phụ dưới, mỗi nút một dòng. */}
      <div className="lesson-done-hero">
        {lessonLabel ? <Runway n={lessonLabel.n} total={lessonLabel.total} /> : !hero.chests ? <HeroLive id={hero.active} item={hero.wear[hero.active]} live={live} className="chest-hero" /> : null}
        {lessonLabel && <b className="runway-yay">{t("play.jump.yay")[(lessonLabel.n - 1) % 5]}</b>}
        <h2>{lessonLabel ? t("player.lessonDone", lessonLabel) : t("player.doneTitle")}</h2>
        <p>{course.title.replace(/^\d+\.\s*/, "")}</p>
        <div className="grade" role="img" aria-label={`${t("play.grade.stars", { n: reward.stars })}. ${t("play.grade.say")[reward.stars - 1]}`}>
          <span>{[1, 2, 3].map((i) => <Art key={i} name="star" className={i <= reward.stars ? "is-on" : ""} style={{ "--i": i }} />)}</span>
          <b>{t("play.grade.say")[reward.stars - 1]}{play?.best > 1 ? ` · ${t("games.combo", { n: play.best })}` : ""}</b>
        </div>
        <GemPrize gems={reward.gems} />
        {!play && <StepReward />}
        <QuestDots />
      </div>

      <div className="lesson-done-actions">
        {onNext && <button type="button" onClick={onNext}>{nextLabel || t("player.nextLesson")}<ArrowRight aria-hidden="true" /></button>}
        <button type="button" className="is-ghost" onClick={onExit}>{t("player.backToMap")}</button>
      </div>
    </div>
  );
}

/** Ngọc vừa nhận, đếm lên từng viên. `undefined` = khách chưa đăng nhập; 0 = bài đã nhận thưởng trước đó. */
function GemPrize({ gems }) {
  const { t } = useEduText();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!gems) return undefined;
    let timer = setTimeout(() => { playEduSound("coin"); timer = setInterval(() => setN((x) => { if (x + 1 >= gems) clearInterval(timer); return Math.min(gems, x + 1); }), Math.min(110, 1200 / gems)); }, 1100);
    return () => { clearTimeout(timer); clearInterval(timer); };
  }, [gems]);
  if (!gems) return <small className="prize-note">{t(gems === 0 ? "play.grade.had" : "play.grade.guest")}</small>;
  return <strong className="prize" aria-label={t("play.chest.gems", { gems })}><GemIcon size={64} /><span>+{n}</span></strong>;
}

/** Lời giải từng câu sau khi máy chủ chấm. */
function QuizReview({ result, onRetry }) {
  const { t } = useEduText();
  return (
    <div className="lesson-quiz-result">
      <p className={`lesson-quiz-score ${result.passed ? "is-pass" : "is-fail"}`}>
        <b>{result.score}%</b>
        <span>{result.passed
          ? t("player.pass", { correct: result.correct, total: result.total })
          : t("player.fail", { pass: result.passPercent })}</span>
      </p>
      <ol className="lesson-quiz-review">
        {(result.review || []).map((item, index) => (
          <li key={index} className={item.correct ? "is-right" : "is-wrong"}>
            <b>{item.correct ? t("player.right") : t("player.wrongMark")} · {t("player.questionN", { n: index + 1 })}</b>
            {!item.correct && <span>{t("player.answer", { a: item.answer })}</span>}
            {item.why && <span>{item.why}</span>}
          </li>
        ))}
      </ol>
      {!result.passed && (
        <button type="button" className="lesson-quiz-retry" onClick={onRetry}>
          <RotateCcw aria-hidden="true" /> {t("player.retryQuiz")}
        </button>
      )}
    </div>
  );
}

/**
 * Khung phóng to hình trong bài: cuộn chuột / chụm hai ngón để phóng, kéo để di chuyển,
 * bấm đúp để phóng nhanh. Esc hoặc nút X để đóng. Gắn vào body để không bị khung bài cắt.
 */
function MediaZoom({ children, onClose }) {
  const { t } = useEduText();
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const stage = useRef(null);
  const pointers = useRef(new Map());
  const pinch = useRef(0);
  const zoomBy = (factor) => setView((v) => {
    const scale = Math.min(6, Math.max(1, v.scale * factor));
    return scale === 1 ? { scale, x: 0, y: 0 } : { ...v, scale };
  });

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "+" || event.key === "=") zoomBy(1.25);
      if (event.key === "-") zoomBy(0.8);
    };
    // Lắng nghe wheel không-passive để chặn trang phía sau cuộn theo.
    const node = stage.current;
    const onWheel = (event) => { event.preventDefault(); zoomBy(event.deltaY < 0 ? 1.12 : 1 / 1.12); };
    window.addEventListener("keydown", onKey);
    node?.addEventListener("wheel", onWheel, { passive: false });
    return () => { window.removeEventListener("keydown", onKey); node?.removeEventListener("wheel", onWheel); };
  }, [onClose]);

  const down = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    pinch.current = 0;
  };
  const move = (event) => {
    const map = pointers.current;
    const prev = map.get(event.pointerId);
    if (!prev) return;
    map.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (map.size === 2) {
      const [a, b] = [...map.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current) zoomBy(distance / pinch.current);
      pinch.current = distance;
    } else {
      setView((v) => (v.scale === 1 ? v : { ...v, x: v.x + event.clientX - prev.x, y: v.y + event.clientY - prev.y }));
    }
  };
  const up = (event) => { pointers.current.delete(event.pointerId); pinch.current = 0; };

  return createPortal(
    <div className="media-zoom" role="dialog" aria-modal="true" aria-label={t("player.zoom")}>
      <div
        ref={stage}
        className="media-zoom-stage"
        data-lg-off
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onDoubleClick={() => setView((v) => (v.scale > 1 ? { scale: 1, x: 0, y: 0 } : { ...v, scale: 2.5 }))}
      >
        <div className="media-zoom-content" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`, cursor: view.scale > 1 ? "grab" : "zoom-in" }}>
          {children}
        </div>
      </div>
      <div className="media-zoom-bar">
        <button type="button" onClick={() => zoomBy(0.8)} aria-label={t("player.zoomOut")} disabled={view.scale <= 1}><ZoomOut aria-hidden="true" /></button>
        <span>{Math.round(view.scale * 100)}%</span>
        <button type="button" onClick={() => zoomBy(1.25)} aria-label={t("player.zoomIn")} disabled={view.scale >= 6}><ZoomIn aria-hidden="true" /></button>
        <button type="button" onClick={() => setView({ scale: 1, x: 0, y: 0 })} aria-label={t("player.zoomReset")}><RotateCcw aria-hidden="true" /></button>
        <button type="button" onClick={onClose} aria-label={t("common.close")}><X aria-hidden="true" /></button>
      </div>
      <p className="media-zoom-hint">{t("player.zoomHint")}</p>
    </div>,
    document.body,
  );
}

/**
 * @param {(answers: unknown[]) => Promise<object>} onSubmitQuiz  nộp câu trả lời,
 *   trả `{ passed, score, correct, total, passPercent, review }` do máy chủ chấm.
 */
export default function LessonPlayer({ course, onExit, onSubmitQuiz, onNextLesson, plan = null, lesson = 0, onLessonDone, onNextPart }) {
  const { t, lang } = useEduText();
  const part = plan?.[lesson] || null;
  const slidePart = Boolean(part && !part.quiz);
  const lessonLabel = plan ? { n: lesson + 1, total: plan.length } : null;
  const trackId = plan ? `${course.id}@${lesson}` : course.id;
  const steps = useMemo(() => buildSteps(course, t, plan, lesson), [course, lang, plan, lesson]); // eslint-disable-line react-hooks/exhaustive-deps -- t đổi theo lang
  const [zoomOpen, setZoomOpen] = useState(false);
  const firstCheck = steps.findIndex((step) => step.kind === "check");
  // Câu trả lời không lưu qua lần tải lại, nên quay về giữa bài trắc nghiệm thì
  // làm lại từ câu đầu — nộp với ô trống chỉ tốn một lượt chấm vô ích.
  const resumeAt = () => {
    const saved = Math.min(readStep(trackId), Math.max(0, steps.length - 1));
    return firstCheck >= 0 && saved > firstCheck ? firstCheck : saved;
  };
  const [index, setIndex] = useState(resumeAt);
  const [answers, setAnswers] = useState({});
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [result, setResult] = useState(null);
  const [reward, setReward] = useState({ stars: 3 });
  const [submitting, setSubmitting] = useState(false);
  // Sao và chuỗi đúng của lượt chơi này. Mỗi trò tính sao một lần; quay lại chơi nữa không cộng thêm.
  const [play, setPlay] = useState({ got: [], combo: 0, best: 0, miss: 0 });
  const [open, setOpen] = useState(1); // số miếng chữ đang hiện
  const [won, setWon] = useState(false); // trò kết bài đã xong
  const [shot, setShot] = useState({ n: 0 }); // nhân vật trên làn chiến đấu phản ứng theo người chơi
  const fire = (kind) => setShot((x) => ({ n: x.n + 1, kind }));
  // Dùng lại bộ âm của Arcade: tổng hợp bằng Web Audio, không tải tệp nào.
  // Âm thanh tắt được và nhớ lựa chọn trên máy — học ở thư viện, lớp học thì cần im.
  const sound = useArcadeSound();
  const [muted, setMuted] = useState(() => {
    try { return localStorage.getItem(SOUND_KEY) === "off"; } catch { return false; }
  });
  const sfx = (name) => { if (!muted) sound[name](); };
  const toggleSound = () => setMuted((current) => {
    try { localStorage.setItem(SOUND_KEY, current ? "on" : "off"); } catch { /* chỉ mất lựa chọn */ }
    return !current;
  });

  useEffect(() => {
    setIndex(resumeAt());
    setAnswers({});
    setDone(false);
    setResult(null);
    setPlay({ got: [], combo: 0, best: 0, miss: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ đặt lại khi đổi step/bài
  }, [trackId]);

  useEffect(() => { setOpen(1); setWon(false); }, [trackId, index]);

  // Ghi lại chỗ đang đứng, và step này là step mở gần nhất (bản đồ đọc `lastLesson`).
  useEffect(() => {
    try {
      localStorage.setItem(STEP_KEY, `${trackId}:${index}`);
      localStorage.setItem(CODER_STORAGE_KEYS.lastLesson, course.id);
    } catch {
      /* hết quota: chỉ mất chỗ đang đọc, step vẫn chạy bình thường */
    }
  }, [course.id, trackId, index]);

  if (course.draft) {
    return (
      <div className="lesson-player">
        <div className="lesson-done">
          <LessonBuddy mood="learn" size="lg" seed={1} />
          <h2>{t("player.draft")}</h2>
          <p>{course.title.replace(/^\d+\.\s*/, "")}</p>
          <div className="lesson-done-actions">
            <button type="button" onClick={onExit}>{t("player.backToMap")}</button>
          </div>
        </div>
      </div>
    );
  }

  const step = steps[Math.min(index, steps.length - 1)];
  if (!step) return null;
  const last = index >= steps.length - 1;
  const percent = steps.length ? Math.round(((index + 1) / steps.length) * 100) : 0;

  const { bites, sources } = splitBites(step.body || "");
  const more = open < bites.length;
  const gap = step.py || step.sql || step.live || step.code ? null : gapOf(step);
  const score = (right, name) => {
    if (!muted) playEduSound(right ? "right" : "wrong");
    fire(right ? "right" : "wrong");
    const id = `${index}.${name}`;
    setPlay((p) => {
      if (!right) return { ...p, combo: 0, miss: p.miss + 1 };
      if (p.got.includes(id)) return p;
      return { ...p, got: [...p.got, id], combo: p.combo + 1, best: Math.max(p.best, p.combo + 1) };
    });
  };
  const cellId = `${course.id}-${step.title}`;

  const submitQuiz = async () => {
    setSubmitting(true);
    try {
      const ordered = course.quiz.map((_, i) => answers[i]);
      const graded = await onSubmitQuiz(ordered);
      setResult(graded);
      if (graded.passed) {
        setReward({ stars: graded.score >= 100 ? 3 : graded.score >= 85 ? 2 : 1, gems: graded.alreadyCompleted ? 0 : graded.gemsEarned === undefined ? undefined : graded.gemsEarned + (graded.stageReward?.gems || 0) });
        sfx("playWin");
        fire("win");
        confetti({ particleCount: 170, spread: 105, origin: { y: 0.62 }, disableForReducedMotion: true });
      } else {
        sfx("playLose");
        fire("lose");
      }
    } catch (error) {
      notify.error(error.message || t("player.submitFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  // Hết slide của một bài nhỏ: máy chủ ghi bài + giữ lửa, rồi sang màn chúc mừng.
  const finishPart = async () => {
    setSubmitting(true);
    try {
      const stars = play.miss ? (play.miss < 3 ? 2 : 1) : 3;
      const saved = await onLessonDone?.(stars);
      setReward({ stars, gems: saved?.gems });
      sfx("playWin");
      setDone(true);
    } catch (error) {
      notify.error(error.message || t("player.submitFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  const next = () => {
    sfx("playBeep");
    if (more) {
      setOpen(open + 1);
      fire("right");
      requestAnimationFrame(() => [...document.querySelectorAll(".lesson-bite")].at(-1)?.scrollIntoView({ block: "start", behavior: "smooth" }));
      return;
    }
    if (slidePart && last) { finishPart(); return; }
    if (step.kind === "result") {
      if (result?.passed) setDone(true);
      else if (!result) submitQuiz();
      return;
    }
    // Câu trắc nghiệm cuối cùng: sang màn kết quả là nộp luôn.
    if (steps[index + 1]?.kind === "result") {
      setIndex(index + 1);
      fire("step");
      submitQuiz();
      return;
    }
    if (!last) { setIndex(index + 1); fire("step"); }
  };

  const retry = () => {
    setAnswers({});
    setResult(null);
    setIndex(firstCheck);
  };

  const ready = step.kind === "check"
    ? answers[step.index] !== undefined
    : step.kind === "result" ? !submitting && (result?.passed || !result) : !submitting;
  const kind = KIND[step.kind] || KIND.core;
  const media = step.visual
    ? <CodingVisual name={step.visual} label={step.title} />
    : step.image ? <img className="coding-shot-img" src={asset(step.image.src)} alt={step.image.alt} loading="lazy" decoding="async" /> : null;
  const KindIcon = kind.icon;

  if (done) {
    return (
      <div className="lesson-player">
        <LessonDone
          course={course}
          reward={reward}
          play={slidePart ? play : null}
          onExit={onExit}
          onNext={slidePart ? onNextPart : onNextLesson}
          lessonLabel={lessonLabel}
          nextLabel={slidePart ? t("player.nextPart") : undefined}
        />
      </div>
    );
  }

  return (
    <div className={`lesson-player is-${step.kind}`} style={{ "--step-tone": kind.tone }}>
      <header className="lesson-player-top">
        <button type="button" onClick={onExit} aria-label={t("player.exit")}>
          <X aria-hidden="true" />
        </button>
        <span className="lesson-player-track" aria-label={`${percent}%`}>
          <i style={{ width: `${percent}%` }} />
        </span>
        <span className="lesson-player-count">{lessonLabel ? `${t("player.lessonOf", lessonLabel)} · ` : ""}{index + 1}/{steps.length}</span>
        <button type="button" className="lesson-player-sound" onClick={toggleSound} aria-label={muted ? t("player.soundOn") : t("player.soundOff")} aria-pressed={!muted}>
          {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
        </button>
        {/* Góp ý ở góc mọi slide: người học nói đúng lúc họ vấp. */}
        <button type="button" className="lesson-player-flag" onClick={() => setFeedbackOpen(true)} aria-label={t("player.flag")}>
          <MessageSquareWarning aria-hidden="true" />
        </button>
      </header>
      <BattleLane left={Math.max(1, steps.length - index)} total={steps.length} shot={shot} muted={muted} />

      <main key={index} className={`lesson-player-body is-${step.kind}`} style={{ "--step-tone": kind.tone }}>
        <div className="lesson-player-head">
          <span className="lesson-player-badge" aria-hidden="true"><KindIcon /></span>
          <span className="lesson-player-kind">{t(`player.kinds.${KIND[step.kind] ? step.kind : "core"}`)}</span>
          {slidePart && play.got.length > 0 && (
            <span key={play.got.length} className="lesson-stars" aria-label={t("games.stars", { n: play.got.length })}><Star aria-hidden="true" />{play.got.length}{play.combo > 1 && <em>x{play.combo}</em>}</span>
          )}
          {step.title && <h2 className="lesson-player-title">{step.title}</h2>}
        </div>

        <div className={`lesson-player-content${media ? " has-media" : ""}`}>
          {/* Hình minh hoạ / ảnh chụp màn hình: máy tính chia đôi (hình bên trái, chữ bên phải),
              bấm vào để phóng to xem kỹ và làm theo. */}
          {media && (
            <div className="lesson-media">
              <button type="button" className="lesson-media-open" onClick={() => setZoomOpen(true)} aria-label={t("player.zoom")}>
                {media}
                <span className="lesson-media-badge" aria-hidden="true"><Maximize2 /></span>
              </button>
              {step.image?.caption && <p className="lesson-media-caption">{step.image.caption}</p>}
            </div>
          )}

          {step.body && (
            <div className="lesson-player-prose">
              {bites.slice(0, open).map((bite, i) => (
                <div key={i} className="lesson-bite">
                  {splitGap(bite, gap).map((piece, k) => (piece === null
                    ? <GapCode key="gap" gap={gap} onScore={score} />
                    : <ReactMarkdown key={k} remarkPlugins={[remarkGfm]}>{tight(piece)}</ReactMarkdown>))}
                </div>
              ))}
              {sources && !more && (
                <details className="lesson-source"><summary>{t("player.source")}</summary><ReactMarkdown remarkPlugins={[remarkGfm]}>{sources}</ReactMarkdown></details>
              )}
            </div>
          )}

          {!more && step.code && <CodeCard code={step.code.content} file={step.code.file} />}

          {!more && step.sql && <Suspense fallback={null}><SqlPlayground key={cellId} id={cellId} {...step.sql} onScore={score} /></Suspense>}
          {!more && step.py && <Suspense fallback={null}><PyPlayground key={cellId} id={cellId} {...step.py} onScore={score} /></Suspense>}
          {!more && step.live && <LiveLab key={cellId} id={cellId} live={step.live} onScore={score} />}

          {step.kind === "game" && (() => {
            const Game = { order: OrderGame, bug: BugGame, pairs: PairsGame, peek: PeekGame, gap: GapGame }[step.game.game];
            return <Game key={trackId} game={step.game} seed={trackId} onScore={score} onDone={() => { setWon(true); if (!muted) playEduSound("success"); }} />;
          })()}

          {step.kind === "check" && (
            <QuizQuestion
              question={step.question}
              index={step.index}
              value={answers[step.index]}
              onChange={(answer) => {
                sfx("playMove");
                setAnswers((current) => ({ ...current, [step.index]: answer }));
              }}
              reviewed={false}
            />
          )}

          {step.kind === "result" && (
            result
              ? <QuizReview result={result} onRetry={retry} />
              : <p className="lesson-player-lead">{submitting ? t("player.grading") : t("player.notSubmitted")}</p>
          )}
        </div>

      </main>

      {!(step.kind === "result" && result && !result.passed) && (
        <footer className="lesson-player-foot">
          {/* Quay lại slide trước để đọc lại; màn kết quả thì không (bài đã nộp). */}
          {index > 0 && step.kind !== "result" && (
            <button type="button" className="lesson-player-back" onClick={() => setIndex(index - 1)} aria-label={t("player.prev")}>
              <ArrowLeft aria-hidden="true" />
            </button>
          )}
          <button type="button" onClick={next} disabled={!ready}>
            {step.kind === "result"
              ? (result?.passed ? t("player.finish") : t("player.resubmit"))
              : steps[index + 1]?.kind === "result" ? t("player.submit") : step.kind === "check" ? t("player.nextQuestion") : more ? t("player.more") : step.kind === "game" && !won ? t("games.skip") : slidePart && last ? t("player.finishPart") : t("player.continue")}
            {step.kind === "check" ? <Check aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
          </button>
        </footer>
      )}

      {zoomOpen && media && <MediaZoom onClose={() => setZoomOpen(false)}>{media}</MediaZoom>}

      {feedbackOpen && (
        <FeedbackSheet course={course} step={step} stepIndex={index} onClose={() => setFeedbackOpen(false)} />
      )}
    </div>
  );
}
