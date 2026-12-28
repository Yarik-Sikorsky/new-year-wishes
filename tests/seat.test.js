import test from "node:test";
import assert from "node:assert/strict";
globalThis.matchMedia = () => ({ matches: false });
const { seat } = await import("../site/js/scene.js");

test("місце є для кожного: від 0 до 20 друзів, телефон і комп'ютер", () => {
  for (const W of [340, 390, 475, 1500]) for (let n = 0; n <= 20; n++) {
    const s = seat(n, W);
    assert.equal(s.length, n);
    for (const c of s) assert.ok(c.x > 0 && c.x < W && c.s > 0.12, `n=${n}, W=${W}`);
  }
});
test("за повним столом ніхто не виходить за край екрана, навіть пухкі", () => {
  for (const W of [340, 390, 475, 1500]) for (let n = 7; n <= 20; n++) for (const half of [122, 150, 190])
    for (const c of seat(n, W, 180, () => half)) assert.ok(c.x - half * c.s >= 0 && c.x + half * c.s <= W, `n=${n}, W=${W}, half=${half}, x=${c.x}`);
});
test("повний стіл займає всю ширину телефона", () => {
  for (const n of [10, 15, 19]) { const x = seat(n, 390).map((c) => c.x); assert.ok(Math.min(...x) < 75 && Math.max(...x) > 315, `n=${n}`); }
});
test("до 20 друзів імена верхнього ряду, навіть над шапками, не ховаються під заголовок", () => {
  for (let n = 1; n <= 20; n++) for (const c of seat(n, 390)) assert.ok(c.t - c.s * 112 - 18 > 62, `n=${n}, t=${c.t}`);
});
