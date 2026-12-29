// Вхід через Google на справжньому коді Firebase, але в емуляторі: справжньої бази не торкається.
// Запуск: npm run test:login (потрібні Java 21 та інтернет; у GitHub Actions працює автоматично)
import puppeteer from "puppeteer-core";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { extname } from "node:path";
import assert from "node:assert/strict";

const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".png": "image/png", ".mp3": "audio/mpeg", ".webmanifest": "application/json" };
const server = createServer(async (q, r) => {
  try {
    const p = new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html");
    const body = p === "/js/config.js" ? 'export const firebaseConfig = { apiKey: "fake", authDomain: "demo-wishes.firebaseapp.com", projectId: "demo-wishes" };' : await readFile("site" + p);
    r.writeHead(200, { "content-type": types[extname(p)] }).end(body);
  } catch { r.writeHead(404).end(); }
}).listen(8098);
await mkdir("shots", { recursive: true });
// Той самий Firebase, лише під'єднаний до емулятора; вікно Google замінено готовою відповіддю
const wrap = {
  "firebase-auth.js": (u) => `import * as A from "${u}"; export * from "${u}";
    const seen = new WeakSet(), local = (a) => { if (!seen.has(a)) { seen.add(a); A.connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true }); } return a; };
    export const getAuth = (app) => local(A.getAuth(app)), initializeAuth = (app, o) => local(A.initializeAuth(app, o));
    // Справжнє вікно Google разом із відмовою «акаунт уже зайнято» повертає пропуск, емулятор без вікна ні: додаємо
    const idToken = JSON.stringify({ sub: "g1", email: "yaryk@example.com", email_verified: true });
    export const linkWithPopup = (user) => A.linkWithCredential(user, A.GoogleAuthProvider.credential(idToken)).catch((e) => { e.customData = { ...e.customData, _tokenResponse: { providerId: "google.com", oauthIdToken: idToken } }; throw e; });`,
  "firebase-firestore.js": (u) => `import * as F from "${u}"; export * from "${u}";
    const seen = new WeakSet(); export const getFirestore = (app) => { const d = F.getFirestore(app); if (!seen.has(d)) { seen.add(d); F.connectFirestoreEmulator(d, "127.0.0.1", 8181); } return d; };`,
};
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const errors = [];
async function phone() {
  const page = await (await browser.createBrowserContext()).newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") console.log("консоль:", m.text().slice(0, 300)); });
  await page.setViewport({ width: 375, height: 800 });
  await page.setRequestInterception(true);
  page.on("request", (q) => {
    const u = new URL(q.url()), make = u.host === "www.gstatic.com" && !u.search && wrap[u.pathname.split("/").pop()];
    if (make) q.respond({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: make(q.url() + "?real") }); else q.continue();
  });
  const has = (t) => page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 15000 }, t).catch(async () => { await page.screenshot({ path: "shots/login-fail.png" }); throw new Error(`Немає тексту «${t}». Є: ${await page.evaluate(() => document.body.innerText)}`); });
  const click = (t) => page.locator(`::-p-xpath(//button[contains(., "${t}") and not(@hidden)])`).click();
  const open = async (hash = "") => { await page.goto("http://localhost:8098/" + hash, { waitUntil: "domcontentloaded" }); };
  const sit = async (name) => { await page.waitForSelector("#name"); await page.type("#name", name); await click("Далі"); await has("Що береш із собою?"); await click("Сісти за стіл"); await has("Ваше побажання"); };
  const wish = async (text, n) => { await page.type("#text", text); await click("Кинути в шапку"); await has("Мої: " + n); };
  const tables = async () => { await page.evaluate(() => { location.hash = ""; }); await has("Мої столи"); return page.$$eval(".tables li", (e) => e.length); };
  return { page, has, click, open, sit, wish, tables, look: (n) => page.screenshot({ path: `shots/login-${n}.png` }) };
}
const admin = async (path) => ((await (await fetch(`http://127.0.0.1:8181/v1/projects/demo-wishes/databases/(default)/documents/${path}`, { headers: { authorization: "Bearer owner" } })).json()).documents ?? []);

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
} finally { await browser.close(); server.close(); }
