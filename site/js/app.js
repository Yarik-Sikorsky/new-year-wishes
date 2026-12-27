import { firebaseConfig } from "./config.js";
import { distribute, revealOrder } from "./distribute.js";

const $ = (id) => document.getElementById(id);
const app = $("app");
const SLIDE_MS = 4500;

// Створює елемент. Текст користувачів іде лише як текст, ніколи як HTML.
function h(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children.flat().filter((c) => c != null));
  return el;
}
const hat = () => $("hat").content.cloneNode(true);
const button = (text, onclick, className = "") => h("button", { type: "button", textContent: text, onclick, className });

let toastTimer;
function toast(text) {
  $("toast").textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").textContent = ""), 4500);
}
function explain(e) {
  console.error(e);
  toast(e?.code === "permission-denied"
    ? "Не вдалося: можливо, розподіл уже відбувся. Оновіть сторінку."
    : "Не вдалося. Перевірте інтернет і спробуйте ще раз.");
}
// На час запиту блокує кнопку, щоб подвійний дотик не створив дві картки.
const submit = (form, action) => (form.onsubmit = async (e) => {
  e.preventDefault();
  const b = form.querySelector("[type=submit]");
  b.disabled = true;
  try { await action(); } catch (err) { explain(err); } finally { b.disabled = false; }
});

const when = (ms) => new Date(ms).toLocaleString("uk-UA", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const plural = (n, one, few, many) =>
  n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many;
const slip = (card, ...extra) =>
  h("article", { className: "paper" }, h("p", { textContent: card.text }), card.signature ? h("small", { textContent: "Від: " + card.signature }) : null, ...extra);

let store, me;
let cleanup = []; // таймери та підписки поточного екрана
const leave = () => { cleanup.forEach((f) => f()); cleanup = []; };

/* ---------- 1. Створення кімнати ---------- */
function showHome() {
  const d = new Date(new Date().getFullYear() + 1, 0, 1);
  const title = h("input", { id: "title", required: true, maxLength: 60, value: `Новий рік ${d.getFullYear()}` });
  const date = h("input", { id: "date", type: "datetime-local", required: true, value: `${d.getFullYear()}-01-01T00:00` });
  const form = h("form", { className: "stackup" },
    h("label", {}, "Назва свята", title),
    h("label", {}, "Коли розподілити побажання", date),
    h("button", { type: "submit", className: "main", textContent: "Створити шапку" }),
    h("p", { className: "hint", textContent: "Дату потім не змінити. Для проби створіть окрему шапку на кілька хвилин уперед." }));
  submit(form, async () => {
    const drawAt = new Date(date.value).getTime();
    if (!title.value.trim()) return toast("Напишіть назву свята.");
    if (!(drawAt > store.now())) return toast("Оберіть час у майбутньому.");
    location.hash = await store.createRoom({ title: title.value.trim(), drawAt });
  });
  app.replaceChildren(h("section", { className: "two" },
    h("div", { className: "stackup" }, h("h1", { textContent: "Шапка побажань" }),
      h("p", { textContent: "Друзі пишуть побажання, коли зручно. У призначений час листочки випадково розлітаються між усіма." }), form),
    h("div", {}, hat())));
}

/* ---------- 2. Кімната до розподілу ---------- */
function showRoom(room) {
  let people = [], cards = [], editing = null, wasIn = null;
  const mine = () => people.find((p) => p.id === me);

  const digits = [["днів"], ["годин"], ["хвилин"], ["секунд"]].map(([l]) => [h("b"), h("span", { textContent: l })]);
  const clock = h("div", { className: "clock", role: "timer" }, digits.map((d) => h("div", {}, ...d)));
  const tick = () => {
    const s = Math.ceil((room.drawAt - store.now()) / 1000);
    if (s <= 0) return showDraw(room);
    [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]
      .forEach((n, i) => (digits[i][0].textContent = String(n).padStart(2, "0")));
  };

  const copy = button("Скопіювати посилання для друзів", async () => {
    try { await navigator.clipboard.writeText(location.href); toast("Посилання скопійовано."); }
    catch { toast("Скопіюйте адресу з рядка браузера."); }
  });

  // Вхід
  const name = h("input", { id: "name", required: true, maxLength: 30, autocomplete: "given-name", placeholder: "Наприклад, Оля К." });
  const joinForm = h("form", { className: "stackup" }, h("h2", { textContent: "Як вас звати?" }), name,
    h("button", { type: "submit", className: "main", textContent: "Приєднатися" }),
    h("p", { className: "hint", textContent: "Надалі заходьте з цього ж браузера: так гра вас упізнає. Не використовуйте режим інкогніто." }));
  submit(joinForm, async () => {
    const n = name.value.trim();
    if (!n) return toast("Напишіть ім'я.");
    if (people.some((p) => p.id !== me && p.name.toLowerCase() === n.toLowerCase()))
      return toast("Таке ім'я вже є. Додайте першу літеру прізвища.");
    await store.join(room.id, n);
  });

  // Картка
  const text = h("textarea", { id: "text", required: true, maxLength: 200, placeholder: "У новому році ти…", ariaLabel: "Текст побажання" });
  const sign = h("input", { id: "sign", type: "checkbox" });
  const save = h("button", { type: "submit", className: "main" });
  const cancel = button("Скасувати", () => edit(null));
  const cardForm = h("form", { className: "paper stackup" }, text, h("label", { className: "check" }, sign, "Підписати моїм ім'ям"), h("div", { className: "row" }, save, cancel));
  function edit(card) {
    editing = card;
    text.value = card?.text ?? "";
    sign.checked = Boolean(card?.signature);
    save.textContent = card ? "Зберегти зміни" : "Кинути в шапку";
    cancel.hidden = !card;
    if (card) text.focus();
  }
  submit(cardForm, async () => {
    if (!text.value.trim()) return toast("Листочок порожній.");
    const was = editing;
    await store.saveCard(room.id, { id: was?.id, text: text.value.trim(), signature: sign.checked ? mine().name : null });
    edit(null);
    toast(was ? "Зміни збережено." : "Листочок у шапці!");
  });

  const cardsTitle = h("h2"), list = h("div", { className: "slips" });
  const write = h("section", { className: "stackup" }, h("h2", { textContent: "Нове побажання" }),
    h("p", { className: "hint", textContent: "Пишіть так, щоб пасувало будь-кому: кому дістанеться, вирішить випадок." }), cardForm, cardsTitle, list);
  const peopleTitle = h("h2"), names = h("ul", { className: "names" });
  const left = h("div", {}, h("p", { className: "wait", textContent: "Завантажуємо…" }));

  function drawPeople() {
    peopleTitle.textContent = `Хто грає: ${people.length}`;
    names.replaceChildren(...people.map((p) => h("li", {}, p.id === me ? `${p.name} (ви)` : p.name,
      room.ownerId === me && p.id !== me ? removeButton(p) : null)));
    const isIn = Boolean(mine());
    if (isIn !== wasIn) left.replaceChildren((wasIn = isIn) ? write : joinForm);
  }
  function removeButton(p) {
    const b = button("×", () => {
      if (!b.armed) { // другий дотик підтверджує
        b.armed = true;
        toast(`Натисніть × ще раз, щоб прибрати: ${p.name}`);
        return setTimeout(() => (b.armed = false), 4000);
      }
      store.removeParticipant(room.id, p.id).catch(explain);
    });
    b.ariaLabel = `Прибрати: ${p.name}`;
    return b;
  }
  function drawCards() {
    const n = cards.length;
    cardsTitle.textContent = n ? `Ви написали ${n} ${plural(n, "побажання", "побажання", "побажань")}` : "Тут з'являться ваші листочки";
    list.replaceChildren(...cards.map((c) => slip(c, h("div", { className: "row" },
      button("Змінити", () => edit(c)),
      button("Видалити", async () => {
        try { await store.deleteCard(room.id, c.id); if (editing?.id === c.id) edit(null); toast("Листочок видалено."); } catch (e) { explain(e); }
      })))));
  }

  edit(null);
  app.replaceChildren(
    h("section", { className: "two" },
      h("div", { className: "stackup" }, h("h1", { textContent: room.title }),
        h("p", { textContent: `Розподіл: ${when(room.drawAt)} за вашим часом` }), clock, h("div", { className: "row" }, copy)),
      h("div", {}, hat())),
    h("section", { className: "two top" }, left, h("div", { className: "stackup" }, peopleTitle, names,
      h("p", { className: "hint", textContent: "До розподілу сайт не показує чужі листочки нікому, навіть організатору. Власний листочок вам не дістанеться." }))));
  // Після розподілу підписки вже не потрібні, тож помилки в той момент ігноруємо.
  const fail = (e) => { if (store.now() < room.drawAt) explain(e); };
  cleanup.push(store.watchParticipants(room.id, (v) => { people = v; drawPeople(); }, fail));
  cleanup.push(store.watchMyCards(room.id, (v) => { cards = v; drawCards(); }, fail));
  const timer = setInterval(tick, 500);
  cleanup.push(() => clearInterval(timer));
  tick();
}

/* ---------- 3. Розподіл і показ ---------- */
async function showDraw(room) {
  leave();
  toast("");
  $("forward").hidden = true;
  let alive = true;
  cleanup.push(() => (alive = false));
  app.replaceChildren(h("section", { className: "stage" }, h("div", {}, hat()), h("h1", { textContent: "Перемішуємо листочки…" })));
  let data;
  while (alive && !data) {
    // Годинник телефона може поспішати: тоді сервер відмовляє, і ми пробуємо знову.
    try { data = await store.getDraw(room.id); }
    catch (e) { console.warn(e); await new Promise((r) => setTimeout(r, 2500)); }
  }
  if (!alive) return;
  const hands = distribute(data.participants, data.cards, room.id);
  const steps = revealOrder(hands);
  if (steps.length) play(room, hands, steps);
  else showBoard(room, hands, steps);
}

function play(room, hands, steps) {
  leave();
  let i = 0, timer, paused = false;
  const who = h("h1"), count = h("p", { className: "hint" }), place = h("div", { style: "width:100%;display:grid;justify-items:center", ariaLive: "polite" });
  const fill = h("i");
  const schedule = () => { clearTimeout(timer); if (!paused) timer = setTimeout(next, SLIDE_MS); };
  const next = () => { if (++i >= steps.length) showBoard(room, hands, steps); else show(); };
  const pause = button("Пауза", () => { paused = !paused; pause.textContent = paused ? "Продовжити" : "Пауза"; schedule(); });
  function show() {
    const { participant, card } = steps[i];
    who.textContent = participant.id === me ? `${participant.name}, це вам!` : `Тягне ${participant.name}`;
    place.replaceChildren(slip(card));
    count.textContent = `Листочок ${i + 1} із ${steps.length}`;
    fill.style.width = `${((i + 1) / steps.length) * 100}%`;
    schedule();
  }
  cleanup.push(() => clearTimeout(timer));
  app.replaceChildren(h("section", { className: "stage" }, who, h("div", {}, hat()), place, h("div", { className: "bar" }, fill), count,
    h("div", { className: "row", style: "justify-content:center" }, button("Далі", next, "main"), pause,
      button("Пропустити, показати все", () => showBoard(room, hands, steps)))));
  show();
}

function showBoard(room, hands, steps) {
  leave();
  const sorted = [...hands].sort((a, b) => (b.participant.id === me) - (a.participant.id === me));
  app.replaceChildren(
    h("section", { className: "stackup", style: "margin-bottom:32px" }, h("h1", { textContent: "Кому що дісталося" }), h("p", { textContent: room.title }),
      steps.length ? h("div", { className: "row" }, button("Подивитися показ ще раз", () => play(room, hands, steps))) : h("p", { textContent: "Шапка виявилася порожньою: ніхто не встиг написати побажання." })),
    ...sorted.map(({ participant: p, cards }) => h("section", { className: "person" + (p.id === me ? " me" : "") },
      h("h2", { textContent: p.id === me ? `${p.name}, ваше` : p.name }),
      cards.length ? h("div", { className: "slips" }, cards.map((c) => slip(c))) : h("p", { textContent: "Листочків цього разу не вистачило." }))));
  scrollTo(0, 0);
}

/* ---------- Запуск ---------- */
let visit = 0;
async function route() {
  const mineVisit = ++visit;
  leave();
  const id = location.hash.slice(1);
  $("demo").hidden = !store.demo;
  $("forward").hidden = true;
  if (!id) return showHome();
  const room = /^[\w-]+$/.test(id) ? await store.getRoom(id) : null;
  if (mineVisit !== visit) return; // уже відкрили інший екран
  if (!room) {
    return app.replaceChildren(h("section", { className: "stage" }, h("h1", { textContent: "Такої шапки немає" }),
      h("p", { textContent: "Перевірте, чи посилання скопійоване повністю." }), button("Створити нову", () => (location.hash = ""), "main")));
  }
  if (store.demo) {
    $("forward").hidden = false;
    $("forward").onclick = () => store.fastForward(room.drawAt);
  }
  if (store.now() >= room.drawAt) showDraw(room); else showRoom(room);
}
const crash = (e) => {
  console.error(e);
  app.replaceChildren(h("section", { className: "stage" }, h("h1", { textContent: "Не вдалося відкрити" }),
    h("p", { textContent: "Перевірте інтернет і оновіть сторінку." }), button("Оновити", () => location.reload(), "main")));
};
try {
  const { createStore } = await import(firebaseConfig ? "./store-firebase.js" : "./store-demo.js");
  store = await createStore(firebaseConfig);
  me = await store.init();
  addEventListener("hashchange", () => route().catch(crash));
  await route();
} catch (e) { crash(e); }
