import { createElement } from "react";

/** Viên Ngọc 3D trong suốt (scripts/art/diamond.js); cỡ lớn thì xoay lấp lánh. Tách riêng để bộ SDK dùng được mà không kéo theo i18n. */
export function GemIcon({ size = 26 }) {
  return createElement("span", { className: `edu-gem${size >= 44 ? " is-spin" : ""}`, style: { "--gem": `${size}px` }, "aria-hidden": "true" });
}
