// Сторінка статистики (stat.html), лише для власника гри. Доступ перевіряє база, а не ця сторінка. ?demo: вигадані цифри без входу.
import { chart, chartTable } from "./chart.js";
import { firebaseConfig } from "./config.js";
import { byHour, pace, series } from "./dynamika.js";
import { cleanMoney, dropAd, finance, forecast, readAmount, saveAd, spentOn, verdict } from "./finansy.js";
import { LIMIT, SOURCES, asText, dec, markOf, realPeople, report, tableIds, withoutTrials } from "./report.js";
import { KNOWN, kyivDay } from "./stats.js";

const SDK = "https://www.gstatic.com/firebasejs/13.5.1", CHECK = 1000; // скільки столів щонайбільше перевіряємо, чи їх не стерто
const page = document.getElementById("page"), demo = new URLSearchParams(location.search).has("demo");
// Значення з бази показуємо лише як текст
function h(tag, props = {}, ...children) { const el = Object.assign(document.createElement(tag), props); el.append(...children.flat().filter((c) => c != null)); return el; }
const button = (textContent, onclick, className = "") => h("button", { type: "button", textContent, onclick, className });
const row = (name, value, small) => h("div", { className: "row" }, h("span", {}, name, small ? h("small", { textContent: small }) : null), h("b", { textContent: value }));
const card = (title, ...inside) => h("section", { className: "card" }, h("h2", { textContent: title }), ...inside);
const wide = (el) => { el.classList.add("wide"); return el; };
const soft = (textContent) => h("p", { className: "soft", textContent }), warn = (textContent) => h("p", { className: "warn", textContent });
const head = (...extra) => h("div", { className: "top" }, h("h1", { textContent: "Статистика" }), ...extra);
const many = (n, one, few, lots) => `${n} ${{ one, few }[new Intl.PluralRules("uk").select(n)] ?? lots}`, people = (n) => many(n, "людина", "людини", "людей");
const usd = (n) => (n === null ? "—" : `${n < 0 ? "−" : ""}$${Math.abs(n).toFixed(2).replace(".", ",")}`), part = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : "—");
const table = (heads, rows) => h("div", { className: "scroll" }, h("table", {}, h("thead", {}, h("tr", {}, heads.map((t) => h("th", { scope: "col", textContent: t })))), h("tbody", {}, rows.map(([name, ...cells]) => h("tr", {}, h("th", { scope: "row", textContent: name }), cells.map((t) => h("td", { textContent: String(t) })))))));
/** Ряд кнопок, з яких обрано одну. */
const choice = (label, options, now, onpick) => h("div", { className: "days", role: "group", ariaLabel: label }, options.map(([key, name]) => { const b = button(name, () => { onpick(key); show(); [...page.querySelectorAll(".days button")].find((x) => x.textContent === name)?.focus(); }); b.ariaPressed = String(key === now); return b; }));
const select = (id, label, options, now, onpick) => { const s = h("select", { id, onchange: () => { onpick(s.value); show(); document.getElementById(id)?.focus(); } }, options.map(([value, textContent]) => h("option", { value, textContent, selected: value === now }))); return h("label", { className: "pick" }, h("span", { textContent: label }), s); };

const TABS = [["stan", "Стан"], ["dynamika", "Динаміка"], ["detali", "Деталі"], ["finansy", "Фінанси"]];
const METRICS = [["opened", "Відкрили"], ["cats", "Котики"], ["tables", "Столи"], ["wishes", "Побажання"]], RANGES = [["today", "Сьогодні"], ["three", "3 дні"], ["all", "Увесь час"]];
const DAYS = [["today", "Сьогодні", () => kyivDay(Date.now())], ["yesterday", "Вчора", () => kyivDay(Date.now() - 86400000)], ["all", "Увесь час", () => null]];
let list = [], over = false, trials = 0, unchecked = false, at = 0, money = cleanMoney({}), where = "none", metric = "cats", range = "three", source = "", span = "all", editing = null, extra = "", note = "";
let read, readMoney, writeMoney, session, auth;
const tab = () => (TABS.some(([k]) => k === location.hash.slice(1)) ? location.hash.slice(1) : "stan");

function show() {
  const again = button("Оновити", async () => { again.disabled = true; await load(); }), now = tab();
  page.replaceChildren(head(again),
    h("p", { className: "when", textContent: `${demo ? "Приклад, усі цифри вигадані. " : ""}Станом на ${new Date(at).toLocaleTimeString("uk-UA", { timeZone: "Europe/Kiev", hour: "2-digit", minute: "2-digit" })}` }),
    h("nav", { className: "tabs", ariaLabel: "Розділи" }, TABS.map(([key, name]) => { const a = h("a", { href: "#" + key, textContent: name }); if (key === now) a.setAttribute("aria-current", "page"); return a; })),
    ...(over ? [warn(`Записів більше за ${LIMIT}: показано лише перші ${LIMIT}, тож цифри занижені.`)] : []),
    h("div", { className: "body" }, ...(list.length || now === "finansy" ? VIEWS[now]() : [card("Ще немає даних", soft("Цифри з'являться, щойно хтось відкриє гру. Свої пристрої з ?nostat не рахуються."))])),
    h("a", { href: `https://console.firebase.google.com/project/${firebaseConfig?.projectId}/usage`, target: "_blank", rel: "noopener", textContent: "Витрати бази у Firebase" }));
}

const VIEWS = {
  /* ---------- Стан: усе одним поглядом ---------- */
  stan() {
    const r = report(list), all = realPeople(list), f = finance(all, money), t = kyivDay(Date.now()), day = report(list, t), p = Object.fromEntries(METRICS.map(([k]) => [k, pace(all, k)]));
    const big = (n, name, small) => h("div", {}, h("b", { textContent: String(n) }), h("span", { textContent: name }), h("small", { textContent: small }));
    const tile = (name, value, small) => h("div", { className: "tile" }, h("span", { textContent: name }), h("b", { textContent: value }), h("small", { textContent: small }));
    const than = (k) => (p[k].then === null ? `учора за день ${p[k].yesterday}` : `учора на цю годину ${p[k].then}`);
    const worst = r.steps.find((s) => s.lost && s.lost === r.worst), best = [...r.sources].sort((a, b) => b.cats - a.cats)[0], tips = [];
    if (worst) tips.push(`Найбільше людей іде перед кроком «${worst.name.toLowerCase()}»: ${worst.lost} із ${worst.lost + worst.n}.`);
    if (best?.cats) tips.push(`Найбільше котиків дає джерело «${best.name}»: ${best.cats}.`);
    if (r.alone) tips.push(`${many(r.alone, "стіл", "столи", "столів")} з одним котиком: там ще не покликали друзів.`);
    if (r.short) tips.push(`Живих столів, де побажань менше, ніж котиків: ${r.short}. Комусь нічого не випаде.`);
    if (day.failures) tips.push(`Сьогодні помилок: ${day.failures}. Подробиці в «Деталях».`);
    const line = series(all, "cats", "three");
    return [
      wide(h("section", { className: "total", ariaLabel: "Усього" }, big(r.tables, "Столів", `живих ${r.alive}`), big(r.cats, "Котиків", `сьогодні +${p.cats.today}`), big(r.wishes, "Побажань", `сьогодні +${p.wishes.today}`))),
      wide(h("div", { className: "tiles" },
        tile("Відкрили гру", String(r.total), `сьогодні +${p.opened.today}`), tile("Столи від гостей", String(r.grown), "гра росте сама"),
        tile("Увійшли через Google", String(r.google), "рахуємо від 30.12"), tile("Повернулися", String(r.again), "відкривали в інший день"),
        tile("Витрати", usd(f.costs), f.total.spent ? `на рекламу ${usd(f.total.spent)}` : "впишіть у «Фінансах»"), tile("Ціна котика", usd(f.total.perCat), f.total.perCat === null ? "ще немає даних" : "з реклами"),
        tile("Відкривається за", r.speed === null ? "—" : `${dec(r.speed / 1000)} с`, "у половини швидше"), tile("Помилки сьогодні", String(day.failures), day.failures ? `у ${many(day.hurt, "людини", "людей", "людей")}` : "усе спокійно"))),
      card("Сьогодні", ...METRICS.map(([k, name]) => row(name, String(p[k].today), than(k)))),
      card("Котики за три дні", chart({ h, title: "Усього котиків", list: line.slots, key: "total", line: true, length: line.length }), h("a", { href: "#dynamika", textContent: "Уся динаміка" })),
      ...(tips.length ? [card("На що звернути увагу", h("ul", {}, tips.map((textContent) => h("li", { textContent }))))] : []),
      card("Для звіту", soft("Усі цифри текстом, щоб надіслати в чат."), copyButton(() => fullText())),
      ...(trials || unchecked ? [soft(unchecked ? "Не вдалося перевірити, які столи стерто: серед цифр можуть бути пробні." : `Без пробних столів, стертих із бази: ${trials}.`)] : []),
    ];
  },
  /* ---------- Динаміка ---------- */
  dynamika() {
    const all = realPeople(list), name = METRICS.find(([k]) => k === metric)[1], s = series(all, metric, range, source || null), hours = byHour(source ? all.filter((p) => markOf(p).replace(/-.*/, "") === source) : all), n = hours.reduce((a, x) => a + x.n, 0);
    const unit = s.daily ? "за днями" : range === "today" ? "за годинами" : "по три години", shown = metric === "tables" ? "Час столу приблизний: коли за нього сіли вперше." : metric === "wishes" && range !== "all" ? "У побажань відомий лише день, тому тут три дні за днями." : "";
    return [
      wide(h("div", { className: "filters" }, choice("Що показати", METRICS, metric, (k) => (metric = k)), choice("За який час", RANGES, range, (k) => (range = k)),
        select("source", "Джерело", [["", "Усі"], ...SOURCES], source, (v) => (source = v)))),
      card(`${name}: нові`, chart({ h, title: `Нові ${unit}`, list: s.slots, length: s.length }), shown ? soft(shown) : null, chartTable(h, s.slots, ["Коли", "Нові", "Усього"], ["n", "total"])),
      card(`${name}: усього`, chart({ h, title: "Скільки набралося", list: s.slots, key: "total", line: true, length: s.length })),
      card("О котрій приходять", chart({ h, title: "Перше відкриття гри, за Києвом", list: hours }), n < 50 ? soft(`Людей поки ${n}: замало, щоб обирати за цим час дописів.`) : soft("Дописи й сторіз краще ставити перед найвищими стовпчиками."), chartTable(h, hours, ["Година", "Відкрили"], ["n"])),
    ];
  },
  /* ---------- Деталі ---------- */
  detali() {
    const [, title, find] = DAYS.find(([k]) => k === span), day = find(), all = day === null, r = report(list, day), before = Date.now() < Date.UTC(2026, 11, 31, 22), waiting = "1 січня", none = () => soft("Ще немає даних");
    const path = (l) => l.map((s) => [s.name, s.opened, s.cats, s.made, s.wished]), heads = (first) => [first, "Відкрили", "Котик", "Стіл", "Кинули"];
    return [
      wide(choice("За який час", DAYS, span, (k) => (span = k))),
      card("Де губимо людей", all ? null : soft("Ті, хто цього дня прийшов уперше"),
        ...(r.total ? r.steps.map((s) => { const bar = h("i"); bar.style.width = `${Math.min(100, (s.n / r.total) * 100)}%`; return h("div", {}, row(s.name, `${s.n} · ${part(s.n, r.total)}`), h("div", { className: "bar", ariaHidden: "true" }, bar), s.lost && s.lost === r.worst ? h("p", { className: "lost", textContent: `Найбільша втрата: ${people(s.lost)}` }) : null); }) : [none()]),
        row("Прийшли після 00:00", before && !r.returned ? waiting : String(r.returned))),
      card("Звідки прийшли", r.sources.length ? table(heads("Джерело"), path(r.sources)) : none()),
      card("Які дописи працюють", r.posts.length ? table(heads("Позначка"), path(r.posts)) : none(), r.posts.length ? soft("Що під якою позначкою, записано в документі «Аналітика».") : null),
      card("Столи", all ? null : soft("За весь час"), ...(r.seated ? [...r.sizes.map((s) => row(s.name, String(s.n))), row("Котиків за столом у середньому", dec(r.perTable)), row("Побажань на стіл", dec(r.wishesPerTable)), row("Побажань менше, ніж котиків", String(r.short)), r.short ? warn("За такими столами комусь нічого не випаде") : null] : [none()])),
      card("Чи росте гра сама", soft("За весь час"), row("Котиків за запрошенням друга", String(r.invited)), row("Нових столів від гостей", String(r.grown)), row("Нових столів на один стіл", r.tables ? dec(r.grown / r.tables) : "—", "понад 1,0: гра росте без реклами"), row("Повернулися в інший день", `${r.again} · ${part(r.again, r.everyone)}`)),
      card("Натиснули кнопку", row("Увійти через Google", String(r.google), "ті, хто ввійшов; рахуємо від 30.12"), row("Запросити друзів", String(r.invite)), row("Поділитися", before && !r.share ? waiting : String(r.share)), row("Пригостити котика", before && !r.treat ? waiting : String(r.treat))),
      card("Телефони й браузери", r.phones.length ? table(["Пристрій", "Відкрили", "Котик", "Час"], r.phones.map((p) => [p.name, p.opened, p.cats, p.speed === null ? "—" : `${dec(p.speed / 1000)} с`])) : none()),
      card("Чи все працює", row("Гра відкривається за", r.speed === null ? "немає даних" : `${dec(r.speed / 1000)} с`), row("Шапка в перші 5 хвилин", r.late ? `${r.onTime} із ${r.late}` : before ? waiting : "немає даних"),
        h("h3", { textContent: "Помилки" }), ...(r.errors.length ? r.errors.slice(0, 20).map((e) => row(e.name, String(e.n), `${e.where}, ${e.place}${e.last ? `, востаннє ${e.last.slice(8)}.${e.last.slice(5, 7)}` : ""}`)) : [soft("Помилок не було")])),
      card("Для звіту", copyButton(() => asText(r, title.toLowerCase()))),
    ];
  },
  /* ---------- Фінанси ---------- */
  finansy() {
    const f = finance(realPeople(list), money), t = f.total, sum = readAmount(extra), guess = sum ? forecast(f, sum) : null, round = (n) => (n < 10 ? dec(n) : String(Math.round(n)));
    const tile = (name, value, small) => h("div", { className: "tile" }, h("span", { textContent: name }), h("b", { textContent: value }), h("small", { textContent: small }));
    return [
      wide(h("section", { className: "total money", ariaLabel: "Гроші" }, ...[[usd(t.spent), "На рекламу", "усього"], [usd(t.perCat), "Котик", t.cats ? `з реклами їх ${t.cats}` : "з реклами ще немає"], [usd(t.perAlive), "Живий стіл", t.alive ? `з реклами їх ${t.alive}` : "з реклами ще немає"]].map(([n, name, small]) => h("div", {}, h("b", { textContent: n }), h("span", { textContent: name }), h("small", { textContent: small }))))),
      ...(note ? [wide(h("p", { className: "warn", role: "status", textContent: note }))] : []),
      wide(card("Висновок", h("ul", {}, verdict(f).map((textContent) => h("li", { textContent }))))),
      adForm(f),
      ...f.ads.map((a) => card(a.mark, row("Витрачено", usd(a.spent), `станом на ${Object.keys(a.days).sort().at(-1).split("-").reverse().slice(0, 2).join(".")}`),
        a.shows === null ? null : row("Покази", String(a.shows), `тисяча показів: ${usd(a.perThousand)}`), a.clicks === null ? null : row("Кліки", String(a.clicks), `клік: ${usd(a.perClick)}${a.ctr === null ? "" : `, клікнули ${(a.ctr * 100).toFixed(1).replace(".", ",")}%`}`),
        row("Відкрили гру", String(a.opened), `одне відкриття: ${usd(a.perOpen)}${a.arrived === null ? "" : `, дійшли ${Math.min(100, Math.round(a.arrived * 100))}% кліків`}`), row("Зібрали котика", String(a.cats), `котик: ${usd(a.perCat)}`), row("Кинули побажання", String(a.wished), `гравець, що кинув: ${usd(a.perWish)}`),
        row("Привели друзів", String(a.friends), `котик разом із друзями: ${usd(a.perCatAll)}`), row("Столи", String(a.tables), `стіл: ${usd(a.perTable)}`), row("Живі столи", String(a.alive), `живий стіл: ${usd(a.perAlive)}`),
        Object.keys(a.days).length > 1 ? h("details", {}, h("summary", { textContent: "Як росла сума" }), table(["День", "Усього"], Object.entries(a.days).map(([d, n]) => [`${d.slice(8)}.${d.slice(5, 7)}`, usd(n)]))) : null,
        button("Змінити", () => { editing = a.mark; note = ""; show(); document.getElementById("spent").focus(); }))),
      card("Якщо додати грошей", h("label", { className: "pick" }, h("span", { textContent: "Скільки ще, $" }), h("input", { id: "extra", inputMode: "decimal", autocomplete: "off", value: extra, placeholder: "5", onchange: (e) => { extra = e.target.value; show(); } })),
        ...(sum === undefined ? [warn("Потрібне число, наприклад 5 або 7,50.")] : !guess ? [soft(f.total.spent ? "Впишіть суму." : "Спершу впишіть витрати на рекламу.")] : [row("Відкриють гру", `≈ ${round(guess.opened)}`), row("Котики", `≈ ${round(guess.cats)}`), row("Живі столи", `≈ ${round(guess.alive)}`), soft(`Груба оцінка: якщо все піде, як досі.${t.opened < 30 ? " Людей поки мало, тож вона може сильно помилятися." : ""}`)])),
      otherForm(f),
    ];
  },
};
const input = (id, label, value, placeholder = "") => { const el = h("input", { id, inputMode: "decimal", autocomplete: "off", placeholder, value: value === null || value === undefined ? "" : String(value).replace(".", ",") }); return [el, h("label", { className: "pick" }, h("span", { textContent: label }), el)]; };
/** Форма: числа перевіряємо тут, порожнє поле означає «не знаю». */
function form(title, hint, fields, submit, ...after) {
  const bad = h("p", { className: "lost", hidden: true, role: "alert" }), save = h("button", { type: "submit", className: "main", textContent: "Зберегти" });
  const el = h("form", { className: "card" }, h("h2", { textContent: title }), soft(hint), ...fields, bad, save, ...after);
  el.onsubmit = async (e) => { e.preventDefault(); const problem = await submit(save); if (problem) { bad.textContent = problem; bad.hidden = false; save.disabled = false; } };
  return el;
}
const WRONG = "Тут потрібні числа, наприклад 5 або 7,50.";
function adForm(f) {
  const marks = [...new Set([...f.ads.map((a) => a.mark), ...f.unpaid, "reklama-1"])], mark = editing ?? f.unpaid[0] ?? f.ads[0]?.mark ?? "reklama-1", old = money.ads[mark];
  const names = h("datalist", { id: "marks" }, marks.map((value) => h("option", { value }))), which = h("input", { id: "mark", autocomplete: "off", autocapitalize: "none", spellcheck: false, value: mark, onchange: () => { editing = which.value.trim().toLowerCase(); note = ""; show(); } }); which.setAttribute("list", "marks");
  const [spent, a] = input("spent", "Витрачено всього на зараз, $", old ? spentOn(old) : null, "7,50"), [shows, b] = input("shows", "Покази", old?.shows, "необов'язково"), [clicks, c] = input("clicks", "Кліки на посилання", old?.clicks, "необов'язково");
  return form("Вписати витрати", "Візьміть числа з Instagram: ваш допис, «Переглянути статистику». Щоразу пишіть загальну суму від початку, а не додаток.", [h("label", { className: "pick" }, h("span", { textContent: "Позначка реклами" }), which), names, a, b, c], async (save) => {
    const m = which.value.trim().toLowerCase(), v = { spent: readAmount(spent.value), shows: readAmount(shows.value), clicks: readAmount(clicks.value) };
    if (!KNOWN.test(m)) return "Позначка має бути як у посиланні, наприклад reklama-1.";
    if (v.spent === null) return "Впишіть, скільки витрачено."; if (Object.values(v).includes(undefined)) return WRONG;
    save.disabled = true; editing = m; await store(saveAd(money, m, v, kyivDay(Date.now())), `Збережено: ${m}, ${usd(v.spent)}.`);
  }, old ? button(`Прибрати витрати ${mark}`, async (e) => { const b = e.currentTarget; if (!b.armed) { b.armed = true; b.textContent = "Точно прибрати?"; return; } editing = null; await store(dropAd(money, mark), `Витрати ${mark} прибрано.`); }) : null);
}
function otherForm(f) {
  const [other, a] = input("other", "Інші витрати, $", money.other, "домен, база"), [jar, b] = input("jar", "Зібрала банка, ₴", money.jar, "0"), [rate, c] = input("rate", "Курс, ₴ за $1", money.rate, "з вашого банку");
  const sums = f.balance === null ? [money.jar && !money.rate ? warn("Впишіть курс, щоб порівняти гривні з доларами.") : null] : [row("Баланс", usd(f.balance), `зібрано ${usd(f.income)}, витрачено ${usd(f.costs)}`), f.costs ? row("Окупилося", part(f.income, f.costs)) : null];
  return form("Витрати й надходження", "Гра не бачить переказів, тому суму банки впишіть самі.", [a, b, c, ...sums.filter(Boolean)], async (save) => {
    const v = { other: readAmount(other.value), jar: readAmount(jar.value), rate: readAmount(rate.value) }; if (Object.values(v).includes(undefined)) return WRONG;
    save.disabled = true; await store(cleanMoney({ ...money, ...v }), "Збережено.");
  });
}
const KEEP = "stat-money", local = () => { try { return JSON.parse(localStorage.getItem(KEEP)); } catch { return null; } };
/** Спершу база; поки її правила старі, тримаємо на цьому телефоні. */
async function store(next, done) {
  money = next; const y = scrollY;
  if (demo) note = `${done} У прикладі це зникне після оновлення сторінки.`;
  else try { await writeMoney(money); where = "base"; note = done; try { localStorage.removeItem(KEEP); } catch { /* не страшно */ } }
  catch (e) { console.warn(e); where = "phone"; let kept = true; try { localStorage.setItem(KEEP, JSON.stringify(money)); } catch { kept = false; } note = kept ? `${done} Поки лише на цьому пристрої: ${e?.code === "permission-denied" ? "база прийме витрати після публікації нових правил" : "немає зв'язку з базою"}.` : "Не вдалося зберегти. Перевірте інтернет і спробуйте ще раз."; }
  show(); scrollTo(0, y);
}

function fullText() {
  const all = realPeople(list), f = finance(all, money), t = f.total, days = METRICS.map(([k, name]) => `${name}: ${series(all, k, "all").slots.slice(-14).map((s) => `${s.name} ${s.n}`).join(", ")}`), r = report(list);
  return [asText(r, "увесь час"), "", "За днями:", ...days, "", `Повернулися в інший день: ${r.again} із ${r.everyone}`, `Столи за розміром: ${r.sizes.map((s) => `${s.name} ${s.n}`).join(", ")}`, "",
    f.ads.length ? `Реклама: витрачено ${usd(t.spent)}, відкрили ${t.opened}, котиків ${t.cats} (${usd(t.perCat)}), живих столів ${t.alive} (${usd(t.perAlive)})` : "Витрати на рекламу не вписано", ...f.ads.map((a) => `${a.mark}: ${usd(a.spent)}, показів ${a.shows ?? "?"}, кліків ${a.clicks ?? "?"}, відкрили ${a.opened}, котиків ${a.cats}, із друзями ${a.catsAll}`)].join("\n");
}
function copyButton(text) {
  const b = button("Скопіювати звіт для Claude", async () => { try { await navigator.clipboard.writeText(text()); b.textContent = "Скопійовано"; } catch { b.replaceWith(h("code", { textContent: text() })); } setTimeout(() => (b.textContent = "Скопіювати звіт для Claude"), 2500); }, "main");
  return b;
}
const again = (text) => page.replaceChildren(head(), card("Не вдалося", soft(text), button("Спробувати ще раз", () => location.reload(), "main")));

async function load() {
  try {
    const got = await read(); ({ over, unchecked } = got); list = withoutTrials(got.list, got.gone); trials = got.gone.size; at = Date.now();
    if (where === "none") { // витрати читаємо раз: далі тут уже найсвіжіші
      const mine = local();
      try { const saved = await readMoney(); money = cleanMoney(saved ?? mine); where = "base"; if (!saved && mine) store(money, "Витрати перенесено в базу."); }
      catch (e) { console.warn(e); money = cleanMoney(mine); where = "phone"; }
    }
    show();
  } catch (e) { console.error(e); if (e?.code === "permission-denied") denied(); else again("Перевірте інтернет і спробуйте ще раз."); }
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
addEventListener("hashchange", () => { if (at) { note = ""; show(); scrollTo(0, 0); } });
try {
  if (demo) {
    const { demoData } = await import("./stat-demo.js"), d = demoData();
    read = async () => ({ list: d.list, over: false, gone: new Set(), unchecked: false }); readMoney = async () => d.money;
    await load();
  } else {
    const [app, a, fs] = await Promise.all([import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-auth.js`), import(`${SDK}/firebase-firestore.js`)]);
    auth = a;
    const own = app.initializeApp(firebaseConfig, "stat"), db = fs.getFirestore(own), purse = fs.doc(db, "finance", "main"); // окремий вхід: гість у грі на цьому телефоні лишається собою
    session = auth.getAuth(own); await session.authStateReady();
    /** Яких столів у базі вже немає. З відповіді беремо лише «є чи немає». */
    const missing = async (ids) => {
      const gone = new Set(); let unchecked = ids.length > CHECK; const queue = ids.slice(0, CHECK);
      await Promise.all(Array.from({ length: 20 }, async () => { for (let id; (id = queue.pop()); ) try { if (!(await fs.getDocFromServer(fs.doc(db, "rooms", id))).exists()) gone.add(id); } catch (e) { console.warn(e); unchecked = true; } }));
      return { gone, unchecked };
    };
    read = async () => {
      const s = await fs.getDocsFromServer(fs.query(fs.collection(db, "stats"), fs.limit(LIMIT + 1)));
      const list = s.docs.slice(0, LIMIT).map((d) => Object.fromEntries(Object.entries(d.data()).map(([k, v]) => [k, typeof v?.toMillis === "function" ? v.toMillis() : v])));
      return { over: s.size > LIMIT, list, ...(await missing(tableIds(list))) };
    };
    readMoney = async () => (await fs.getDocFromServer(purse)).data() ?? null;
    writeMoney = (m) => { if (!navigator.onLine) throw new Error("offline"); return fs.setDoc(purse, m); };
    if (session.currentUser) await load(); else enter();
  }
} catch (e) { console.error(e); again("Перевірте інтернет і спробуйте ще раз."); }
