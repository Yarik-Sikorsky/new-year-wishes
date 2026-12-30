// Вигадані записи для stat.html?demo: показати вигляд сторінки без входу й бази. Числа щоразу однакові.
import { kyivDay } from "./stats.js";
const HOUR = 3600000;
export function demoData(now = Date.now()) {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), pick = (l) => l[Math.floor(rnd() * l.length)];
  const list = [], open = []; // open: столи, за які ще можна сісти
  const add = (src, ago, chance, table) => {
    const first = now - ago * HOUR, p = { src, first, days: [kyivDay(first)], dev: pick(["android-chrome", "android-instagram", "android-instagram", "iphone-instagram", "iphone-safari", "android-telegram"]), ms: 1500 + Math.floor(rnd() * 4200) };
    if (rnd() < 0.18 && ago > 26) p.days.push(kyivDay(first + 24 * HOUR));
    if (rnd() < chance) {
      p.cat = Math.min(now, first + 90000); p.sat = Math.min(now, first + 150000);
      const id = table?.id ?? `demo-table-${list.length}`, n = rnd() < 0.8 ? 1 + Math.floor(rnd() * 4) : 0; p.seats = { [id]: n }; if (list.length % 5 === 0) p.google = p.sat;
      if (n) { p.wish = Math.min(now, first + 300000); p.thrown = { [kyivDay(p.wish)]: n }; }
      if (!table) { p.own = [id]; if (rnd() < 0.6) { p.invite = p.sat; open.push({ id, ago, left: 1 + Math.floor(rnd() * 6) }); } } else if (rnd() < 0.15) p.own = [`demo-table-${list.length}`];
    }
    list.push(p);
  };
  for (let i = 0; i < 150; i++) { const ago = Math.abs(rnd() * 60 - (rnd() < 0.5 ? 12 : 0)); add(pick(["reklama-1", "reklama-1", "reklama-1", "reklama-2", "storis-4", "storis-19", "instagram", "threads-1", "threads-1", "nevidomo"]), ago, 0.24); }
  for (const t of open) for (let k = 0; k < t.left; k++) add("druh", Math.max(0.1, t.ago * rnd()), 0.86, t);
  list[3].err = { [`${kyivDay(now - 26 * HOUR)}_permission-denied_app-61`]: 2 }; list[9].err = { [`${kyivDay(now)}_unavailable_store-fireba-88`]: 1 };
  return { list, money: { ads: { "reklama-1": { days: { [kyivDay(now - 48 * HOUR)]: 1.8, [kyivDay(now - 24 * HOUR)]: 6.4, [kyivDay(now)]: 9.1 }, shows: 5200, clicks: 118 }, "reklama-2": { days: { [kyivDay(now)]: 3 }, shows: 1900, clicks: 31 } }, jar: 350, other: 5, rate: 42 } };
}
