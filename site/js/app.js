// Хід гри: створити стіл, сісти, написати, опівночі тягнути по черзі.
import { firebaseConfig } from "./config.js";
import { distribute, revealOrder } from "./distribute.js";
import { fromCode, lookOf, pickCats, toCode } from "./cats.js";
import { createMaker } from "./maker.js";
import { createTables } from "./tables.js";
import { buddy, createScene, peek, portrait } from "./scene.js";

const $ = (id) => document.getElementById(id);
const SLIDE_MS = 5500;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Створює елемент. Текст користувачів іде лише як текст, ніколи як HTML.
function h(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children.flat().filter((c) => c != null));
  return el;
}
const button = (textContent, onclick, className = "") => h("button", { type: "button", textContent, onclick, className });
const note = (...children) => { $("note").replaceChildren(...children); $("note").hidden = !children.length; };
const nav = (...buttons) => $("nav").replaceChildren(...buttons);

let toastTimer;
function toast(text) {
  $("toast").textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").textContent = ""), 4500);
}
function explain(e) {
  console.error(e);
  toast(e?.code === "permission-denied" ? "Не вдалося: можливо, розподіл уже відбувся. Оновіть сторінку." : "Не вдалося. Перевірте інтернет і спробуйте ще раз.");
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
  if ($("panel").hidden) opener = document.activeElement;
  $("ptitle").textContent = title; $("pbody").replaceChildren(...children); $("panel").hidden = false; $("panel").scrollTop = 0; $("ptitle").focus();
}
function closePanel() { $("panel").hidden = true; if (opener?.isConnected) opener.focus(); }
$("pclose").onclick = closePanel;
$("title").onclick = () => { if (!document.body.classList.contains("making")) location.hash = ""; }; // назад до «Моїх столів»
addEventListener("keydown", (e) => { if (e.key === "Escape") closePanel(); });
// Клавіатура телефона не має закривати листочок.
visualViewport?.addEventListener("resize", () => {
  const kb = Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop);
  document.documentElement.style.setProperty("--kb", `${kb}px`);
  document.body.classList.toggle("typing", kb > 120); // поки друкують ім'я, риси котика ховаємо, щоб усе вмістилося
});

const days = (n) => `${n} ${{ one: "день", few: "дні" }[new Intl.PluralRules("uk").select(n)] ?? "днів"}`;
const when = (ms) => new Date(ms).toLocaleString("uk-UA", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const slip = (card, ...extra) => h("article", { className: "slip" }, h("p", { textContent: card.text }), card.signature ? h("small", { textContent: "Від: " + card.signature }) : null, ...extra);

const scene = createScene($("scene"));
let store, me, tables, cats = new Map(); // який у кого кіт
function seatFriends(people) { cats = pickCats(people); scene.setPeople(people.filter((p) => p.id !== me), cats); }
let cleanup = []; // таймери та підписки поточного екрана
const leave = () => { cleanup.forEach((f) => f()); cleanup = []; $("panel").hidden = $("alone").hidden = $("test").hidden = true; $("clock").textContent = ""; note(); nav(); welcome(false); making(false); scene.calmDown(); night(false); };
function night(yes) { scene.night(yes); document.body.classList.toggle("night", yes); }

/* ---------- 1. Перша сторінка ---------- */
function welcome(yes, low) { scene.welcome(yes, low); document.body.classList.toggle("welcome", yes); }
const steps = () => h("ol", {}, h("li", {}, "Пишемо побажання й кидаємо в шапку"), h("li", {}, "Опівночі шапка роздає їх навмання"), h("li", {}, "Дивимося, кому що дісталося"));
/** Вітання для друга, який відкрив посилання. */
const intro = (title, lead) => [h("h1", { textContent: title }), h("p", { className: "lead", textContent: lead }), steps()];
function showHome() {
  welcome(true, true);
  const list = tables.list(store.now());
  if (list.length) return note(h("div", { className: "stack" }, h("h1", { textContent: "Мої столи" }), h("ul", { className: "tables" }, list.map(tableRow)), button("Новий стіл", showNewTable, "main")));
  note(h("div", { className: "stack" }, h("h1", { textContent: "Капелюх побажань:" }), steps(), button("Почати гру", (e) => startGame(e.currentTarget), "main")));
}
const tableRow = (t) => h("li", {}, h("button", { type: "button", onclick: () => (location.hash = t.id) },
  h("b", { textContent: t.title }), h("small", { textContent: t.drawAt > store.now() ? `Відкриємо ${when(t.drawAt)}` : "Шапку відкрито, є результати" })));
/** Другий і наступні столи: питаємо лише назву, щоб їх не сплутати. */
function showNewTable() {
  const name = h("input", { id: "table", required: true, maxLength: 40, autocomplete: "off", placeholder: "Наприклад, Родина" });
  const { drawAt } = nextGame();
  const form = h("form", {}, h("h1", { textContent: "Новий стіл" }), h("label", {}, "Як назвемо?", name),
    drawAt > store.now() ? h("p", { className: "hint", textContent: `Шапку відкриємо ${when(drawAt)}.` }) : null,
    h("button", { type: "submit", className: "main", textContent: "Накрити стіл" }), button("Назад", showHome));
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
    tables.remember({ id, ...game });
    location.hash = id;
  } catch (err) { explain(err); } finally { b.disabled = false; }
}

/* ---------- 2. Котик ---------- */
function making(yes) { if (!yes) scene.make(null); document.body.classList.toggle("making", yes); }

/* ---------- 3. За столом до розподілу ---------- */
function showRoom(room) {
  let people = [], cards = [], editing = null, view = null; // view: який листочок зараз видно, intro, maker чи table
  const mine = () => people.find((p) => p.id === me);
  $("title").textContent = room.title;

  const tick = () => {
    const s = Math.ceil((room.drawAt - store.now()) / 1000);
    if (s <= 0) return showDraw(room);
    if (view === "maker") return ($("clock").textContent = `${room.title}: ${when(room.drawAt)}`);
    const p = (n) => String(n).padStart(2, "0"), d = Math.floor(s / 86400);
    $("clock").textContent = `через ${d ? days(d) + " " : ""}${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
  };

  // Друг за посиланням спершу бачить пояснення, організатор уже бачив його на першій сторінці
  const introCard = h("div", { className: "stack" }, ...intro(room.title, `Друзі чекають вас за столом! Шапку відкриємо ${when(room.drawAt)}.`), button("Зібрати котика", () => show("maker"), "main"));
  // Зібрати котика й сісти за стіл. Пізніше тим самим екраном котика можна змінити
  const maker = createMaker(h, (name, cat) => { if (view === "maker") scene.make(lookOf(cat), name, () => $("note").offsetTop); });
  submit(maker.form, async () => {
    const n = maker.name.value.trim(), first = !mine();
    if (!n) return toast("Напишіть ім'я.");
    if (people.some((p) => p.id !== me && p.name.toLowerCase() === n.toLowerCase())) return toast("Таке ім'я вже є. Додайте першу літеру прізвища.");
    await store.join(room.id, n, toCode(maker.cat));
    show("table");
    if (first) toast("Ви за столом! Потім відкривайте гру в цьому ж браузері, щоб вона вас упізнала.");
  });
  const myCat = h("button", { type: "button", id: "mycat", ariaLabel: "Змінити свого котика", onclick: () => show("maker") });
  function show(next) {
    view = next;
    const p = mine();
    welcome(next === "intro"); making(next === "maker");
    $("title").textContent = next === "maker" ? "Зберіть свого котика" : room.title;
    note({ intro: introCard, maker: maker.form, table: cardForm }[next]);
    if (next === "maker") maker.open(p && { name: p.name, cat: fromCode(p.cat) }, p ? "Готово" : "Сісти за стіл");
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
  const cardForm = h("form", {}, myCat, h("div", { className: "row top" }, heading, mineLink, button("Мій котик", () => show("maker"), "link")), text, h("div", { className: "row" }, h("label", { className: "check" }, sign, "Підписати"), cancel, save));
  $("test").onclick = () => store.fastForward(room.drawAt);
  function edit(card) {
    editing = card;
    text.value = card?.text ?? ""; sign.checked = Boolean(card?.signature);
    heading.textContent = card ? "Змінюємо побажання" : "Ваше побажання";
    save.textContent = card ? "Зберегти" : "Кинути в шапку";
    cancel.hidden = !card;
  }
  submit(cardForm, async () => {
    if (!text.value.trim()) return toast("Спершу напишіть побажання.");
    const was = editing;
    await store.saveCard(room.id, { id: was?.id, text: text.value.trim(), signature: sign.checked ? mine().name : null });
    edit(null);
    text.blur();
    if (was) return toast("Зміни збережено.");
    await scene.throwIn();
    toast("Побажання в шапці! Пишіть ще.");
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
      h("ul", { className: "people" }, people.map((p) => h("li", {}, portrait(cats.get(p.id)), h("span", { textContent: p.id === me ? `${p.name} (ви)` : p.name }), room.ownerId === me && p.id !== me ? removeButton(p) : null))));
  }
  const invite = () => button("Запросити друзів", async () => {
    const url = location.origin + location.pathname + location.hash;
    // На телефоні відкриваємо звичне меню «Поділитися», на комп'ютері копіюємо.
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { return await navigator.share({ title: "Шапка побажань", text: "Сідай до нас за стіл! Напиши побажання й кинь у шапку:", url }); } catch (e) { if (e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); toast("Посилання скопійовано. Надішліть його друзям."); } catch { toast("Скопіюйте адресу з рядка браузера."); }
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
    seatFriends(people);
    // Чужих листочків не видно, тому в шапці показуємо по одному за кожного друга і свої.
    scene.setCount(people.filter((p) => p.id !== me).length + cards.length);
    if (isIn) tables.remember(room); // стіл друга потрапляє в «Мої столи», щойно людина сіла
    // Перше завантаження або організатор прибрав вас зі столу
    if (view === "table" && !isIn && room.ownerId !== me) tables.forget(room.id);
    if (!view || (view === "table" && !isIn)) return show(isIn ? "table" : room.ownerId === me ? "maker" : "intro");
    const atTable = view === "table";
    if (isIn) myCat.replaceChildren(buddy(cats.get(me)));
    const friends = people.filter((p) => p.id !== me).length;
    nav(...(atTable && friends ? [button(`Друзі: ${friends}`, showPeople)] : []));
    $("alone").hidden = !atTable || friends > 0;
    $("test").hidden = !atTable || !store.demo;
    mineLink.textContent = `Мої: ${cards.length}`; mineLink.hidden = !cards.length;
    if (!$("panel").hidden) open?.();
  }
  $("alone").replaceChildren(h("p", { textContent: "За столом поки тільки ви" }), invite());
  edit(null);
  // Після розподілу підписки вже не потрібні, тож помилки в той момент ігноруємо.
  const fail = (e) => { if (store.now() < room.drawAt) explain(e); };
  cleanup.push(store.watchParticipants(room.id, (v) => { people = v; update(); }, fail));
  cleanup.push(store.watchMyCards(room.id, (v) => { cards = v; if (view) update(); }, fail));
  const timer = setInterval(tick, 500);
  cleanup.push(() => clearInterval(timer));
  tick();
}

/* ---------- 4. Розподіл і показ ---------- */
async function showDraw(room) {
  leave();
  $("title").textContent = room.title;
  let alive = true;
  cleanup.push(() => { alive = false; $("big").className = ""; });
  night(true);
  $("big").textContent = "00:00"; $("big").className = "on";
  const pause = wait(1800);
  let data;
  while (alive && !data) {
    // Годинник телефона може поспішати: тоді сервер відмовляє, і ми пробуємо знову.
    try { data = await store.getDraw(room.id); } catch (e) { console.warn(e); await wait(2500); }
  }
  await pause;
  if (!alive) return;
  const hands = distribute(data.participants, data.cards, room.id), steps = revealOrder(hands);
  seatFriends(data.participants);
  if (steps.length) play(room, hands, steps); else showBoard(room, hands, steps);
}

async function play(room, hands, steps) {
  leave();
  $("title").textContent = room.title;
  let alive = true, go = () => {}, timer = null;
  cleanup.push(() => { alive = false; clearTimeout(timer); go(); });
  const all = () => showBoard(room, hands, steps);
  scene.setCount(steps.length);
  nav(button("Усі результати", all));
  await scene.rattle();
  for (let i = 0; i < steps.length && alive; i++) {
    const { participant: p, card } = steps[i];
    note();
    scene.setCount(steps.length - i - 1);
    await scene.deal(p.id);
    if (!alive) return;
    const next = new Promise((r) => (go = r));
    timer = setTimeout(go, SLIDE_MS);
    const react = setTimeout(() => alive && scene.react(p.id, card.id), 2800);
    const hold = button("Пауза", () => {
      if (timer) { clearTimeout(timer); timer = null; hold.textContent = "Продовжити"; } else { timer = setTimeout(go, 1200); hold.textContent = "Пауза"; }
    });
    note(h("div", { className: "stack", ariaLive: "polite" },
      h("p", { className: "who", textContent: p.id === me ? (card.authorId === me ? `${p.name}, ваше побажання повернулося до вас!` : `${p.name}, це вам!`) : `${p.name} отримує:` }), h("p", { className: "wish", textContent: card.text }),
      h("p", { className: "from", textContent: card.signature ? "Від: " + card.signature : "Автор вирішив не зізнаватися" })),
      h("div", { className: "row", style: "margin-top:8px" }, hold, h("span", { className: "hint", textContent: `${i + 1} із ${steps.length}` }), button(i + 1 < steps.length ? "Далі" : "Завершити", () => go(), "main")));
    $("note").classList.remove("pop"); void $("note").offsetWidth; $("note").classList.add("pop");
    await next;
    clearTimeout(timer); clearTimeout(react);
  }
  if (alive) all();
}

function showBoard(room, hands, steps) {
  leave();
  $("title").textContent = room.title;
  scene.setCount(0);
  const board = () => {
    const sorted = [...hands].sort((a, b) => (b.participant.id === me) - (a.participant.id === me));
    panel("Кому що дісталося", ...(steps.length ? [] : [h("p", { textContent: "Шапка виявилася порожньою: ніхто не встиг написати побажання." })]),
      ...sorted.map(({ participant: p, cards }) => h("section", { className: p.id === me ? "me" : "" }, h("h3", {}, portrait(cats.get(p.id)), p.id === me ? `${p.name}, це ваше` : p.name),
        cards.length ? h("div", { className: "slips" }, cards.map((c) => slip(c))) : h("p", { textContent: "Цього разу побажань не вистачило." }))));
  };
  note(h("div", { className: "stack" }, button("Кому що дісталося", board, "main"), ...(steps.length ? [button("Подивитися ще раз", () => play(room, hands, steps))] : [])));
  board();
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
  if (!room) tables.forget(id);
  if (!room) return note(h("div", { className: "stack" }, h("h2", { textContent: "Такого столу немає" }), h("p", { textContent: "Перевірте, чи посилання скопійоване повністю." }), button("На першу сторінку", () => (location.hash = ""), "main")));
  if (store.now() >= room.drawAt) showDraw(room); else showRoom(room);
}
const crash = (e) => {
  console.error(e);
  note(h("div", { className: "stack" }, h("h2", { textContent: "Не вдалося відкрити" }), h("p", { textContent: "Перевірте інтернет і оновіть сторінку." }), button("Оновити", () => location.reload(), "main")));
};
try {
  const { createStore } = await import(firebaseConfig ? "./store-firebase.js" : "./store-demo.js");
  store = await createStore(firebaseConfig);
  me = await store.init();
  let storage = null;
  try { if (!store.demo) storage = localStorage; } catch { /* браузер заборонив сховище */ }
  tables = createTables(storage);
  addEventListener("hashchange", () => route().catch(crash));
  await route();
} catch (e) { crash(e); }
