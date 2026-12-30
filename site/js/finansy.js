// Гроші для сторінки статистики: витрати вписує власник, решту рахуємо з лічильника. Чиста логіка.
import { groupOf, markOf, numbers, strings } from "./report.js";
import { KNOWN } from "./stats.js";

const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
const amount = (n, top = 1e7) => (typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= top ? n : null);
/** «12,50» → 12.5. Порожнє поле: null, помилка: undefined. */
export function readAmount(text) {
  const s = String(text).trim().replace(/\s/g, "").replace(",", ".");
  return s === "" ? null : /^\d+(\.\d+)?$/.test(s) ? amount(Number(s)) ?? undefined : undefined;
}
/** Запис власника без зайвого. ads: позначка → { days: день → скільки витрачено всього на той день, $; shows; clicks }. jar у гривнях, other у доларах. */
export function cleanMoney(raw) {
  const ads = {};
  if (isObj(raw?.ads)) for (const [mark, a] of Object.entries(raw.ads).slice(0, 100)) {
    if (!KNOWN.test(mark) || !isObj(a)) continue;
    const days = Object.fromEntries(Object.entries(isObj(a.days) ? a.days : {}).filter(([d, n]) => /^\d{4}-\d\d-\d\d$/.test(d) && amount(n) !== null).sort());
    if (Object.keys(days).length) ads[mark] = { days, shows: amount(a.shows, 1e9), clicks: amount(a.clicks, 1e9) };
  }
  return { ads, jar: amount(raw?.jar), other: amount(raw?.other), rate: amount(raw?.rate, 1000) || null };
}
/** Нова витрата «усього на зараз». Попередні дні лишаються: з них видно, як росла сума. */
export function saveAd(money, mark, { spent, shows, clicks }, day) {
  const old = money.ads[mark];
  return cleanMoney({ ...money, ads: { ...money.ads, [mark]: { days: { ...old?.days, [day]: spent }, shows, clicks } } });
}
export const dropAd = (money, mark) => ({ ...money, ads: Object.fromEntries(Object.entries(money.ads).filter(([k]) => k !== mark)) });
export const spentOn = (ad) => Object.entries(ad.days).sort().at(-1)?.[1] ?? 0;

/** Хто привів людину насамперед: друга покликав той, чий це стіл, а того, можливо, реклама. */
function roots(people) {
  const host = new Map(); people.forEach((p) => strings(p.own).forEach((id) => { if (!host.has(id)) host.set(id, p); }));
  const find = (p, seen) => {
    if (groupOf(p) !== "druh") return markOf(p);
    seen.add(p);
    for (const [id] of numbers(p.seats, 20)) { const h = host.get(id); if (h && h !== p && !seen.has(h)) return find(h, seen); }
    return "druh";
  };
  return new Map(people.map((p) => [p, find(p, new Set())]));
}
const per = (sum, n) => (n > 0 ? sum / n : null);

export function finance(people, raw) {
  const money = cleanMoney(raw), root = roots(people), cats = new Map(), did = (p, k) => Number.isFinite(p[k]);
  people.forEach((p) => numbers(p.seats, 20).forEach(([id]) => cats.set(id, (cats.get(id) ?? 0) + 1)));
  const count = (marks) => {
    const own = people.filter((p) => marks.has(markOf(p))), all = people.filter((p) => marks.has(root.get(p))), tables = new Set(all.flatMap((p) => strings(p.own)));
    return { opened: own.length, cats: own.filter((p) => did(p, "cat")).length, wished: own.filter((p) => did(p, "wish")).length, made: own.filter((p) => strings(p.own).length).length,
      catsAll: all.filter((p) => did(p, "cat")).length, tables: tables.size, alive: [...tables].filter((id) => cats.get(id) > 1).length };
  };
  const price = (spent, c, shows, clicks) => ({ ...c, spent, shows, clicks, friends: c.catsAll - c.cats,
    perOpen: per(spent, c.opened), perCat: per(spent, c.cats), perCatAll: per(spent, c.catsAll), perTable: per(spent, c.tables), perAlive: per(spent, c.alive), perWish: per(spent, c.wished),
    ctr: shows && clicks !== null ? clicks / shows : null, perClick: per(spent, clicks ?? 0), perThousand: per(spent * 1000, shows ?? 0), arrived: clicks ? c.opened / clicks : null });
  const ads = Object.entries(money.ads).map(([mark, a]) => ({ mark, days: a.days, ...price(spentOn(a), count(new Set([mark])), a.shows, a.clicks) })).sort((a, b) => b.spent - a.spent);
  const sum = (key) => (ads.length && ads.every((a) => a[key] !== null) ? ads.reduce((s, a) => s + a[key], 0) : null);
  const total = price(ads.reduce((s, a) => s + a.spent, 0), count(new Set(ads.map((a) => a.mark))), sum("shows"), sum("clicks"));
  // Реклама без вписаних витрат: гра її бачить, а грошей ще немає
  const unpaid = [...new Set(people.map(markOf))].filter((m) => m.startsWith("reklama") && !money.ads[m]).sort();
  const free = people.filter((p) => !money.ads[markOf(p)] && groupOf(p) !== "reklama" && groupOf(p) !== "druh");
  const costs = total.spent + (money.other ?? 0), income = money.jar === null || (money.jar > 0 && !money.rate) ? null : money.jar === 0 ? 0 : money.jar / money.rate;
  return { money, ads, total, unpaid, costs, income, balance: income === null ? null : income - costs, free: { opened: free.length, cats: free.filter((p) => did(p, "cat")).length } };
}

export const ENOUGH = 30; // менше людей: відсотки нічого не доводять
/** Висновок простими словами. На малій кількості людей чесно каже, що рано. */
export function verdict(f) {
  const t = f.total, usd = (n) => `$${n.toFixed(2).replace(".", ",")}`;
  if (!f.ads.length) return ["Впишіть, скільки витрачено на рекламу, і тут з'явиться ціна котика й столу."];
  const out = [];
  if (!t.opened) return ["З позначених реклам ще ніхто не відкрив гру. Перевірте, чи в рекламі стоїть посилання з цією позначкою."];
  if (t.opened < ENOUGH) out.push(`З реклами відкрили гру ${t.opened}. Цього замало для висновків, зачекайте хоча б до ${ENOUGH}.`);
  else {
    const steps = [["ще до котика", t.opened, t.cats], ["між котиком і побажанням", t.cats, t.wished]].map(([where, a, b]) => ({ where, lost: a - b, of: a })).sort((a, b) => b.lost - a.lost)[0];
    out.push(`Зі 100 людей з реклами котика збирають ${Math.round((t.cats / t.opened) * 100)}. Найбільше йде ${steps.where}: ${steps.lost} із ${steps.of}.`);
    if (f.free.opened >= ENOUGH) { const a = t.cats / t.opened, b = f.free.cats / f.free.opened; out.push(a < b / 1.5 ? "Люди з безкоштовних джерел збирають котика помітно частіше, ніж із реклами." : a > b * 1.5 ? "Люди з реклами збирають котика помітно частіше, ніж із безкоштовних джерел." : "Реклама й безкоштовні джерела приводять приблизно однаково зацікавлених людей."); }
  }
  if (t.arrived !== null && t.clicks >= ENOUGH && t.arrived < 0.6) out.push(`Клікнули ${t.clicks}, а гру відкрили ${t.opened}: частина людей губиться ще на завантаженні.`);
  if (!t.alive) out.push("Живих столів реклама ще не дала: ніхто з неї не посадив за стіл друга.");
  else out.push(`Один живий стіл із реклами коштує ${usd(t.perAlive)}.`);
  return out;
}
/** Скільки чекати за таку суму, якщо все піде, як досі. Груба оцінка. */
export const forecast = (f, sum) => (f.total.spent > 0 ? Object.fromEntries(["opened", "cats", "alive"].map((k) => [k, (sum / f.total.spent) * f.total[k]])) : null);
