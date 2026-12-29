// Гра «Збивати шахеди»: бот проходить усі чотири способи. Запуск: node tests/zbyty.mjs /тека/для/знімків
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { extname, join } from "node:path";
import { launch } from "puppeteer-core";
const OUT = process.argv[2], types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const server = createServer((q, r) => { const f = join("site", new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": types[extname(f)] ?? "application/octet-stream" }).end(readFileSync(f)); });
await new Promise((r) => server.listen(8123, r));
const browser = await launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = async (width, height, way, no) => {
  const page = await browser.newPage(), errors = []; page.on("pageerror", (e) => errors.push(e.message)); await page.setViewport({ width, height, hasTouch: width < 760 });
  await page.evaluateOnNewDocument(() => { // бот бачить, де намальовано шахедів
    window.seen = []; let at = null; const move = CanvasRenderingContext2D.prototype.translate, P = window.Path2D;
    CanvasRenderingContext2D.prototype.translate = function (x, y) { at = [x, y]; return move.call(this, x, y); };
    window.Path2D = class extends P { constructor(d) { super(d); if (typeof d === "string" && d.startsWith("M-30,14 L0,-34")) window.real = performance.now(); } };
    const save = CanvasRenderingContext2D.prototype.rotate; CanvasRenderingContext2D.prototype.rotate = function (a) { turn = at; return save.call(this, a); }; let turn = null;
    const line = CanvasRenderingContext2D.prototype.lineTo; CanvasRenderingContext2D.prototype.lineTo = function (x, y) { if (x === -35 && turn) seen.push([...turn, performance.now()]); return line.call(this, x, y); };
  });
  await page.goto("http://localhost:8123/?demo"); await page.waitForFunction(() => document.body.innerText.includes("Друзі: 6")); await sleep(1500);
  await page.evaluate((w) => { document.body.dataset.variant = w; }, way);
  await page.mouse.click(width < 760 ? 110 : 540, 130); await page.waitForSelector("#zbyty:not([hidden])", { timeout: 14000 }); await sleep(500); assert.equal(await page.evaluate(() => window.real), undefined, "шахед з'явився до питання"); await page.screenshot({ path: join(OUT, `${width}-pytaie.png`) });
  if (no) { await page.click("#zbyty button"); await page.waitForFunction(() => window.real, { timeout: 7000 }); assert.ok(await page.$eval("#zbyty", (e) => e.hidden)); assert.deepEqual(errors, []); console.log(width, "«Ні»: гра не почалася, шахед полетів, як завжди"); return page.close(); }
  await page.click("#zbyty .main");
  const u = height / 844, now = () => page.evaluate(() => seen.filter((s) => performance.now() - s[2] < 60).slice(-1)[0]);
  const snap = (n) => page.screenshot({ path: join(OUT, `${width}-${way}-${n}.png`) }), t0 = Date.now(); let n = 0;
  while (await page.$eval("#zbyto", (e) => e.hidden)) {
    assert.ok(Date.now() - t0 < 60000, "гра не скінчилася"); const d = await now(); n++;
    if (d && d[0] > 20 && d[0] * u < width - 20) {
      if (way === 1) { await page.mouse.click(d[0] * u, d[1] * u); if (n > 8 && !page.a) { page.a = 1; await sleep(120); await snap("hra"); } await sleep(200); }
      if (way === 4) { await page.mouse.move(d[0] * u, d[1] * u); if (!page.d) { page.d = 1; await page.mouse.down(); } if (Date.now() - t0 > 6000 && !page.a) { page.a = 1; await snap("hra"); } }
      if (way === 3) { await page.mouse.move(d[0] * u, d[1] * u); if (Date.now() - t0 > 7000 && !page.a) { page.a = 1; await snap("hra"); } }
      if (way === 2) { const x = width / 2, y = 520 * u, k = (d[0] - 0) * u - x, dx = -k / 7 / 0.5; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + (135 - (d[1] - 200) * 0.12) * u, { steps: 3 }); if (Date.now() - t0 > 7000 && !page.a) { page.a = 1; await sleep(60); await snap("hra"); } await page.mouse.up(); await sleep(350); }
    } else await sleep(40);
  }
  if (page.d) await page.mouse.up();
  const text = await page.$eval("#zbyto", (e) => e.innerText.replace(/\n+/g, " | ")); await snap("kinets"); console.log(width, "спосіб", way, text, Math.round((Date.now() - t0) / 1000) + " с");
  // «Ще раз», стрілка спиняє лише гру, далі «До столу»
  await page.click("#zbyto .main"); await sleep(600); assert.ok(await page.$eval("#zbyto", (e) => e.hidden)); await page.click("#back"); await sleep(200);
  assert.equal(await page.$eval("#gaze", (e) => e.hidden), false); assert.ok(await page.$eval("#zbyty", (e) => e.hidden));
  await page.evaluate(() => [...document.querySelectorAll("#nav button")][0].click()); await page.waitForFunction(() => document.getElementById("gaze").hidden, { timeout: 5000 }); assert.ok(await page.$eval("#zbyty", (e) => e.hidden)); assert.ok(await page.$eval("#zbyto", (e) => e.hidden));
  assert.deepEqual(errors, []); await page.close();
};
try { for (const [w, h] of [[360, 760], [1280, 800]]) { await run(w, h, 1, true); for (const way of [1, 2, 3, 4]) await run(w, h, way); } console.log("усе пройшло"); } finally { await browser.close(); server.close(); }
