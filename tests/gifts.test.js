import test from "node:test";
import assert from "node:assert/strict";
import { giftsOf, keepGift } from "../site/js/treat.js";

const box = (start) => { const m = new Map(start); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test("подарунок котика зберігається окремо для кожного столу й без повторів", () => {
  const s = box(); keepGift(s, "a", "раз"); keepGift(s, "a", "раз"); keepGift(s, "a", "два"); keepGift(s, "b", "три");
  assert.deepEqual(giftsOf(s, "a"), ["раз", "два"]); assert.deepEqual(giftsOf(s, "b"), ["три"]); assert.deepEqual(giftsOf(s, "c"), []);
});
test("зіпсоване сховище не ламає результати", () => {
  assert.deepEqual(giftsOf(box([["shapka.gifts", "{зламано"]]), "x"), []); assert.deepEqual(giftsOf(box([["shapka.gifts", '{"x":[1,"добре"]}']]), "x"), ["добре"]);
});
