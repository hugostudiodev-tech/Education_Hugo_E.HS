import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Rocket } from "lucide-react";
import { asset } from "../../../config/partner";
import { shuffled } from "../../../../packages/shared/lessonPlay.js";
import { useEduText } from "../../../education/eduText";
import "./sqlPlayground.css";
import "./lessonGames.css";

/**
 * Năm trò nhỏ trong bài, đều dựng từ chính code và chữ của bài (packages/shared/lessonPlay.js):
 *   MeteorGuess  bắn thiên thạch mang đúng kết quả     GapCode   lắp mảnh code còn thiếu
 *   OrderGame    xếp dòng code thành đường bay         BugGame   tìm dòng có bọ
 *   PairsGame    nối tên với nghĩa
 * Mọi trò: chọn sai thì thử lại, không mất gì; `onScore(đúng?, tên)` để trình phát cộng sao và chuỗi.
 * ponytail: chơi để nhớ, không cộng Ngọc, nên không cần chấm lại ở máy chủ.
 */
const Title = ({ name, children }) => {
  const { t } = useEduText();
  return <p className="lg-title"><b>{t(`games.${name}`)}</b><span>{children || t(`games.${name}How`)}</span></p>;
};

/** SQL hay thụt lề sâu cho thẳng cột — trên thẻ nhỏ thì hai dấu cách là đủ. */
const shown = (line, lang) => (lang === "sql" ? line.replace(/^ {3,}/, "  ") : line);

export function MeteorGuess({ options, rows, seed, onScore, hitText = "games.meteorHit" }) {
  const { t } = useEduText();
  const list = useMemo(() => shuffled(options, seed), [options, seed]);
  const field = useRef(null);
  const [beam, setBeam] = useState(null);
  const [missed, setMissed] = useState([]);
  const [hit, setHit] = useState(null);
  const shoot = (event, option) => {
    const box = field.current.getBoundingClientRect();
    const rock = event.currentTarget.getBoundingClientRect();
    const dx = rock.left + rock.width / 2 - (box.left + box.width / 2);
    const dy = rock.top + rock.height / 2 - (box.bottom - 52);
    setBeam({ key: Date.now(), style: { "--len": `${Math.hypot(dx, dy)}px`, "--turn": `${Math.atan2(dy, dx)}rad` } });
    const right = option === options[0];
    if (right) setHit(option); else setMissed((m) => [...m, option]);
    onScore(right, "guess");
  };
  return (
    <div className="lg lg-meteor" ref={field}>
      <Title name="meteor">{t(rows ? "games.meteorRows" : "games.meteorHow")}</Title>
      <div className={`lg-sky${options.every((o) => o.length <= 8) ? " is-row" : ""}`}>
        {list.map((option, i) => (
          <button key={option} type="button" style={{ "--i": i }} disabled={Boolean(hit) || missed.includes(option)}
            className={`lg-rock${hit === option ? " is-hit" : missed.includes(option) ? " is-miss" : ""}`} onClick={(e) => shoot(e, option)}>
            <code>{rows ? t("sqlPlay.rows", { n: option }) : option}</code>
            {hit === option && <i className="lg-burst" aria-hidden="true">{Array.from({ length: 8 }, (_, k) => <b key={k} style={{ "--k": k }} />)}</i>}
          </button>
        ))}
      </div>
      {beam && <i key={beam.key} className="lg-beam" style={beam.style} aria-hidden="true" />}
      <img className="lg-ship" src={asset("/edu/buddy-practice.webp")} alt="" />
      <p className="lg-say" role="status">{hit ? t(hitText) : missed.length ? t("games.again") : ""}</p>
    </div>
  );
}

export function GapCode({ gap, onScore }) {
  const { t } = useEduText();
  const [done, setDone] = useState(false);
  const [missed, setMissed] = useState([]);
  const pick = (word) => {
    const right = word === gap.answer;
    if (right) setDone(true); else setMissed((m) => [...m, word]);
    onScore(right, "gap");
  };
  return (
    <div className={`lg lg-gap${done ? " is-done" : ""}`}>
      <Title name="gap" />
      <pre><code>{gap.before}<mark>{done ? gap.answer : "?"}</mark>{gap.after}</code></pre>
      {done ? <p className="lg-say is-ok" role="status"><Check aria-hidden="true" />{t("games.gapDone")}</p> : (
        <div className="lg-chips">
          {gap.options.map((word) => <button key={word} type="button" disabled={missed.includes(word)} onClick={() => pick(word)}><code>{word}</code></button>)}
        </div>
      )}
    </div>
  );
}

export const GapGame = ({ game, onScore, onDone }) => <GapCode gap={game.gap} onScore={(right, name) => { onScore(right, name); if (right) onDone(); }} />;

/** Đoán thử một đoạn code sắp gặp — đoán trước rồi học thì nhớ lâu hơn. */
export function PeekGame({ game, seed, onScore, onDone }) {
  return (
    <div className="lg-peek">
      <pre className="py-play-out">{game.code}</pre>
      <MeteorGuess options={game.options} seed={seed} hitText="games.peekHit" onScore={(right, name) => { onScore(right, name); if (right) onDone(); }} />
    </div>
  );
}

const tidy = (text = "") => text.split("\n").map((l) => l.trimEnd()).join("\n").trim();
/** Chạy code thật của từng khoá, trả { text } để hiện và { key } để so. */
async function runCell({ kind, stdin = "", setup = "" }, code) {
  if (kind === "js") { const r = await runJs(code); return { key: r.error ? null : tidy(r.out), text: r.error || r.out }; }
  if (kind === "py") {
    const { runPython } = await import("./PyPlayground");
    const r = await runPython(code, stdin, 20000);
    const bad = r.error || r.timeout || r.loadFail;
    return { key: bad ? null : tidy(r.out), text: r.error ? r.error.trim().split("\n").at(-1) : r.out, offline: r.loadFail || r.timeout };
  }
  const { runSql } = await import("./SqlPlayground");
  try { const r = await runSql(code, setup); return { key: JSON.stringify([r?.columns.length, r?.values]), text: `${r?.values.length ?? 0}` }; } catch (error) { return { key: null, text: error.message }; }
}

export function OrderGame({ game, onScore, onDone }) {
  const { t } = useEduText();
  const [picked, setPicked] = useState([]);
  const [state, setState] = useState({ phase: "build" });
  const full = picked.length === game.mixed.length;
  const launch = async () => {
    setState({ phase: "run" });
    // Đúng = chạy ra cùng kết quả với bản gốc: hai dòng đổi chỗ mà vẫn chạy đúng thì vẫn đúng.
    const code = picked.map((i) => game.mixed[i]).join("\n");
    const mine = await runCell(game, code);
    const want = await runCell(game, game.code);
    const right = want.key === null || want.offline ? game.code.split("\n").filter((l) => game.mixed.includes(l)).join("\n") === code : mine.key === want.key;
    setState({ phase: right ? "win" : "crash", text: mine.text });
    onScore(right, "order");
    if (right) onDone();
  };
  const tap = (i) => { if (state.phase === "run" || state.phase === "win") return; setState({ phase: "build" }); setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i])); };
  return (
    <div className={`lg lg-order is-${state.phase}`}>
      <Title name="order" />
      {state.phase === "win" ? <pre className="lg-built"><code>{picked.map((i) => game.mixed[i]).join("\n")}</code></pre> : <ol className="lg-lines">
        {game.mixed.map((line, i) => (
          <li key={line}>
            <button type="button" className={picked.includes(i) ? "is-on" : ""} onClick={() => tap(i)}>
              <b>{picked.includes(i) ? picked.indexOf(i) + 1 : ""}</b><code>{shown(line, game.lang)}</code>
            </button>
          </li>
        ))}
      </ol>}
      {state.phase === "win"
        ? <p className="lg-say is-ok" role="status"><Rocket aria-hidden="true" />{t("games.orderWin")}</p>
        : <button type="button" className="edu-btn" disabled={!full || state.phase === "run"} onClick={launch}><Rocket aria-hidden="true" />{t(state.phase === "run" ? "pyPlay.running" : "games.launch")}</button>}
      {state.phase === "crash" && <p className="lg-say is-miss" role="status">{t("games.orderMiss")} <code>{state.text || "—"}</code></p>}
    </div>
  );
}

export function BugGame({ game, onScore, onDone }) {
  const { t } = useEduText();
  const [missed, setMissed] = useState([]);
  const [found, setFound] = useState(false);
  const tap = (i) => {
    const right = i === game.at;
    if (right) { setFound(true); onDone(); } else setMissed((m) => [...m, i]);
    onScore(right, "bug");
  };
  return (
    <div className="lg lg-bug">
      <Title name="bug" />
      <ol className="lg-lines">
        {game.lines.map((line, i) => (
          <li key={i}>
            <button type="button" disabled={found || missed.includes(i)} className={found && i === game.at ? "is-bug" : missed.includes(i) ? "is-miss" : ""} onClick={() => tap(i)}>
              <b>{i + 1}</b><code>{shown(line, game.lang)}</code>
            </button>
            {found && i === game.at && <p className="lg-fix"><Check aria-hidden="true" /><code>{game.fix.trim()}</code></p>}
          </li>
        ))}
      </ol>
      <p className={`lg-say${found ? " is-ok" : ""}`} role="status">{found ? t("games.bugWin") : missed.length ? t("games.again") : ""}</p>
    </div>
  );
}

export function PairsGame({ game, seed, onScore, onDone }) {
  const { t } = useEduText();
  const right = useMemo(() => shuffled(game.pairs.map((_, i) => i), `${seed}r`), [game, seed]);
  const [from, setFrom] = useState(0);
  const [done, setDone] = useState([]);
  const [bad, setBad] = useState(null);
  const tap = (i) => {
    if (i !== from) { setBad(i); onScore(false, "pairs"); return; }
    const all = [...done, i];
    setDone(all);
    setBad(null);
    setFrom(game.pairs.findIndex((_, k) => !all.includes(k)));
    onScore(true, `pair${i}`);
    if (all.length === game.pairs.length) onDone();
  };
  return (
    <div className="lg lg-pairs">
      <Title name="pairs" />
      <div className="lg-stars" role="group">
        {game.pairs.map(([name], i) => (
          <button key={name} type="button" className={done.includes(i) ? "is-done" : from === i ? "is-on" : ""} aria-pressed={from === i} disabled={done.includes(i)} onClick={() => { setFrom(i); setBad(null); }}>{name}</button>
        ))}
      </div>
      <div className="lg-means">
        {right.map((i) => (
          <button key={i} type="button" className={done.includes(i) ? "is-done" : bad === i ? "is-miss" : ""} disabled={done.includes(i)} onClick={() => tap(i)}>
            {done.includes(i) && <b>{game.pairs[i][0]}</b>}{game.pairs[i][1]}
          </button>
        ))}
      </div>
      <p className={`lg-say${from < 0 ? " is-ok" : ""}`} role="status">{from < 0 ? t("games.pairsWin") : bad !== null ? t("games.again") : ""}</p>
    </div>
  );
}

// JavaScript của người học chạy trong Worker riêng: không đụng được trang, quá 2 giây thì dừng. Không cho gọi mạng.
const JAIL = `(()=>{for(const k of ["fetch","XMLHttpRequest","WebSocket","EventSource","importScripts","indexedDB","caches","BroadcastChannel"])try{self[k]=undefined}catch{}
const s=v=>typeof v==="string"?v:v instanceof Error?String(v):JSON.stringify(v)??String(v);const p=postMessage.bind(self);console.log=console.info=(...a)=>p({line:a.map(s).join(" ")});self.__end=()=>p({end:1})})();`.replace(/\n/g, "");
function runJs(code) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([`${JAIL}\n${code}\n;__end()`], { type: "text/javascript" }));
    const worker = new Worker(url);
    const lines = [];
    const finish = (error) => { clearTimeout(timer); worker.terminate(); URL.revokeObjectURL(url); resolve({ out: lines.join("\n"), error }); };
    const timer = setTimeout(() => finish("⏱"), 2000);
    worker.onmessage = ({ data }) => { if (data.end) finish(); else if (lines.length < 200) lines.push(data.line); };
    worker.onerror = (event) => { event.preventDefault(); finish(event.message || "Error"); };
  });
}

/** Ô thử của khoá Web: JavaScript chạy thật, HTML/CSS hiện ngay khi gõ (khung sandbox, không chạy script). */
export function LiveLab({ live, id, onScore }) {
  const { t, lang } = useEduText();
  const start = live.js ?? live.html;
  const [text, setText] = useState(start);
  const [out, setOut] = useState(null);
  const [won, setWon] = useState(false);
  const goal = useMemo(() => (live.goal ? new RegExp(live.goal) : null), [live.goal]);
  useEffect(() => { if (goal && !won && goal.test(text)) { setWon(true); onScore(true, "goal"); } }, [text]); // eslint-disable-line react-hooks/exhaustive-deps -- chỉ khi chữ đổi
  return (
    <div className="sql-play lg-live">
      <textarea value={text} spellCheck={false} autoCapitalize="off" autoCorrect="off" rows={Math.min(11, text.split("\n").length)} onChange={(e) => setText(e.target.value)} aria-label={live.js ? "JavaScript" : "HTML"} />
      {live.guess && !out && <MeteorGuess options={live.guess} seed={id} onScore={onScore} />}
      {live.html && <iframe className="lg-view" title="HTML" sandbox="" srcDoc={`<meta charset="utf-8"><style>body{font:16px system-ui;margin:12px;color:#1d1440}</style>${text}`} />}
      <div className="sql-play-bar">
        {live.js && <button type="button" className="edu-btn" onClick={async () => setOut(await runJs(text))}>{t("pyPlay.run")}</button>}
        <button type="button" className="edu-btn edu-btn--ghost" onClick={() => { setText(start); setOut(null); }}>{t("pyPlay.reset")}</button>
      </div>
      {out && <pre className="py-play-out" aria-live="polite">{out.out || (!out.error && t("pyPlay.empty"))}{out.error && <span className="sql-play-error">{out.error}</span>}</pre>}
      {(live.html || out) && <p className={`lg-tip${won ? " is-ok" : ""}`}><b>{t(won ? "games.tipDone" : "games.tip")}</b> {live.tip[lang] || live.tip.vi}</p>}
    </div>
  );
}
