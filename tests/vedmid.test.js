// Ведмедиці біля вікна: гра впізнає неточно намальоване сузір'я й не бачить його у випадкових дотиках.
import test from "node:test";
import assert from "node:assert/strict";
import { findBear } from "../site/js/vedmid.js";

const SKY = {
  big: [[-1.581, 0.105], [-0.904, -0.207], [-0.441, -0.101], [0.138, -0.018], [0.378, 0.409], [1.218, 0.201], [1.192, -0.388]],
  small: [[-1.586, -0.239], [-1.057, 0.049], [-0.386, 0.245], [0.33, 0.044], [0.559, 0.392], [1.244, -0.081], [0.895, -0.41]],
};
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const place = (at, k, turn, slip) => at.map(([x, y]) => ({ x: 200 + k * (x * Math.cos(turn) - y * Math.sin(turn)) + (rnd() * 2 - 1) * slip * k, y: 300 + k * (x * Math.sin(turn) + y * Math.cos(turn)) + (rnd() * 2 - 1) * slip * k }));
test("впізнає обидві: будь-який розмір, поворот і напрям, рука тремтить", () => {
  for (const id of ["big", "small"]) for (let i = 0; i < 60; i++) { const p = place(SKY[id], 40 + rnd() * 80, rnd() * 6.28, 0.18); if (i % 2) p.reverse(); const b = findBear(p); assert.ok(b.ok, `${id} ${i} ${b.off}`); assert.equal(b.id, id); }
});
test("порядок дотиків може бути довільний", () => { const p = place(SKY.big, 80, 0.3, 0.05); assert.equal(findBear([p[3], p[0], p[6], p[1], p[5], p[2], p[4]]).id, "big"); });
test("випадкові сім зір майже ніколи не стають ведмедицею", () => { let n = 0; for (let i = 0; i < 200; i++) if (findBear(Array.from({ length: 7 }, () => ({ x: rnd() * 380, y: 80 + rnd() * 400 })))?.ok) n++; assert.ok(n <= 6, `хибних: ${n} із 200`); });
test("шість зір, одна точка сім разів і крихітний ківш не рахуються", () => { assert.equal(findBear(place(SKY.big, 80, 0, 0).slice(1)), null); assert.equal(findBear(Array(7).fill({ x: 5, y: 5 })), null); assert.equal(findBear(place(SKY.big, 10, 0, 0)), null); });
