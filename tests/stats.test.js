import test from "node:test";
import assert from "node:assert/strict";
import { createStats, deviceOf, errorKey, isReal, kyivDay, readSource, sourceOf } from "../site/js/stats.js";
import { asText, report, tableIds, withoutTrials } from "../site/js/report.js";
import { byHour, kyivHour, midnight, pace, series } from "../site/js/dynamika.js";
import { cleanMoney, dropAd, finance, forecast, readAmount, saveAd, verdict } from "../site/js/finansy.js";
import { ceiling } from "../site/js/chart.js";
import { demoData } from "../site/js/stat-demo.js";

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

test("стерті столи пробні: зникають вони й ті, хто сидів лише за ними", () => {
  const l = [{ src: "nevidomo", first: D, cat: D, own: ["T1"], seats: { T1: 3 } }, { src: "druh", first: D, cat: D, seats: { T1: 1, B: 2 }, own: [] }, { src: "reklama-1", first: D }];
  const r = report(withoutTrials(l, new Set(["T1"])), null, D); assert.deepEqual([r.tables, r.cats, r.wishes, r.total], [1, 1, 2, 2]); assert.equal(withoutTrials(l, new Set()), l);
  assert.deepEqual(tableIds([...l, null, { own: ["../users", "A".repeat(20)] }]), ["A".repeat(20)]);
});
test("динаміка: години, дні, накопичення, фільтр за джерелом, київський час", () => {
  assert.equal(midnight("2026-12-29"), Date.UTC(2026, 11, 28, 22)); assert.equal(midnight("2026-07-01"), Date.UTC(2026, 5, 30, 21)); assert.equal(kyivHour(D), 12);
  const people = list.filter((p) => !p.moved), s = series(people, "cats", "all", null, D);
  assert.deepEqual(s.slots.map((x) => [x.name, x.n, x.total]), [["28.12", 1, 1], ["29.12", 1, 2]]);
  const t = series(people, "opened", "today", null, D); assert.equal(t.slots.length, 13); assert.equal(t.length, 24); assert.deepEqual([t.slots.at(-1).n, t.slots.at(-1).total, t.slots[0].total], [2, 3, 1]);
  const three = series(people, "opened", "three", null, D); assert.equal(three.slots.reduce((a, x) => a + x.n, 0), 3); assert.equal(three.length, 24);
  assert.deepEqual(series(people, "wishes", "today", null, D).slots.map((x) => x.n), [0, 1, 2]); assert.equal(series(people, "opened", "all", "reklama", D).slots.at(-1).total, 1);
  assert.equal(series(people, "tables", "all", null, D).slots.at(-1).total, 2); assert.equal(byHour(people)[12].n, 3); assert.deepEqual(pace(people, "opened", D), { today: 2, then: 1, yesterday: 1 });
  assert.equal(series([], "cats", "all", null, D).slots.length, 1); assert.deepEqual([0, 1, 3, 7, 23, 100, 101].map(ceiling), [2, 2, 4, 10, 40, 100, 200]);
});
test("гроші: ціни, друзі від реклами, порожні й погані значення", () => {
  const people = [{ src: "reklama-1", first: D, cat: D, wish: D, own: ["R"], seats: { R: 1 } }, { src: "reklama-1", first: D }, { src: "druh", first: D, cat: D, seats: { R: 2 }, own: ["R2"] }, { src: "druh", first: D, cat: D, seats: { R2: 1 } }, { src: "druh", first: D, cat: D, seats: { чужий: 1 } }, { src: "threads-1", first: D, cat: D }];
  let m = saveAd(cleanMoney({}), "reklama-1", { spent: 4, shows: 1000, clicks: 10 }, "2026-12-29"); m = saveAd(m, "reklama-1", { spent: 6, shows: 2000, clicks: 20 }, "2026-12-30");
  const f = finance(people, { ...m, jar: 84, rate: 42, other: 1 }), a = f.ads[0];
  assert.deepEqual([a.spent, a.opened, a.cats, a.catsAll, a.friends, a.tables, a.alive], [6, 2, 1, 3, 2, 2, 1]); assert.deepEqual([a.perOpen, a.perCat, a.perCatAll, a.perAlive, a.perThousand, a.perClick, a.ctr, a.arrived], [3, 6, 2, 6, 3, 0.3, 0.01, 0.1]);
  assert.deepEqual([f.costs, f.income, f.balance], [7, 2, -5]); assert.deepEqual(forecast(f, 12), { opened: 4, cats: 2, alive: 2 }); assert.match(verdict(f)[0], /замало/);
  const none = finance(people, null); assert.deepEqual([none.total.spent, none.total.perCat, none.unpaid, none.balance], [0, null, ["reklama-1"], null]); assert.equal(forecast(none, 5), null); assert.equal(finance(people, { jar: 100 }).income, null);
  assert.deepEqual(dropAd(m, "reklama-1").ads, {}); assert.deepEqual(["7,5", " 1 200 ", "", "-3", "сім", "1.2.3"].map(readAmount), [7.5, 1200, null, undefined, undefined, undefined]);
  assert.deepEqual(cleanMoney({ ads: { "<b>": { days: { "2026-12-30": 1 } }, "reklama-2": { days: { x: 1, "2026-12-30": -1 } } }, jar: "багато", rate: 0 }), { ads: {}, jar: null, other: null, rate: null });
  // Двоє запросили одне одного: пошук першого джерела не зациклюється
  finance([{ src: "druh", own: ["X"], seats: { Y: 1 } }, { src: "druh", own: ["Y"], seats: { X: 1 } }], m);
});
test("приклад без бази рахується, як справжні записи", () => { const d = demoData(D), r = report(d.list, null, D), f = finance(d.list, d.money); assert.ok(r.cats > 30 && r.alive > 5 && f.total.alive > 0 && r.wishes > 50); });

test("вхід через Google: рахує людей, старий запис після переходу не враховує", () => {
  const l = [{ src: "nevidomo", first: Y, google: D }, { src: "druh", first: D, google: D, moved: true }, { src: "druh", first: D, google: "так" }]; assert.equal(report(l, null, D).google, 1); assert.equal(report(l, "2026-12-28", D).google, 0); assert.match(asText(report(l, null, D), "усе"), /Увійшли через Google: 1/);
});
test("старі правила відмовили у вході через Google: решта лічильника працює далі", async () => {
  const kept = globalThis.location, sent = []; Object.defineProperty(globalThis, "location", { value: { hostname: "kotoshapka.com.ua" }, configurable: true, writable: true });
  try {
    const stats = createStats({ from: "threads-1", table: false, off: false }), room = { id: "A".repeat(20), drawAt: Date.UTC(2026, 11, 31, 22) }, pause = (ms) => new Promise((r) => setTimeout(r, ms));
    stats.start({ demo: false, loadStats: async () => null, saveStats: async (x) => { if (x.stamp.includes("google")) { assert.deepEqual([x.stamp, x.set, x.union, x.maps, x.add], [["google"], {}, {}, {}, {}]); sent.push("google"); throw Object.assign(new Error(), { code: "permission-denied" }); } sent.push(x); } }, false);
    stats.google(); await pause(1500); stats.wish(room); await pause(1500);
    assert.equal(sent[1], "google"); assert.equal(sent.length, 3); assert.ok(sent[2].stamp.includes("wish"));
  } finally { Object.defineProperty(globalThis, "location", { value: kept, configurable: true, writable: true }); }
});
