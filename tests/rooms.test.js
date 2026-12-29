import test from "node:test";
import assert from "node:assert/strict";
import { HATS, KITS, ROOMS, SHOWN, TABLES, TREES, styleCode, styleFrom } from "../site/js/rooms.js";
import { WALLS } from "../site/js/walls.js";

test("номери кімнат, столів, дерев і шапок сталі: вони лежать у базі", () => {
  assert.equal(ROOMS.join(), "Вітальня,Укрзалізниця,Нова пошта,Укрпошта,Бліндаж,Хата,Незламність,Заправка,Котомаркет,Усе по 5,Затишок,Книгарня,Кухня,Червоний вечір,Дощ і гітара,Детектив,Качалка,Лабораторія,Холодильник,Клас,Лазня");
  assert.equal(TABLES.slice(0, 14).join(), "Жовтий,Дерев'яний,Вишиванка,У клітинку,Ящики,Космічний,Піца,Офісний,Парта,Більярд,Кавун,Сир,Теніс,Мапа скарбів");
  assert.equal(TREES.slice(0, 15).join(), "Ялинка,Засніжена,Польова,Дідух,Пальма,Кактус,Гілка,Дряпка,Зі стікерів,З книжок,Із шин,Піксельна,З гантелей,Фікус,Шаурма");
  assert.equal(HATS.slice(0, 17).join(), "Капелюх,Ковпак,Вушанка,В'язана,Кухарська,Лазнева,Детективна,Випускна,Кашкет,Бейсболка,Лабораторна,Берет,Чарівна,Флісова,Козацька,Газетна,З ліхтариком");
});
test("у кожної кімнати є стіна, вікно й готовий набір, номери наборів існують", () => {
  for (let i = 1; i < ROOMS.length; i++) for (const part of ["pane", "view", "wall", "frame", "mood"]) assert.equal(typeof WALLS[i][part], "function", `${ROOMS[i]}: ${part}`);
  assert.deepEqual([...SHOWN].sort((a, b) => a - b), ROOMS.map((_, i) => i));
  for (const [name, style] of KITS) { assert.equal(name, ROOMS[style[0]]); assert.deepEqual(styleFrom(styleCode(style)), style); }
});
test("дивний вигляд із бази дає звичайну кімнату, а не помилку", () => {
  for (const bad of [undefined, null, "", "1.2.3", "a.b.c.d", "<img>", 5, {}, "1.1.1.1.1"]) assert.deepEqual(styleFrom(bad), [0, 0, 0, 0]);
  assert.deepEqual(styleFrom("99.1.99.2"), [0, 1, 0, 2]); // новий номер, якого стара гра ще не знає
});
