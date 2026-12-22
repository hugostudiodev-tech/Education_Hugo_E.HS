import i18n from "../i18n/config";
import { eduLang } from "./eduText";
import { partner } from "../config/partner";

/** Ngọc — điểm tiêu được của Hugo Lab . */
const UNIT = { vi: "Ngọc", en: "gems", zh: "宝石" };
const LOCALE = { vi: "vi-VN", en: "en-US", zh: "zh-CN" };

export function gemText(n, { unit = true } = {}) {
  const lang = eduLang(partner.lang || i18n.resolvedLanguage || i18n.language);
  const value = Math.round(Number(n) || 0).toLocaleString(LOCALE[lang]);
  return unit ? `${value} ${UNIT[lang]}` : value;
}

export { GemIcon } from "./GemIcon";
