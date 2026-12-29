// Справжній код Firebase, під'єднаний до емулятора: спільне для tests/login.mjs і tests/stats.mjs. Справжньої бази не торкається.
import puppeteer from "puppeteer-core";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { extname } from "node:path";

const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".png": "image/png", ".mp3": "audio/mpeg", ".webmanifest": "application/json" };
/** Телефони для тестів на емуляторі. host: під якою адресою відкривається гра; files: { шлях: текст => текст } правки для тесту; args: параметри браузера. */
export async function createPhones({ port, host = "localhost", files = {}, args = [], prefix = "login" }) {
const site = `http://${host}:${port}/`;
const server = createServer(async (q, r) => {
  try {
    const p = new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html");
    const body = p === "/js/config.js" ? 'export const firebaseConfig = { apiKey: "fake", authDomain: "demo-wishes.firebaseapp.com", projectId: "demo-wishes" };' : files[p] ? files[p](await readFile("site" + p, "utf8")) : await readFile("site" + p);
    r.writeHead(200, { "content-type": types[extname(p)] }).end(body);
  } catch { r.writeHead(404).end(); }
}).listen(port);
await mkdir("shots", { recursive: true });
// Той самий Firebase, лише під'єднаний до емулятора; вікно Google замінено готовою відповіддю
const wrap = {
  "firebase-auth.js": (u) => `import * as A from "${u}"; export * from "${u}";
    const seen = new WeakSet(), local = (a) => { if (!seen.has(a)) { seen.add(a); A.connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true }); } return a; };
    export const getAuth = (app) => local(A.getAuth(app)), initializeAuth = (app, o) => local(A.initializeAuth(app, o));
    // Справжнє вікно Google разом із відмовою «акаунт уже зайнято» повертає пропуск, емулятор без вікна ні: додаємо
    const idToken = JSON.stringify({ sub: "g1", email: "yaryk@example.com", email_verified: true });
    export const signInWithPopup = (a) => A.signInWithCredential(a, A.GoogleAuthProvider.credential(JSON.stringify({ sub: "owner1", email: "owner@example.com", email_verified: true })));
    export const linkWithPopup = (user) => A.linkWithCredential(user, A.GoogleAuthProvider.credential(idToken)).catch((e) => { e.customData = { ...e.customData, _tokenResponse: { providerId: "google.com", oauthIdToken: idToken } }; throw e; });`,
  "firebase-firestore.js": (u) => `import * as F from "${u}"; export * from "${u}";
    const seen = new WeakSet(); export const getFirestore = (app) => { const d = F.getFirestore(app); if (!seen.has(d)) { seen.add(d); F.connectFirestoreEmulator(d, "127.0.0.1", 8181); } return d; };`,
};
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox", ...args] });
const errors = [];
async function phone(setup) {
  const page = await (await browser.createBrowserContext()).newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") console.log("консоль:", m.text().slice(0, 300)); });
  await page.setViewport({ width: 375, height: 800 });
  if (setup) await page.evaluateOnNewDocument(setup);
  await page.setRequestInterception(true);
  page.on("request", (q) => {
    const u = new URL(q.url()), make = u.host === "www.gstatic.com" && !u.search && wrap[u.pathname.split("/").pop()];
    if (make) q.respond({ status: 200, contentType: "text/javascript", headers: { "access-control-allow-origin": "*" }, body: make(q.url() + "?real") }); else q.continue();
  });
  const has = (t) => page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 15000 }, t).catch(async () => { await page.screenshot({ path: `shots/${prefix}-fail.png` }); throw new Error(`Немає тексту «${t}». Є: ${await page.evaluate(() => document.body.innerText)}`); });
  const click = (t) => page.locator(`::-p-xpath(//button[contains(., "${t}") and not(@hidden)])`).click();
  const open = async (hash = "") => { await page.goto(site + hash, { waitUntil: "domcontentloaded" }); };
  const sit = async (name) => { await page.waitForSelector("#name"); await page.type("#name", name); await click("Далі"); await has("Що береш із собою?"); await click("Сісти за стіл"); await has("Ваше побажання"); };
  const wish = async (text, n) => { await page.type("#text", text); await click("Кинути в шапку"); await has("Мої: " + n); };
  const tables = async () => { await page.evaluate(() => { location.hash = ""; }); await has("Мої столи"); return page.$$eval(".tables li", (e) => e.length); };
  return { page, has, click, open, sit, wish, tables, look: (n) => page.screenshot({ path: `shots/${prefix}-${n}.png` }) };
}
const admin = async (path) => ((await (await fetch(`http://127.0.0.1:8181/v1/projects/demo-wishes/databases/(default)/documents/${path}`, { headers: { authorization: "Bearer owner" } })).json()).documents ?? []);
return { phone, admin, errors, stop: async () => { await browser.close(); server.close(); } };
}
