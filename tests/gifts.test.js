import test from "node:test";
import assert from "node:assert/strict";
import { WISHES, keepGift, myGift } from "../site/js/gifts.js";

const box = (start) => { const m = new Map(start); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test("особливе побажання зберігається окремо для кожного столу", () => {
  const s = box(); keepGift(s, "a", 0); keepGift(s, "b", 3);
  assert.equal(myGift(s, "a"), 0); assert.equal(myGift(s, "b"), 3); assert.equal(myGift(s, "c"), null);
});
test("зіпсоване сховище й невідомий номер не ламають результати", () => {
  assert.equal(myGift(box([["kotoshapka.gift", "{зламано"]]), "x"), null);
  for (const bad of [99, -1, "length", null]) assert.equal(myGift(box([["kotoshapka.gift", JSON.stringify({ x: bad })]]), "x"), null);
});
test("без сховища (демо) побажання живе до закриття сторінки", () => { keepGift(null, "d", 2); assert.equal(myGift(null, "d"), 2); });
test("побажання короткі й без повторів", () => { assert.equal(new Set(WISHES).size, WISHES.length); assert.ok(WISHES.every((w) => w.length <= 90) && WISHES.length >= 3 && WISHES.length <= 100); });
