import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MAX_CARDS, MAX_CATS, isFull, freeSlot, honestCards } from "../site/js/fair.js";

const people = [{ id: "a", name: "Оля" }, { id: "b", name: "Тарас" }];
const card = (id, authorId, signature) => ({ id, authorId, text: "x", signature });

test("сторінка заздалегідь вантажить ту саму версію Firebase, що й гра", () => {
  const v = (f) => readFileSync(f, "utf8").match(/firebasejs\/([\d.]+)/)[1];
  assert.equal(v("site/index.html"), v("site/js/store-firebase.js"));
});
test("опис програми для телефона: значки на місці й того розміру, що обіцяно", () => {
  const app = JSON.parse(readFileSync("site/manifest.webmanifest", "utf8"));
  assert.ok(app.icons.some((i) => i.purpose === "maskable"));
  for (const { src, sizes } of app.icons) { const png = readFileSync("site/" + src); assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src); }
});
test("підпис завжди справжній, а без підпису лишається таємницею", () => {
  assert.deepEqual(honestCards(people, [card("1", "b", "Оля"), card("2", "a", null)]).map((c) => c.signature), ["Тарас", null]);
});
test("картки прибраної людини не потрапляють у розподіл", () => {
  assert.deepEqual(honestCards(people, [card("1", "troll", null), card("2", "a", null)]).map((c) => c.id), ["2"]);
});
test("вільний номер не затирає наявну картку, а коли місць немає, його не буде", () => {
  const used = [];
  for (let i = 0; i < MAX_CARDS; i++) { const id = freeSlot("me", used); assert.ok(id && !used.includes(id)); used.push(id); }
  assert.equal(freeSlot("me", used), null);
});
test("правила бази приймають рівно стільки номерів, скільки видає гра", () => {
  const re = new RegExp(`^me${readFileSync("firestore.rules", "utf8").match(/me\(\) \+ '([^']+)'/)[1]}$`);
  for (let i = 0; i < 40; i++) assert.equal(re.test(`me_${i}`), i < MAX_CARDS, `номер ${i}`);
});
test("сімдесят перший не сяде, але той, хто вже за столом, і організатор мають місце", () => {
  assert.equal(MAX_CATS, 70);
  const cats = Array.from({ length: MAX_CATS }, (_, i) => ({ id: "p" + i, name: "К" + i }));
  assert.equal(isFull(cats, "new", "p0"), true);
  assert.equal(isFull(cats.slice(1), "new", "p1"), false);
  assert.equal(isFull(cats, "p5", "p0"), false);
  assert.equal(isFull(cats, "host", "host"), false);
});
