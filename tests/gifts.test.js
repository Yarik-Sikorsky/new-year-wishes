import test from "node:test";
import assert from "node:assert/strict";
import { WISHES, keepGift, myGifts } from "../site/js/gifts.js";

const box = (start) => { const m = new Map(start); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test("особливе побажання зберігається окремо для кожного столу", () => {
  const s = box(); keepGift(s, "a", 0); keepGift(s, "b", 3);
  assert.deepEqual(myGifts(s, "a"), [0]); assert.deepEqual(myGifts(s, "b"), [3]); assert.deepEqual(myGifts(s, "c"), []);
});
test("зіпсоване сховище й невідомий номер не ламають результати", () => {
  assert.deepEqual(myGifts(box([["kotoshapka.gift", "{зламано"]]), "x"), []);
  for (const bad of [99, -1, "length", null, [99, "0"], { 0: 1 }]) assert.deepEqual(myGifts(box([["kotoshapka.gift", JSON.stringify({ x: bad })]]), "x"), []);
});
test("без сховища (демо) побажання живе до закриття сторінки", () => { keepGift(null, "d", 2); assert.deepEqual(myGifts(null, "d"), [2]); });
test("побажання короткі й без повторів", () => { assert.equal(new Set(WISHES).size, WISHES.length); assert.ok(WISHES.every((w) => w.length <= 90) && WISHES.length >= 3 && WISHES.length <= 100); });
test("до трьох різних побажань; старий запис з одним номером читається", () => {
  const s = box([["kotoshapka.gift", JSON.stringify({ a: 4 })]]); assert.deepEqual(myGifts(s, "a"), [4]);
  for (const n of [4, 1, 6, 7]) keepGift(s, "a", n); assert.deepEqual(myGifts(s, "a"), [4, 1, 6]);
});
