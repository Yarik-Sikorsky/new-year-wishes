// Динаміка для сторінки статистики: записи лічильника → стовпчики за годинами або днями. Чиста логіка, час за Києвом.
import { groupOf, numbers, strings } from "./report.js";
import { kyivDay } from "./stats.js";

const HOUR = 3600000, isTime = (ms) => Number.isFinite(ms);
const hours = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Kiev", hour: "2-digit", hourCycle: "h23" });
export const kyivHour = (ms) => Number(hours.format(ms));
/** Північ цього дня за Києвом: улітку там інший зсув, тому пробуємо обидва. */
export function midnight(day) { const utc = Date.parse(day + "T00:00:00Z"); return [2, 3].map((h) => utc - h * HOUR).find((ms) => kyivDay(ms) === day && kyivHour(ms) === 0) ?? utc - 2 * HOUR; }
const nextDay = (day) => new Date(Date.parse(day + "T12:00:00Z") + 24 * HOUR).toISOString().slice(0, 10);
const shortDay = (day) => `${Number(day.slice(8))}.${day.slice(5, 7)}`;

/** Коли з'явився стіл, гра не пише. Беремо найраніше «сів за стіл» серед тих, хто за ним, тож це приблизно. */
export function tableTimes(people) {
  const born = new Map(), owner = new Map();
  for (const p of people) {
    const own = strings(p.own), at = [p.sat, p.cat, p.first].find(isTime);
    own.forEach((id) => owner.set(id, groupOf(p)));
    if (!isTime(at)) continue;
    for (const id of new Set([...own, ...numbers(p.seats, 20).map(([id]) => id)])) born.set(id, Math.min(born.get(id) ?? Infinity, at));
  }
  return [...born].map(([id, at]) => ({ at, src: owner.get(id) ?? "nevidomo" }));
}
/** Події одного показника: { at, n }. У побажань відомий лише день. */
export function events(people, metric, src = null) {
  const list = people.filter((p) => !src || groupOf(p) === src);
  if (metric === "tables") return tableTimes(people).filter((t) => !src || t.src === src).map((t) => ({ at: t.at, n: 1 }));
  if (metric === "wishes") return list.flatMap((p) => numbers(p.thrown).filter(([d]) => /^\d{4}-\d\d-\d\d$/.test(d)).map(([d, n]) => ({ at: midnight(d), n })));
  const key = { opened: "first", cats: "cat" }[metric];
  return list.filter((p) => isTime(p[key])).map((p) => ({ at: p[key], n: 1 }));
}
/** range: today (за годинами), three (три дні по три години) або all (за днями). total: скільки всього на кінець стовпчика. */
export function series(people, metric, range, src = null, now = Date.now()) {
  const list = events(people, metric, src), today = kyivDay(now), daily = range === "all" || metric === "wishes";
  const firstDay = kyivDay(Math.min(now, ...people.map((p) => p.first).filter(isTime), ...list.map((e) => e.at)));
  const back = kyivDay(midnight(today) - 36 * HOUR); // позавчора
  const from = range === "today" && !daily ? today : range === "all" ? firstDay : back;
  const slots = [];
  for (let day = from; day <= today && slots.length < 400; day = nextDay(day)) {
    const start = midnight(day), end = midnight(nextDay(day));
    if (daily) { slots.push({ from: start, to: end, name: shortDay(day), tick: shortDay(day) }); continue; }
    const step = range === "today" ? 1 : 3, two = (h) => String(h).padStart(2, "0");
    for (let t = start; t < end; t += step * HOUR) { const h = kyivHour(t); slots.push({ from: t, to: Math.min(end, t + step * HOUR), name: `${range === "today" ? "" : shortDay(day) + ", "}${two(h)}:00–${two((h + step) % 24)}:00`, tick: range === "today" ? two(h) : h === 0 ? shortDay(day) : "" }); }
  }
  let total = list.filter((e) => e.at < slots[0].from).reduce((a, e) => a + e.n, 0);
  return { daily, slots: slots.filter((s) => s.from <= now).map((s) => { const n = list.filter((e) => e.at >= s.from && e.at < s.to).reduce((a, e) => a + e.n, 0); return { name: s.name, tick: s.tick, n, total: (total += n) }; }), length: slots.length };
}
/** О котрій годині люди відкривають гру вперше: 24 стовпчики. */
export function byHour(people) {
  const out = Array.from({ length: 24 }, (_, h) => ({ name: `${String(h).padStart(2, "0")}:00–${String((h + 1) % 24).padStart(2, "0")}:00`, tick: String(h).padStart(2, "0"), n: 0 }));
  people.forEach((p) => { if (isTime(p.first)) out[kyivHour(p.first)].n++; });
  return out;
}
/** Сьогодні й учора до цієї самої години. */
export function pace(people, metric, now = Date.now()) {
  const start = midnight(kyivDay(now)), before = midnight(kyivDay(start - HOUR)), list = events(people, metric), sum = (a, b) => list.filter((e) => e.at >= a && e.at < b).reduce((s, e) => s + e.n, 0);
  return { today: sum(start, now + 1), then: metric === "wishes" ? null : sum(before, before + (now - start) + 1), yesterday: sum(before, start) };
}
