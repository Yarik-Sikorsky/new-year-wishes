// Лічильник гри: скільки людей дійшло до якого кроку. Один запис на гравця, лише кількості: без імен, пошти й текстів.
// Гра ніколи на нього не чекає; будь-яка його помилка мовчки вимикає лише сам лічильник.
import { firebaseConfig } from "./config.js";

export const KNOWN = /^[a-z]{2,12}(-[0-9]{1,2})?$/;
// Столи з іншим часом відкриття це репетиції, їх не рахуємо
const FROM = Date.UTC(2026, 11, 31, 10), TO = Date.UTC(2027, 0, 1, 12);
export const isReal = (room) => room?.drawAt >= FROM && room.drawAt <= TO;
/** День за Києвом: «2026-12-29». */
export function kyivDay(ms) {
  try { return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Kiev", year: "numeric", month: "2-digit", day: "2-digit" }).format(ms); }
  catch { return new Date(ms + 7200000).toISOString().slice(0, 10); }
}
/** Позначка з адреси й адреса без неї. Решту (at, demo, номер столу) лишаємо як є. */
export function readSource(search, hash) {
  const parts = search.slice(1).split("&").filter(Boolean), is = (p, key) => p === key || p.startsWith(key + "=");
  const raw = parts.find((p) => is(p, "from"))?.slice(5) ?? "", rest = parts.filter((p) => !is(p, "from") && !is(p, "nostat"));
  return { from: KNOWN.test(raw) ? raw : null, table: /^#[\w-]{10,}$/.test(hash), off: parts.some((p) => is(p, "nostat")), search: rest.length ? "?" + rest.join("&") : "" };
}
/** Звідки людина прийшла вперше. known: вона грала ще до появи лічильника, тож покликав її друг чи ні, вже не дізнатися. */
export const sourceOf = ({ from, table }, known) => (table && !known ? "druh" : from ?? "nevidomo");
/** Телефон і браузер одним словом із готового списку. */
export function deviceOf(agent, touch = 0) {
  const os = /iPhone|iPod/.test(agent) ? "iphone" : /iPad/.test(agent) || (/Macintosh/.test(agent) && touch > 1) ? "ipad" : /Android/.test(agent) ? "android" : /Windows/.test(agent) ? "windows" : /Macintosh/.test(agent) ? "mac" : "other";
  const app = [["Barcelona", "threads"], ["Instagram", "instagram"], ["FBAN|FBAV", "facebook"], ["Telegram", "telegram"], ["Viber", "viber"], ["TikTok|musical_ly", "tiktok"], ["SamsungBrowser", "samsung"], ["Edg", "edge"], ["Firefox|FxiOS", "firefox"], ["Chrome|CriOS", "chrome"], ["Safari", "safari"]].find(([re]) => new RegExp(re).test(agent))?.[1] ?? "other";
  return `${os}-${app}`;
}
/** Помилка без її тексту: день, код і місце в коді. */
export function errorKey(e, day) {
  const code = String(e?.code ?? e?.name ?? "error").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24), place = /([\w-]+)\.js[^:\s]*:(\d+)/.exec(e?.stack ?? "");
  return `${day}_${code}_${place ? `${place[1].slice(0, 12)}-${place[2].slice(0, 6)}` : "x"}`;
}

const saved = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const keep = (key, value) => { try { localStorage.setItem(key, value); } catch { /* не страшно */ } };

/** store: сховище гри; came: що було в адресі, коли людина прийшла. Усі дії безпечні: ніколи не кидають помилок і нічого не чекають. */
export function createStats(came) {
  let store = null, mine = null, off = false, signed = false, ms = null, timer = null, job = Promise.resolve();
  let wait; // що ще не надіслано
  const early = []; // події, які сталися до запуску
  const safe = (f) => (...args) => { try { return f(...args); } catch (e) { console.warn("лічильник", e); } };
  const fresh = () => ({ set: {}, stamp: [], union: {}, maps: {}, add: {} });
  wait = fresh();
  const flush = (soon) => { if (off || !store) return; clearTimeout(timer); timer = setTimeout(send, soon ? 0 : 1200); };
  const later = (f) => (...args) => { if (off) return; if (store) f(...args); else early.push(() => f(...args)); };
  const size = (key) => Object.keys({ ...mine?.[key], ...wait.maps[key], ...wait.add[key] }).length;

  function send() {
    job = job.then(async () => {
      if (off) return;
      if (!mine) { // перше звернення: один запит читання за відкриття гри
        mine = (await store.loadStats()) ?? {};
        const day = kyivDay(Date.now());
        if (!mine.src) { wait.set.src = saved("hat-src") ?? came.src; wait.set.dev = deviceOf(navigator.userAgent, navigator.maxTouchPoints); if (ms) wait.set.ms = ms; wait.stamp.push("first"); }
        if (!mine.days?.includes(day) && (mine.days?.length ?? 0) < 30) wait.union.days = [day];
      }
      const now = wait; wait = fresh();
      // Що вже записано раніше, вдруге не пишемо
      now.stamp = [...new Set(now.stamp)].filter((k) => !mine[k]);
      if (now.union.own) { now.union.own = now.union.own.filter((id) => !mine.own?.includes(id)).slice(0, 50 - (mine.own?.length ?? 0)); if (!now.union.own.length) delete now.union.own; }
      for (const key of ["seats", "open"]) for (const [id, n] of Object.entries(now.maps[key] ?? {})) if (mine[key]?.[id] === n || (key === "open" && mine.open?.[id] !== undefined)) delete now.maps[key][id];
      for (const key of Object.keys(now.maps)) if (!Object.keys(now.maps[key]).length) delete now.maps[key];
      if (![now.set, now.union, now.maps, now.add].some((o) => Object.keys(o).length) && !now.stamp.length) return;
      await store.saveStats(now);
      now.stamp.forEach((k) => { mine[k] = true; }); Object.assign(mine, now.set);
      for (const [k, v] of Object.entries(now.union)) mine[k] = [...(mine[k] ?? []), ...v];
      for (const [k, v] of Object.entries(now.maps)) mine[k] = { ...mine[k], ...v };
      for (const [k, v] of Object.entries(now.add)) mine[k] = { ...mine[k], ...v };
    }).catch((e) => { if (e?.code === "unavailable" && !mine) return; console.warn("лічильник вимкнено", e?.code ?? e); off = true; }); // немає інтернету: спробуємо з наступною подією
    // Вхід через Google пишемо окремо: поки правила бази старі, вона відмовить лише в цьому, а решта лічильника працює далі
    job = job.then(async () => { if (off || !signed || !mine?.src || mine.google) return; try { await store.saveStats({ ...fresh(), stamp: ["google"] }); mine.google = true; } catch (e) { signed = false; console.warn("лічильник: вхід не записано", e?.code ?? e); } });
    return job;
  }
  const map = (key, id, n) => { if (mine?.[key]?.[id] === undefined && wait.maps[key]?.[id] === undefined && size(key) >= 50) return; (wait.maps[key] ??= {})[id] = n; };
  const plus = (key, id, most) => { if (mine?.[key]?.[id] === undefined && !wait.add[key]?.[id] && size(key) >= most) return; const m = (wait.add[key] ??= {}); m[id] = (m[id] ?? 0) + 1; };
  const step = later((name, room, soon) => { if (room && !isReal(room)) return; wait.stamp.push(name); flush(soon); });
  let errors = 0;

  return {
    /** Перший екран готовий. */
    shown: safe(() => { ms ??= Math.min(600000, Math.round(performance.now())); }),
    /** Запуск після першого екрана. known: на цьому телефоні вже є столи. */
    start: safe((s, known) => {
      const host = location.hostname;
      if (came.off) keep("hat-nostat", "1");
      if (s.demo || !firebaseConfig || came.off || saved("hat-nostat") || navigator.webdriver || /^(localhost|127\.|\[::1)/.test(host)) { off = true; early.length = 0; return; }
      came.src = sourceOf(came, known);
      if (!saved("hat-src")) keep("hat-src", came.src); // база могла не прийняти запис: джерело не має загубитися
      store = s; early.splice(0).forEach((f) => f()); flush();
    }),
    step: safe(step),
    /** Увійшов через Google: лише сам факт, без пошти й імені. */
    google: safe(later(() => { signed = true; flush(); })),
    /** Накрив стіл. */
    own: safe(later((room) => { if (!isReal(room)) return; (wait.union.own ??= []).push(room.id); flush(); })),
    /** Сидить за столом, n: скільки його побажань зараз у шапці. */
    seat: safe(later((room, n) => {
      if (!isReal(room) || (wait.maps.seats?.[room.id] ?? mine?.seats?.[room.id]) === n) return;
      map("seats", room.id, n); wait.stamp.push("cat", "sat"); if (n) wait.stamp.push("wish"); flush();
    })),
    /** Кинув нове побажання. */
    wish: safe(later((room) => { if (!isReal(room)) return; plus("thrown", kyivDay(Date.now()), 30); wait.stamp.push("wish"); flush(); })),
    /** Побачив відкриту шапку. Пишемо з випадковою затримкою, щоб опівночі не заважати розподілу. */
    opened: safe((room, now) => { if (off || !isReal(room)) return; const s = Math.max(0, Math.round((now - room.drawAt) / 1000)); setTimeout(safe(later(() => { map("open", room.id, s); flush(); })), 5000 + Math.random() * 55000); }),
    error: safe(later((e) => { if (++errors > 30) return; plus("err", errorKey(e, kyivDay(Date.now())), 10); flush(); })),
    /** Гість переходить до свого акаунта Google: чекаємо щонайбільше півтори секунди. */
    moved: async () => { try { if (off || !store) return; clearTimeout(timer); wait.set.moved = true; await Promise.race([send(), new Promise((r) => setTimeout(r, 1500))]); } catch { /* гра важливіша */ } },
  };
}
