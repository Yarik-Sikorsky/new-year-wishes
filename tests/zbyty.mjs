// Гра «Збивати шахеди»: бот проходить усю зброю. Запуск: node tests/zbyty.mjs /тека/для/знімків
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { launch } from "puppeteer-core";
const OUT = process.argv[2] ?? "shots"; mkdirSync(OUT, { recursive: true });
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
const server = createServer((q, r) => { const f = join("site", new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html")); if (!existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": types[extname(f)] ?? "application/octet-stream" }).end(readFileSync(f)); });
await new Promise((r) => server.listen(8123, r));
const browser = await launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = async (width, height, way, no) => {
  const page = await browser.newPage(), errors = []; page.on("pageerror", (e) => errors.push(e.message)); await page.setViewport({ width, height, hasTouch: width < 760 });
  await page.evaluateOnNewDocument(() => { // бот бачить, де намальовано шахедів
    window.seen = []; window.siren = []; window.jets = 0; window.mix = []; window.hum = [0, 0]; let at = null; // siren: коли вмикався запис сирени (він довший за 5 секунд, «пух» коротший)
    const play = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (!this.loop && Math.abs(this.buffer.duration - 5.85) < 0.12) siren.push(performance.now()); if (this.loop && this.buffer.duration < 3) { hum[0]++; this.addEventListener("ended", () => hum[1]++); } if (Math.abs(this.buffer.duration - 3) < 0.12) jets++; mix.push({ t: performance.now(), sec: this.buffer.duration, rate: this.playbackRate.value, loud: this.to?.loud ?? 1 }); return play.apply(this, a); }; const link = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to, ...a) { this.to = to; return link.call(this, to, ...a); }; const setAt = AudioParam.prototype.setValueAtTime; AudioParam.prototype.setValueAtTime = function (v, t) { this.v = v; return setAt.call(this, v, t); }; const make = BaseAudioContext.prototype.createGain; BaseAudioContext.prototype.createGain = function () { const g = make.call(this); Object.defineProperty(g, "loud", { get: () => g.gain.v ?? 1 }); return g; };
    const move = CanvasRenderingContext2D.prototype.translate;
    CanvasRenderingContext2D.prototype.translate = function (x, y) { at = [x, y]; return move.call(this, x, y); };
    const draw = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (c, x, y, w, ...a) { if (x === -90 && w === 180 && at) seen.push([...at, performance.now()]); return draw.call(this, c, x, y, w, ...a); };
  });
  await page.goto("http://localhost:8123/?demo"); await page.waitForFunction(() => document.body.innerText.includes("Друзі: 6")); await sleep(1500);
  await page.mouse.click(width < 760 ? 110 : 540, 130); await page.waitForSelector("#zbyty:not([hidden])", { timeout: 14000 }); await sleep(500); assert.equal(await page.evaluate(() => seen.length), 0, "шахед з'явився до питання"); await page.screenshot({ path: join(OUT, `${width}-pytaie.png`) });
  if (no) { await page.click("#zbyty button"); await page.waitForFunction(() => seen.length, { timeout: 11000 }); assert.ok(await page.$eval("#zbyty", (e) => e.hidden)); assert.deepEqual(errors, []); console.log(width, "«Ні»: гра не почалася, шахед полетів, як завжди"); return page.close(); }
  await page.click("#zbyty .main"); await sleep(300); if (way === 1) { const x = width - 50 * height / 844, y = 300 * height / 844; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y + 90 * height / 844, { steps: 6 }); await page.mouse.up(); } else for (let i = 0; i < Math.abs(way - 2); i++) { // список гортається і свайпом, і коліщатком
    await page.mouse.wheel({ deltaY: 100 * Math.sign(way - 2) }); await sleep(420); } await sleep(500); await page.screenshot({ path: join(OUT, `${width}-${way}-vybir.png`) });
  const u = height / 844, now = () => page.evaluate(() => seen.filter((s) => performance.now() - s[2] < 60).slice(-1)[0]);
  const snap = (n) => page.screenshot({ path: join(OUT, `${width}-${way}-${n}.png`) }), t0 = Date.now(); let n = 0;
  while (await page.$eval("#zbyto", (e) => e.hidden)) {
    assert.ok(Date.now() - t0 < 60000, "гра не скінчилася"); const d = await now(); n++;
    if (d && d[0] > 20 && d[0] * u < width - 20) {
      if ([1, 3, 4].includes(way)) { await page.mouse.move(d[0] * u, d[1] * u); if (!page.d) { page.d = 1; await page.mouse.down(); } } else await page.mouse.click(d[0] * u, d[1] * u);
      if (Date.now() - t0 > 7000 && !page.a) { page.a = 1; await sleep(way === 5 || !way ? 200 : 60); await snap("hra"); } if (!page.d) await sleep(120);
    } else await sleep(40);
  }
  if (page.d) await page.mouse.up();
  const text = await page.$eval("#zbyto", (e) => e.innerText.replace(/\n+/g, " | ")); await snap("kinets"); const rang = await page.evaluate(() => siren.length); assert.ok(rang >= 6, `сирена замовкла під час бою: ${rang}`);
  assert.ok(await page.evaluate(() => jets) >= 2, "реактивного не було"); if (way === 4) { await sleep(500); const hum = await page.evaluate(() => window.hum); console.log(width, "дрон гудів", hum[0], "стих", hum[1]); assert.ok(hum[0] > 0 && hum[0] === hum[1], "дрон не гуде або не стихає"); } if (process.env.MIX) writeFileSync(process.env.MIX, JSON.stringify(await page.evaluate(() => mix)));
  if (way === 2) { // підсумок зникає сам, далі тиша й небо
    await page.waitForFunction(() => document.getElementById("zbyto").hidden, { timeout: 9000 }); await sleep(600); await snap("nebo"); await sleep(30000); assert.equal(await page.evaluate(() => siren.length), rang, "сирена лунає після бою"); assert.ok(await page.$eval("#zbyty", (e) => e.hidden));
    console.log(width, "після бою 38 секунд тихо, сирен за бій:", rang); await page.waitForSelector("#zbyty:not([hidden])", { timeout: 40000 }); console.log(width, "наступна тривога прийшла"); await sleep(500); await page.click("#zbyty .main"); await sleep(900); await page.click("#back"); await sleep(200); assert.ok(await page.$eval("#zbyto", (e) => e.hidden)); assert.deepEqual(errors, []); return page.close();
  }
  console.log(width, "зброя", way, text, Math.round((Date.now() - t0) / 1000) + " с");
  // Кнопки «Ще раз» немає; стрілка прибирає підсумок, далі «До столу»
  assert.equal(await page.$("#zbyto .main"), null); await page.click("#back"); await sleep(200); assert.ok(await page.$eval("#zbyto", (e) => e.hidden));
  assert.equal(await page.$eval("#gaze", (e) => e.hidden), false); assert.ok(await page.$eval("#zbyty", (e) => e.hidden));
  await page.evaluate(() => [...document.querySelectorAll("#nav button")][0].click()); await page.waitForFunction(() => document.getElementById("gaze").hidden, { timeout: 5000 }); assert.ok(await page.$eval("#zbyty", (e) => e.hidden)); assert.ok(await page.$eval("#zbyto", (e) => e.hidden));
  assert.deepEqual(errors, []); await page.close();
};
try { for (const [w, h] of (process.argv[3] ? [process.argv[3].split("x").map(Number)] : [[360, 760], [1280, 800]])) { await run(w, h, 0, true); for (const way of process.argv[4] ? [...process.argv[4]].map(Number) : [0, 1, 2, 3, 4, 5]) await run(w, h, way); } console.log("усе пройшло"); } finally { await browser.close(); server.close(); }
