// Máy nào bị coi là yếu (src/lib/device.js).
import assert from "node:assert";
globalThis.document = { documentElement: { classList: { contains: () => false } } };
const { isSlow } = await import("../../src/lib/device.js");
const f = (n, v) => Array(n).fill(v);
assert(!isSlow(f(90, 16.7)), "60 hình/giây");
assert(!isSlow(f(45, 33.3)), "tiết kiệm pin: đều 30 hình/giây");
assert(!isSlow([...f(80, 16.7), ...f(10, 200)]), "vài cú khựng lúc chuyển trang");
assert(!isSlow(f(5, 90)), "thiếu mẫu");
assert(isSlow([...f(40, 16.7), ...f(30, 36)]), "giật cục");
assert(isSlow([...f(30, 33.3), ...f(9, 66.7)]), "đang tiết kiệm pin mà vẫn rớt hình");
assert(isSlow(f(30, 50)), "chậm hẳn");
console.log("device ok");
