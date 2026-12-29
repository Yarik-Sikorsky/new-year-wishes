// Лічильник і сторінка статистики на справжньому коді Firebase в емуляторі. Запуск: npm run test:stats (потрібні Java 21 та інтернет; у GitHub Actions працює автоматично)
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createPhones } from "./phones.mjs";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rules = await readFile("firestore.rules", "utf8"), OWNER = /request\.auth\.uid == '([^']+)'/.exec(rules)[1];
const useRules = async (content) => { const r = await fetch("http://127.0.0.1:8181/emulator/v1/projects/demo-wishes:securityRules", { method: "PUT", body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content }] } }) }); assert.ok(r.ok, await r.text()); };
const old = rules.replace(/ {4}\/\/ Лічильник гри[\s\S]*?\n(?= {4}match \/rooms)/, ""); // правила, які були до лічильника
assert.ok(!old.includes("/stats/") && old.includes("/rooms/"));
// На localhost і в автоматичних перевірках гра нічого не рахує, тому адреса тут інша. Час столів розширено, щоб тест працював і після свята
const { phone, admin, errors, stop } = await createPhones({ port: 8097, host: "kotoshapka.test", prefix: "stats",
  files: { "/js/stats.js": (s) => { const t = s.replace("Date.UTC(2026, 11, 31, 10)", "0").replace("Date.UTC(2027, 0, 1, 12)", "8e15").replace("5000 + Math.random() * 55000", "200"); assert.notEqual(t, s); return t; } },
  args: ["--host-resolver-rules=MAP kotoshapka.test 127.0.0.1", "--unsafely-treat-insecure-origin-as-secure=http://kotoshapka.test:8097", "--disable-blink-features=AutomationControlled"] });
const plain = (v) => { const [k, x] = Object.entries(v)[0]; return k === "mapValue" ? Object.fromEntries(Object.entries(x.fields ?? {}).map(([a, b]) => [a, plain(b)])) : k === "arrayValue" ? (x.values ?? []).map(plain) : k === "integerValue" ? Number(x) : x; };
const records = async () => (await admin("stats")).map((d) => ({ uid: d.name.split("/").pop(), ...plain({ mapValue: { fields: d.fields } }) }));
const until = async (what, f) => { for (let i = 0; i < 60; i++) { const r = await f(await records()); if (r) return r; await wait(250); } throw new Error(`Не дочекалися: ${what}. Є: ${JSON.stringify(await records())}`); };
const copied = () => { Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { window.copied = t; } } }); };

try {
  // 0. Правил для лічильника ще немає: гра проходить як завжди, помилок людина не бачить
  await useRules(old);
  const z = await phone();
  await z.open("?from=threads-1"); await z.has("Почати гру"); await wait(1800); await z.click("Почати гру"); await z.sit("Старий"); await z.wish("Без лічильника", 1);
  assert.equal((await records()).length, 0); assert.ok(!/ще налаштовується|Не вдалося/.test(await z.page.evaluate(() => document.body.innerText)));

  // 1. Прийшла з допису: накрила стіл, сіла, кинула два побажання, покликала друзів
  await useRules(rules);
  const a = await phone(copied);
  await a.open("?from=threads-1"); await a.has("Почати гру"); assert.equal(await a.page.evaluate(() => location.search), "");
  await a.click("Почати гру"); await a.sit("Секретна Оля"); await a.wish("Таємний текст", 1); await a.wish("Ще один", 2);
  const id = await a.page.evaluate(() => location.hash.slice(1));
  await a.click("Запросити друзів"); await a.page.waitForFunction(() => window.copied); assert.ok((await a.page.evaluate(() => window.copied)).endsWith(`http://kotoshapka.test:8097/?from=druh#${id}`));
  const first = await until("запис першого гравця", (l) => l.find((r) => r.src === "threads-1" && r.invite && r.seats?.[id] === 2));
  assert.deepEqual(first.own, [id]); assert.deepEqual(Object.values(first.thrown), [2]); assert.ok(first.first && first.cat && first.sat && first.wish && first.ms > 0 && first.days.length === 1); assert.match(first.dev, /^[a-z]+-chrome$/);
  // Оновила сторінку: джерело те саме, хоч в адресі вже номер столу
  await a.page.reload(); await a.has("Мої: 2"); await wait(2500); assert.equal((await records()).find((r) => r.uid === first.uid).src, "threads-1");

  // 2. Друг за запрошенням, навіть якщо в адресі ще й час і чужа позначка
  const b = await phone();
  await b.open(`?at=2030-01-01T00:00&from=reklama-1#${id}`); await b.has("Зібрати котика"); assert.equal(await b.page.evaluate(() => location.search + location.hash), `?at=2030-01-01T00:00#${id}`);
  await b.click("Зібрати котика"); await b.sit("Тарас"); await b.wish("Від Тараса", 1);
  await until("запис друга", (l) => l.find((r) => r.src === "druh" && r.seats?.[id] === 1 && !r.own));

  // 3. Свій пристрій, тестова гра: не рахуються, і браузер це пам'ятає
  const n = await phone(); await n.open("?nostat"); await n.has("Почати гру"); await n.open(`#${id}`); await n.has("Зібрати котика"); await wait(2000);
  const t = await phone(); await t.open("?demo&from=instagram"); await t.has("Ваше побажання"); assert.equal(await t.page.evaluate(() => location.search), "?demo"); await wait(2000);
  assert.equal((await records()).length, 2);

  // 4. Гість перейшов до акаунта Google, яким уже грають: старий запис позначено
  await a.tables(); await a.click("Увійти через Google"); await a.has("Столи збережено");
  const c = await phone(); await c.open(`#${id}`); await c.has("Зібрати котика"); await c.click("Зібрати котика"); await c.sit("Гість"); await until("запис гостя", (l) => l.length === 3 && l.every((r) => r.sat));
  await c.tables(); await c.click("Увійти через Google"); await c.has("З поверненням!"); await c.click("Перенести"); await c.has("Столи збережено");
  await until("позначка moved", (l) => l.filter((r) => r.moved === true).length === 1);

  // 5. Шапка відкрилася: час побачили, «Поділитися» пораховано
  const done = await fetch(`http://127.0.0.1:8181/v1/projects/demo-wishes/databases/(default)/documents/rooms/${id}?updateMask.fieldPaths=drawAt`, { method: "PATCH", headers: { authorization: "Bearer owner", "content-type": "application/json" }, body: JSON.stringify({ fields: { drawAt: { timestampValue: new Date(Date.now() - 4000).toISOString() } } }) });
  assert.ok(done.ok);
  await b.page.reload(); await b.has("Усі результати"); await b.click("Усі результати"); await b.page.waitForSelector("#foto:not([hidden])"); await b.page.click("#foto .shut"); await b.has("Кому що дісталося");
  await until("час відкриття", (l) => l.find((r) => r.src === "druh" && r.open?.[id] >= 0 && r.open[id] < 120));
  const share = await b.page.$(".me .shr"); assert.ok(share); await share.click(); await wait(2500); await b.click("Надіслати"); await until("поділитися", (l) => l.find((r) => r.src === "druh" && r.share));

  // 6. У записах немає ні імен, ні текстів, ні пошти
  assert.ok(!/Оля|Тарас|Гість|Таємний|Від |@|example/.test(JSON.stringify(await records())));

  // 7. Сторінка статистики: чужому відмовляє база, власник бачить цифри
  const s = await phone(copied); await s.page.setViewport({ width: 360, height: 800 });
  await s.open("stat.html"); await s.has("Лише для власника"); await s.click("Увійти через Google"); await s.has("Немає доступу"); await s.look("denied");
  const owner = await s.page.$eval("code", (e) => e.textContent); assert.match(owner, /^[A-Za-z0-9]{10,}$/);
  await useRules(rules.replace(OWNER, owner)); await s.page.reload(); await s.has("Живі столи"); await s.has("Друг покликав"); await s.has("threads-1");
  const text = await s.page.evaluate(() => document.body.innerText); assert.match(text, /1 із 1/); assert.ok(!text.includes(id));
  assert.ok(await s.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await s.page.screenshot({ path: "shots/stats-page.png", fullPage: true });
  await s.click("Скопіювати звіт"); await s.page.waitForFunction(() => window.copied); const reportText = await s.page.evaluate(() => window.copied); assert.match(reportText, /Живі столи: 1 із 1/); assert.ok(!reportText.includes(id));
  await s.click("Вчора"); await s.has("Ті, хто цього дня прийшов уперше"); await s.click("Оновити"); await s.has("Живі столи");
  assert.deepEqual(errors, []);
  console.log("лічильник і сторінка статистики: усе пройшло");
} finally { await stop(); }
