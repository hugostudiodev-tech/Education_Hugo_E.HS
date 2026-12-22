import { useState } from "react";
import { changeAppLanguage } from "../i18n/config";
import { EDU_LANGS } from "./eduCopy";
import { useEduText } from "./eduText";
import { playEduSound } from "./eduSound";
import { babble } from "../galaxy/voices";
import Talk from "./Talk";

/**
 * Lần đầu bấm vào học/đăng nhập: nhân vật hỏi ba câu trong đám mây — ngôn ngữ, nhóm tuổi, điều khoản (trang công khai không bị chặn).
 *
 * Làm theo luật, không theo thói quen "bấm Đồng ý hết":
 *  - Cookie: site chỉ dùng loại THIẾT YẾU (phiên đăng nhập, lưu cài đặt) — không quảng
 *    cáo, không theo dõi bên thứ ba — nên chỉ cần thông báo, không có ô bật/tắt giả.
 *    Thêm công cụ phân tích/quảng cáo sau này thì PHẢI thêm lựa chọn riêng, mặc định tắt.
 *  - Người 14–15 tuổi phải khai số điện thoại và xác nhận đã được người giám hộ cho phép.
 *  - Vị trí: KHÔNG xin. Hugo Lab không dùng vị trí; xin quyền không có mục đích là
 *    trái nguyên tắc tối thiểu hoá dữ liệu. Màn này nói rõ điều đó.
 * Ghi lại phiên bản + thời điểm đồng ý trên máy; đổi điều khoản thì tăng VERSION để hỏi lại.
 */
import { KEY, VERSION } from "./eduAccounts";
export { needsWelcome } from "./eduAccounts";


export default function EduWelcome({ onDone }) {
  const { t, lang } = useEduText();
  const [step, setStep] = useState(0);
  const [terms, setTerms] = useState(false);
  const [ageGroup, setAgeGroup] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianConsent, setGuardianConsent] = useState(false);
  const guardianValid = /^\+?[0-9][0-9 .()-]{7,20}$/.test(guardianPhone.trim());
  const canAccept = terms && (ageGroup === "16+" || (ageGroup === "14-15" && guardianValid && guardianConsent));

  const go = (next) => { setStep(next); babble("geminus", 1); };
  const accept = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: VERSION, at: new Date().toISOString(), lang, terms: true, age: true, ageGroup, guardianPhone: ageGroup === "14-15" ? guardianPhone.trim() : undefined, guardianConsent: ageGroup === "14-15" || undefined, cookies: "essential" }));
    } catch { /* không lưu được thì lần sau hỏi lại */ }
    playEduSound("success", { unlock: true });
    onDone();
  };

  const say = { 0: "sayLang", age: ageGroup === "under14" ? "under14Blocked" : ageGroup === "14-15" ? "sayGuardian" : "sayAge", terms: "sayTerms", cookies: "cookieMore" }[step];
  const pickAge = (group) => { setAgeGroup(group); if (group === "16+") go("terms"); };
  return (
    <div className="edu-welcome is-talk" role="dialog" aria-modal="true" aria-labelledby="edu-welcome-title">
      <div className="edu-welcome-talk">
        <Talk id="edu-welcome-title" say={t(`welcome.${say}`)}>{step === "terms" && <p>{t("welcome.safe")}</p>}</Talk>
        <div className="talk-picks" key={`${step}${ageGroup}`}>
          {step === 0 && EDU_LANGS.map(({ code, label }) => (
            <button key={code} type="button" lang={code} aria-pressed={code === lang} className={`talk-pick${code === lang ? " is-on" : ""}`} onClick={() => { changeAppLanguage(code); go("age"); }}>{label}</button>
          ))}
          {step === "age" && ageGroup !== "14-15" && [["16+", "age16"], ["14-15", "age1415"], ["under14", "ageUnder14"]].map(([group, key]) => (
            <button key={group} type="button" aria-pressed={ageGroup === group} className={`talk-pick${ageGroup === group ? " is-on" : ""}`} onClick={() => pickAge(group)}>{t(`welcome.${key}`)}</button>
          ))}
          {step === "age" && ageGroup === "14-15" && <>
            <label className="edu-welcome-field">
              <span>{t("welcome.guardianPhone")}</span>
              <input type="tel" inputMode="tel" autoComplete="tel" value={guardianPhone} onChange={(event) => setGuardianPhone(event.target.value)} placeholder={t("welcome.guardianPhoneHint")} />
            </label>
            <label className="edu-welcome-check">
              <input type="checkbox" checked={guardianConsent} onChange={(event) => setGuardianConsent(event.target.checked)} />
              <span>{t("welcome.guardianConsent")}</span>
            </label>
            <button type="button" className="edu-btn edu-btn--wide" disabled={!guardianValid || !guardianConsent} onClick={() => go("terms")}>{t("welcome.next")}</button>
          </>}
          {step === "terms" && <>
            <label className="edu-welcome-check">
              <input type="checkbox" checked={terms} onChange={(event) => setTerms(event.target.checked)} />
              <span>
                {t("welcome.termsA")} <a href="/terms">{t("common.terms")}</a> {t("login.agreeAnd")}{" "}
                <a href="/privacy">{t("login.policy")}</a>{t("welcome.termsB")}
              </span>
            </label>
            <button type="button" className="edu-btn edu-btn--wide" disabled={!canAccept} onClick={accept}>{t("welcome.accept")}</button>
            <button type="button" className="talk-link" onClick={() => setStep("cookies")}>{t("welcome.cookieMore")}</button>
          </>}
          {/* Danh sách đúng những gì site đặt — thêm cookie/khoá lưu mới thì phải thêm vào welcome.cookieList. */}
          {step === "cookies" && (
            <dl className="edu-welcome-list">
              {t("welcome.cookieList").map(([name, kind, why]) => (
                <div key={name}><dt>{name} <small>· {kind}</small></dt><dd>{why}</dd></div>
              ))}
            </dl>
          )}
          {step !== 0 && (
            <button type="button" className="talk-link" onClick={() => { if (step === "age") { if (ageGroup === "14-15") setAgeGroup(""); else setStep(0); } else setStep(step === "cookies" ? "terms" : "age"); }}>{t("welcome.prev")}</button>
          )}
        </div>
      </div>
    </div>
  );
}
