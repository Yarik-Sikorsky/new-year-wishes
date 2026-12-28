import test from "node:test";
import assert from "node:assert/strict";
import { PARTS, fromCode, lookOf, pickCats, randomCat, toCode } from "../site/js/cats.js";

test("котик переживає збереження в базі без змін", () => {
  for (let i = 0; i < 500; i++) { const cat = randomCat(), code = toCode(cat); assert.match(code, /^[0-9]{7}$/); assert.deepEqual(fromCode(code), cat); }
});
test("зіпсований запис не ламає гру: кіт усе одно є, і щоразу той самий", () => {
  for (const cat of [undefined, null, "", "999999", "12", "abcdef", 123456, {}]) {
    assert.equal(fromCode(cat), null);
    const [a, b] = [pickCats([{ id: "u1", cat }]), pickCats([{ id: "u1", cat }])];
    assert.deepEqual(a.get("u1"), b.get("u1")); assert.match(a.get("u1").col, /^#/);
  }
});
test("зібраний котик важливіший за випадкового", () => assert.deepEqual(pickCats([{ id: "u1", cat: "202201" }]).get("u1"), lookOf(fromCode("202201"))));
test("усі варіанти вміщуються в одну цифру", () => { for (const list of Object.values(PARTS)) assert.ok(list.length <= 10); });
test("без вибору коти в різних людей різні", () => {
  const people = Array.from({ length: 15 }, (_, i) => ({ id: "u" + i }));
  assert.ok(new Set([...pickCats(people).values()].map((c) => JSON.stringify(c))).size >= 14);
});

test("котик без голосу (шість цифр) лишається собою й завжди має той самий голос", () => {
  const { voice, ...rest } = fromCode("202201"); assert.deepEqual(rest, (({ voice: _, ...r }) => r)(fromCode("2022010")));
  assert.equal(fromCode("202201").voice, voice); assert.ok(voice >= 0 && voice < PARTS.voice.length);
});
