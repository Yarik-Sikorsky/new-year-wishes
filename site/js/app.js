// Хід гри: створити стіл, сісти, написати, опівночі тягнути по черзі.
import { firebaseConfig } from "./config.js";
import { distribute, revealOrder } from "./distribute.js";
import { MAX_CARDS, MAX_CATS, honestCards, isFull } from "./fair.js";
import { fromCode, hash, lookOf, pickCats, randomCat, toCode } from "./cats.js";
import { createMaker } from "./maker.js";
import { phoneBack } from "./back.js";
import { isFood } from "./food.js";
import { createSnack, mountBite } from "./snack.js";
import { createWriting } from "./pyshe.js";
import { ICON_MARKER, createDoodle } from "./doodle.js";
import { createChatUI } from "./chat.js";
import { createDresser } from "./dresser.js";
import { createGaze } from "./gaze.js";
import { styleCode, styleFrom } from "./rooms.js";
import { createTables } from "./tables.js";
import { createAccount } from "./account.js";
import { createStats, readSource } from "./stats.js";
import { createInstall } from "./install.js";
import { buddy, createScene, peek, portrait, thinker, thought, trio, visit as touchMe } from "./scene.js";
import { holdWand } from "./sparkler.js";
import { SONGS, friendSong, mute, preload, rememberSong, wake } from "./sound.js";
import { MAX_GIFTS, WISHES, keepGift, myGifts } from "./gifts.js";
import { giftCat, mountTreat } from "./treat.js";
import { createShare } from "./share.js";
import { createShoot } from "./shoot.js";
import { photo } from "./photo.js";
import { drawHat, on } from "./paint.js";

// Лічильник: запам'ятовуємо, звідки людина прийшла, і прибираємо позначку з адреси, щоб її не скопіювали разом із посиланням
const came = readSource(location.search, location.hash), stats = createStats(came);
try { if (came.search !== location.search) history.replaceState(history.state, "", location.pathname + came.search + location.hash); } catch { /* позначка просто лишиться в адресі */ }
addEventListener("error", (e) => { if (e.filename?.startsWith(location.origin)) stats.error(e.error ?? { stack: `${e.filename}:${e.lineno}` }); });
addEventListener("unhandledrejection", (e) => { if (String(e.reason?.stack).includes(location.origin)) stats.error(e.reason); });

const $ = (id) => document.getElementById(id);
const SLIDE_MS = 7000; // встигає зреагувати й той, хто отримав, і весь стіл
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Створює елемент. Текст користувачів іде лише як текст, ніколи як HTML.
function h(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children.flat().filter((c) => c != null));
  return el;
}
const button = (textContent, onclick, className = "") => h("button", { type: "button", textContent, onclick, className });
const loaded = () => { if ("ready" in document.body.dataset) return; document.body.dataset.ready = ""; stats.shown(); setTimeout(() => $("load").remove(), 400); }; // перший екран готовий, завантаження більше не потрібне
const note = (...children) => { if (children.length) loaded(); $("note").replaceChildren(...children); $("note").className = children[0]?.classList.contains("sticker") ? "paper" : ""; $("note").hidden = !children.length; };
const nav = (...buttons) => $("nav").replaceChildren(...buttons);

let toastTimer;
function toast(text) {
  $("toast").textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").textContent = ""), 4500);
}
function explain(e) {
  console.error(e); stats.error(e);
  if (e?.code !== "permission-denied") return toast("Не вдалося. Перевірте інтернет і спробуйте ще раз.");
  // База відмовила. Після часу розподілу так і має бути, а до нього це означає старі правила в консолі Firebase
  toast(store.now() < drawAt - 60000 ? "Гра ще налаштовується й поки не пускає за стіл. Спробуйте трохи пізніше." : "Шапку вже відкрито, змінити нічого не можна. Оновіть сторінку.");
}
// На час запиту блокує кнопку, щоб подвійний дотик не створив дві картки.
const submit = (form, action) => (form.onsubmit = async (e) => {
  e.preventDefault();
  const b = form.querySelector("[type=submit]");
  if (b.disabled) return;
  b.disabled = true;
  try { await action(); } catch (err) { explain(err); } finally { b.disabled = false; }
});

let opener;
function panel(title, ...children) {
  if ($("panel").hidden) $("toast").textContent = "";
  if ($("panel").hidden) opener = document.activeElement;
  $("ptitle").textContent = title; $("pbody").replaceChildren(...children); $("panel").hidden = false; document.body.setAttribute("data-panel", ""); $("panel").scrollTop = 0; $("ptitle").focus();
}
function closePanel() { $("panel").hidden = true; document.body.removeAttribute("data-panel"); if (opener?.isConnected) opener.focus(); }
$("pclose").onclick = closePanel;
$("title").onclick = () => { if (document.body.dataset.tone !== "make" && !("mini" in document.body.dataset)) location.hash = ""; }; // назад до «Моїх столів»
addEventListener("keydown", (e) => { if (e.key === "Escape") closePanel(); });
// Клавіатура телефона не має закривати листочок.
visualViewport?.addEventListener("resize", () => {
  const kb = Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop);
  document.documentElement.style.setProperty("--kb", `${kb}px`);
  document.body.classList.toggle("typing", kb > 120); // поки друкують ім'я, риси котика ховаємо, щоб усе вмістилося
});

const days = (n) => `${n} ${{ one: "день", few: "дні" }[new Intl.PluralRules("uk").select(n)] ?? "днів"}`;
const when = (ms) => new Date(ms).toLocaleString("uk-UA", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
/** Шапка й назва гри над результатами. */
const mark = () => { const c = h("canvas", { width: 96, height: 60, ariaHidden: "true" }); on(c.getContext("2d"), 1, (g) => { g.scale(0.78, 0.78); drawHat(61, 36, 9); }); return h("p", { className: "mark" }, c, "Котошапка"); };
const sharing = createShare($("share"), { h, button, toast, pick: { get: () => ([1, 2, 3].includes(saved("look", 1)) ? saved("look", 1) : 1), set: (n) => keep("look", n) }, onSend: () => stats.step("share", lastRoom, true) });
const foto = () => (saved("foto-kind", 0) === 1 ? 1 : 0); // що надсилати: селфі чи фотосет
const shooting = createShoot($("foto"), { h, button, toast, pick: { get: foto, set: (n) => keep("foto-kind", n) }, names: { get: () => saved("foto-names", true) !== false, set: (v) => keep("foto-names", v) }, onSend: () => stats.step("share", lastRoom, true) });
/** Хто на спільному фото: порядок однаковий у всіх за столом. */
const groupOf = (room, hands) => ({ title: room.title, year: new Date(room.drawAt + 43200000).getFullYear(), style: styleFrom(room.look), people: hands.map(({ participant: p }) => ({ id: p.id, name: p.name, look: cats.get(p.id), me: p.id === me })).sort((a, b) => hash(a.id) - hash(b.id)), kept: saved("foto-" + room.id, null), onKeep: (shots) => keep("foto-" + room.id, shots) });
let lastRoom = null; // чиї результати зараз на екрані
/** Кругла кнопка «Поділитися» біля власного побажання. */
const shareIcon = (look, text) => { const b = h("button", { type: "button", className: "shr", ariaLabel: "Поділитися", onclick: () => sharing.open(look, text) }); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8 12 3.5 16.5 8M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'; return b; };
const slip = (card, ...extra) => h("article", { className: extra.some(Boolean) ? "slip own" : "slip" }, h("p", { textContent: card.text }), card.signature ? h("small", { textContent: "Від: " + card.signature }) : null, ...extra);

const install = createInstall(h);
const scene = createScene($("scene"));
const gaze = createGaze($("gaze"), () => scene.alarmAt(), (yes) => scene.truce(yes));
let drawAt = Infinity; // коли відкриється шапка поточного столу
let store, me, tables, account, storage = null, cats = new Map(); // який у кого кіт
function seatFriends(people) { cats = pickCats(people); scene.setPeople(people.filter((p) => p.id !== me), cats); }
let cleanup = []; // таймери та підписки поточного екрана
// Один вихід на всю гру: стрілка зліва вгорі веде на крок назад, хрестик справа вгорі закриває вікно
let goBack = null;
const exit = (f = null) => { goBack = f; $("back").hidden = !f; };
$("back").onclick = () => goBack?.();
const toTables = () => { location.hash = ""; };
const leave = () => { exit(); cleanup.forEach((f) => f()); cleanup = []; $("panel").hidden = $("alone").hidden = $("test").hidden = $("paint").hidden = true; $("clock").textContent = ""; note(); nav(); $("bars").replaceChildren(); $("big").className = ""; $("panel").className = ""; scene.calmDown(); scene.stage("empty"); };
// Кожен екран має свій колір: його задає data-tone у стилях
function tone(name, low) { $("toast").textContent = ""; document.body.dataset.tone = name; scene.stage(name, low); }
/** Де починається панель знизу. Поки її немає, пам'ятаємо попереднє місце. */
let lastEdge = 0;
const edge = () => ($("note").hidden ? lastEdge || innerHeight * 0.68 : (lastEdge = $("note").offsetTop));

/* ---------- 1. Перша сторінка ---------- */
const steps = () => h("ol", {}, h("li", {}, "Пишемо побажання й кидаємо в шапку"), h("li", {}, "Опівночі шапка роздає їх навмання"), h("li", {}, "Дивимося, кому що дісталося"));
/** Вітання для друга, який відкрив посилання. */
const intro = (title, lead) => [h("h1", { textContent: title }), h("p", { className: "lead", textContent: lead }), steps()];
let askName = false; // прийшли з повного столу по новий
function showHome() {
  if (askName) { askName = false; return showNewTable(); }
  exit();
  const list = tables.list(store.now());
  tone(list.length ? "tables" : "home");
  if (list.length) return note(h("div", { className: "stack" }, install, h("h1", { textContent: "Мої столи" }), h("ul", { className: "tables" }, list.map(tableRow)), account.row(), button("Новий стіл", showNewTable, "main")));
  note(h("div", { className: "stack" }, h("h1", { textContent: "Котошапка" }), steps(), button("Почати гру", (e) => startGame(e.currentTarget), "main"), account.link()));
}
const tableRow = (t) => h("li", {}, h("button", { type: "button", onclick: () => (location.hash = t.id) },
  h("b", { textContent: t.title }), h("small", { textContent: t.drawAt > store.now() ? `Відкриємо ${when(t.drawAt)}` : "Шапку відкрито, є результати" }), trio([1, 2, 3].map((i) => { let n = hash(t.id + i); return lookOf(randomCat(() => ((n = Math.imul(n ^ (n >>> 13), 1540483477) >>> 0) / 4294967296))); }))));
/** Другий і наступні столи: питаємо лише назву, щоб їх не сплутати. */
function showNewTable() {
  tone("home");
  const name = h("input", { id: "table", required: true, maxLength: 40, autocomplete: "off", placeholder: "Наприклад, Родина" });
  const { drawAt } = nextGame();
  const form = h("form", {}, h("h1", { textContent: "Новий стіл" }), h("label", {}, "Як назвемо?", name),
    drawAt > store.now() ? h("p", { className: "hint", textContent: `Шапку відкриємо ${when(drawAt)}.` }) : null,
    h("button", { type: "submit", className: "main", textContent: "Накрити стіл" }));
  exit(showHome);
  form.onsubmit = (e) => {
    e.preventDefault();
    const title = name.value.trim();
    if (title) startGame(form.querySelector("[type=submit]"), title); else toast("Напишіть назву столу.");
  };
  note(form);
  name.focus();
}
/** Стіл накривається одразу, без форми: найближчий Новий рік о 00:00 за часом організатора.
 *  Для репетиції час задають в адресі: ?at=2026-12-29T20:00 */
function nextGame() {
  const at = new URLSearchParams(location.search).get("at"), year = new Date(store.now()).getFullYear() + 1;
  return at ? { title: "Репетиція", drawAt: new Date(at).getTime() } : { title: `Новий рік ${year}`, drawAt: new Date(year, 0, 1).getTime() };
}
async function startGame(b, title) {
  const game = nextGame();
  if (title) game.title = title;
  b.disabled = true; // подвійний дотик не має створити два столи
  try {
    if (!(game.drawAt > store.now())) return toast("Час репетиції в адресі вже минув або записаний з помилкою.");
    const id = await store.createRoom(game);
    tables.remember({ id, ...game }); stats.own({ id, ...game });
    location.hash = id;
  } catch (err) { explain(err); } finally { b.disabled = false; }
}

/* ---------- 2. Котик ---------- */

// Вибір на цьому телефоні. Якщо пам'ять браузера закрита, діє до оновлення сторінки
const saved = (key, or) => { try { return JSON.parse(localStorage.getItem("hat-" + key)) ?? or; } catch { return or; } };
const keep = (key, value) => { try { localStorage.setItem("hat-" + key, JSON.stringify(value)); } catch { /* не страшно */ } };
const prefs = saved("prefs", { sound: true, raid: true });
const applyPrefs = () => { mute(!prefs.sound); scene.raids(prefs.raid); gaze.allow(prefs.raid); };
applyPrefs();
/** Вигляд кімнати за столом: у сцені й у кольорі написів. */
function wear(style, bounce) { scene.dress(style, bounce); document.body.toggleAttribute("data-lit", style[0] > 0); }
/* ---------- 3. За столом до розподілу ---------- */
function showRoom(room) {
  let people = [], cards = [], counted = false, editing = null, view = null; // view: який листочок зараз видно, intro, maker, table чи full
  const mine = () => people.find((p) => p.id === me);
  // Якщо база ще не приймає страв (старі правила), свою пам'ятаємо на цьому телефоні
  const myFood = () => { const f = mine()?.food ?? saved("food-" + room.id, null); return isFood(f) ? f : null; };
  drawAt = room.drawAt;
  $("title").textContent = room.title;

  let wand = null; // вогник у лапці вашого котика
  const dropWand = () => { if (!wand) return; wand(); wand = null; if (mine()) myCat.replaceChildren(buddy(cats.get(me))); };
  const tick = () => {
    const s = Math.ceil((room.drawAt - store.now()) / 1000);
    if (s <= 0) return showDraw(room);
    if (view === "maker" || view === "snack") { dropWand(); document.body.removeAttribute("data-final"); }
    if (view === "maker" || view === "snack") return ($("clock").textContent = `${room.title}: ${when(room.drawAt)}`);
    const p = (n) => String(n).padStart(2, "0"), d = Math.floor(s / 86400);
    // Остання хвилина: великі цифри над столом, останні десять секунд найбільші
    const last = view === "table" && s <= 60 ? s : null, big = $("big");
    if (s <= 68) { offer.hidden = true; chatUI?.setVisible(false); }
    if (view === "gaze" && s <= 66) return leaveWindow();
    if (view === "room" && s <= 66) return leaveRoom(); // в останню хвилину всі за столом
    $("paint").hidden = !canDress();
    scene.countdown(last);
    $("test").textContent = s <= 61 ? "Тест: 00:00" : "Тест: хвилина";
    if (last === null) big.className = "";
    else if (big.textContent !== String(s) || !big.className) { big.textContent = s; big.className = ""; void big.offsetWidth; big.className = s <= 10 ? "count ten" : "count"; }
    // За повним столом цифри піднімаються, щоб не закривати імен
    const spot = last === null ? null : scene.countPlace(last); big.style.top = spot ? `calc(${spot[0]} * var(--u))` : ""; big.style.fontSize = spot ? `calc(${spot[1]} * var(--u))` : "";
    document.body.toggleAttribute("data-final", Boolean(spot) && last <= 10);
    if (last === null) dropWand(); else if (!wand && myCat.firstChild) { myCat.replaceChildren(buddy(cats.get(me), [1])); wand = holdWand(myCat, cats.get(me), () => (room.drawAt - store.now()) / 1000, matchMedia("(prefers-reduced-motion: reduce)").matches); }
    $("clock").classList.toggle("word", last !== null); $("clock").classList.toggle("days", last === null && !!d); // з днями рядок довший: на вузькому телефоні менший, щоб не зайти під «Друзі»
    $("clock").textContent = last !== null ? "Остання хвилина!" : `${d ? days(d) + " " : ""}${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}${d ? "" : ":" + p(s % 60)}`;
  };

  // Друг за посиланням спершу бачить пояснення, організатор уже бачив його на першій сторінці
  const introCard = h("div", { className: "stack" }, ...intro(room.title, `Друзі чекають вас за столом! Шапку відкриємо ${when(room.drawAt)}.`), button("Зібрати котика", () => show("maker"), "main"));
  const ownTable = () => { askName = true; location.hash = ""; };
  // Усі місця зайняті: кличемо накрити власний стіл
  const fullCard = h("div", { className: "stack" }, h("h1", { textContent: "Місць уже немає" }), h("p", { className: "lead", textContent: `За столом «${room.title}» уже сидять ${MAX_CATS} котиків. Але ти можеш створити свій стіл і запросити своїх котиків!` }),
    button("Створити свій стіл", (e) => {
      if (!tables.list(store.now()).length) return startGame(e.currentTarget);
      ownTable(); // столи вже є, тому новий спершу питає назву
    }, "main"));
  // Зібрати котика й сісти за стіл. Пізніше тим самим екраном котика можна змінити
  const maker = createMaker(h, (cat) => { if (view === "maker") scene.make(lookOf(cat), { edge, head: () => document.querySelector("header").getBoundingClientRect().bottom + maker.ask.offsetHeight + 34, place: (up, look, s) => maker.place(up, edge(), look, s) }); }, () => scene.sing());
  submit(maker.form, async () => {
    const n = maker.name.value.trim();
    if (!n) return maker.miss();
    if (people.some((p) => p.id !== me && p.name.toLowerCase() === n.toLowerCase())) return toast("Таке ім'я вже є. Додайте першу літеру прізвища.");
    if (isFull(people, me, room.ownerId)) return show("full"); // останнє місце щойно зайняли
    stats.step("cat", room);
    show("snack");
  });
  // Останній крок перед столом: що котик триматиме в лапці
  const snack = createSnack(h, (food) => { if (view === "snack") scene.make(lookOf(maker.cat), { food, edge, head: () => document.querySelector("header").getBoundingClientRect().bottom + 10, place: () => {} }); });
  submit(snack.form, async () => {
    const first = !mine();
    if (isFull(people, me, room.ownerId)) return show("full"); // останнє місце щойно зайняли
    keep("food-" + room.id, snack.food);
    await store.join(room.id, maker.name.value.trim(), toCode(maker.cat), snack.food);
    show("table");
    if (first) toast("Ви за столом! Потім відкривайте гру в цьому ж браузері, щоб вона вас упізнала.");
  });
  // Прикрасити кімнату може лише організатор, бачать її всі за столом. У базу пишемо один раз, коли він повертається до столу
  let style = styleFrom(room.look);
  const mayDress = () => room.ownerId === me && room.drawAt - store.now() > 66000;
  const canDress = () => view === "table" && mayDress() && people.length > 1; // поки друзів немає, кнопка стоїть під «Запросити друзів»
  const dresser = createDresser($("things"), h, (s) => wear((style = s), true));
  const dressButton = (className) => button("Прикрасити кімнату", () => { closePanel(); show("room"); }, className);
  function leaveRoom() {
    show("table");
    const look = styleCode(style);
    if (look === styleCode(styleFrom(room.look))) return;
    const before = room.look; room.look = look;
    store.saveLook(room.id, look).then(() => toast("Кімнату прикрашено, друзі теж її бачать."), (e) => { console.error(e); room.look = before; toast("Кімнату поки бачите лише ви. Спробуйте ще раз трохи пізніше."); });
  }
  // Біля вікна: ваш котик іде до вікна, і ви дивитеся надвір. Бачать усі за столом
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const GAZE = 180000; // скільки вірити запису «я біля вікна»
  let gazers = [], here = false, steps = 0, tell, told = false; // gazers: друзі [{ id, at }], here: ви біля вікна, told: що про вас знає база
  const showWatchers = () => {
    const ids = [...(here ? [me] : []), ...gazers.filter((x) => x.id !== me && store.now() - x.at < GAZE).map((x) => x.id)];
    const list = ids.map((id) => people.find((p) => p.id === id)).filter(Boolean).map((p) => ({ id: p.id, name: p.name, look: cats.get(p.id), mine: p.id === me }));
    scene.watchers(list); gaze.friends(list.filter((w) => !w.mine));
  };
  // У базу пишемо, коли людина визначилася: швидкі туди-сюди не рахуються. Не вдалося: ви однаково бачите вулицю
  const tellGaze = (ms = 700) => { clearTimeout(tell); tell = setTimeout(() => { if (here === told) return; told = here; store.saveGaze(room.id, here).catch(console.warn); }, ms); };
  function goWindow() {
    if (view !== "table" || !mine() || room.drawAt - store.now() < 68000) return;
    const step = ++steps, [x, y] = scene.gaze(true), css = document.documentElement.style;
    here = true; show("gaze"); tellGaze();
    css.setProperty("--wx", x * 100 + "%"); css.setProperty("--wy", y * 100 + "%");
    setTimeout(() => { if (step === steps) document.body.dataset.near = ""; }, calm ? 0 : 1000);
    setTimeout(async () => { if (step !== steps) return; await gaze.open(style, cats.get(me), myFood()); if (step === steps) scene.gaze("far"); }, calm ? 0 : 1450);
  }
  function leaveWindow() {
    if (!here) return;
    const step = ++steps; here = false; scene.gaze(true); tellGaze();
    const back = () => { if (step !== steps) return; delete document.body.dataset.near; scene.gaze(false); show("table"); };
    if ($("gaze").hidden) back(); else gaze.close(back);
  }
  scene.onWindow(goWindow);
  const stopGaze = store.watchGaze(room.id, (list) => { gazers = list; showWatchers(); });
  // Хто закрив гру біля вікна, сам зникне за кілька хвилин. Поки дивитеся, нагадуємо, що ви ще тут
  const stay = setInterval(() => { showWatchers(); if (here && told && !document.hidden) store.saveGaze(room.id, true).catch(console.warn); }, GAZE / 2);
  cleanup.push(() => { ++steps; clearInterval(stay); stopGaze(); here = false; if (told) tellGaze(0); gaze.hide(); scene.gaze(false); scene.onWindow(() => {}); scene.watchers([]); delete document.body.dataset.near; document.body.removeAttribute("data-street"); });
  $("paint").onclick = () => show("room");
  wear(style);
  const myCat = h("button", { type: "button", id: "mycat", ariaLabel: "Мій котик: змінити", onclick: () => show("maker") });
  let chatUI = null;
  function show(next) {
    const was = view, p = mine();
    view = next;
    if (next === "table") { checkMirror(); wakeSelf(); } else { hideAsk(); doodleUI.close(); chatUI?.setVisible(false); }
    exit(next === "gaze" ? () => gaze.stop() || leaveWindow() : next === "room" ? leaveRoom : next === "snack" ? () => show("maker") : next === "maker" && p ? () => show("table") : next === "maker" && room.ownerId !== me ? () => show("intro") : next === "intro" && !tables.list(store.now()).length ? null : toTables);
    tone({ intro: "home", maker: "make", snack: "make", table: "table", room: "table", gaze: "table", full: "table" }[next], next !== "intro");
    document.body.toggleAttribute("data-street", next === "gaze");
    $("title").textContent = next === "maker" ? "Зберіть свого котика" : next === "snack" ? "Що береш із собою?" : next === "room" ? "Кімната" : next === "gaze" ? "Біля вікна" : room.title;
    if (next === "gaze") note(); else if (next === "room") { note(); dresser.open(style); } else { dresser.close(); note({ intro: introCard, maker: maker.form, snack: snack.form, table: cardForm, full: fullCard }[next]); }
    if (next === "maker") maker.open(was !== "snack" && p && { name: p.name, cat: fromCode(p.cat) }, "Далі");
    if (next === "snack") snack.open(myFood(), p ? "Готово" : "Сісти за стіл");
    tick();
    update();
  }

  // Листочок
  const text = h("textarea", { id: "text", required: true, maxLength: 200, placeholder: "У новому році ти…" });
  const sign = h("input", { id: "sign", type: "checkbox" });
  const save = h("button", { type: "submit", className: "main" });
  const cancel = button("Скасувати", () => edit(null));
  const mineLink = button("", showMine, "link");
  const heading = h("label", { htmlFor: "text" });
  const guest = h("canvas", { id: "guest", ariaHidden: "true" });
  // Один раз, після третього побажання: котик пропонує накрити стіл для своїх. Потім кнопка лишається у списку «Друзі»
  const offer = h("div", { className: "offer", role: "status", hidden: true }, h("b", { textContent: "Є! Уже в котошапці" }), h("p", { textContent: "Влаштуй таку саму для своїх" }), button("Створити свій стіл", ownTable, "main"), h("button", { type: "button", className: "close", ariaLabel: "Закрити", textContent: "×", onclick: () => (offer.hidden = true) }));
  let offered = !store.demo && saved("offered", false);
  const cardForm = h("form", { className: "sticker" }, myCat, guest, offer, h("div", { className: "row top" }, heading, mineLink), text, h("div", { className: "row" }, h("label", { className: "check" }, sign, "Підписати"), cancel, save));
  cleanup.push(mountBite(h, myCat, guest, () => ({ look: cats.get(me), food: myFood(), busy: view !== "table" || Boolean(wand) }), wake));
  // Поки ви пишете, друзі бачать, що ваш котик пише; на вашому екрані він не змінюється (рішення власника 29.12). Текст нікуди не йде, лише «пише» або «кинув»
  const writing = createWriting(text, store, room.id, me, (ids) => scene.writers(ids), (id) => scene.threw(id));
  let doodleMap = new Map(), onlineMap = new Map(), prevSleep = new Set(), seenSleepOnce = false, askEl = null, askTimer = 0, mirrorShown = false;
  let sleeping = true, idleTimer = 0, lastBeat = 0;
  const IDLE_MS = 90000, BEAT_MS = 50000, ONLINE_TTL = 120000; // 1,5 хв без дій або згорнута вкладка — котик засинає; 2 хв без сигналу — спить
  const beatOnline = (force = false) => {
    if (sleeping || view !== "table" || !mine() || document.hidden || room.drawAt <= store.now()) return;
    if (!force && Date.now() - lastBeat < BEAT_MS) return;
    lastBeat = Date.now();
    store.saveSleep(room.id, false).catch(console.warn);
  };
  const setSleep = (yes) => {
    if (yes === sleeping) return;
    if (!yes && (view !== "table" || !mine() || document.hidden || room.drawAt <= store.now())) return;
    sleeping = yes;
    if (yes) store.saveSleep(room.id, true).catch(console.warn);
    else { beatOnline(true); checkMirror(); }
  };
  const wakeSelf = () => {
    clearTimeout(idleTimer);
    if (sleeping) setSleep(false);
    else beatOnline(false);
    if (view === "table" && mine() && !document.hidden && room.drawAt > store.now()) {
      idleTimer = setTimeout(() => setSleep(true), IDLE_MS);
    }
  };
  const syncSleep = () => {
    const now = store.now();
    const next = new Set(people.filter((p) => p.id !== me && !(now - (onlineMap.get(p.id) ?? 0) < ONLINE_TTL)).map((p) => p.id));
    if (seenSleepOnce && view === "table") {
      for (const id of prevSleep) if (!next.has(id) && doodleMap.get(id)?.length) scene.giggle(id);
    }
    prevSleep = next;
    scene.sleepers([...next]);
  };
  const onVis = () => (document.hidden ? (clearTimeout(idleTimer), setSleep(true)) : wakeSelf());
  const onHide = () => { clearTimeout(idleTimer); setSleep(true); };
  addEventListener("pointerdown", wakeSelf, { passive: true });
  addEventListener("keydown", wakeSelf, { passive: true });
  document.addEventListener("visibilitychange", onVis);
  addEventListener("pagehide", onHide);
  const sleepTick = setInterval(() => { beatOnline(false); syncSleep(); }, 5000);
  cleanup.push(
    () => writing.end(),
    () => { clearTimeout(idleTimer); clearInterval(sleepTick); removeEventListener("pointerdown", wakeSelf); removeEventListener("keydown", wakeSelf); document.removeEventListener("visibilitychange", onVis); removeEventListener("pagehide", onHide); store.saveSleep(room.id, true).catch(console.warn); },
    store.watchSleep(room.id, (map) => {
      onlineMap = map;
      syncSleep();
      seenSleepOnce = true;
    })
  );
  const hideAsk = () => {
    clearTimeout(askTimer);
    if (askEl) { askEl.remove(); askEl = null; document.body.removeAttribute("data-ask"); }
  };
  const doodleUI = createDoodle(h, {
    toast,
    onSave(targetId, strokes) {
      store.saveDoodle(room.id, targetId, strokes).catch((e) => { console.warn(e); toast("Не вдалося зберегти малюнок."); });
      toast(strokes.length ? (store.demo ? "Розмальовано! За мить прокинеться…" : "Розмальовано! Друзі вже бачать") : "Стерто!");
      // У демо за 4,5 секунди розмальований друг прокидається, сусіди сміються, і він мило вмивається!
      if (store.demo && strokes.length) {
        const t1 = setTimeout(() => {
          if (view !== "table") return;
          scene.giggle(targetId);
          const t2 = setTimeout(() => {
            if (view !== "table") return;
            scene.wash(targetId);
            setTimeout(() => store.clearDoodle(room.id, targetId), 3500);
          }, 1600);
          cleanup.push(() => clearTimeout(t2));
        }, 4500);
        cleanup.push(() => clearTimeout(t1));
      }
    },
    onWash() {
      scene.wash(me);
      store.clearDoodle(room.id, me).catch(console.warn);
      toast("Чистенький котик!");
      // У демо також показуємо миле вмивання прямо на Софії за столом, щоб одразу було видно анімацію
      if (store.demo && doodleMap.get("sofia4")?.length) {
        const t = setTimeout(() => {
          if (view !== "table") return;
          scene.wash("sofia4");
          setTimeout(() => store.clearDoodle(room.id, "sofia4"), 3500);
        }, 500);
        cleanup.push(() => clearTimeout(t));
      }
    },
  });
  scene.onSleepTap((cat) => {
    if (view !== "table") return;
    hideAsk();
    const mkPen = () => { const s = h("span", { className: "d-ico", ariaHidden: "true" }); s.innerHTML = ICON_MARKER; return s; };
    const goPaint = (e) => {
      e?.stopPropagation?.();
      hideAsk();
      try { doodleUI.openPaint(cat, doodleMap.get(cat.id) ?? []); }
      catch (err) { console.error(err); toast("Не вдалося відкрити малювання."); }
    };
    // Погоджена нижня біла картка в стилі #note (візуально ховає жовтий стікер, але не ламає фокус поля)
    document.body.setAttribute("data-ask", "");
    askEl = h("div", { className: "paint-ask ask-note" },
      h("div", { className: "ask-who" },
        portrait(cat.look),
        h("div", {}, h("b", { textContent: `${cat.name} спить` }), h("small", { textContent: "Поки спить — можна розмалювати" }))
      ),
      h("button", { type: "button", className: "main", onclick: goPaint }, mkPen(), h("span", { textContent: "Розмалювати" })),
      h("button", { type: "button", className: "link", textContent: "Не чіпати, хай спить", onclick: (e) => { e?.stopPropagation?.(); hideAsk(); } })
    );
    document.body.appendChild(askEl);
    askTimer = setTimeout(hideAsk, 12000);
  });
  const checkMirror = () => {
    if (mirrorShown || view !== "table" || !doodleMap.get(me)?.length) return;
    mirrorShown = true;
    scene.giggle(me);
    const t = setTimeout(() => {
      if (view !== "table" || !doodleMap.get(me)?.length) return;
      const myLook = cats.get(me) ?? lookOf(randomCat());
      doodleUI.openMirror({ id: me, name: "Ти", look: myLook }, doodleMap.get(me));
    }, 1500);
    cleanup.push(() => clearTimeout(t));
  };
  text.addEventListener("focus", hideAsk);
  chatUI = createChatUI(h, {
    onSend(msg) {
      wake();
      store.saveChat(room.id, msg).catch((e) => { console.warn(e); toast("Не вдалося відправити повідомлення."); });
    },
  });
  const placeChat = () => chatUI.place(myCat);
  addEventListener("resize", placeChat);
  visualViewport?.addEventListener("resize", placeChat);
  cleanup.push(
    hideAsk,
    () => text.removeEventListener("focus", hideAsk),
    () => doodleUI.destroy(),
    () => { removeEventListener("resize", placeChat); visualViewport?.removeEventListener("resize", placeChat); chatUI.destroy(); },
    () => scene.onSleepTap(() => {}),
    store.watchChat(room.id, ({ id, text: msg }) => {
      if (view !== "table" || !msg) return;
      if (id === me) chatUI.showOwn(msg);
      else scene.sayChat(id, msg);
    }),
    store.watchDoodles(room.id, (map) => {
    const prev = doodleMap;
    doodleMap = map;
    scene.doodles(map);
    if (!map.get(me)?.length) mirrorShown = false;
    if (view === "table") {
      for (const [id, old] of prev) if (id !== me && old?.length && !map.get(id)?.length) scene.wash(id);
    }
    checkMirror();
  }));
  $("test").onclick = () => { store.fastForward(room.drawAt - store.now() > 61000 ? room.drawAt - 60500 : room.drawAt); tick(); }; // спершу остання хвилина, потім одразу 00:00
  function edit(card) {
    editing = card;
    text.value = card?.text ?? ""; sign.checked = Boolean(card?.signature);
    heading.textContent = card ? "Змінюємо побажання" : "Ваше побажання";
    save.textContent = card ? "Зберегти" : "Кинути в шапку";
    cancel.hidden = !card;
  }
  submit(cardForm, async () => {
    if (!text.value.trim()) return toast("Спершу напишіть побажання.");
    wake();
    const was = editing, count = cards.length + 1;
    if (!was && cards.length >= MAX_CARDS) return toast(`У шапці вже ${MAX_CARDS} ваших побажань. Щоб додати нове, змініть або видаліть старе.`);
    await store.saveCard(room.id, { id: was?.id, text: text.value.trim(), signature: sign.checked ? mine().name : null });
    if (was) writing.stop(); else writing.sent();
    edit(null);
    text.blur();
    if (was) return toast("Зміни збережено.");
    stats.wish(room);
    await scene.throwIn();
    scene.applaud();
    if (offered || count < 3 || room.drawAt - store.now() < 90000) return toast("Побажання в котошапці! Пишіть ще.");
    offered = true; keep("offered", true); offer.hidden = false;
  });

  let open = null; // який список відкрито, щоб оновлювати його наживо
  function showMine() {
    open = showMine;
    panel("Мої побажання", cards.length ? h("div", { className: "slips" }, cards.map((c) => slip(c, h("div", { className: "row" },
      button("Змінити", () => { edit(c); closePanel(); text.focus(); }),
      button("Видалити", async () => { try { await store.deleteCard(room.id, c.id); if (editing?.id === c.id) edit(null); toast("Побажання видалено."); } catch (e) { explain(e); } })))))
      : h("p", { textContent: "Тут поки порожньо. Напишіть перше побажання." }), peek(cats.get(me)));
  }
  function showPeople() {
    open = showPeople;
    panel(`За столом: ${people.length}`,
      h("div", { className: "stack" }, invite(), h("p", { textContent: `Шапку відкриємо ${when(room.drawAt)} за вашим часом. До того чужих побажань не бачить ніхто, навіть організатор. Може випасти й ваше власне.` })),
      h("ul", { className: "people" }, people.map((p) => h("li", {}, portrait(cats.get(p.id)), h("span", { textContent: p.id === me ? `${p.name} (ви)` : p.name }), room.ownerId === me && p.id !== me ? removeButton(p) : null))), mayDress() ? dressButton("own") : null, button("Створити свій стіл", ownTable, "own"), switches());
  }
  // Вимикачі: діють лише на цьому телефоні
  const switches = () => h("div", { className: "people switches" }, [["sound", "Звуки котиків"], ["raid", "Тривога за вікном"]].map(([key, title]) => {
    const box = h("input", { type: "checkbox", role: "switch", checked: prefs[key], onchange: () => { prefs[key] = box.checked; keep("prefs", prefs); applyPrefs(); } });
    return h("label", {}, h("span", { textContent: title }), box);
  }));
  const invite = () => button("Запросити друзів", async () => {
    stats.step("invite", room, true);
    const url = location.origin + location.pathname + (new URLSearchParams(location.search).has("demo") ? "?demo" : "?from=druh") + location.hash;
    const text = `Запрошую тебе за наш новорічний стіл «${room.title}»! Збери свого котика й кинь побажання в котошапку. ${when(room.drawAt)} дізнаємося, кому що дісталося. Встановлювати нічого не треба:`;
    // На телефоні відкриваємо звичне меню «Поділитися», на комп'ютері копіюємо.
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { return await navigator.share({ title: "Котошапка", text, url }); } catch (e) { if (e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); toast("Запрошення скопійовано. Надішліть його друзям."); } catch { toast("Скопіюйте адресу з рядка браузера."); }
  }, "main");
  function removeButton(p) {
    const b = button("Прибрати", () => {
      if (!b.armed) { b.armed = true; b.textContent = "Точно прибрати?"; return setTimeout(() => { b.armed = false; b.textContent = "Прибрати"; }, 4000); }
      store.removeParticipant(room.id, p.id).catch(explain);
    });
    return b;
  }

  function update() {
    const isIn = Boolean(mine());
    seatFriends(people); showWatchers();
    // Чужих листочків не видно, тому в шапці показуємо по одному за кожного друга і свої.
    scene.setCount(people.filter((p) => p.id !== me).length + cards.length);
    if (isIn && counted) stats.seat(room, cards.length);
    if (isIn) tables.remember(room); // стіл друга потрапляє в «Мої столи», щойно людина сіла
    // Перше завантаження або організатор прибрав вас зі столу
    if (view === "gaze" && !isIn) { leaveWindow(); return; }
    if (view === "table" && !isIn && room.ownerId !== me) tables.forget(room.id);
    const full = isFull(people, me, room.ownerId);
    if (full && view !== "full" && view !== "maker" && view !== "snack") return show("full");
    if (view === "full" && !full) return show(isIn ? "table" : "intro"); // місце звільнилося
    if (!view || (view === "table" && !isIn)) return show(isIn ? "table" : room.ownerId === me ? "maker" : "intro");
    const atTable = view === "table";
    if (isIn) { dropWand(); myCat.replaceChildren(buddy(cats.get(me))); }
    chatUI.setVisible(atTable && isIn && room.drawAt - store.now() >= 68000);
    if (atTable && isIn) requestAnimationFrame(placeChat);
    const friends = people.filter((p) => p.id !== me).length;
    nav(...(view === "gaze" ? [button("До столу", leaveWindow)] : view === "room" ? [button("Готово", leaveRoom)] : atTable && friends ? [button(`Друзі: ${friends}`, showPeople)] : []));
    $("alone").hidden = !atTable || friends > 0;
    $("test").hidden = !atTable || !store.demo; $("paint").hidden = !canDress();
    mineLink.textContent = `Мої: ${cards.length}`; mineLink.hidden = !cards.length;
    if (!$("panel").hidden) open?.();
  }
  // Підказка з'являється, коли людина нічого не робить, щонайбільше тричі й лише поки вона сама не торкнулася кота
  let touched = !store.demo && saved("petted", false), shown = 0;
  const suggest = () => { if (!touched && shown < 3 && offer.hidden && view === "table" && $("panel").hidden && document.activeElement !== text && !text.value && people.length > 1) { if (scene.hint(cats.get(me))) shown++; } };
  const hints = [setTimeout(suggest, 2500), setInterval(suggest, 26000)];
  // Ви торкнулися чужого котика: його власник це побачить
  scene.onTouch((id, kind) => {
    if (!touched) { touched = true; keep("petted", true); }
    if (kind && people.some((p) => p.id === id)) store.touch(room.id, id, kind).catch(() => {}); // дотик не вартий повідомлення про помилку
  });
  // Приймач спільний: ви перемкнули мелодію, і друзі це побачать. Надсилаємо лише ту, на якій зупинилися
  let songTimer, wanted = null, late; // wanted: мелодія друга, яку його котик ще не ввімкнув
  const tune = (t) => { if (wanted === t) { wanted = null; friendSong(t.song); } };
  scene.onSong((n) => { clearTimeout(songTimer); wanted = null; if (n !== null && mine()) songTimer = setTimeout(() => store.saveSong(room.id, n).catch(() => {}), 1500); });
  // Друг торкнувся вашого котика. Поки ви не за столом, збираємо імена й показуємо їх разом, коли повернетеся
  let missed = [], line = [], busy = null, since = store.now();
  const short = (name) => (name.length > 12 ? name.slice(0, 11) + "…" : name);
  const away = () => document.hidden || !offer.hidden || view !== "table" || !$("panel").hidden;
  const showTouch = (...args) => { touchMe(guest, cats.get(me), ...args); busy = setTimeout(nextTouch, 5600); };
  function nextTouch() {
    clearTimeout(busy); busy = null;
    if (away()) { missed.push(...line.filter((t) => t.kind !== "radio")); line = []; if (wanted) tune(wanted); return; }
    if (!mine() || room.drawAt - store.now() < 68000) return; // в останню хвилину всі сидять на місцях
    const pets = missed.filter((t) => t.kind === "pet"), names = [...new Set((pets.length ? pets : missed).map((t) => t.from))].map((id) => people.find((p) => p.id === id)).filter(Boolean).map((p) => p.name);
    missed = [];
    if (names.length) return showTouch(null, pets.length ? "pet" : "poke", { lead: pets.length ? "Вас гладили:" : "Вас штурхали:", names });
    const t = line[0], p = t && people.find((x) => x.id === t.from);
    if (!p) return t && (line.shift(), nextTouch());
    const radio = t.kind === "radio", born = scene.leaveSeat(p.id, radio && { text: `${short(p.name)} вмикає ${SONGS[t.song][1]}`, turn: () => tune(t) });
    if (!born) return (busy = setTimeout(nextTouch, 700)); // друга саме гладять або всі обіймаються: він прийде трохи згодом
    line.shift();
    if (radio) return (busy = setTimeout(nextTouch, 5600)); // він іде не до вас, а до приймача: усе малює сцена
    showTouch(cats.get(p.id), t.kind, [p.name, t.kind === "pet" ? "гладить вас" : "штурхає вас"], born);
  }
  const back = () => { if (!document.hidden) since = store.now(); };
  const gather = setInterval(() => { if (!busy && (missed.length || line.length)) nextTouch(); }, 1200);
  document.addEventListener("visibilitychange", back);
  let seen = saved("seen-" + room.id, 0); // той самий дотик після оновлення сторінки вдруге не показуємо
  const stopTouches = store.watchTouches(room.id, (t) => {
    if (t.at <= seen) return;
    keep("seen-" + room.id, (seen = t.at));
    if (away() || t.at < since) return missed.push(t);
    if (line.length < 3) line.push(t);
    if (!busy) nextTouch();
  });
  const stopSongs = store.watchSong(room.id, (t) => {
    if (t.from === me || !SONGS[t.song]) return;
    wanted = t = { ...t, kind: "radio" };
    if (t.at < since) { wanted = null; return rememberSong(t.song); } // перемкнули ще до вас
    if (away()) return tune(t); // ви на іншому екрані: котика не видно, але музика вмикається
    clearTimeout(late); late = setTimeout(tune, 15000, t); // котик не зміг підійти: мелодія однаково зміниться
    line = line.filter((x) => x.kind !== "radio"); if (line.length < 3) line.push(t);
    if (!busy) nextTouch();
  });
  cleanup.push(() => { clearTimeout(songTimer); clearTimeout(late); wanted = null; stopSongs(); scene.onSong(() => {}); });
  cleanup.push(() => { clearTimeout(hints[0]); clearInterval(hints[1]); clearInterval(gather); clearTimeout(busy); stopTouches(); scene.onTouch(() => {}); document.removeEventListener("visibilitychange", back); });
  $("alone").replaceChildren(h("p", { textContent: "За столом поки тільки ви" }), invite(), room.ownerId === me ? dressButton("second") : "");
  edit(null);
  // Після розподілу підписки вже не потрібні, тож помилки в той момент ігноруємо.
  const fail = (e) => { if (store.now() < room.drawAt) explain(e); };
  cleanup.push(store.watchParticipants(room.id, (v) => { people = v; update(); syncSleep(); wakeSelf(); }, fail));
  // Організатор щось змінив: кімната оновлюється в усіх. Поки він сам обирає, його вибір не чіпаємо
  cleanup.push(store.watchLook(room.id, (look) => { if (view === "room" || !look || look === room.look) return; room.look = look; wear((style = styleFrom(look)), true); }), () => dresser.close());
  cleanup.push(store.watchMyCards(room.id, (v) => { cards = v; counted = true; if (view) update(); }, fail));
  const timer = setInterval(tick, 500);
  cleanup.push(() => { clearInterval(timer); dropWand(); document.body.removeAttribute("data-final"); $("big").style.top = $("big").style.fontSize = ""; });
  tick();
}

/* ---------- 4. Розподіл і показ ---------- */
// Поки шапка не відкривається: тексти змінюються по черзі
const KEEP = "Побажання цілі, не закривайте гру.";
const WAITING = [
  ["Хм… Застрягла", "Коти тягнуть шапку на себе. Може, треба від себе? " + KEEP],
  ["Хм… Заснула", "Шапка чекала півночі й задрімала. Вже лоскочемо! " + KEEP],
  ["Хм… Чийсь вус", "Здається, у шапці застряг чийсь вус. Уже витягаю! " + KEEP],
];
const OFFLINE = ["Хм… А де інтернет?", "Здається, хтось із котів перегриз дріт. Побажання цілі: з'явиться інтернет, відкриється й шапка."];
async function showDraw(room) {
  leave();
  wear(styleFrom(room.look));
  $("title").textContent = room.title;
  let alive = true;
  cleanup.push(() => { alive = false; $("big").className = ""; });
  tone("night"); loaded();
  $("big").textContent = "00:00"; $("big").className = "on";
  const pause = wait(1800);
  // База мовчить довше, ніж зазвичай: котик пояснює, щоб ніхто не закрив гру. Щойно вона відповість, листочок зникне сам
  let slow, turn = 0;
  const explainWait = () => {
    const [title, text] = navigator.onLine ? WAITING[turn++ % WAITING.length] : OFFLINE;
    note(h("div", { className: "sticker stack", role: "status" }, h("div", { className: "think" }, thinker(guest), thought()), h("h2", { textContent: title }), h("p", { textContent: text })));
    slow = setTimeout(explainWait, 7000);
  }, guest = cats.get(me) ?? lookOf(randomCat());
  slow = setTimeout(explainWait, 7000);
  cleanup.push(() => clearTimeout(slow));
  let data;
  while (alive && !data) {
    // Годинник телефона може поспішати: тоді сервер відмовляє, і ми пробуємо знову.
    try { data = await store.getDraw(room.id); } catch (e) { console.warn(e); await wait(2500); }
  }
  clearTimeout(slow);
  await pause;
  if (!alive) return;
  stats.opened(room, store.now());
  const hands = distribute(data.participants, honestCards(data.participants, data.cards), room.id), steps = revealOrder(hands);
  seatFriends(data.participants);
  if (steps.length) play(room, hands, steps); else showBoard(room, hands, steps);
}

async function play(room, hands, steps, again) {
  leave();
  $("title").textContent = room.title;
  let alive = true, left = false, go = () => {}, timer = null;
  cleanup.push(() => { alive = false; left = true; clearTimeout(timer); go(); shooting.close(); });
  const all = () => showBoard(room, hands, steps);
  /** Показ скінчився або його пропустили: спільне фото, якщо його ще немає, і результати. */
  const finish = async () => {
    if (!alive) return; alive = false; clearTimeout(timer); go();
    const group = groupOf(room, hands);
    if (hands.length > 1 && !group.kept) { note(); lastRoom = room; try { await shooting.open(group); } catch (e) { console.error(e); stats.error(e); try { shooting.close(); } catch { /* вікна фото немає */ } } if (left) return; } // фото не вийшло: результати однаково відкриваються
    all();
  };
  tone("show");
  exit(again ? all : toTables);
  await scene.rattle();
  if (!alive) return;
  nav(button("Усі результати", finish));
  for (let i = 0; i < steps.length && alive; i++) {
    const { participant: p, card } = steps[i];
    note();
    scene.setCount(steps.length - i - 1);
    $("title").textContent = "Котошапка"; $("clock").textContent = `${i + 1} із ${steps.length}`; // назву гри видно й на знімку екрана
    $("bars").replaceChildren(...steps.map((_, j) => h("i", { className: j <= i ? "on" : "" })));
    await scene.deal(p.id);
    if (!alive) return;
    const next = new Promise((r) => (go = r));
    timer = setTimeout(go, SLIDE_MS + Math.max(0, card.text.length - 60) * 40); // довгі читаємо довше
    const react = setTimeout(() => alive && scene.react(p.id, card.id), 2800);
    const hold = button("Пауза", () => {
      if (timer) { clearTimeout(timer); timer = null; hold.textContent = "Продовжити"; } else { timer = setTimeout(go, 1200); hold.textContent = "Пауза"; }
    });
    note(h("div", { className: "stack sticker", ariaLive: "polite" },
      h("p", { className: "who" }, portrait(cats.get(p.id)), p.id === me ? (card.authorId === me ? `${p.name}, ваше повернулося до вас!` : `${p.name}, це вам!`) : `${p.name} отримує:`),
      h("p", { className: card.text.length > 60 ? "wish tiny" : card.text.length > 30 ? "wish small" : "wish", textContent: card.text }),
      h("p", { className: "from", textContent: card.signature ? "Від: " + card.signature : "Автор вирішив не зізнаватися" })),
      h("div", { className: "duo" }, hold, button(i + 1 < steps.length ? "Далі" : "Завершити", () => go(), "main")));
    void $("note").offsetWidth; $("note").classList.add("pop");
    await next;
    clearTimeout(timer); clearTimeout(react);
  }
  finish();
}

/** Картка над результатами: фото вже є, можна роздивитися й надіслати; ще немає, можна зняти. */
function photoCard(room, hands) {
  const group = groupOf(room, hands), text = (small) => h("span", {}, h("b", { textContent: "Спільне фото" }), h("small", { textContent: small }));
  if (!group.kept) { const b = h("button", { type: "button", className: "fotocard", onclick: async () => { await shooting.open(group); if (b.isConnected) b.replaceWith(photoCard(room, hands)); } }, h("i", { className: "dot" }), text("Ще не зроблено. Зберіть котиків!")); return b; }
  const fan = [0, 1].map(() => h("img", { alt: "" })), b = h("button", { type: "button", className: "fotocard", onclick: () => shooting.open(group) }, h("span", { className: "fan" }, ...fan), text("Селфі й фотосет: роздивитися й надіслати"));
  (async () => { for (const [i, img] of fan.entries()) { const c = await photo(i, { ...group, names: false }), s = document.createElement("canvas"); s.height = 260; s.width = (260 * c.width) / c.height; s.getContext("2d").drawImage(c, 0, 0, s.width, 260); img.src = s.toDataURL("image/jpeg", 0.8); } })().catch(console.warn);
  return b;
}

function showBoard(room, hands, steps) {
  leave(); lastRoom = room;
  $("title").textContent = room.title;
  tone("results");
  const board = () => {
    const sorted = [...hands].sort((a, b) => (b.participant.id === me) - (a.participant.id === me));
    $("panel").className = "board";
    panel("Кому що дісталося", ...(steps.length ? [] : [h("p", { textContent: "Шапка виявилася порожньою: ніхто не встиг написати побажання." })]),
      ...(hands.length > 1 ? [photoCard(room, hands)] : []),
      ...sorted.map(({ participant: p, cards }) => h("section", { id: "of-" + p.id, className: p.id === me ? "me" : "" }, h("h3", {}, portrait(cats.get(p.id)), p.id === me ? `${p.name}, це ваше` : p.name),
        cards.length ? h("div", { className: "slips" }, cards.map((c) => slip(c, p.id === me ? shareIcon(cats.get(me), c.text) : null))) : h("p", { textContent: "Цього разу побажань не вистачило." }))), h("div", { className: "bottom" }, ...(steps.length ? [button("Подивитися ще раз", () => play(room, hands, steps, true), "main")] : [])));
  };
  board();
  const out = $("back").cloneNode(true); out.id = ""; out.hidden = false; out.classList.add("out"); out.onclick = toTables;
  $("panel").querySelector(".head").prepend(out, mark());
  cleanup.push(() => { out.remove(); $("panel").querySelector(".mark")?.remove(); }, sharing.close, shooting.close);
  // Особливі побажання від котика-розробника бачить увесь стіл, щойно хтось відкрив своє
  const gifts = new Map(); // хто → його номери побажань; усі на одній картці
  const add = (id, n) => {
    const place = document.getElementById("of-" + id), have = gifts.get(id) ?? [];
    if (have.includes(n) || have.length >= MAX_GIFTS || !WISHES[n] || !place) return;
    gifts.set(id, [...have, n]); place.classList.add("gifted");
    if (!place.querySelector(".slips")) { place.querySelector("p")?.remove(); place.append(h("div", { className: "slips" })); }
    const card = place.querySelector(".gift");
    if (card) { card.querySelector("b").textContent = "Особливі побажання"; return card.querySelector("small").before(h("p", { textContent: WISHES[n] })); }
    place.querySelector(".slips").prepend(h("article", { className: "slip gift" }, h("div", { className: "thanks", textContent: "Дякую за донат!" }), giftCat(), h("b", { textContent: "Особливе побажання" }), h("p", { textContent: WISHES[n] }), h("small", { textContent: "Від котика, який створив цю гру" })));
  };
  const share = (n, place) => store.saveGift(room.id, n, place).catch((e) => console.warn("Побажання лишилося тільки в цьому браузері", e));
  const kept = myGifts(storage, room.id);
  kept.forEach((n) => add(me, n));
  let retried = false;
  cleanup.push(store.watchGifts(room.id, (list) => {
    if (!retried) { retried = true; const saved = list.filter((g) => g.id === me).map((g) => g.wish); kept.forEach((n, i) => { if (!saved.includes(n)) share(n, i); }); } // минулого разу база не прийняла
    list.forEach((g) => add(g.id, g.wish));
  }, console.warn));
  let owed = saved("owed-" + room.id, false); // пригостила котика, а листочка ще не обрала: він дочекається, навіть якщо сторінку перезавантажили
  if (steps.length) cleanup.push(mountTreat($("panel"), (n) => { const place = (gifts.get(me) ?? []).length; keepGift(storage, room.id, n); add(me, n); share(n, place); }, () => gifts.get(me) ?? [], { get: () => owed, set: (v) => { owed = v; keep("owed-" + room.id, v); if (v) stats.step("treat", room, true); } }));
}

/* ---------- Запуск ---------- */
let visit = 0;
async function route() {
  const mineVisit = ++visit;
  leave();
  const id = location.hash.slice(1);
  if (!id) return showHome();
  const room = /^[\w-]+$/.test(id) ? await store.getRoom(id) : null;
  if (mineVisit !== visit) return; // уже відкрили інший екран
  if (!room) { tables.forget(id); tone("home"); }
  if (!room) return note(h("div", { className: "stack" }, h("h2", { textContent: "Такого столу немає" }), h("p", { textContent: "Перевірте, чи посилання скопійоване повністю." }), button("На першу сторінку", () => (location.hash = ""), "main")));
  if (store.now() >= room.drawAt) showDraw(room); else showRoom(room);
}
const crash = (e) => {
  console.error(e); stats.error(e);
  tone("home");
  note(h("div", { className: "stack" }, h("h2", { textContent: "Не вдалося відкрити" }), h("p", { textContent: "Перевірте інтернет і оновіть сторінку." }), button("Оновити", () => location.reload(), "main")));
};
try {
  // Адреса з ?demo: тестова гра з вигаданими друзями, справжньої бази не торкається
  const demo = !firebaseConfig || new URLSearchParams(location.search).has("demo");
  if (demo) document.title = "Котошапка: тестова гра";
  const { createStore } = await import(demo ? "./store-demo.js" : "./store-firebase.js");
  store = await createStore(firebaseConfig);
  me = await store.init();
  try { if (!store.demo) storage = localStorage; } catch { /* браузер заборонив сховище */ }
  const quiet = (f) => (x) => { if (store.account()) f(x).catch(console.warn); }; // копія не вдалася: список на телефоні все одно є
  tables = createTables(storage, { save: quiet(store.saveTable), drop: quiet(store.dropTable) });
  account = createAccount({ h, button, note, toast, exit, tone, store, tables, home: showHome, leaving: stats.moved, joined: stats.google });
  addEventListener("hashchange", () => route().catch(crash));
  phoneBack(() => {
    const doodleBack = document.querySelector(".doodle-layer:not([hidden]) .d-left, .doodle-layer:not([hidden]) .d-right");
    if (doodleBack) return () => doodleBack.click();
    const askClose = document.querySelector(".paint-ask .link");
    if (askClose) return () => askClose.click();
    const cat = document.querySelector("#treat.open .t-x");
    if (cat) return () => cat.click();
    if (!$("share").hidden) return sharing.close;
    if (!$("foto").hidden) return shooting.close;
    if (!$("panel").hidden) return $("panel").className === "board" ? null : closePanel;
    return goBack === toTables ? null : goBack; // до «Моїх столів» телефон повертає сам
  });
  addEventListener("pointerup", wake); // iPhone дозволяє звук лише після дотику
  preload();
  const known = tables.list(store.now()).length > 0;
  await route();
  stats.start(store, known);
  if (store.account()) stats.google();
  if (store.account()) account.sync().then((more) => { if (more && !location.hash && !$("note").querySelector("form")) showHome(); }).catch(console.warn);
} catch (e) { crash(e); }
