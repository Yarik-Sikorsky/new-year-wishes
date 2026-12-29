// «Друг пише побажання» двома гравцями на справжньому коді Firebase в емуляторі. Запускається разом із npm run test:login; у GitHub Actions працює автоматично
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createPhones } from "./phones.mjs";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rules = await readFile("firestore.rules", "utf8"), old = rules.replace(/ {6}\/\/ Друг пише побажання[\s\S]*?\n(?= {6}\/\/ Особливе побажання)/, ""); // правила, які були до цієї фічі
assert.ok(!old.includes("/writing/") && old.includes("/gifts/"));
const useRules = async (content) => { const r = await fetch("http://127.0.0.1:8181/emulator/v1/projects/demo-wishes:securityRules", { method: "PUT", body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content }] } }) }); assert.ok(r.ok, await r.text()); };
// Сцена намальована, тож тест підглядає, що їй сказали
const { phone, admin, errors, stop } = await createPhones({ port: 8096, prefix: "pyshe", files: { "/js/app.js": (s) => { const t = s.replace("(ids) => scene.writers(ids), (id) => scene.threw(id)", "(ids) => { window.writers = ids; scene.writers(ids); }, (id) => { (window.threw ??= []).push(id); scene.threw(id); }"); assert.notEqual(t, s); return t; } } });
const sees = (p, n) => p.page.waitForFunction((n) => (window.writers ?? []).length === n, { timeout: 15000 }, n).catch(async () => { throw new Error(`Чекали, що пише ${n}, є ${JSON.stringify(await p.page.evaluate(() => window.writers))}`); });
const threw = (p, n) => p.page.waitForFunction((n) => (window.threw ?? []).length === n, { timeout: 15000 }, n).catch(async () => { throw new Error(`Чекали записок ${n}, є ${JSON.stringify(await p.page.evaluate(() => window.threw))}`); });

try {
  // 0. Нових правил ще немає: двоє сідають і кидають побажання, як завжди
  await useRules(old);
  const a = await phone(), b = await phone();
  await a.open(); await a.click("Почати гру"); await a.sit("Оля"); await a.wish("Перше", 1);
  const id = await a.page.evaluate(() => location.hash.slice(1));
  await b.open("#" + id); await b.has("Зібрати котика"); await b.click("Зібрати котика"); await b.sit("Тарас"); await b.wish("Без блокнота", 1);
  assert.equal((await admin(`rooms/${id}/writing`)).length, 0); await sees(a, 0);

  // 1. Правила є: Тарас пише, Оля бачить його котика з блокнотом, сам він свого ні
  await useRules(rules);
  for (const p of [a, b]) { await p.page.reload(); await p.has("Мої: 1"); }
  await b.page.type("#text", "Таємне"); await sees(a, 1); await sees(b, 0); await wait(900); await a.look("writes");
  const [taras] = await a.page.evaluate(() => window.writers);

  // 2. Кинув: блокнот зник, записка полетіла один раз
  await b.click("Кинути в шапку"); await b.has("Мої: 2"); await threw(a, 1); await sees(a, 0);
  assert.deepEqual(await a.page.evaluate(() => window.threw), [taras]);

  // 3. Швидко: написав і одразу кинув. База не відмовляє, друг теж бачить записку
  await wait(1800); await b.wish("Швидке", 3); await threw(a, 2); await sees(a, 0);

  // 4. Почав і передумав: за кілька секунд блокнот зникає, записки немає
  await wait(1800); await b.page.type("#text", "Хм"); await sees(a, 1); await sees(a, 0); assert.equal((await a.page.evaluate(() => window.threw)).length, 2);

  // 4а. Дописав, довго перечитував і лише тоді кинув: записка теж летить
  await wait(1800); await b.page.type("#text", " добре"); await sees(a, 1); await sees(a, 0); await b.click("Кинути в шапку"); await b.has("Мої: 4"); await threw(a, 3);

  // 5. Пишуть обоє: кожен бачить лише іншого
  await wait(1800); await b.page.type("#text", "м"); await a.page.type("#text", "І я"); await sees(a, 1); await sees(b, 1);
  assert.notDeepEqual(await a.page.evaluate(() => window.writers), await b.page.evaluate(() => window.writers));

  // 6. Хто зайшов пізніше, старих записок не бачить. У базі лише стан і час
  await a.page.reload(); await a.has("Мої: 1"); await wait(2500); assert.equal(await a.page.evaluate(() => (window.threw ?? []).length), 0);
  const kept = await admin(`rooms/${id}/writing`); assert.equal(kept.length, 2);
  for (const d of kept) assert.deepEqual(Object.keys(d.fields).sort(), ["at", "state"]);
  assert.ok(!/Таємне|Швидке|Хм|Тарас|Оля/.test(JSON.stringify(kept)));
  assert.deepEqual(errors, []);
  console.log("друг пише побажання: усе пройшло");
} finally { await stop(); }
