// Хід гри: створити стіл, сісти, написати, опівночі тягнути по черзі.
import { firebaseConfig } from "./config.js";
import { distribute, revealOrder } from "./distribute.js";
import { createScene } from "./scene.js";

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
const nav = (left = [], right = []) => { $("left").replaceChildren(...left); $("right").replaceChildren(...right); };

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
addEventListener("keydown", (e) => { if (e.key === "Escape") closePanel(); });
// Клавіатура телефона не має закривати листочок.
visualViewport?.addEventListener("resize", () => document.documentElement.style.setProperty("--kb", `${Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop)}px`));

const when = (ms) => new Date(ms).toLocaleString("uk-UA", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const slip = (card, ...extra) => h("article", { className: "slip" }, h("p", { textContent: card.text }), card.signature ? h("small", { textContent: "Підпис: " + card.signature }) : null, ...extra);

const scene = createScene($("scene"));
let store, me;
let cleanup = []; // таймери та підписки поточного екрана
const leave = () => { cleanup.forEach((f) => f()); cleanup = []; $("panel").hidden = true; $("clock").textContent = ""; note(); nav(); welcome(false); scene.calmDown(); scene.night(false); };

/* ---------- 1. Перша сторінка ---------- */
function welcome(yes) { scene.welcome(yes); document.body.classList.toggle("welcome", yes); }
/** Вітання з поясненням гри. Його бачить і організатор, і друг, який відкрив посилання. */
const intro = (title, lead) => [
  h("h1", { textContent: title }), h("p", { className: "lead", textContent: lead }),
  h("ol", {}, h("li", {}, "Кожен пише побажання й кидає в шапку"), h("li", {}, "Шапка перемішує всі листочки"), h("li", {}, "Читаємо по черзі, кому що дісталося")),
];
function showHome() {
  welcome(true);
  note(h("div", { className: "stack" }, ...intro("Шапка побажань", "Новорічна гра для друзів у різних містах. Хто витягне «Купиш машину», а хто «Полисієш\u00a0:)»?"), button("Почати гру", startGame, "main")));
}
/** Стіл накривається одразу, без форми: найближчий Новий рік о 00:00 за часом організатора.
 *  Для репетиції час задають в адресі: ?at=2026-12-29T20:00 */
async function startGame(e) {
  const b = e.currentTarget, year = new Date().getFullYear() + 1;
  b.disabled = true; // подвійний дотик не має створити два столи
  const at = new URLSearchParams(location.search).get("at"), rehearsal = at ? new Date(at).getTime() : NaN;
  try {
    if (at && !(rehearsal > store.now())) return toast("Час репетиції в адресі вже минув або записаний з помилкою.");
    location.hash = await store.createRoom(at ? { title: "Репетиція", drawAt: rehearsal } : { title: `Новий рік ${year}`, drawAt: new Date(year, 0, 1).getTime() });
  } catch (err) { explain(err); } finally { b.disabled = false; }
}

/* ---------- 2. За столом до розподілу ---------- */
function showRoom(room) {
  let people = [], cards = [], editing = null, wasIn = null;
  const mine = () => people.find((p) => p.id === me);
  $("title").textContent = room.title;

  const tick = () => {
    const s = Math.ceil((room.drawAt - store.now()) / 1000);
    if (s <= 0) return showDraw(room);
    const p = (n) => String(n).padStart(2, "0"), d = Math.floor(s / 86400);
    $("clock").textContent = `${d ? d + " дн " : ""}${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
  };

  // Сісти за стіл
  const name = h("input", { id: "name", required: true, maxLength: 30, autocomplete: "given-name", placeholder: "Наприклад, Оля К." });
  const joinForm = h("form", {}, ...(room.ownerId === me
    ? [h("h1", { textContent: room.title }), h("p", { className: "lead", textContent: `Стіл накрито! Листочки тягнемо ${when(room.drawAt)}. Сідайте, а далі покличемо друзів.` })]
    : intro(room.title, `Вас чекають за столом! Листочки тягнемо ${when(room.drawAt)}.`)), h("label", {}, "Як вас звати?", name),
    h("div", { className: "row" }, h("span", { className: "hint", textContent: "Заходьте завжди з цього браузера", style: "flex:1" }), h("button", { type: "submit", className: "main", textContent: "Сісти за стіл" })));
  submit(joinForm, async () => {
    const n = name.value.trim();
    if (!n) return toast("Напишіть ім'я.");
    if (people.some((p) => p.id !== me && p.name.toLowerCase() === n.toLowerCase())) return toast("Таке ім'я вже є. Додайте першу літеру прізвища.");
    await store.join(room.id, n);
  });

  // Листочок
  const text = h("textarea", { id: "text", required: true, maxLength: 200, placeholder: "У новому році ти…", ariaLabel: "Текст побажання" });
  const sign = h("input", { id: "sign", type: "checkbox" });
  const save = h("button", { type: "submit", className: "main" });
  const cancel = button("Скасувати", () => edit(null));
  const cardForm = h("form", {}, text, h("div", { className: "row" }, h("label", { className: "check" }, sign, "Підписати"), cancel, save));
  function edit(card) {
    editing = card;
    text.value = card?.text ?? ""; sign.checked = Boolean(card?.signature);
    save.textContent = card ? "Зберегти" : "Кинути в шапку";
    cancel.hidden = !card;
  }
  submit(cardForm, async () => {
    if (!text.value.trim()) return toast("Листочок порожній.");
    const was = editing;
    await store.saveCard(room.id, { id: was?.id, text: text.value.trim(), signature: sign.checked ? mine().name : null });
    edit(null);
    text.blur();
    if (was) return toast("Зміни збережено.");
    await scene.throwIn();
    toast("Листочок у шапці!");
  });

  let open = null; // який список відкрито, щоб оновлювати його наживо
  function showMine() {
    open = showMine;
    panel("Мої листочки", cards.length ? h("div", { className: "slips" }, cards.map((c) => slip(c, h("div", { className: "row" },
      button("Змінити", () => { edit(c); closePanel(); text.focus(); }),
      button("Видалити", async () => { try { await store.deleteCard(room.id, c.id); if (editing?.id === c.id) edit(null); toast("Листочок видалено."); } catch (e) { explain(e); } })))))
      : h("p", { textContent: "Ви ще нічого не написали." }));
  }
  function showPeople() {
    open = showPeople;
    panel(`За столом: ${people.length}`,
      h("div", { className: "stack" }, h("p", { textContent: `Листочки тягнемо ${when(room.drawAt)} за вашим часом. До того сайт не показує чужих листочків нікому, навіть організатору. Власний листочок вам не дістанеться.` }), invite()),
      h("ul", { className: "people" }, people.map((p) => h("li", {}, p.id === me ? `${p.name} (ви)` : p.name, room.ownerId === me && p.id !== me ? removeButton(p) : null))));
  }
  const invite = () => button("Скопіювати посилання для друзів", async () => {
    try { await navigator.clipboard.writeText(location.origin + location.pathname + location.hash); toast("Посилання скопійовано."); } catch { toast("Скопіюйте адресу з рядка браузера."); }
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
    scene.setPeople(people.filter((p) => p.id !== me));
    // Чужих листочків не видно, тому в шапці показуємо по одному за кожного друга і свої.
    scene.setCount(people.filter((p) => p.id !== me).length + cards.length);
    if (isIn !== wasIn) { welcome(!isIn); note((wasIn = isIn) ? cardForm : joinForm); }
    nav(isIn ? [button(`Мої: ${cards.length}`, showMine)] : [],
      !isIn ? [] : [button(`За столом: ${people.length}`, showPeople), store.demo ? button("Демо: до 00:00", () => store.fastForward(room.drawAt)) : null].filter(Boolean));
    if (!$("panel").hidden) open?.();
  }
  edit(null);
  // Після розподілу підписки вже не потрібні, тож помилки в той момент ігноруємо.
  const fail = (e) => { if (store.now() < room.drawAt) explain(e); };
  cleanup.push(store.watchParticipants(room.id, (v) => { people = v; update(); }, fail));
  cleanup.push(store.watchMyCards(room.id, (v) => { cards = v; if (wasIn !== null) update(); }, fail));
  const timer = setInterval(tick, 500);
  cleanup.push(() => clearInterval(timer));
  tick();
}

/* ---------- 3. Розподіл і показ ---------- */
async function showDraw(room) {
  leave();
  $("title").textContent = room.title;
  let alive = true;
  cleanup.push(() => { alive = false; $("big").className = ""; });
  scene.night(true);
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
  scene.setPeople(data.participants.filter((p) => p.id !== me));
  if (steps.length) play(room, hands, steps); else showBoard(room, hands, steps);
}

async function play(room, hands, steps) {
  leave();
  $("title").textContent = room.title;
  let alive = true, go = () => {}, timer = null;
  cleanup.push(() => { alive = false; clearTimeout(timer); go(); });
  const all = () => showBoard(room, hands, steps);
  scene.setCount(steps.length);
  nav([], [button("Показати все", all)]);
  await scene.rattle();
  for (let i = 0; i < steps.length && alive; i++) {
    const { participant: p, card } = steps[i];
    note();
    scene.setCount(steps.length - i - 1);
    await scene.deal(p.id);
    if (!alive) return;
    const next = new Promise((r) => (go = r));
    timer = setTimeout(go, SLIDE_MS);
    const react = setTimeout(() => alive && scene.react(p.id, card.id), 1600);
    const hold = button("Пауза", () => {
      if (timer) { clearTimeout(timer); timer = null; hold.textContent = "Продовжити"; } else { timer = setTimeout(go, 1200); hold.textContent = "Пауза"; }
    });
    note(h("div", { className: "stack", ariaLive: "polite" },
      h("p", { className: "who", textContent: p.id === me ? `${p.name}, це вам!` : `${p.name} витягує:` }), h("p", { className: "wish", textContent: card.text }),
      h("p", { className: "from", textContent: card.signature ? "Підпис: " + card.signature : "Без підпису" })),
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
      ...sorted.map(({ participant: p, cards }) => h("section", { className: p.id === me ? "me" : "" }, h("h3", { textContent: p.id === me ? `${p.name}, це ваше` : p.name }),
        cards.length ? h("div", { className: "slips" }, cards.map((c) => slip(c))) : h("p", { textContent: "Листочків цього разу не вистачило." }))));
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
  if (!room) return note(h("div", { className: "stack" }, h("h2", { textContent: "Такого столу немає" }), h("p", { textContent: "Перевірте, чи посилання скопійоване повністю." }), button("Накрити новий", () => (location.hash = ""), "main")));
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
  addEventListener("hashchange", () => route().catch(crash));
  await route();
} catch (e) { crash(e); }
