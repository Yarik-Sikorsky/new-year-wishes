import test from "node:test";
import assert from "node:assert/strict";
import { FOODS, MEAL, isFood, mealAt } from "../site/js/food.js";

test("порядок страв сталий: у базі лежить лише номер", () =>
  assert.deepEqual(FOODS.slice(0, 12).map((f) => f.name), ["Шаурма", "Олів'є", "Піца", "Вареники", "Оселедець", "Канапка", "Торт", "Какао", "Мандарин", "Пряник", "Цукерка", "Компот"]));
test("чужі значення з бази не ламають стіл", () => {
  assert.ok(FOODS.length <= 100 && isFood(0) && isFood(FOODS.length - 1));
  for (const n of [-1, FOODS.length, 1.5, "0", null, undefined, NaN]) assert.equal(isFood(n), false);
});
test("їдять у три укуси й опускають лапку", () => {
  assert.deepEqual([mealAt(0).bites, mealAt(0).lift], [0, 0]);
  const all = Array.from({ length: 37 }, (_, i) => mealAt(i / 10).bites); assert.deepEqual([...new Set(all)], [0, 1, 2, 3]);
  assert.ok(mealAt(MEAL).lift < 0.01);
});
