// Проходить гру в справжньому браузері в демо-режимі. Запуск: npm run test:e2e
import puppeteer from "puppeteer-core";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { extname } from "node:path";
import assert from "node:assert/strict";

const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2", ".png": "image/png", ".mp3": "audio/mpeg" };
let full = false, asSite = false; // чи віддавати демо, у якому за столом уже 70 чужих котиків
const server = createServer(async (q, r) => {
  try {
    const p = new URL(q.url, "http://x").pathname.replace(/\/$/, "/index.html");
    // Тест завжди в демо-режимі, щоб не писати у справжню базу
    const body = p === "/js/config.js" ? `export const firebaseConfig = ${asSite ? '{ projectId: "fake" }' : "null"};` : full && p === "/js/store-demo.js" ? (await readFile("site" + p, "utf8")).replace("let shift = 0;", 'for (let i = 7; i <= 70; i++) friends["f" + i] = { name: "Котик " + i };\nlet shift = 0;').replace("ownerId: ME }", 'ownerId: "olia1" }') : await readFile("site" + p);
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
    // Старий iPhone (iOS 15): без roundRect гра має малювати те саме й без помилок
    if (width < 600) await page.evaluateOnNewDocument(() => { delete CanvasRenderingContext2D.prototype.roundRect; });
    const click = (t) => page.locator(`::-p-xpath(//button[contains(., "${t}") and not(@hidden)])`).click();
    const has = (t) => page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 5000 }, t);
    const look = async (n) => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n}: ширше за екран`);
      await page.screenshot({ path: `shots/${n}-${width}.png`, fullPage: true });
    };
    const slide = (n) => page.waitForFunction((t) => document.getElementById("clock").textContent === t && document.getElementById("title").textContent === "Котошапка" && !document.getElementById("note").hidden, { timeout: 15000 }, `${n} із 13`);
    const panelHas = (t) => page.waitForFunction((t) => document.getElementById("pbody").innerText.includes(t), { timeout: 5000 }, t);
    // Демо без ?start відкривається одразу за столом із друзями, також після оновлення сторінки
    await page.goto("http://localhost:8099/", { waitUntil: "domcontentloaded" });
    await has("Друзі: 6"); await has("Ваше побажання"); await look("0-demo"); await page.reload({ waitUntil: "domcontentloaded" }); await has("Друзі: 6");
    // Друг приходить погладити вашого котика (перший раз приблизно через 16 секунд) і повертається на місце
    const visitor = () => page.$eval("#guest", (e) => getComputedStyle(e).visibility); assert.equal(await visitor(), "hidden");
    await page.evaluate(() => { const draw = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { if (t === "Погладь мене") window.hinted = true; return draw.call(this, t, ...a); }; });
    await page.waitForFunction(() => window.hinted, { timeout: 12000 }); await look("0b-hint");
    await page.waitForFunction(() => getComputedStyle(document.getElementById("guest")).visibility === "visible", { timeout: 26000 }); await new Promise((r) => setTimeout(r, 2300)); await look("0c-visit");
    await page.waitForFunction(() => getComputedStyle(document.getElementById("guest")).visibility === "hidden", { timeout: 8000 });
    // Біля вікна: котик іде до вікна, відкривається вулиця, зірка від дотику, назад кнопкою й стрілкою телефона
    const window1 = [width < 600 ? 110 : 540, 130], street = (yes) => page.waitForFunction((yes) => document.getElementById("gaze").hidden !== yes, { timeout: 8000 }, yes);
    for (const back of [() => click("До столу"), () => page.evaluate(() => history.back())]) {
      await page.mouse.click(...window1); await has("Біля вікна"); await street(true); await new Promise((r) => setTimeout(r, 1500)); await page.mouse.click(width / 2, 220); await new Promise((r) => setTimeout(r, 900)); await look("0e-window");
      await back(); await street(false); await has("Ваше побажання"); assert.equal(await page.$eval("body", (b) => "near" in b.dataset), false); await new Promise((r) => setTimeout(r, 1500));
    }
    // Вимикачі пам'ятає цей телефон
    const flip = (n) => page.$$eval(".switches input", (e, n) => { e[n].click(); return e.map((x) => x.checked); }, n);
    await click("Друзі: 6"); await panelHas("Тривога за вікном"); assert.deepEqual(await flip(0), [false, true]); await page.$eval("#panel", (e) => (e.scrollTop = 9999)); await look("0d-switches"); await page.reload({ waitUntil: "domcontentloaded" });
    await click("Друзі: 6"); await panelHas("Звуки котиків"); assert.deepEqual(await flip(1), [false, false]); await flip(0); assert.deepEqual(await flip(1), [true, true]); await page.locator("#pclose").click(); await new Promise((r) => setTimeout(r, 250)); // вікно знімає свій запис з історії
    await page.goto("http://localhost:8099/?start", { waitUntil: "domcontentloaded" });
    await has("Котошапка"); await look("1-home"); await click("Почати гру");
    await has("Зберіть свого котика"); await has("Як тебе звати?"); await has("1 січня о 00:00"); assert.equal(await page.$("input[type=datetime-local]"), null); await look("2-maker");
    await click("Далі"); await has("Спершу напиши ім'я!");
    // Збираємо котика: кожна вкладка працює, вибране позначено
    const pick = async (tab, part) => { await click(tab); await page.locator(`button[aria-label="${part}"]`).click(); assert.equal(await page.$eval(`button[aria-label="${part}"]`, (b) => b.ariaPressed), "true"); };
    await pick("Фігура", "Пухкий"); await look("2b-size"); await pick("Колір", "Рожевий"); await look("2c-color"); await pick("Голос", "Басок"); await look("2e-voice"); assert.ok(await page.$eval(".voices", (v) => { const all = [...v.children], l = v.getBoundingClientRect(); v.scrollTop = 0; const peek = all[6].getBoundingClientRect().top < l.bottom - 8; v.scrollTop = 9999; const last = all[11].getBoundingClientRect(); return all.length === 12 && peek && last.bottom <= l.bottom + 1; }), "голоси не гортаються вниз"); await pick("Личко", "Потужна борода"); await look("2g-face"); await pick("Личко", "Козацькі"); await pick("Шапка", "Каска"); await look("2k-hat"); await pick("Шапка", "Віночок"); await pick("Очі", "Стрілки"); await pick("Очі", "В окулярах"); await look("2d-eyes");
    await page.type("#name", "Оля"); await click("Далі"); await has("Таке ім'я вже є");
    await page.$eval("#name", (e) => (e.value = "")); await page.type("#name", "Ярик"); await click("Далі"); await has("Що береш із собою?"); assert.equal(await page.$$eval(".foods button[aria-pressed=true]", (e) => e.length), 1); await click("Піца"); await look("2f-snack"); await click("Сісти за стіл"); await has("Друзі: 6"); await has("Ваше побажання"); await has("Ви за столом!");
    const phone = () => page.evaluate(() => history.back()), at = (t) => page.waitForFunction((t) => document.getElementById("title").textContent === t, { timeout: 5000 }, t), settle = () => new Promise((r) => setTimeout(r, 250));
    // Прикрасити кімнату: кнопка під «Друзі», набори, окремі речі, вибір лишається за столом
    await page.waitForSelector("#paint:not([hidden])"); await page.locator("#paint").click(); await at("Кімната"); await has("Бліндаж"); await page.waitForFunction(() => document.querySelectorAll(".look canvas").length === 23); await look("2h-room");
    const chosen = () => page.$eval(".look[aria-pressed=true]", (e) => e.innerText.trim()); assert.equal(await chosen(), "Вітальня"); await click("Бліндаж"); assert.equal(await chosen(), "Бліндаж"); await click("Шапка"); assert.equal(await chosen(), "Флісова"); await click("Чарівна"); await click("Гірлянда"); assert.equal(await chosen(), "Прапорці"); await click("Рибки"); await click("Набори"); assert.equal(await chosen(), "Ваша"); await click("Нова пошта"); await new Promise((r) => setTimeout(r, 700)); await look("2i-room");
    await click("Готово"); await has("Кімнату прикрашено"); await has("Ваше побажання"); await look("2j-dressed");
    await page.locator("#paint").click(); await at("Кімната"); assert.equal(await chosen(), "Нова пошта"); await page.locator('.cube').click(); await settle(); await phone(); await has("Ваше побажання"); await settle();
    // Кожна риса котика малюється без помилок у кожному настрої, з моргнутими очима й зі спини
    assert.deepEqual(await page.evaluate(async () => {
      const { PARTS, lookOf } = await import("/js/cats.js"), { on, drawCat, drawFace } = await import("/js/paint.js"), bad = [], g = document.createElement("canvas").getContext("2d"), plain = { size: 1, color: 0, coat: 0, eyes: 0, whisk: 0, hat: 0, voice: 0 };
      for (const [k, list] of Object.entries(PARTS)) list.forEach((title, i) => { const c = lookOf({ ...plain, [k]: i }); try { on(g, 1, () => { drawCat(c); drawCat({ ...c, back: true }); for (const mood of [undefined, "wide", "wink", "love", "laugh", "cry", "grump", "cool", "purr", "hiss"]) for (const blink of [false, true]) drawFace(c, { mood, blink }); }); } catch (e) { bad.push(title + ": " + e.message); } }); return bad;
    }), []);
    // Кожна кімната, стіл, дерево й шапка малюються без помилок, на вузькому й широкому екрані
    assert.deepEqual(await page.evaluate(async () => {
      const r = await import("/js/rooms.js"), { on } = await import("/js/paint.js"), bad = [], g = document.createElement("canvas").getContext("2d");
      const go = (name, f) => { try { on(g, 1, f); } catch (e) { bad.push(name + ": " + e.message); } };
      for (const W of [390, 1400]) { r.ROOMS.forEach((n, i) => go(n + W, () => { const o = r.paneOf(i, W, r.hangOf(i, 66)); r.drawBack(g, i, W, o); r.drawLive(g, i, o, 2); r.drawFrameOf(g, i, W, o); r.drawFront(g, i, o, 2, W); if (r.isLit(i)) r.drawMood(g, i, W, 844, o); })); r.TABLES.forEach((n, i) => go(n + W, () => r.drawTableOf(g, i, W, 844))); r.TREES.forEach((n, i) => go(n + W, () => { if (!(r.drawTreeOf(g, i, W)?.length > 3)) throw new Error("немає вогників"); })); }
      const { garland } = await import("/js/paint.js"); r.GARLANDS.forEach((n, i) => go(n, () => { const l = garland(390, 66); r.drawGarlandOf(g, i, l); l.bulbs.forEach((b, k) => r.glowOf(g, i, b, k, k / 9)); })); r.HATS.forEach((n, i) => go(n, () => r.drawHatOf(g, i, 85, 45, 20))); return bad;
    }), []);
    // Страва в лапці вашого котика: дотик до неї відкушує, а не відкриває конструктор
    const bites = () => page.$eval("#snackcat", (c) => c.toDataURL()); await page.waitForSelector("#bite:not([hidden])"); const whole = await bites();
    await page.locator("#bite").click(); await new Promise((r) => setTimeout(r, 1300)); assert.notEqual(await bites(), whole); await has("Ваше побажання"); await look("2g-bite");
    // Повертаємося змінити котика: ім'я й вибір на місці
    await page.locator("#mycat").click(); await has("Далі"); assert.equal(await page.$eval("#name", (e) => e.value), "Ярик"); await click("Очі"); assert.equal(await page.$eval('button[aria-label="В окулярах"]', (b) => b.ariaPressed), "true");
    await page.locator("#dice").click(); await pick("Шапка", "Корона"); await click("Далі"); await has("Готово"); assert.equal(await page.$eval(".foods button[aria-pressed=true]", (b) => b.textContent), "Піца"); await click("Готово"); await has("Ваше побажання"); await page.locator("#mycat").click(); await click("Шапка"); assert.equal(await page.$eval('button[aria-label="Корона"]', (b) => b.ariaPressed), "true"); await click("Далі"); await click("Готово"); await has("Ваше побажання");
    // Вихід однаковий: стрілка веде на крок назад, а кнопка «Назад» телефона робить те саме, що стрілка й хрестик
    const table = await page.evaluate(() => location.hash);
    await page.locator("#mycat").click(); await click("Далі"); await at("Що береш із собою?"); await page.locator("#back").click(); await at("Зберіть свого котика"); await page.locator("#back").click(); await at("Новий рік " + (new Date().getFullYear() + 1)); await settle();
    await page.locator("#mycat").click(); await click("Далі"); await at("Що береш із собою?"); await settle(); await phone(); await at("Зберіть свого котика"); await settle(); await phone(); await has("Ваше побажання"); await settle();
    await click("Друзі: 6"); await panelHas("Звуки котиків"); await settle(); await phone(); await page.waitForFunction(() => document.getElementById("panel").hidden); await settle();
    await click("Друзі: 6"); await settle(); await page.locator("#pclose").click(); await settle(); assert.equal(await page.evaluate(() => location.hash), table); assert.equal(await page.evaluate(() => Boolean(history.state?.step)), false, "зайвий запис лишився в історії");
    const evil = "<img src=x onerror=alert(1)> моє власне";
    await page.type("#text", evil); await page.click("#sign"); await look("3-write"); await click("Кинути в шапку"); await has("Мої: 1"); await has("Побажання в котошапці!");
    await click("Мої: 1"); await panelHas("Від: Ярик"); await click("Змінити"); await page.type("#text", " змінене"); await click("Зберегти"); await has("Зміни збережено.");
    await page.type("#text", "зайве"); await click("Кинути в шапку"); await has("Мої: 2"); await has("Побажання в котошапці!"); assert.equal(await page.$eval(".offer", (e) => e.hidden), true, "хмаринка зарано");
    // Після третього побажання котик пропонує створити свій стіл
    await page.type("#text", "третє зайве"); await click("Кинути в шапку"); await has("Мої: 3"); await has("Є! Уже в котошапці"); await new Promise((r) => setTimeout(r, 400)); await look("3d-offer");
    assert.ok(await page.$eval(".offer", (e) => { const r = e.getBoundingClientRect(), n = document.querySelector("header").getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top > n.bottom; }), "хмаринка не вміщується");
    await page.locator(".offer .close").click(); assert.equal(await page.$eval(".offer", (e) => e.hidden), true);
    await click("Мої: 3"); await panelHas("змінене");
    await page.evaluate(() => [...document.querySelectorAll(".slip")].find((s) => s.innerText.includes("зайве")).querySelectorAll("button")[1].click()); await has("Мої: 2");
    await page.evaluate(() => [...document.querySelectorAll(".slip")].find((s) => s.innerText.includes("зайве")).querySelectorAll("button")[1].click());
    await has("Мої: 1"); await page.locator("#pclose").click();
    await click("Друзі: 6"); await panelHas("Створити свій стіл"); await page.locator("#pbody .own:last-of-type").click(); await has("Як назвемо?"); await settle(); await phone(); await has("Мої столи"); await settle(); await phone(); await has("Мої: 1");
    await click("Друзі: 6"); await panelHas("Ярик (ви)"); assert.equal(await page.$$eval(".face", (e) => e.length), 7); await page.locator("#pclose").click();
    // Котів можна гладити: сцена змінюється, гра не падає
    const [cx, cy] = await page.evaluate(() => [innerWidth / 2 + (innerWidth > 700 ? innerHeight * 0.08 : 0), innerHeight * 0.5]);
    await page.mouse.move(cx, cy - 30); await page.mouse.down(); for (let i = 0; i < 8; i++) await page.mouse.move(cx, cy - 30 + i * 8); await look("4b-purr");
    for (let i = 8; i >= 0; i--) await page.mouse.move(cx, cy - 30 + i * 8); await look("4c-hiss"); await page.mouse.up(); await page.mouse.click(cx, cy);
    // Остання хвилина: великий відлік, листочок лишається, потім північ
    await page.type("#text", "чернетка"); await click("Тест: хвилина"); await has("Остання хвилина!"); await page.waitForFunction(() => document.querySelector("#big.count") && +document.getElementById("big").textContent <= 60); assert.equal(await page.$eval("#text", (e) => e.value), "чернетка"); await page.waitForSelector("#mycat .wand"); assert.equal(await page.$$eval("#mycat canvas", (e) => e.length), 2); await new Promise((r) => setTimeout(r, 4500)); await look("3b-minute");
    await click("Тест: 00:00"); await page.waitForFunction(() => document.getElementById("big").textContent === "00:00"); await look("3c-midnight"); await slide(1);
    assert.equal(await page.$eval("#big", (e) => getComputedStyle(e).opacity), "0", "00:00 лишилося поверх показу");
    await new Promise((r) => setTimeout(r, 700)); await look("4-reveal");
    await click("Пауза"); await has("Продовжити"); await click("Далі"); await slide(2);
    // Спільне фото: селфі саме, три кадри знімає гравець, далі вибір; хрестик веде до результатів
    // Пропустили показ: фото однаково пропонують. Закрили, не знявши: на картці можна зняти
    await click("Усі результати"); await page.waitForSelector("#foto:not([hidden])"); await new Promise((r) => setTimeout(r, 600)); await page.click("#foto .shut"); await page.waitForSelector("#foto[hidden]");
    await has("Кому що дісталося"); await panelHas("Ще не зроблено"); await look("5g-no-photo"); await page.click(".fotocard"); await page.waitForSelector("#foto:not([hidden])"); await new Promise((r) => setTimeout(r, 1900)); await look("5c-selfie");
    await page.waitForSelector("#foto .camera:not([hidden])", { timeout: 20000 }); await new Promise((r) => setTimeout(r, 400)); await look("5d-camera");
    const inside = (sel) => page.$$eval(sel, (all) => all.every((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; }));
    assert.ok(await inside("#foto .shutter, #foto .roll i, #foto .shut"), "кнопка чи комірки фото за краєм екрана");
    for (let i = 0; i < 3; i++) { await page.click("#foto .shutter"); await new Promise((r) => setTimeout(r, 250)); }
    assert.equal(new Set(await page.$$eval("#foto .roll i", (all) => all.map((e) => e.style.backgroundImage))).size, 3, "кадри фотосету однакові");
    const album = (kind) => page.waitForFunction((kind) => { const f = document.getElementById("foto"); return f.dataset.step === "done" && f.querySelector("h2").textContent === kind && f.querySelectorAll(".looks img[src]").length === 2; }, { timeout: 30000 }, kind);
    // Знято: одразу результати, фото чекає на картці, перезняти не можна
    await page.waitForSelector("#foto[hidden]"); await has("Кому що дісталося"); await page.waitForFunction(() => document.querySelectorAll(".fotocard img[src]").length === 2); await look("5-board"); await page.click(".fotocard");
    await album("Селфі"); await new Promise((r) => setTimeout(r, 700)); await look("5e-album"); const retake = () => page.$$eval("#foto .duo button", (all) => all.some((b) => b.textContent === "Ще дубль" && b.offsetParent)); assert.ok(!(await retake()), "фото можна перезняти"); assert.ok(await page.$eval("#foto .duo", (e) => e.lastChild.clientWidth > e.clientWidth - 4), "«Надіслати» не на всю ширину"); assert.ok(await inside("#foto .duo button, #foto canvas, #foto .looks button"), "альбом не вміщується");
    await page.evaluate(() => document.querySelectorAll("#foto .looks button")[1].click()); await album("Фотосет"); await look("5f-set");
    await page.click("#foto .who-in"); assert.equal(await page.$eval("#foto input", (e) => e.checked), false); await page.click("#foto .shut");
    await page.waitForSelector("#foto[hidden]"); await has("Кому що дісталося");
    await page.click(".fotocard"); await album("Фотосет"); assert.equal(await page.$eval("#foto input", (e) => e.checked), false, "вимкнені імена не запам'яталися"); await page.keyboard.press("Escape"); await page.waitForSelector("#foto[hidden]");
    assert.equal(await page.$$eval(".slip:not(.gift)", (e) => e.length), 13);
    assert.equal(await page.$$eval("#of-taras1 .gift", (e) => e.length), 1, "побажання котика в друга не видно");
    assert.equal(await page.$$eval("img:not(.fotocard img)", (e) => e.length), 0, "HTML у картці виконався");
    // Котик-розробник: підказка, спуск до банки, відмова з перепитуванням, донат і побажання. Саму банку тест не відкриває
    const until = (f, ms = 12000, ...a) => page.waitForFunction(f, { timeout: ms }, ...a), inTreat = (q) => page.waitForSelector(`#treat ${q}`, { visible: true, timeout: 12000 }), tap = async (q) => { await inTreat(q); await page.$eval(`#treat ${q}`, (e) => e.click()); };
    await page.evaluate(() => document.addEventListener("click", (e) => { if (e.target.closest?.("a")) e.preventDefault(); }));
    await inTreat(".t-tip.on"); await has("А це котик, який створив цю гру"); await look("8-treat-tip"); await tap(".t-tip");
    await inTreat(".t-card a.t-main"); assert.equal(await page.$eval("#treat .t-card a.t-main", (e) => e.href + e.target + e.rel), "https://send.monobank.ua/jar/8hN4oJRtaH_blanknoopener");
    await new Promise((r) => setTimeout(r, 1500)); await look("8b-treat-deer"); await until(() => document.querySelector("#treat .t-jar.hit")); await look("8c-treat-jar");
    await page.keyboard.press("Escape"); await inTreat(".t-ask.on"); assert.equal(await page.$eval("#panel", (e) => e.hidden), false, "Escape сховав результати"); await look("8d-treat-ask");
    await tap(".t-ask button"); await until(() => document.querySelector("#treat .t-say").textContent === "Ех…");
    await tap(".t-cat"); await new Promise((r) => setTimeout(r, 1700)); await look("8d2-treat-rope"); await until(() => document.querySelector("#treat .t-jar.hit")); await tap(".t-card a.t-main");
    // Листочки з'являються одразу. Закрила, не обравши: котик угорі нагадує, і побажання дочекається
    await page.bringToFront(); await page.waitForSelector("#treat .t-pick", { visible: true, timeout: 2500 }); assert.equal(await page.$$eval(".t-pick button", (e) => e.length), 3); await tap(".t-x"); await inTreat(".t-tip.on"); await has("Твоє таємне побажання вже чекає!"); await tap(".t-tip");
    await inTreat(".t-pick"); await look("8e-treat-pick"); await tap(".t-pick button"); await inTreat(".t-wish"); const secret = await page.$eval("#treat .t-wish", (e) => e.firstChild.textContent); await tap(".t-card button.t-main"); await until(() => !document.querySelector("#treat.open"));
    // Особливе побажання лягає першим до власних, лишається після повторного показу, усі три на одній картці
    const gifts = () => page.$$eval(".me .slips > :first-child.gift", (e) => e.map((x) => x.innerText)); assert.equal((await gifts()).length, 1); assert.ok((await gifts())[0].includes(secret) && (await gifts())[0].includes("Від котика, який створив цю гру") && (await gifts())[0].includes("Дякую за донат!")); await new Promise((r) => setTimeout(r, 2500)); await look("8f-gift");
    await page.$eval("#of-taras1", (e) => e.scrollIntoView()); await page.screenshot({ path: `shots/8g-gift-friend-${width}.png` });
    await until(() => /rotate\(180deg\)/.test(document.querySelector(".t-cat").style.transform)); await new Promise((r) => setTimeout(r, 400)); await tap(".t-cat"); await new Promise((r) => setTimeout(r, 1300)); await look("8h-treat-chute"); await until(() => document.querySelector("#treat.open .t-jar.hit")); assert.equal(await page.evaluate(() => localStorage.getItem("hat-exit")), "0", "після третього виходу знову олені"); await tap(".t-card a.t-main");
    // Листочків щоразу менше: два, потім один. Після третього вибору немає, котик обіймає екран
    const slips = async (n) => { await inTreat(".t-pick"); assert.equal(await page.$$eval(".t-pick button", (e) => e.length), n); await new Promise((r) => setTimeout(r, 1200)); await look(`8i-treat-${n}`); await tap(".t-pick button"); await inTreat(".t-wish"); await tap(".t-card button.t-main"); await until(() => !document.querySelector("#treat.open")); };
    await slips(2); await has("Лишилося ще одне побажання"); await tap(".t-tip"); await tap(".t-card a.t-main"); await slips(1);
    assert.equal(await page.$$eval(".me .gift p", (e) => new Set(e.map((x) => x.textContent)).size), 3); await until(() => /rotate\(180deg\)/.test(document.querySelector(".t-cat").style.transform)); await new Promise((r) => setTimeout(r, 400)); await tap(".t-cat"); await tap(".t-card a.t-main"); await inTreat(".t-mid"); assert.equal(await page.$("#treat .t-pick"), null); await new Promise((r) => setTimeout(r, 900)); await look("8j-treat-hug"); await tap(".t-card button.t-main"); await until(() => !document.querySelector("#treat.open"));
    // Поділитися: кнопка лише біля власних побажань, три картинки, вибір запам'ятовується
    const own = await page.$$eval(".me .slip:not(.gift)", (e) => e.length); assert.ok(own > 0); assert.equal(await page.$$eval(".shr", (e) => e.length), own); assert.equal(await page.$$eval(".me .shr", (e) => e.length), own);
    await page.evaluate(() => { window.sent = null; Object.defineProperty(navigator, "canShare", { value: () => true, configurable: true }); Object.defineProperty(navigator, "share", { value: async (d) => { window.sent = { name: d.files[0].name, size: d.files[0].size, text: d.text }; }, configurable: true }); });
    const ready = (n) => page.waitForFunction((n) => document.querySelector(`.looks button:nth-child(${n})`)?.getAttribute("aria-pressed") === "true" && document.querySelector(".sheet > img").naturalWidth === 1080 && document.querySelectorAll(".looks img[src]").length === 3, { timeout: 15000 }, n);
    await page.locator(".me .shr").click(); await ready(1); await look("5b-share"); await page.locator('button[aria-label="Картинка 3"]').click(); await ready(3); await new Promise((r) => setTimeout(r, 700)); await look("5c-share3"); await click("Надіслати"); await page.waitForFunction(() => window.sent);
    const sent = await page.evaluate(() => window.sent); assert.equal(sent.name, "kotoshapka.png"); assert.ok(sent.size > 20000); assert.match(sent.text, /instagram\.com\/kotoshapka\.ua/); assert.ok(!sent.text.includes("#"), "посилання на стіл потрапило в текст"); assert.ok(!["Оля", "Тарас", "Іра", "Макс", "Софія", "Денис"].some((n) => sent.text.includes(n)));
    assert.ok(await page.$eval(".sheet > img", (e) => Math.abs(e.clientWidth / e.clientHeight - 0.8) < 0.02), "картинка сплющена"); await page.locator("#share .shut").click(); assert.equal(await page.$eval("#share", (e) => e.hidden), true); await page.locator(".me .shr").click(); await ready(3); await page.keyboard.press("Escape"); assert.equal(await page.$eval("#share", (e) => e.hidden), true); assert.equal(await page.$eval("#panel", (e) => e.hidden), false, "Escape сховав і результати");
    await click("Подивитися ще раз"); await slide(1); assert.equal(await page.$("#treat"), null, "котик лишився поверх показу"); await click("Усі результати"); assert.ok(await page.$eval("#foto", (e) => e.hidden), "фото пропонують удруге"); await has("Кому що дісталося"); assert.equal((await gifts()).length, 1); assert.equal(await page.$$eval(".gift", (e) => e.length), 2); await click("Подивитися ще раз"); await slide(1);
    // Мої столи: назва вгорі повертає до списку, новий стіл питає назву, з нового стола можна повернутися
    await page.locator("#title").click(); await has("Мої столи"); await has("Шапку відкрито, є результати");
    await click("Новий стіл"); await has("Як назвемо?"); await look("7b-new"); await page.locator("#back").click(); await has("Мої столи"); await click("Новий стіл");
    await page.type("#table", "<b>Родина</b>"); await click("Накрити стіл"); await has("Зберіть свого котика"); await page.type("#name", "Ярик"); await click("Далі"); await has("Що береш із собою?"); await click("Сісти за стіл"); await has("Ваше побажання"); await look("7c-table");
    await page.locator("#title").click(); await has("Мої столи"); await has("<b>Родина</b>"); assert.equal(await page.$$eval(".tables li", (e) => e.length), 2); await look("7-tables");
    await page.locator(`::-p-xpath(//li//button[contains(., "Родина")])`).click(); await has("Ваше побажання");
    await page.goto("http://localhost:8099/#nema", { waitUntil: "domcontentloaded" }); await page.reload(); await has("Такого столу немає");
    // Друзів немає: на столі велика кнопка «Запросити друзів»
    await page.goto("http://localhost:8099/?start", { waitUntil: "domcontentloaded" }); await page.reload(); await click("Почати гру"); await page.waitForSelector("#name"); await page.type("#name", "Ярик"); await click("Далі"); await has("Що береш із собою?"); await click("Сісти за стіл"); await click("Друзі: 6");
    for (let i = 0; i < 6; i++) { await click("Прибрати"); await click("Точно прибрати?"); }
    await page.locator("#pclose").click(); await has("За столом поки тільки ви"); await look("6-alone"); assert.ok(await page.$eval("#alone button", (b) => b.textContent === "Запросити друзів"));
    // Запрошення: текст із назвою столу й часом, посилання окремим рядком
    await page.evaluate(() => { window.copied = ""; Object.defineProperty(navigator, "share", { value: undefined, configurable: true }); Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { window.copied = t; } }, configurable: true }); });
    await click("Запросити друзів"); await has("Запрошення скопійовано");
    const invited = await page.evaluate(() => window.copied), [words, link] = invited.split("\n");
    assert.match(words, /^Запрошую тебе за наш новорічний стіл «.+»! .*1 січня о 00:00 дізнаємося/); assert.equal(link, await page.evaluate(() => location.origin + location.pathname + "?from=druh" + location.hash));
    const og = await page.$eval('meta[property="og:image"]', (m) => m.content); assert.equal((await fetch(`http://localhost:8099/${og.split("/").pop()}`)).status, 200);
    await page.goto("http://localhost:8099/?at=2020-01-01T00:00", { waitUntil: "domcontentloaded" }); await click("Почати гру"); await has("Час репетиції");
    await page.goto(`http://localhost:8099/?at=${new Date().getFullYear() + 1}-03-05T20:30`, { waitUntil: "domcontentloaded" }); await click("Почати гру"); await has("Репетиція"); await has("5 березня о 20:30");
    // Повний стіл: сімдесят перший бачить повідомлення й накриває власний
    full = true;
    const guest = await (await browser.createBrowserContext()).newPage();
    guest.on("pageerror", (e) => errors.push(e.message));
    await guest.setViewport({ width, height: 800 });
    const says = (t) => guest.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 5000 }, t), press = (t) => guest.locator(`::-p-xpath(//button[contains(., "${t}")])`).click();
    await guest.goto("http://localhost:8099/?start", { waitUntil: "domcontentloaded" }); await press("Почати гру");
    await says("Місць уже немає"); await says("уже сидять 70 котиків"); await new Promise((r) => setTimeout(r, 600)); await guest.screenshot({ path: `shots/8-full-${width}.png` });
    await press("Створити свій стіл"); await says("Як назвемо?");
    full = false;
    // Адреса з ?demo на сайті зі справжньою базою: вигадані друзі, до бази жодного запиту
    asSite = true;
    const trial = await (await browser.createBrowserContext()).newPage(), asked = [];
    trial.on("pageerror", (e) => errors.push(e.message)); trial.on("request", (q) => asked.push(q.url()));
    await trial.setViewport({ width, height: 800 }); await trial.goto("http://localhost:8099/?demo", { waitUntil: "domcontentloaded" });
    const shows = (t) => trial.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 5000 }, t);
    await shows("Друзі: 6"); await shows("Тест: хвилина"); assert.equal(await trial.title(), "Котошапка: тестова гра");
    await trial.reload({ waitUntil: "domcontentloaded" }); await shows("Друзі: 6"); await trial.screenshot({ path: `shots/9-demo-${width}.png` });
    assert.ok(asked.length && asked.every((u) => u.startsWith("http://localhost:8099/") && !u.includes("store-firebase")), "демо звернулося до бази");
    asSite = false;
    assert.deepEqual(errors, []);
    console.log(`ширина ${width}: усе пройшло`);
  }
} finally { await browser.close(); server.close(); }
