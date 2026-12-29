// Сторінка статистики (stat.html), лише для власника гри. Доступ перевіряє база, а не ця сторінка.
import { firebaseConfig } from "./config.js";
import { LIMIT, asText, dec, report } from "./report.js";
import { kyivDay } from "./stats.js";

const SDK = "https://www.gstatic.com/firebasejs/13.5.1";
const page = document.getElementById("page");
// Значення з бази показуємо лише як текст
function h(tag, props = {}, ...children) { const el = Object.assign(document.createElement(tag), props); el.append(...children.flat().filter((c) => c != null)); return el; }
const button = (textContent, onclick, className = "") => h("button", { type: "button", textContent, onclick, className });
const row = (name, value) => h("div", { className: "row" }, h("span", { textContent: name }), h("b", { textContent: value }));
const card = (title, ...inside) => h("section", { className: "card" }, h("h2", { textContent: title }), ...inside);
const soft = (textContent) => h("p", { className: "soft", textContent });
const head = (...extra) => h("div", { className: "top" }, h("h1", { textContent: "Статистика" }), ...extra);
const many = (n, one, few, lots) => `${n} ${{ one, few }[new Intl.PluralRules("uk").select(n)] ?? lots}`;
const DAYS = [["Сьогодні", () => kyivDay(Date.now())], ["Вчора", () => kyivDay(Date.now() - 86400000)], ["Увесь час", () => null]];
let list = [], pickDay = 2, over = false, read, session, auth;

function show() {
  const day = DAYS[pickDay][1](), all = day === null, r = report(list, day), before = Date.now() < Date.UTC(2026, 11, 31, 22), waiting = "1 січня";
  const tile = (name, value, small, big) => h("div", { className: big ? "tile big" : "tile" }, h("span", { textContent: name }), h("b", {}, ...[value].flat()), h("small", { textContent: small }));
  const again = button("Оновити", async () => { again.disabled = true; await load(); });
  const top = [head(again), h("div", { className: "days", role: "group", ariaLabel: "За який час" }, DAYS.map(([name], i) => { const b = button(name, () => { pickDay = i; show(); page.querySelectorAll(".days button")[i].focus(); }); b.ariaPressed = String(i === pickDay); return b; }))];
  if (r.empty) return page.replaceChildren(...top, card("Ще немає даних", soft("Цифри з'являться, щойно хтось відкриє гру. Свої пристрої з ?nostat не рахуються.")), links());
  page.replaceChildren(...top,
    over ? h("p", { className: "warn", textContent: `Записів більше за ${LIMIT}: показано лише перші ${LIMIT}, тож цифри занижені.` }) : "",
    h("div", { className: "tiles" },
      tile("Живі столи", [String(r.alive), h("i", { textContent: ` із ${r.tables}` })], "За столом двоє або більше котиків" + (all ? "" : ". За весь час"), true),
      tile("Котики", String(r.cats), all ? `сьогодні ${many(r.newCats, "новий", "нових", "нових")}` : "зібрали цього дня"),
      tile("Побажання", String(r.wishes), r.cats && all ? `${dec(r.wishes / r.cats)} на котика` : "кинули в шапку"),
      tile("Столи від гостей", String(r.grown), all ? "гра росте сама" : "за весь час"),
      tile("Помилки", String(r.failures), r.hurt ? `у ${many(r.hurt, "людини", "людей", "людей")}` : "усе спокійно")),
    card("Де губимо людей", all ? null : soft("Ті, хто цього дня прийшов уперше"),
      ...(r.total ? r.steps.map((s) => { const bar = h("i"); bar.style.width = `${Math.min(100, (s.n / r.total) * 100)}%`; return h("div", {}, row(s.name, String(s.n)), h("div", { className: "bar", ariaHidden: "true" }, bar), s.lost && s.lost === r.worst ? h("p", { className: "lost", textContent: `Найбільша втрата: ${many(s.lost, "людина", "людини", "людей")}` }) : null); }) : [soft("Ще немає даних")]),
      row("Прийшли після 00:00", before && !r.returned ? waiting : String(r.returned))),
    card("Звідки прийшли", r.sources.length ? h("table", {}, h("thead", {}, h("tr", {}, ["Джерело", "Відкрили", "Стіл", "Кинули"].map((t) => h("th", { scope: "col", textContent: t })))), h("tbody", {}, r.sources.map((s) => h("tr", {}, h("th", { scope: "row", textContent: s.name }), ...[s.opened, s.made, s.wished].map((n) => h("td", { textContent: String(n) })))))) : soft("Ще немає даних"),
      ...(r.posts.length ? [h("h3", { textContent: "За дописами" }), ...r.posts.map((p) => row(p.name, many(p.n, "людина", "людини", "людей")))] : [])),
    card("Столи", all ? null : soft("За весь час"), ...(r.seated ? [row("Котиків за столом у середньому", dec(r.perTable)), row("Побажань на стіл", dec(r.wishesPerTable)), row("Один котик сам за столом", String(r.alone)), row("Побажань менше, ніж котиків", String(r.short)), r.short ? h("p", { className: "warn", textContent: "За такими столами комусь нічого не випаде" }) : null] : [soft("Ще немає даних")])),
    card("Натиснули кнопку", row("Запросити друзів", String(r.invite)), row("Поділитися", before && !r.share ? waiting : String(r.share)), row("Пригостити котика", before && !r.treat ? waiting : String(r.treat))),
    card("Чи все працює", row("Гра відкривається за", r.speed === null ? "немає даних" : `${dec(r.speed / 1000)} с`), row("Шапка в перші 5 хвилин", r.late ? `${r.onTime} із ${r.late}` : before ? waiting : "немає даних"),
      h("h3", { textContent: "Помилки" }), ...(r.errors.length ? r.errors.slice(0, 20).map((e) => h("div", { className: "row" }, h("span", {}, e.name, h("small", { textContent: `${e.where}, ${e.place}` })), h("b", { textContent: String(e.n) }))) : [soft("Помилок не було")])),
    copyButton(() => asText(r, DAYS[pickDay][0].toLowerCase())), links());
}
function copyButton(text) {
  const b = button("Скопіювати звіт для Claude", async () => { try { await navigator.clipboard.writeText(text()); b.textContent = "Скопійовано"; } catch { b.replaceWith(h("code", { textContent: text() })); } setTimeout(() => (b.textContent = "Скопіювати звіт для Claude"), 2500); }, "main");
  return b;
}
const links = () => h("a", { href: `https://console.firebase.google.com/project/${firebaseConfig.projectId}/usage`, target: "_blank", rel: "noopener", textContent: "Витрати бази у Firebase" });
const again = (text) => page.replaceChildren(head(), card("Не вдалося", soft(text), button("Спробувати ще раз", () => location.reload(), "main")));

async function load() {
  try { ({ list, over } = await read()); show(); }
  catch (e) { console.error(e); if (e?.code === "permission-denied") denied(); else again("Перевірте інтернет і спробуйте ще раз."); }
}
/** Не власник або база ще не знає власника. Номер потрібен власнику, щоб відкрити собі доступ: це не пароль. */
function denied() {
  const id = session.currentUser.uid;
  page.replaceChildren(head(), card("Немає доступу", soft("Статистику бачить лише власник гри. Якщо це ви, надішліть у чат «Основна» свій номер гравця:"), h("code", { textContent: id }), button("Скопіювати номер", async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(id); b.textContent = "Скопійовано"; } catch { b.textContent = "Виділіть номер і скопіюйте"; } }), button("Інший акаунт", async () => { await auth.signOut(session); enter(); }, "main")));
}
function enter() {
  const b = button("Увійти через Google", async () => {
    b.disabled = true;
    const google = new auth.GoogleAuthProvider(); google.setCustomParameters({ prompt: "select_account" });
    try { await auth.signInWithPopup(session, google); page.replaceChildren(h("p", { role: "status", textContent: "Рахуємо…" })); await load(); }
    catch (e) { console.error(e); b.disabled = false; if (!/popup-closed|cancelled/.test(e?.code)) again("Вхід не вдався. Відкрийте сторінку в Chrome або Safari."); }
  }, "main");
  page.replaceChildren(head(), card("Лише для власника", soft("Увійдіть тим самим акаунтом Google, що й у грі."), b));
}
try {
  const [app, a, fs] = await Promise.all([import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-auth.js`), import(`${SDK}/firebase-firestore.js`)]);
  auth = a;
  const own = app.initializeApp(firebaseConfig, "stat"), db = fs.getFirestore(own); // окремий вхід: гість у грі на цьому телефоні лишається собою
  session = auth.getAuth(own); await session.authStateReady();
  read = async () => { const s = await fs.getDocsFromServer(fs.query(fs.collection(db, "stats"), fs.limit(LIMIT + 1))); return { over: s.size > LIMIT, list: s.docs.slice(0, LIMIT).map((d) => Object.fromEntries(Object.entries(d.data()).map(([k, v]) => [k, typeof v?.toMillis === "function" ? v.toMillis() : v]))) }; };
  if (session.currentUser) await load(); else enter();
} catch (e) { console.error(e); again("Перевірте інтернет і спробуйте ще раз."); }
