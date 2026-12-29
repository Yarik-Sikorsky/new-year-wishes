import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { VOICES } from "../site/js/sound.js";
import { PARTS, fromCode, lookOf, pickCats, randomCat, toCode, toOldCode } from "../site/js/cats.js";

test("котик переживає збереження в базі без змін", () => {
  for (let i = 0; i < 500; i++) { const cat = randomCat(), code = toCode(cat); assert.match(code, /^[a-m]{7}$/); assert.deepEqual(fromCode(code), cat); }
});
test("зіпсований запис не ламає гру: кіт усе одно є, і щоразу той самий", () => {
  for (const cat of [undefined, null, "", "zzzzzzz", "abcdefz", "12", "abcdef", 123456, {}]) {
    assert.equal(fromCode(cat), null);
    const [a, b] = [pickCats([{ id: "u1", cat }]), pickCats([{ id: "u1", cat }])];
    assert.deepEqual(a.get("u1"), b.get("u1")); assert.match(a.get("u1").col, /^#/);
  }
});
test("зібраний котик важливіший за випадкового", () => assert.deepEqual(pickCats([{ id: "u1", cat: "202201" }]).get("u1"), lookOf(fromCode("202201"))));
test("у кожної риси 12 варіантів (шапок і личок 13), назви не повторюються", () => { for (const [k, list] of Object.entries(PARTS)) { assert.equal(list.length, k === "coat" ? 4 : k === "hat" || k === "whisk" ? 13 : 12); assert.equal(new Set(list).size, list.length); } });
test("кожен голос має свій запис і переживає збереження", () => {
  assert.equal(PARTS.voice.length, VOICES);
  PARTS.voice.forEach((_, voice) => { const cat = { ...fromCode("2022010"), voice }, code = toCode(cat); assert.match(code, /^[a-m]{7}$/); assert.deepEqual(fromCode(code), cat); assert.ok(existsSync(new URL(`../site/sounds/meow${voice}.mp3`, import.meta.url))); });
});
test("котики зі старими цифровими рядками не змінилися", () => {
  assert.deepEqual(fromCode("1322455"), { size: 1, color: 3, coat: 2, eyes: 2, whisk: 4, hat: 5, voice: 5 });
  assert.equal(fromCode("202201").voice, 1); assert.deepEqual([fromCode("6322451").size, fromCode("6322451").voice], [1, 11]);
});
test("без вибору коти в різних людей різні", () => {
  const people = Array.from({ length: 15 }, (_, i) => ({ id: "u" + i }));
  assert.ok(new Set([...pickCats(people).values()].map((c) => JSON.stringify(c))).size >= 14);
});

test("котик без голосу (шість цифр) лишається собою й завжди має той самий голос", () => {
  const { voice, ...rest } = fromCode("202201"); assert.deepEqual(rest, (({ voice: _, ...r }) => r)(fromCode("2022010")));
  assert.equal(fromCode("202201").voice, voice); assert.ok(voice >= 0 && voice < PARTS.voice.length);
});
test("нові котики без візерунка", () => { for (let i = 0; i < 50; i++) assert.equal(randomCat().coat, 0); });
test("для старих правил бази кожен новий котик має цифровий рядок із тим самим голосом", () => {
  for (let i = 0; i < 500; i++) { const cat = randomCat(), code = toOldCode(cat); assert.match(code, /^[0-9]{7}$/); assert.equal(fromCode(code).voice, cat.voice); }
  assert.deepEqual(fromCode(toOldCode(fromCode("1322455"))), fromCode("1322455")); // старий котик не змінюється
});
