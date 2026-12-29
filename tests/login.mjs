// Вхід через Google на справжньому коді Firebase, але в емуляторі: справжньої бази не торкається.
// Запуск: npm run test:login (потрібні Java 21 та інтернет; у GitHub Actions працює автоматично)
import assert from "node:assert/strict";
import { createPhones } from "./phones.mjs";

const { phone, admin, errors, stop } = await createPhones({ port: 8098 });

try {
  // 1. Гість накриває стіл, кидає побажання, потім входить: він лишається тим самим гравцем
  const a = await phone();
  await a.open(); await a.has("Увійти через Google"); await a.look("1-home");
  await a.click("Почати гру"); await a.sit("Ярик"); await a.wish("З першого телефона", 1);
  const id = await a.page.evaluate(() => location.hash.slice(1));
  assert.equal(await a.tables(), 1); await a.look("2-guest");
  await a.click("Увійти через Google"); await a.has("Столи збережено: yaryk@example.com"); await a.look("3-signed");
  let people = await admin(`rooms/${id}/participants`);
  assert.equal(people.length, 1);
  const uid = people[0].name.split("/").pop();
  assert.equal((await admin(`users/${uid}/tables`)).length, 1);

  // 2. На другому телефоні людина вже сіла гостем, тоді ввійшла: котик один, побажання обидва в нього
  const b = await phone();
  await b.open("#" + id); await b.has("Сісти за стіл").catch(() => {}); 
  if (!(await b.page.$("#name"))) await b.page.locator("#note button.main").click();
  await b.sit("Гість"); await b.wish("З другого телефона", 1);
  assert.equal((await admin(`rooms/${id}/participants`)).length, 2);
  await b.tables(); await b.click("Увійти через Google"); await b.has("З поверненням!"); await b.look("4-merge");
  await b.click("Перенести"); await b.has("Столи збережено: yaryk@example.com");
  people = await admin(`rooms/${id}/participants`);
  assert.deepEqual(people.map((p) => [p.name.split("/").pop(), p.fields.name.stringValue]), [[uid, "Ярик"]]);
  const cards = await admin(`rooms/${id}/cards`);
  assert.deepEqual(cards.map((c) => [c.fields.text.stringValue, c.fields.authorId.stringValue]).sort(), [["З другого телефона", uid], ["З першого телефона", uid]].sort());
  await b.page.locator(".tables li button").click(); await b.has("Мої: 2");

  // 3. Новий телефон: увійшов з першої сторінки, столи на місці; вийшов, список порожній
  const c = await phone();
  await c.open(); await c.click("Увійти через Google"); await c.has("Мої столи"); await c.has("Столи збережено");
  assert.equal(await c.page.$$eval(".tables li", (e) => e.length), 1);
  await c.page.reload(); await c.has("Столи збережено");
  await c.click("Вийти"); await c.has("Вийти з акаунта?"); await c.look("5-leave"); await c.click("Вийти"); await c.has("Увійти через Google");
  assert.equal((await admin(`users/${uid}/tables`)).length, 1);
  assert.deepEqual(errors, []);
  console.log("вхід через Google: усе пройшло");
} finally { await stop(); }
