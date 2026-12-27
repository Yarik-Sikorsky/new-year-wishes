import test from "node:test";
import assert from "node:assert/strict";
import { distribute, revealOrder } from "../site/js/distribute.js";

const people = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Гість ${i}` }));
const cardsBy = (counts) => counts.flatMap((n, i) =>
  Array.from({ length: n }, (_, k) => ({ id: `c${i}-${k}`, authorId: `p${i}`, text: `${i}/${k}` })));
const sizes = (hands) => hands.map((h) => h.cards.length);

test("жодна картка не губиться і не дублюється", () => {
  const cards = cardsBy([3, 1, 4, 2, 0, 5, 1]);
  const got = distribute(people(7), cards, "room").flatMap((h) => h.cards.map((c) => c.id));
  assert.deepEqual(got.sort(), cards.map((c) => c.id).sort());
});

test("розподіл рівний, а власна картка інколи повертається до автора (300 кімнат)", () => {
  let own = 0, all = 0;
  for (let r = 0; r < 300; r++) {
    const n = 3 + (r % 13);
    const hands = distribute(people(n), cardsBy(people(n).map((_, i) => 1 + ((r + i) % 3))), `room${r}`);
    for (const h of hands) for (const c of h.cards) { all++; if (c.authorId === h.participant.id) own++; }
    assert.ok(Math.max(...sizes(hands)) - Math.min(...sizes(hands)) <= 1);
  }
  assert.ok(own / all > 0.05 && own / all < 0.25, `власних ${own} із ${all}`); // чесна випадковість: близько 1/n
});

test("усі бачать однаковий результат незалежно від порядку завантаження", () => {
  const p = people(9), c = cardsBy([2, 2, 2, 2, 2, 2, 2, 2, 2]);
  assert.deepEqual(distribute(p, c, "x"), distribute([...p].reverse(), [...c].reverse(), "x"));
});

test("різні кімнати дають різний розподіл", () => {
  const p = people(9), c = cardsBy([2, 2, 2, 2, 2, 2, 2, 2, 2]);
  assert.notDeepEqual(distribute(p, c, "x"), distribute(p, c, "y"));
});

test("один автор написав усе: усім порівну, і йому теж", () => {
  assert.deepEqual(sizes(distribute(people(4), cardsBy([9, 0, 0, 0]), "x")).sort(), [2, 2, 2, 3]);
});

test("крайні випадки: нікого, без карток, один учасник, автора прибрали", () => {
  assert.deepEqual(distribute([], cardsBy([1]), "x"), []);
  assert.deepEqual(sizes(distribute(people(2), [], "x")), [0, 0]);
  assert.deepEqual(sizes(distribute(people(1), cardsBy([2]), "x")), [2]);
  assert.deepEqual(sizes(distribute(people(2), [{ id: "a", authorId: "gone" }, { id: "b", authorId: "gone" }], "x")), [1, 1]);
});

test("черга показу йде по колу й містить усі картки", () => {
  const hands = distribute(people(3), cardsBy([2, 2, 2]), "x");
  const steps = revealOrder(hands);
  assert.equal(steps.length, 6);
  assert.equal(new Set(steps.slice(0, 3).map((s) => s.participant.id)).size, 3);
});
