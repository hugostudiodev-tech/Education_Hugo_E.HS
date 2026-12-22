import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { asset } from "../../../config/partner";
import { BookOpen, Check, Code2, Database, Flag, GraduationCap, Lightbulb, Lock, NotebookPen, PenLine, Rocket, ShieldCheck, Sparkles, Star, Users, X } from "lucide-react";
import { gradeStage } from "../../../../packages/shared/stageGrading";
import { CATALOG } from "../../../../packages/courses/catalog";
import { Art, FinishIsland, HeroLive } from "../../../education/hero";
import { Cheer, JumpRun, SkyRail } from "../../../education/SkyRail";
import { useHero } from "../../../education/heroStore";
import { useEduText } from "../../../education/eduText";

/**
 * Bản đồ khoá — chuyến bay qua các hành tinh, mỗi step một hành tinh nối nhau bằng dây chòm sao.
 *
 * Mỗi chặng một vùng tinh vân màu riêng để người học thấy mình đã đi xa tới đâu. Chi tiết của chặng giấu trong
 * nút tròn "!" — bản đồ chỉ còn đường đi, không đổ chữ ra màn.
 *
 * ponytail: phong cảnh vẽ bằng gradient CSS + vài SVG nội tuyến, nhân vật là ảnh
 * WebP ~15 KB — không WebGL, không thư viện hoạt hình.
 */
// Mỗi chặng một nhân vật clay riêng (public/edu/cast-N.webp) — số lấy từ CATALOG.stageCast.
const STAGE_ICON = {
  basic: Code2, intermediate: Database, advanced: Users, security: ShieldCheck, project: Sparkles, devops: Rocket,
  "sql-basic": Database, "sql-filter": Code2, "sql-group": Users, "sql-design": Sparkles,
  "sql-write": ShieldCheck, "sql-window": Code2, "sql-perf": Rocket, "sql-capstone": Sparkles,
  "py-basic": Code2, "py-math": Database, "py-branch": Users, "py-loop": Rocket,
  "py-data": Database, "py-func": Sparkles, "py-file": ShieldCheck, "py-advanced": Rocket,
};
const STAGE_LOOK = Object.fromEntries(CATALOG.flatMap((c) => Object.entries(c.stageCast)).map(([id, cast]) => [id, { icon: STAGE_ICON[id] || Code2, mascot: `/edu/cast-${cast}.webp` }]));

// Màu đất cuối mỗi vùng — vùng sau bắt đầu từ đúng màu này để hai vùng hoà
// vào nhau thay vì cắt ngang một đường thẳng. Khớp --ground trong CSS.
const GROUND = {
  blue: "#58c13d", green: "#2fb5c9", purple: "#a3d977", pink: "#ffc861", indigo: "#262a63", orange: "#ffa94d",
  teal: "#20a39e", lime: "#8cc63f", rose: "#f783ac", midnight: "#14173a", sand: "#e0b872", aurora: "#123d3a",
};
// Mỗi chặng một nền. Chặng không ghi `tone` (khoá sau, nhiều chặng hơn) tự lấy
// theo số chặng, vòng lại khi hết — khoá bao nhiêu chặng cũng có nền riêng.
const TONES = Object.keys(GROUND);
// Màu trời (= màu nền MỘT màu của chặng ở Edu) — chặng sau chuyển màu từ màu này.
const SKY = {
  blue: "#9be15d", green: "#7fd8ee", purple: "#d9f99d", pink: "#ffe8a3", indigo: "#3b3f8f", orange: "#ffd8a8",
  teal: "#b2f2e8", lime: "#fff9db", rose: "#ffe3ec", midnight: "#1e2257", sand: "#fff4e0", aurora: "#0c2b3a",
};
const NIGHT_TONES = new Set(["indigo", "midnight", "aurora"]); // nền đêm sao
const toneOf = (stage) => (GROUND[stage?.tone] ? stage.tone : TONES[((stage?.phaseNumber || 1) - 1) % TONES.length]);

// Đường lượn: lệch trái–phải theo hình sin, mỗi chặng lượn ngược chiều chặng trước.
const offsetOf = (index, flip) => Math.round(Math.sin(index * 0.9) * 70) * (flip ? -1 : 1);


/** Sao lấp lánh và một hành tinh xa ở mép — trang trí, không bấm được. */
function Scenery({ flip }) {
  const items = [["planet", 4, 19, 50], ["star", 88, 27, 20], ["star", 10, 34, 14], ["star", 92, 44, 12], ["star", 6, 62, 18], ["star", 86, 76, 14], ["planet", 88, 90, 40]];
  return (
    <div className="cmap-scenery" aria-hidden="true">
      {items.map(([kind, x, top, w], i) => kind === "planet" ? <Art key={i} name={`planet-${(i + (flip ? 1 : 0)) % 3 + 1}`} className="cmap-deco is-planet" loading="lazy" style={{ [flip ? "right" : "left"]: `${x}%`, top: `${top}%`, "--w": `${w}px`, "--i": i }} /> : (
        <svg key={i} className={`cmap-deco is-${kind}`} style={{ [flip ? "right" : "left"]: `${x}%`, top: `${top}%`, "--w": `${w}px`, "--i": i }} viewBox="0 0 40 40">
          {<path d="M20 1c2 12 7 17 19 19-12 2-17 7-19 19-2-12-7-17-19-19 12-2 17-7 19-19Z" fill="#fff" opacity=".85" />}
        </svg>
      ))}
    </div>
  );
}

/** Nhân vật đang đi cùng đứng ở step hiện tại; vừa bay tới thì nhảy mừng. */
function Walker({ landed }) {
  const hero = useHero();
  const live = useRef(null);
  useEffect(() => {
    if (!landed) return undefined;
    const there = setTimeout(() => { live.current?.hop(0.6); live.current?.act({ gesture: "cheer", mood: "joy" }, 1500); }, 350);
    return () => clearTimeout(there);
  }, [landed]);
  return <span className="cmap-hero" aria-hidden="true"><HeroLive id={hero.active} item={hero.wear[hero.active]} live={live} /></span>;
}

/** Bảng chi tiết chặng — mở từ nút tròn "!". */
function StageSheet({ unit, assessment, onClose }) {
  const { t } = useEduText();
  // Đóng = chạy hoạt cảnh trượt xuống (CSS .is-closing) rồi mới gỡ bảng.
  const [closing, setClosing] = useState(false);
  const close = useCallback(() => setClosing(true), []);
  useEffect(() => {
    if (!closing) return undefined;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(onClose, reduce ? 0 : 220);
    return () => window.clearTimeout(timer);
  }, [closing, onClose]);
  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);
  const step = (i) => ({ style: { "--i": i } });

  return (
    <div className={`cmap-sheet-backdrop${closing ? " is-closing" : ""}`} role="presentation" onClick={close}>
      <div className={`cmap-sheet cmap-tone-${toneOf(unit)}`} role="dialog" aria-modal="true" aria-labelledby="cmap-sheet-title" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="cmap-sheet-close" onClick={close} aria-label={t("common.close")}><X aria-hidden="true" /></button>
        <small {...step(0)}>{t("common.stage", { n: unit.phaseNumber })} · {unit.rangeText}</small>
        <h2 id="cmap-sheet-title" {...step(1)}>{unit.title.replace(/^CODE \d+ · /, "")}</h2>
        <p className="cmap-sheet-tagline" {...step(2)}>{unit.intro?.tagline}</p>
        <h3 {...step(3)}>{t("map.youLearn")}</h3>
        <ul {...step(3)}>{(unit.intro?.learn || []).map((item, i) => <li key={item} {...step(i)}>{item}</li>)}</ul>
        {unit.intro?.challenge && (<><h3 {...step(5)}>{t("map.challenge")}</h3><p {...step(6)}>{unit.intro.challenge}</p></>)}
        {unit.intro?.promise && <p className="cmap-sheet-promise" {...step(7)}>{unit.intro.promise}</p>}
        {assessment.breakdown.attempts > 0 && (
          <p className="cmap-sheet-grade" {...step(8)}>{t("map.grade")} <b>{assessment.score}/100 · {assessment.gradeLabel}</b></p>
        )}
      </div>
    </div>
  );
}

function Unit({ unit, lessons, currentIndex, completedSet, onOpenLesson, focusId, focusRef, examScores, serverCompleted, lessonsDone, flip, prevTone, flying, landed, signedIn, onJump }) {
  const { t } = useEduText();
  const [sheetOpen, setSheetOpen] = useState(false);
  // Thẻ "Bắt đầu" bật ra dưới nút step khi bấm (kiểu Duolingo); bấm ra ngoài thì đóng.
  const [popId, setPopId] = useState(null);
  useEffect(() => {
    if (!popId) return undefined;
    const close = (event) => !event.target.closest?.(".cmap-node.is-pop") && setPopId(null);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [popId]);
  const look = STAGE_LOOK[unit.id] || STAGE_LOOK.basic;
  const doneCount = lessons.filter(({ course }) => completedSet.has(course.id)).length;
  const percent = lessons.length ? Math.round((doneCount / lessons.length) * 100) : 0;
  const assessment = useMemo(() => gradeStage({
    lessonIds: lessons.map(({ course }) => course.id),
    examIds: lessons.map(({ course }) => course.id),
    completedLessons: serverCompleted,
    examScores,
  }), [lessons, serverCompleted, examScores]);
  // Nhân vật bay cạnh step đang học (chặng khác: step giữa chặng), ở phía đường không lượn tới.
  const here = lessons.findIndex(({ globalIndex }) => globalIndex === currentIndex);
  const mascotAt = here >= 0 ? here : Math.floor(lessons.length / 2);

  return (
    <section
      className={`cmap-zone cmap-tone-${toneOf(unit)}${NIGHT_TONES.has(toneOf(unit)) ? " is-night" : ""}`}
      aria-labelledby={`cmap-${unit.id}`}
      style={prevTone ? { "--prev": GROUND[prevTone], "--prev-sky": SKY[prevTone] } : undefined}
    >
      <Scenery flip={flip} />

      <header className="cmap-banner">
        <div>
          <small>{t("map.stageSteps", { n: unit.phaseNumber, done: doneCount, total: lessons.length })}</small>
          <h2 id={`cmap-${unit.id}`}>{unit.title.replace(/^CODE \d+ · /, "")}</h2>
        </div>
        <button type="button" className="cmap-info" onClick={() => setSheetOpen(true)} aria-label={t("map.stageAbout", { n: unit.phaseNumber })}>!</button>
        <span className="cmap-ring" style={{ "--p": `${percent * 3.6}deg` }} aria-label={t("map.percent", { p: percent })}>
          <b>{percent}%</b>
        </span>
      </header>

      {/* data-lg-off: nút step tự lún kiểu Duolingo, không chồng thêm hiệu ứng co giãn chung của app. */}
      <ol className="cmap-path" data-lg-off>
        {lessons.map(({ course, globalIndex }, index) => {
          const done = completedSet.has(course.id);
          const current = globalIndex === currentIndex;
          const locked = !done && globalIndex > currentIndex;
          const last = index === lessons.length - 1;
          const offset = offsetOf(index, flip);
          const name = course.title.replace(/^\d+\.\s*/, "");
          // Step đang học: vòng tiến độ theo bài nhỏ đã xong (kiểu Duolingo).
          const partsDone = current && course.lessons ? Math.min(lessonsDone[course.id]?.length || 0, course.lessons - 1) : 0;
          return (
            <li
              key={course.id}
              ref={course.id === focusId ? focusRef : undefined}
              className={`cmap-node ${done ? "is-done" : current ? "is-current" : locked ? "is-locked" : "is-open"}${popId === course.id ? " is-pop" : ""}`}
              style={{ "--x": `${offset}px`, ...(partsDone ? { "--lp": `${(partsDone / course.lessons) * 360}deg` } : {}) }}
            >
              {current && <span className="cmap-bubble">{course.draft ? t("map.soon") : t("map.start")} · {course.lessons ? t("player.lessonOf", { n: partsDone + 1, total: course.lessons }) : `Step ${globalIndex + 1}`}</span>}
              <button
                type="button"
                className="cmap-hex"
                onClick={() => setPopId(popId === course.id ? null : course.id)}
                aria-label={`Step ${globalIndex + 1}: ${name}${done ? t("map.done") : locked ? t("map.locked") : ""}`}
                title={name}
              >
                <Art name={`pad-${done ? "done" : locked ? "lock" : "now"}`} className="cmap-pad" />
                <b className="cmap-num" aria-hidden="true">{globalIndex + 1}</b>
              </button>
              {current && course.lessons > 1 && <span className="cmap-parts" aria-hidden="true">{Array.from({ length: course.lessons }, (_, i) => <i key={i} className={i < partsDone ? "is-on" : ""} />)}</span>}
              {current && !flying && <Walker landed={landed} />}
              {popId === course.id && locked && (
                <div className={`cmap-pop is-jump${last ? " is-up" : ""}`} role="dialog" aria-label={name}>
                  <b>{t("play.jump.ask")}</b>
                  <span>{name}</span>
                  {signedIn ? <button type="button" disabled={course.draft} onClick={() => { setPopId(null); onJump({ to: course.id, number: globalIndex + 1 }); }}><Rocket aria-hidden="true" />{course.draft ? t("map.soon") : t("play.jump.go")}</button> : <Link to="/login">{t("play.jump.login")}</Link>}
                </div>
              )}
              {popId === course.id && !locked && (
                <div className={`cmap-pop${last ? " is-up" : ""}`} role="dialog" aria-label={name}>
                  <b>{name}</b>
                  {course.lessons && !done && <span>{t("player.lessonOf", { n: partsDone + 1, total: course.lessons })}</span>}
                  <button type="button" onClick={() => onOpenLesson(course.id)} disabled={course.draft}>
                    {course.draft ? t("map.soon") : done ? t("map.review") : `${t("map.start")} ${t("map.xp", { n: 10 })}`}
                  </button>
                  {/* Xem lại một bài nhỏ đã học (step đã qua: mọi bài; step đang học: các bài đã xong). */}
                  {course.lessons > 1 && (done || partsDone > 0) && (
                    <div className="cmap-pop-parts">
                      {Array.from({ length: done ? course.lessons : partsDone }, (_, i) => (
                        <button type="button" key={i} onClick={() => onOpenLesson(course.id, i)} aria-label={t("player.lessonOf", { n: i + 1, total: course.lessons })}>{i + 1}</button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {index === mascotAt && here < 0 && (
                <img
                  className="cmap-mascot"
                  src={asset(look.mascot)}
                  alt=""
                  width="96"
                  height="110"
                  loading="lazy"
                  decoding="async"
                  style={{ "--side": offset > 0 ? -1 : 1 }}
                />
              )}
            </li>
          );
        })}
      </ol>

      {sheetOpen && <StageSheet unit={unit} assessment={assessment} onClose={() => setSheetOpen(false)} />}
    </section>
  );
}

export default function CourseMap({ courses, stages, completedSet, currentIndex, focusId, onOpenLesson, examScores = {}, serverCompleted = [], lessonsDone = {}, signedIn = false, ready = true, onJumped }) {
  const { t } = useEduText();
  const focusRef = useRef(null);
  const units = useMemo(
    () => stages.map((stage) => ({
      stage,
      lessons: courses.slice(stage.from, stage.to).map((course, index) => ({ course, globalIndex: stage.from + index })),
    })),
    [courses, stages],
  );
  const allDone = courses.length > 0 && courses.every((course) => completedSet.has(course.id));

  // Từ lần xem trước đã qua thêm step (hoặc vừa bay vượt): nhân vật bay trong ống từ bệ cũ tới bệ mới rồi mới chúc mừng.
  const box = useRef(null);
  const stageAt = (i) => stages.findIndex((s) => i >= s.from && i < s.to);
  const [trip, setTrip] = useState(null);
  const [landed, setLanded] = useState(0);
  const [jump, setJump] = useState(null);
  const [cheer, setCheer] = useState(null);
  const jumped = useRef(0);
  const spot = `edu.heroAt.${courses[0]?.id}`;
  useEffect(() => {
    if (!ready) return; // tiến độ chưa tải về: đừng tưởng đang ở step 1
    let was = null;
    try { was = localStorage.getItem(spot); localStorage.setItem(spot, String(currentIndex)); } catch { /* không nhớ được thì đứng sẵn ở bệ mới */ }
    if (was !== null && Number(was) < currentIndex) setTrip({ from: Number(was), to: currentIndex, big: stageAt(currentIndex) !== stageAt(Number(was)) });
  }, [spot, currentIndex, ready]); // eslint-disable-line react-hooks/exhaustive-deps -- chặng không đổi trong một khoá
  const arrive = () => {
    const crossed = stageAt(trip.to) > stageAt(trip.from) ? stages[stageAt(trip.to) - 1] : null;
    if (jumped.current) setCheer({ title: t("play.jump.done"), note: t("play.jump.doneNote", { n: jumped.current }) });
    else if (crossed) setCheer({ title: t("play.jump.stage", { n: crossed.phaseNumber }), note: crossed.title.replace(/^CODE \d+ · /, "") });
    jumped.current = 0;
    setTrip(null); setLanded((n) => n + 1);
  };

  // Mở bản đồ là thấy ngay step đang học, không phải cuộn đi tìm.
  useEffect(() => {
    const node = focusRef.current;
    if (!node) return undefined;
    const frame = requestAnimationFrame(() => node.scrollIntoView({ block: "center", behavior: "auto" }));
    return () => cancelAnimationFrame(frame);
  }, [focusId]);

  return (
    <div className="cmap" ref={box}>
      <SkyRail box={box} at={currentIndex} trip={trip} onArrive={arrive} />
      {units.map(({ stage, lessons }, index) => (
        <Unit
          key={stage.id}
          unit={stage}
          lessons={lessons}
          currentIndex={currentIndex}
          completedSet={completedSet}
          onOpenLesson={onOpenLesson}
          focusId={focusId}
          focusRef={focusRef}
          examScores={examScores}
          serverCompleted={serverCompleted}
          lessonsDone={lessonsDone}
          flip={index % 2 === 1}
          flying={Boolean(trip)}
          landed={landed}
          signedIn={signedIn}
          onJump={setJump}
          prevTone={index ? toneOf(units[index - 1].stage) : undefined}
        />
      ))}

      <footer
        className={`cmap-finish${allDone ? " is-done" : ""}${units.length && NIGHT_TONES.has(toneOf(units.at(-1).stage)) ? " is-night" : ""}`}
        style={units.length ? { "--end-sky": SKY[toneOf(units.at(-1).stage)] } : undefined}
      >
        <FinishIsland />
        <strong>{allDone ? t("map.finishDone") : t("map.finishGoal")}</strong>
      </footer>
      {jump && <JumpRun {...jump} titleOf={(id) => courses.find((c) => c.id === id)?.title || id} onClose={() => setJump(null)} onPassed={(r) => { jumped.current = r.steps; setJump(null); onJumped?.(r); }} />}
      {cheer && <Cheer {...cheer} onClose={() => setCheer(null)} />}
    </div>
  );
}
