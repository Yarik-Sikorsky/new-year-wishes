// Своя кімната: з чого складається і як намалювати. Сама не малює: стіни у walls.js, речі у props.js.
// Вигляд столу: п'ять номерів [кімната, стіл, дерево, шапка, гірлянда]. Номери лежать у базі: не переставляй, нові додавай у кінець.
import { garland, on } from "./paint.js";
import { drawOutside, drawSash, drawSky, windowAt } from "./view.js";
import { clip, lin } from "./brush.js";
import { WALLS } from "./walls.js";
import { drawHatOf, drawTableOf, drawTreeOf } from "./props.js";
import { GARLANDS, drawGarlandOf, glowOf } from "./garlands.js";
export { GARLANDS, drawGarlandOf, drawHatOf, drawTableOf, drawTreeOf, glowOf };

export const ROOMS = ["Вітальня", "Укрзалізниця", "Нова пошта", "Укрпошта", "Бліндаж", "Хата", "Незламність", "Заправка", "Котомаркет", "Усе по 5", "Затишок", "Книгарня", "Кухня", "Червоний вечір", "Дощ і гітара", "Детектив", "Качалка", "Лабораторія", "Холодильник", "Клас", "Лазня", "Лофт", "Modern Expo"];
export const TABLES = ["Жовтий", "Дерев'яний", "Вишиванка", "У клітинку", "Ящики", "Космічний", "Піца", "Офісний", "Парта", "Більярд", "Кавун", "Сир", "Теніс", "Мапа скарбів"];
export const TREES = ["Ялинка", "Засніжена", "Польова", "Калина", "Пальма", "Кактус", "Гілка", "Дряпка", "Зі стікерів", "З книжок", "Із шин", "Піксельна", "З гантелей", "Фікус", "Шаурма"];
export const HATS = ["Капелюх", "Ковпак", "Вушанка", "В'язана", "Кухарська", "Лазнева", "Детективна", "Випускна", "Кашкет", "Бейсболка", "Лабораторна", "Берет", "Чарівна", "Флісова", "Козацька", "Газетна", "З ліхтариком"];

/** Готові набори: назва, вигляд. Українські кімнати перші. */
export const KITS = [
  ["Укрзалізниця", [1, 13, 0, 8, 1]],
  ["Нова пошта", [2, 1, 0, 9, 10]],
  ["Укрпошта", [3, 1, 0, 15, 2]],
  ["Бліндаж", [4, 4, 2, 13, 5]],
  ["Хата", [5, 2, 3, 14, 14]],
  ["Незламність", [6, 1, 0, 16, 0]],
  ["Заправка", [7, 5, 0, 9, 13]],
  ["Котомаркет", [8, 3, 0, 4, 4]],
  ["Усе по 5", [9, 0, 13, 1, 9]],
  ["Вітальня", [0, 0, 0, 0, 0]],
  ["Затишок", [10, 1, 1, 3, 12]],
  ["Книгарня", [11, 1, 9, 12, 1]],
  ["Кухня", [12, 3, 0, 4, 6]],
  ["Червоний вечір", [13, 1, 13, 0, 8]],
  ["Дощ і гітара", [14, 1, 6, 11, 0]],
  ["Детектив", [15, 1, 13, 6, 0]],
  ["Качалка", [16, 12, 12, 9, 3]],
  ["Лабораторія", [17, 5, 11, 10, 10]],
  ["Холодильник", [18, 11, 14, 2, 7]],
  ["Клас", [19, 8, 9, 7, 15]],
  ["Лазня", [20, 10, 6, 5, 12]],
  ["Лофт", [21, 1, 0, 3, 12]],
  ["Modern Expo", [22, 7, 0, 9, 10]],
];

const LISTS = [ROOMS, TABLES, TREES, HATS, GARLANDS];
/** Вигляд для бази: «4.4.2.13.5». */
export const styleCode = (style) => style.join(".");
/** Вигляд із бази. Незнайомий номер, старий стіл чи будь-що дивне дає звичайну кімнату. */
export function styleFrom(code) {
  const list = typeof code === "string" && /^\d{1,2}(\.\d{1,2}){3,4}$/.test(code) ? code.split(".").map(Number) : [];
  return LISTS.map((names, i) => (list[i] < names.length ? list[i] : 0));
}

/** Чи є в кімнати світло від ламп (шар drawMood). */
export const isLit = (id) => id > 0;
/** Висота гірлянди: над вивісками вона висить вище. */
export const hangOf = (id, y) => (WALLS[id]?.high ? y - 16 : y);
/** Де вікно, поля як у windowAt. */
export function paneOf(id, W, hang) {
  const o = windowAt(W, hang); if (!id) return o;
  const p = WALLS[id].pane(W, hang, o.wide); return { ...o, ...p, x: p.x ?? W / 2 - p.w / 2, h: p.bottom - p.y };
}
const glass = (g, o) => { if (o.path) o.path(g, o); else { g.beginPath(); g.rect(o.x, o.y, o.w, o.h); } };
/** Нижній шар: стіна й нерухомий вид за вікном. */
export function drawBack(g, id, W, o) {
  if (!id) return drawOutside(g, o);
  WALLS[id].wall(g, W, o); clip(g, () => glass(g, o), () => WALLS[id].view(g, o));
}
/** Лише вид надвір, без стіни. */
export function drawView(g, id, o) {
  if (!id) return drawOutside(g, o);
  const up = raised(id, o), { view, earth } = WALLS[id]; view(g, up);
  if (earth) { g.fillStyle = earth; g.fillRect(o.x, up.bottom - 1, o.w, o.bottom - up.bottom + 1); }
}
/** Вид біля вікна: земля вище, щоб її не закривали котики. Місто й ліс піднімають себе самі (lift). */
export const raised = (id, o) => { const up = WALLS[id]?.earth ? (o.lift ?? 0) * 0.8 : 0; return up ? { ...o, bottom: o.bottom - up, h: o.h - up, lift: 0 } : o; };
/** Рухоме за склом (поїзд їде) і перед вікном (пара в лазні). */
export function drawLive(g, id, o, sec) {
  WALLS[id]?.live?.(g, o, sec); if (WALLS[id]?.live && o.lift === 0) { g.fillStyle = WALLS[id].earth; g.fillRect(o.x, o.bottom - 1.5, o.w, 3); } // без рисочки там, де земля стикається зі снігом
}
export const drawFront = (g, id, o, sec, W) => WALLS[id]?.front?.(g, o, sec, W);
/** Рама й те, що висить перед нею. */
export const drawFrameOf = (g, id, W, o) => (id ? WALLS[id].frame(g, W, o) : drawSash(g, o));
/** Шар світла: множиться на кімнату й меблі, але не на котиків. Біля ламп тепло, по кутках темно. */
export function drawMood(g, id, W, H, o) {
  const { shade, lights } = WALLS[id].mood(W, o); g.fillStyle = lin(g, 0, 0, 0, H, ...shade); g.fillRect(0, 0, W, H);
  if (o.wide) lights.push([W / 2 + 430, 300, 430, "#fff0dc"]);
  for (const [x, y, r, c] of lights) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(0.45, c + "b8"); q.addColorStop(1, c + "00"); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
}

/** Маленька картинка для вибору. kind: kit, table, tree, hat чи garland. */
export function thumb(kind, set) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), W = kind === "tree" ? 640 : 400, w = 132, h = 100; c.width = w * 2; c.height = h * 2; g.scale(2, 2);
  const [k, x, y] = { kit: [0.33, 0, -60], garland: [0.62, -95, -36], table: [0.44, -50, -452], tree: [0.36, -271, -82], hat: [0.74, -111, -480] }[kind]; g.scale(k, k); g.translate(x, y); g.fillStyle = set[0] ? "#1c1016" : "#7a5cff"; g.fillRect(0, -100, W, 1100);
  const [id, table, tree, hat, wire] = set, cord = hangOf(id, 66), o = paneOf(id, W, cord);
  on(g, 29, () => { drawBack(g, id, W, o); drawLive(g, id, o, 3.1); drawSky(g, o, 2.4, false, -1, 1); drawFrameOf(g, id, W, o); drawGarlandOf(g, wire, garland(W, cord)); });
  drawTreeOf(g, tree, W); drawTableOf(g, table, W, 844); drawHatOf(g, hat, W / 2, 544, 6);
  if (isLit(id)) { const m = document.createElement("canvas"); m.width = W; m.height = 844; drawMood(m.getContext("2d"), id, W, 844, o); g.globalCompositeOperation = "multiply"; g.globalAlpha = 0.6; g.drawImage(m, 0, 0); }
  return c;
}
