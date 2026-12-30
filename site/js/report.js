// Записи лічильника → цифри для сторінки статистики. Чиста логіка. Записи надсилають телефони гравців, тож нічому в них не віримо.
import { KNOWN, kyivDay } from "./stats.js";

export const LIMIT = 5000;
const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
export const numbers = (o, top = 100000) => (isObj(o) ? Object.entries(o).filter(([, n]) => Number.isInteger(n) && n >= 0 && n <= top) : []);
export const strings = (l) => (Array.isArray(l) ? l.filter((s) => typeof s === "string") : []);
const sum = (l) => l.reduce((a, b) => a + b, 0);
export const SOURCES = [["druh", "Друг покликав"], ["threads", "Threads"], ["instagram", "Instagram"], ["storis", "Сторіз"], ["reklama", "Реклама"], ["nevidomo", "Невідомо"]];
/** Позначка людини: «storis-4», і її група: «storis». Незнайома позначка: «nevidomo». */
export const markOf = (p) => (typeof p.src === "string" && KNOWN.test(p.src) ? p.src : "nevidomo");
export const groupOf = (p) => { const g = markOf(p).replace(/-.*/, ""); return SOURCES.some(([k]) => k === g) ? g : "nevidomo"; };
/** Прибирає стерті столи. Стіл із бази стирають лише руками, і лише пробний, тому людину, в якої лишилися самі стерті столи, теж не рахуємо. */
export function withoutTrials(list, gone) {
  if (!gone.size) return list;
  return list.flatMap((p) => {
    if (!isObj(p)) return [];
    const ids = [...strings(p.own), ...numbers(p.seats, 20).map(([id]) => id)];
    if (!ids.some((id) => gone.has(id))) return [p];
    if (ids.every((id) => gone.has(id))) return [];
    return [{ ...p, own: strings(p.own).filter((id) => !gone.has(id)), seats: Object.fromEntries(numbers(p.seats, 20).filter(([id]) => !gone.has(id))) }];
  });
}
/** Хто перейшов до акаунта Google, того рахує вже новий запис. */
export const realPeople = (list) => list.filter((p) => isObj(p) && p.moved !== true);
export const tableIds = (list) => [...new Set(list.filter(isObj).flatMap((p) => [...strings(p.own), ...numbers(p.seats, 20).map(([id]) => id)]))].filter((id) => /^[\w-]{10,40}$/.test(id));
const PROBLEMS = [[/permission-denied/, "База відмовила"], [/unavailable|network|failed-to-fetch|deadline/, "Немає зв'язку"], [/auth/, "Не вдався вхід"], [/quota|resource-exhausted/, "Вичерпано ліміт бази"]];
const OS = { iphone: "iPhone", ipad: "iPad", android: "Android", windows: "Windows", mac: "Mac" }, APP = { instagram: "всередині Instagram", threads: "всередині Threads", facebook: "всередині Facebook", telegram: "всередині Telegram", viber: "всередині Viber", tiktok: "всередині TikTok", samsung: "браузер Samsung", chrome: "Chrome", safari: "Safari", firefox: "Firefox", edge: "Edge" };
const device = (dev) => { const [os, app] = String(dev).split("-"); return [Object.hasOwn(OS, os) ? OS[os] : "Інший пристрій", Object.hasOwn(APP, app) ? APP[app] : null].filter(Boolean).join(", "); };

/** list: записи { first, cat, …: мілісекунди }. day: «2026-12-29» або null за весь час. Час кроків уже переведено в мілісекунди. */
export function report(list, day = null, now = Date.now()) {
  const on = (ms) => Number.isFinite(ms) && (!day || kyivDay(ms) === day), did = (ms) => Number.isFinite(ms);
  const people = realPeople(list);
  const came = people.filter((p) => on(p.first)); // хто вперше прийшов у вибраний час: з них шлях і джерела
  const count = (l, key) => l.filter((p) => did(p[key])).length;
  // Столи: завжди за весь час, бо стіл живе, доки за ним сидять
  const tables = new Map(), made = new Set();
  for (const p of people) {
    for (const [id, n] of numbers(p.seats, 20)) { const t = tables.get(id) ?? { cats: 0, wishes: 0 }; t.cats++; t.wishes += n; tables.set(id, t); }
    strings(p.own).forEach((id) => made.add(id));
  }
  const seated = [...tables.values()], alive = seated.filter((t) => t.cats > 1);
  const steps = [["Відкрили гру", came.length], ["Зібрали котика", count(came, "cat")], ["Сіли за стіл", count(came, "sat")], ["Кинули побажання", count(came, "wish")]].map(([name, n], i, all) => ({ name, n, lost: i ? Math.max(0, all[i - 1][1] - n) : 0 }));
  const path = (l) => ({ opened: l.length, cats: count(l, "cat"), made: l.filter((p) => strings(p.own).length).length, wished: count(l, "wish") });
  const posts = new Map(); for (const p of came) if (markOf(p).includes("-")) posts.set(markOf(p), [...(posts.get(markOf(p)) ?? []), p]);
  const phones = new Map(); for (const p of came) phones.set(device(p.dev), [...(phones.get(device(p.dev)) ?? []), p]);
  const middle = (l) => { const s = l.map((p) => p.ms).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };
  const errors = new Map(), hurt = new Set();
  list.filter(isObj).forEach((p, i) => { for (const [key, n] of numbers(p.err)) {
    const [d, code = ""] = key.split("_"); if (day && d !== day) continue;
    const name = PROBLEMS.find(([re]) => re.test(code))?.[1] ?? "Інша помилка", where = device(p.dev), place = key.split("_")[2] ?? "", id = [name, where, place].join("|");
    const e = errors.get(id) ?? { name, where, place, n: 0, last: "" }; e.n += n; if (/^\d{4}-\d\d-\d\d$/.test(d) && d > e.last) e.last = d; errors.set(id, e); hurt.add(i);
  } });
  const late = people.flatMap((p) => numbers(p.open, 1e8).map(([, s]) => s));
  const cats = people.filter((p) => on(p.cat)).length, today = kyivDay(now);
  return {
    empty: !list.length, day, total: came.length,
    alive: alive.length, tables: new Set([...made, ...tables.keys()]).size,
    cats, newCats: people.filter((p) => did(p.cat) && kyivDay(p.cat) === today).length,
    // За день: скільки кинули. За весь час: скільки лежить у шапках, разом із кинутими ще до появи лічильника
    wishes: day ? sum(list.filter(isObj).flatMap((p) => numbers(p.thrown).filter(([d]) => d === day).map(([, n]) => n))) : sum(seated.map((t) => t.wishes)),
    // Прийшли на запрошення друга, а потім накрили власний стіл
    grown: sum(people.filter((p) => p.src === "druh").map((p) => new Set(strings(p.own)).size)),
    steps, worst: Math.max(0, ...steps.map((s) => s.lost)),
    sources: SOURCES.map(([key, name]) => { return { key, name, ...path(came.filter((p) => groupOf(p) === key)) }; }).filter((s) => s.opened),
    posts: [...posts].map(([name, l]) => ({ name, n: l.length, ...path(l) })).sort((a, b) => b.n - a.n),
    phones: [...phones].map(([name, l]) => ({ name, ...path(l), speed: middle(l) })).sort((a, b) => b.opened - a.opened),
    sizes: [["1 котик", 1, 1], ["2–3 котики", 2, 3], ["4–9 котиків", 4, 9], ["10 і більше", 10, 1e9]].map(([name, a, b]) => ({ name, n: seated.filter((t) => t.cats >= a && t.cats <= b).length })),
    again: people.filter((p) => new Set(strings(p.days)).size > 1).length, everyone: people.length, google: people.filter((p) => on(p.google)).length, invited: people.filter((p) => groupOf(p) === "druh" && did(p.cat)).length,
    seated: seated.length, perTable: seated.length ? sum(seated.map((t) => t.cats)) / seated.length : null, wishesPerTable: seated.length ? sum(seated.map((t) => t.wishes)) / seated.length : null,
    alone: seated.length - alive.length, short: alive.filter((t) => t.wishes < t.cats).length,
    invite: people.filter((p) => on(p.invite)).length, share: people.filter((p) => on(p.share)).length, treat: people.filter((p) => on(p.treat)).length,
    speed: middle(came), returned: people.filter((p) => numbers(p.open, 1e8).length).length,
    onTime: late.filter((s) => s <= 300).length, late: late.length,
    errors: [...errors.values()].sort((a, b) => b.n - a.n), failures: sum([...errors.values()].map((e) => e.n)), hurt: hurt.size,
  };
}
const dec = (n) => n.toFixed(1).replace(".", ",");
/** Той самий звіт текстом: без номерів столів і гравців. */
export function asText(r, title) {
  if (r.empty) return `Котошапка, статистика (${title}): ще немає даних.`;
  return [`Котошапка, статистика (${title})`, `Живі столи: ${r.alive} із ${r.tables} (за весь час)`, `Котики: ${r.cats}`, `Побажання: ${r.wishes}`, `Столи від гостей: ${r.grown} (за весь час)`, `Помилки: ${r.failures}, людей: ${r.hurt}`, "",
    "Шлях тих, хто прийшов уперше: " + r.steps.map((s) => `${s.name.toLowerCase()} ${s.n}`).join(", "), "Джерела: " + (r.sources.map((s) => `${s.name}: відкрили ${s.opened}, котика ${s.cats}, накрили стіл ${s.made}, кинули ${s.wished}`).join("; ") || "немає"), "За дописами: " + (r.posts.map((p) => `${p.name} відкрили ${p.n}, котика ${p.cats}`).join(", ") || "немає"), "",
    ...(r.seated ? [`Котиків за столом у середньому: ${dec(r.perTable)}`, `Побажань на стіл: ${dec(r.wishesPerTable)}`, `Один котик сам: ${r.alone}`, `Побажань менше, ніж котиків: ${r.short}`] : ["Столів, за якими хтось сидить, ще немає"]),
    `Натиснули: запросити ${r.invite}, поділитися ${r.share}, пригостити ${r.treat}`, `Увійшли через Google: ${r.google}`, `Прийшли після 00:00: ${r.returned}`, `Гра відкривається за: ${r.speed === null ? "немає даних" : dec(r.speed / 1000) + " с"}`, `Шапку побачили в перші 5 хвилин: ${r.late ? `${r.onTime} із ${r.late}` : "немає даних"}`,
    ...r.errors.map((e) => `Помилка: ${e.name} (${e.where}, ${e.place}): ${e.n}, востаннє ${e.last || "невідомо"}`)].join("\n");
}
export { dec };
