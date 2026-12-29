import test from "node:test";
import assert from "node:assert/strict";
import { deviceOf, errorKey, isReal, kyivDay, readSource, sourceOf } from "../site/js/stats.js";
import { asText, report } from "../site/js/report.js";

test("позначка джерела: читається, перевіряється й зникає з адреси, решта лишається", () => {
  const go = (s, h = "") => readSource(s, h), T = "#AbCdEfGhIjKlMnOpQrSt";
  assert.deepEqual(go("?from=threads-1"), { from: "threads-1", table: false, off: false, search: "" });
  assert.deepEqual(go("?from=druh", T), { from: "druh", table: true, off: false, search: "" });
  assert.deepEqual(go("?at=2026-12-31T23:00&from=reklama-1", T), { from: "reklama-1", table: true, off: false, search: "?at=2026-12-31T23:00" });
  assert.equal(go("?demo&from=instagram").search, "?demo"); assert.equal(go("?from=instagram&fbclid=x").search, "?fbclid=x"); assert.equal(go("?nostat").off, true);
  for (const bad of ["?from=", "?from=Threads", "?from=threads-100", "?from=<img>", "?from=a", "?xfrom=threads-1", ""]) assert.equal(go(bad).from, null);
});
test("джерело: за столом друга завжди «druh», хто грав раніше, той «nevidomo»", () => {
  assert.equal(sourceOf({ from: null, table: true }, false), "druh"); assert.equal(sourceOf({ from: "threads-1", table: true }, false), "druh");
  assert.equal(sourceOf({ from: null, table: true }, true), "nevidomo"); assert.equal(sourceOf({ from: "threads-1", table: false }, false), "threads-1"); assert.equal(sourceOf({ from: null, table: false }, false), "nevidomo");
});
test("репетиції не рахуються, день рахується за Києвом", () => {
  assert.ok(isReal({ drawAt: Date.UTC(2026, 11, 31, 22) })); assert.ok(isReal({ drawAt: Date.UTC(2027, 0, 1, 5) }));
  assert.ok(!isReal({ drawAt: Date.UTC(2026, 11, 30, 18) })); assert.ok(!isReal({ drawAt: Date.UTC(2027, 11, 31, 22) })); assert.ok(!isReal(null));
  assert.equal(kyivDay(Date.UTC(2026, 11, 31, 21, 59)), "2026-12-31"); assert.equal(kyivDay(Date.UTC(2026, 11, 31, 22)), "2027-01-01");
});
test("пристрій і помилка: лише слова зі списку, без тексту помилки", () => {
  assert.equal(deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/22B83 Instagram 360.0"), "iphone-instagram");
  assert.equal(deviceOf("Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36"), "android-chrome"); assert.equal(deviceOf("щось"), "other-other");
  const e = Object.assign(new Error("Оля написала: секрет"), { code: "permission-denied" }); e.stack = "Error: Оля\n at f (https://kotoshapka.com.ua/js/app.js?x=1:61:5)";
  assert.equal(errorKey(e, "2026-12-29"), "2026-12-29_permission-denied_app-61"); assert.match(errorKey("рядок", "2026-12-29"), /^[a-z0-9_-]+$/); assert.match(errorKey(null, "2026-12-29"), /^[a-z0-9_-]+$/);
});
const D = Date.UTC(2026, 11, 29, 10), Y = D - 86400000;
const list = [
  { src: "threads-1", first: Y, cat: Y, sat: Y, wish: D, invite: Y, own: ["A"], seats: { A: 2 }, thrown: { "2026-12-28": 1, "2026-12-29": 1 }, dev: "iphone-instagram", ms: 2000, err: { "2026-12-29_permission-denied_app-61": 2 } },
  { src: "druh", first: D, cat: D, sat: D, seats: { A: 0, B: 1 }, own: ["B"], thrown: { "2026-12-29": 1 }, wish: D, dev: "android-chrome", ms: 1000 },
  { src: "druh", first: D, cat: D, sat: D, seats: { A: 1 }, dev: "android-chrome", ms: 3000, moved: true },
  { src: "reklama-1", first: D, dev: "android-chrome", ms: 5000 },
];
test("цифри: живі столи, шлях, джерела, фільтр за днем", () => {
  const r = report(list, null, D);
  assert.deepEqual([r.alive, r.tables, r.cats, r.newCats, r.wishes, r.grown, r.failures, r.hurt, r.alone, r.short], [1, 2, 2, 1, 3, 1, 2, 1, 1, 0]);
  assert.deepEqual(r.steps.map((s) => s.n), [3, 2, 2, 2]); assert.equal(r.worst, 1); assert.equal(r.speed, 2000); assert.equal(r.perTable, 1.5);
  assert.deepEqual(r.sources.map((s) => [s.key, s.opened, s.made, s.wished]), [["druh", 1, 1, 1], ["threads", 1, 1, 1], ["reklama", 1, 0, 0]]);
  const d = report(list, "2026-12-29", D); assert.deepEqual([d.total, d.cats, d.wishes, d.failures, d.alive], [2, 1, 2, 2, 1]);
  assert.deepEqual([report([], null, D).empty, r.empty], [true, false]);
});
test("чужі дані не ламають сторінку й не потрапляють у звіт", () => {
  const junk = [null, 5, "x", {}, { first: "вчора", src: { a: 1 }, own: "A", seats: [1], thrown: { x: "5" }, err: 7, open: null, dev: 5 }, { first: D, src: "<img src=x>", seats: { "<b>": 9e9, C: -1, E: 21 }, thrown: { "2026-12-29": 1.5 }, dev: "constructor-__proto__", ms: "швидко", err: { "2026-12-29_щось_<b>": 1 } }, ...list];
  const r = report(junk, null, D); assert.equal(r.alive, 1); assert.equal(r.wishes, 3); assert.equal(r.errors.at(-1).where, "Інший пристрій");
  const text = asText(report(list, null, D), "увесь час"); assert.match(text, /Живі столи: 1 із 2/); assert.ok(!/\bA\b|\bB\b/.test(text)); assert.match(asText(report([], null, D), "сьогодні"), /ще немає даних/);
});
