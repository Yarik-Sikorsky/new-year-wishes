import test from "node:test";
import assert from "node:assert/strict";
import { cut, list } from "../site/js/fit.js";
const g = { measureText: (t) => ({ width: [...t].length * 10 }) }; // кожна літера 10

test("ім'я, що вміщується, не змінюється, завдовге закінчується трьома крапками", () => {
  assert.equal(cut(g, "Оля", 30), "Оля");
  assert.equal(cut(g, "Олександра-Вікторія", 100), "Олександр…");
  assert.equal(cut(g, "Анна Марія", 60), "Анна…"); // без пробілу перед крапками
  assert.equal(cut(g, "🐱🐱🐱🐱", 30), "🐱🐱…");
});
test("список імен: усі, а не вміщуються, то кома й три крапки", () => {
  assert.equal(list(g, ["Оля", "Макс"], 90), "Оля, Макс");
  assert.equal(list(g, ["Оля", "Макс", "Тарас", "Софія"], 150), "Оля, Макс, …");
  assert.equal(list(g, ["Олександра-Вікторія", "Макс"], 100), "Олекса…, …");
  assert.equal(list(g, ["Оля"], 100), "Оля"); assert.equal(list(g, [], 100), "");
});
test("жоден список не ширший за своє місце", () => {
  const names = ["Олександра-Вікторія Перша", "Я", "Макс", "Ще одне дуже довге ім'я тут"];
  for (let max = 60; max < 900; max += 10) for (let n = 1; n <= 4; n++) assert.ok(g.measureText(list(g, names.slice(0, n), max)).width <= max, `${n} імен у ${max}`);
});
