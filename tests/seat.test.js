import test from "node:test";
import assert from "node:assert/strict";
globalThis.matchMedia = () => ({ matches: false });
const { seat, pickCats } = await import("../site/js/scene.js");

test("місце є для кожного: від 0 до 20 друзів, телефон і комп'ютер", () => {
  for (const W of [340, 390, 475, 1500]) for (let n = 0; n <= 20; n++) {
    const s = seat(n, W);
    assert.equal(s.length, n);
    for (const c of s) assert.ok(c.x > 0 && c.x < W && c.s > 0.12, `n=${n}, W=${W}`);
  }
});
test("до 14 друзів імена верхнього ряду не ховаються за край екрана", () => {
  for (let n = 1; n <= 14; n++) for (const c of seat(n, 390)) assert.ok(c.t - c.s * 50 - 18 > 100, `n=${n}, t=${c.t}`);
});
test("до 15 учасників коти не повторюються, порядок списку не важливий", () => {
  const ids = Array.from({ length: 15 }, (_, i) => "u" + i), a = pickCats(ids), b = pickCats([...ids].reverse());
  assert.equal(new Set(a.values()).size, 15);
  for (const id of ids) assert.equal(a.get(id), b.get(id));
});
