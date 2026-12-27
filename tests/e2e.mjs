// Проходить гру в справжньому браузері в демо-режимі. Запуск: npm run test:e2e
import puppeteer from "puppeteer-core";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { extname } from "node:path";
import assert from "node:assert/strict";

const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript" };
const server = createServer(async (q, r) => {
  try {
    const p = new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html");
    const body = await readFile("site" + p);
    r.writeHead(200, { "content-type": types[extname(p)] }).end(body);
  } catch { r.writeHead(404).end(); }
}).listen(8099);
await mkdir("shots", { recursive: true });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
try {
  for (const width of [375, 1280]) {
    const page = await (await browser.createBrowserContext()).newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewport({ width, height: 800 });
    const click = (t) => page.locator(`::-p-xpath(//button[contains(., "${t}") and not(@hidden)])`).click();
    const has = (t) => page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 5000 }, t);
    const look = async (n) => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n}: ширше за екран`);
      await page.screenshot({ path: `shots/${n}-${width}.png`, fullPage: true });
    };
    await page.goto("http://localhost:8099/", { waitUntil: "domcontentloaded" });
    await has("Створити шапку"); await look("1-home");
    await click("Створити шапку"); await has("Як вас звати?"); await look("2-join");
    await page.type("#name", "Оля"); await click("Приєднатися"); await has("Таке ім'я вже є");
    await page.$eval("#name", (e) => (e.value = "")); await page.type("#name", "Ярик"); await click("Приєднатися"); await has("Ярик (ви)");
    const evil = "<img src=x onerror=alert(1)> моє власне";
    await page.type("#text", evil); await page.click("#sign"); await click("Кинути в шапку"); await has("Ви написали 1 побажання"); await has("Від: Ярик");
    await click("Змінити"); await page.type("#text", " змінене"); await click("Зберегти зміни"); await has("змінене");
    await page.type("#text", "зайве"); await click("Кинути в шапку"); await has("Ви написали 2 побажання");
    await page.evaluate(() => [...document.querySelectorAll(".slips button")].filter((b) => b.textContent === "Видалити").at(-1).click());
    await has("Ви написали 1 побажання"); await look("3-room");
    await click("Перемотати"); await has("Листочок 1 із 13"); await new Promise((r) => setTimeout(r, 900)); await look("4-reveal");
    await click("Пауза"); await click("Далі"); await has("Листочок 2 із 13");
    await click("Пропустити"); await has("Кому що дісталося"); await look("5-board");
    assert.equal(await page.$$eval(".paper", (e) => e.length), 13);
    assert.ok(!(await page.$eval(".person.me", (e) => e.innerText)).includes("моє власне"), "отримав власну картку");
    assert.equal(await page.$$eval("main img", (e) => e.length), 0, "HTML у картці виконався");
    await page.goto("http://localhost:8099/#nema", { waitUntil: "domcontentloaded" }); await page.reload(); await has("Такої шапки немає");
    assert.deepEqual(errors, []);
    console.log(`ширина ${width}: усе пройшло`);
  }
} finally { await browser.close(); server.close(); }
