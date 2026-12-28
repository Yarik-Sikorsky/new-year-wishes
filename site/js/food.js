// Страви, які котик бере з собою за стіл: малюнки й те, як їх їдять. Одиниці: приблизно 100 × 100, центр у (0, 0).
import { P, E, at, INK, drawLongArm, on } from "./paint.js";
const L = 6;
const varenyk = (x, y, a) => at(x, y, a, () => { P("M-21,7 Q-19,-15 0,-15 Q19,-15 21,7 Q0,15 -21,7Z", "#f7ecd0", 5); P("M-12,4 l2,-5 M-3,6 v-6 M6,6 l-1,-6 M13,4 l-3,-5", null, 3, "#c9b68a"); });
/** У базі лежить номер страви, тому порядок не змінюй, нові додавай у кінець. dish: посуд, його не відкушують, лише меншає вміст. */
export const FOODS = [
  { name: "Шаурма", acc: "шаурму", draw() { E(-13, -31, 14, 12, "#7cc35a", 5); E(17, -29, 11, 11, "#d8392f", 5); E(3, -37, 15, 12, "#a5683d", 5); P("M-25,-28 L-16,45 Q0,53 16,45 L25,-28 Q0,-18 -25,-28Z", "#f3cf90", L); P("M-9,-13 l5,13 M6,-14 l5,13", null, 4, "#b9803d"); P("M-21,6 L-16,45 Q0,53 16,45 L21,6 L10,13 L0,4 L-10,13Z", "#cdd3e0", L); P("M-6,22 l3,18 M7,20 l-1,14", null, 3, "#8d95a8"); } },
  { name: "Олів'є", acc: "олів'є", dish: 1, draw(k) { if (k > 0) at(0, 4, 0, () => { P("M-41,4 Q-36,-36 0,-38 Q36,-36 41,4Z", "#fbf0c0", L); for (const [x, y, c] of [[-22, -12, "#69b04a"], [-4, -26, "#69b04a"], [17, -20, "#69b04a"], [27, -6, "#69b04a"], [-12, -4, "#ef8a3a"], [9, -8, "#ef8a3a"], [-14, -22, "#f0a0a0"], [4, -14, "#f0a0a0"], [23, -14, "#f0a0a0"]]) E(x, y, 5, 5, c, 2.5); }, 1, k); P("M-48,2 H48 Q44,40 14,42 H-14 Q-44,40 -48,2Z", "#ffffff", L); P("M-43,16 Q0,28 43,16", null, 5, "#4b7fd0"); } },
  { name: "Піца", acc: "піцу", draw() { P("M-40,-24 Q0,-44 40,-24 L2,48Z", "#ffd35c", L); E(-13, -14, 10, 9, "#d8392f", 4); E(15, -10, 10, 9, "#d8392f", 4); E(2, 14, 9, 8, "#d8392f", 4); P("M-4,-3 l7,4 M-20,2 l5,5", null, 5, "#4f8a3f"); P("M-46,-26 Q0,-58 46,-26 Q48,-12 38,-14 Q0,-34 -38,-14 Q-48,-12 -46,-26Z", "#dd9a50", L); } },
  { name: "Вареники", acc: "вареники", dish: 1, draw(k) { E(0, 24, 50, 18, "#ffffff", L); E(0, 22, 36, 10, null, 3, "#d8392f"); const n = Math.round(k * 5); [[-22, 16, -0.1], [22, 16, 0.1], [0, 20, 0], [-11, -2, -0.15], [12, -3, 0.15]].slice(0, n).forEach((a) => varenyk(...a)); if (n > 3) P("M-10,-16 Q0,-28 12,-16 Q20,-6 10,-5 Q0,2 -8,-6 Q-18,-8 -10,-16Z", "#fffdf5", 4); } },
  { name: "Оселедець", acc: "оселедця", dish: 1, draw(k) { E(0, 20, 50, 19, "#ffffff", L); const full = k > 0.5; if (full) P("M-34,10 Q-10,-16 20,4 L38,-10 Q36,8 40,22 L20,12 Q-8,30 -34,10Z", "#8fb3cc", L); else { P("M-20,10 H26 M-8,0 V20 M4,-1 V21 M16,1 V19 M26,10 L38,-4 M26,10 L38,22", null, 4.5, "#6d7480"); E(-24, 10, 12, 10, "#8fb3cc", 5); } E(-24, 8, 3.5, 3.5, INK); if (full) for (const x of [-6, 7, 19]) E(x, 6, 8, 7, null, 4, "#c98fd0"); } },
  { name: "Канапка", acc: "канапку", draw() { P("M-45,8 Q-46,-10 -28,-12 H28 Q46,-10 45,8 L39,27 Q0,34 -39,27Z", "#e6ad66", L); P("M-40,-6 Q0,-20 40,-6 Q42,4 30,2 Q24,12 16,3 H-20 Q-28,12 -32,2 Q-42,4 -40,-6Z", "#fff0a8", 4); for (const [x, y] of [[-26, -13], [-13, -17], [0, -18], [13, -17], [26, -13], [-19, -25], [-6, -29], [7, -29], [20, -25]]) { E(x, y, 8, 8, "#f0532d", 4); E(x - 2, y - 2.5, 2, 2, "#ffd8c4"); } P("M2,-34 q2,-14 14,-16 M8,-44 l-7,-4", null, 5, "#4f8a3f"); } },
  { name: "Торт", acc: "торт", draw() { P("M-44,-8 L42,-18 V28 Q0,42 -44,38Z", "#fbe3c0", L); P("M-44,8 L42,-2 M-44,23 L42,13", null, 6, "#e0576a"); P("M-46,-8 Q-20,-34 12,-40 L44,-20 Q44,-8 34,-13 Q28,0 18,-10 Q8,4 -2,-7 Q-12,8 -24,-4 Q-36,8 -46,-8Z", "#ff9db0", L); E(10, -43, 11, 11, "#d8392f", 5); P("M12,-53 q3,-9 11,-9", null, 4, "#4f8a3f"); } },
  { name: "Какао", acc: "какао", dish: 1, draw(k) { P("M30,-14 q28,4 26,22 q-3,20 -29,16", null, 15); P("M30,-14 q28,4 26,22 q-3,20 -29,16", null, 5, "#ff6b57"); P("M-36,-22 L-32,34 Q0,48 32,34 L36,-22Z", "#ff6b57", L); E(0, -22, 36, 11, "#ffe9dc", L); if (k > 0) E(0, -20, 28 * (0.7 + 0.3 * k), 7, "#6b4030"); if (k > 0.5) { E(-10, -25, 9, 7, "#ffffff", 4); E(9, -24, 9, 7, "#ffd9e0", 4); P("M-10,-42 q-7,-8 0,-15 M8,-42 q7,-8 0,-15", null, 4, "#ffffff"); } P("M-16,4 l8,8 l8,-8 l8,8 l8,-8", null, 5, "#fff"); } },
  { name: "Мандарин", acc: "мандарин", draw() { E(0, 8, 41, 35, "#f0922e", L); P("M-26,0 Q-20,-12 -8,-15", null, 6, "#ffc27a"); P("M0,-24 Q8,-50 38,-48 Q34,-24 0,-24Z", "#4f8a3f", 5); } },
  { name: "Пряник", acc: "пряника", draw() { P("M-14,-10 L-40,-4 Q-50,8 -38,14 L-17,12 L-26,38 Q-22,52 -8,46 L0,30 L8,46 Q22,52 26,38 L17,12 L38,14 Q50,8 40,-4 L14,-10Z", "#b9713a", L); E(0, -28, 23, 21, "#b9713a", L); E(-8, -31, 3, 4, INK); E(8, -31, 3, 4, INK); P("M-9,-21 Q0,-13 9,-21", null, 4, "#fff"); E(0, 0, 4, 4, "#d8392f"); E(0, 13, 4, 4, "#2fcf9a"); P("M-34,1 l5,5 l4,-5 M34,1 l-5,5 l-4,-5 M-19,36 l6,3 M19,36 l-6,3", null, 4, "#fff"); } },
  { name: "Цукерка", acc: "цукерку", draw() { P("M-22,0 L-48,-20 L-42,0 L-48,22Z M22,0 L48,-20 L42,0 L48,22Z", "#ffc93c", L); E(0, 0, 28, 26, "#e0576a", L); P("M-14,-20 Q2,0 -10,22 M8,-24 Q24,0 12,23", null, 6, "#fff"); } },
  { name: "Компот", acc: "компот", dish: 1, draw(k) { P("M8,-20 L22,-54 L36,-58", null, 11); P("M8,-20 L22,-54 L36,-58", null, 4, "#ff6b57"); P("M-30,-30 L-23,42 H23 L30,-30Z", "#ffffffcc", L); if (k > 0) { const y = 38 - 58 * k, w = 23 + (38 - y) * 0.09; P(`M${-w},${Math.round(y)} L-20,38 H20 L${w},${Math.round(y)}Z`, "#c93a55"); if (k > 0.3) { E(-7, 26, 8, 8, "#7c1f33", 3); E(9, 22, 8, 8, "#7c1f33", 3); } } P("M-30,-30 L-23,42 H23 L30,-30Z", null, L); } },
];
export const isFood = (n) => Number.isInteger(n) && n >= 0 && n < FOODS.length;
const BITES = [[34, -36, 25], [-2, -40, 27], [-34, -18, 26], [18, 2, 26]];
const cache = new Map();
/** Картинка страви з bites укусами (0…3). q: скільки пікселів на одиницю. */
function sprite(id, bites, q) {
  const key = [id, bites, q].join(); if (cache.has(key)) return cache.get(key);
  const c = document.createElement("canvas"), g = c.getContext("2d"), f = FOODS[id]; c.width = c.height = Math.ceil(140 * q); g.scale(q, q); g.translate(70, 72);
  on(g, 1, () => f.draw(1 - bites / 3));
  if (!f.dish) for (const [x, y, r] of BITES.slice(0, bites)) {
    g.globalCompositeOperation = "destination-out"; for (const [a, b, z] of [[0, 0, r], [-r * 0.6, r * 0.5, r * 0.5], [r * 0.5, r * 0.6, r * 0.5]]) { g.beginPath(); g.arc(x + a, y + b, z, 0, 7); g.fill(); }
    g.globalCompositeOperation = "source-over";
  }
  cache.set(key, c); return c;
}
/** x, y: центр; size: ширина ста одиниць. */
export function drawFood(ctx, id, bites, x, y, size, a = 0) {
  if (!isFood(id) || (bites >= 3 && !FOODS[id].dish)) return;
  const m = ctx.getTransform(), px = Math.hypot(m.a, m.b) * size / 100, q = Math.max(0.5, Math.ceil(px * 4) / 4), k = size / 100;
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.drawImage(sprite(id, bites, q), -70 * k, -72 * k, 140 * k, 140 * k); ctx.restore();
}
/** Як їдять: t у секундах. lift: лапка біля рота, bites: скільки відкушено, mood: обличчя, crumbs: 0…1 після укусу. */
export const MEAL = 3.6;
export function mealAt(t) {
  const e = (a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
  const at = [0.75, 1.45, 2.15], bites = at.filter((b) => t >= b).length, last = at.filter((b) => t >= b).pop();
  const next = at.find((b) => t < b), open = next !== undefined && next - t < 0.28;
  return { lift: e(0.1, 0.55) * (1 - e(2.7, 3.2)), bites, mood: open ? "meow" : bites ? (t > 2.6 ? "love" : "purr") : null, crumbs: last === undefined ? 1 : (t - last) / 0.6, chew: bites && !open && t < 2.7 ? Math.sin(t * 22) * 2.5 : 0 };
}
export function drawCrumbs(ctx, x, y, p, s, color = "#e6ad66") {
  if (p >= 1) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, (1 - p) * 2); ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 3 * s;
  for (let i = 0; i < 7; i++) { const a = -2.8 + i * 0.42, r = (30 + (i % 3) * 16) * p * s; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r + 90 * p * p * s, (5 + (i % 2) * 3) * s, 0, 7); ctx.stroke(); ctx.fill(); }
  ctx.restore();
}
/** Лапка зі стравою, в одиницях кота. dir: ліва чи права, m: що каже mealAt. Повертає центр страви. */
export const IDLE = { lift: 0, bites: 0, mood: null, crumbs: 1, chew: 0 };
export function drawHeld(ctx, look, dir, id, m = IDLE, size = 105) {
  const hand = [dir * (122 - 74 * m.lift), 232 - 62 * m.lift], x = hand[0] + dir * 2, y = hand[1] - 46;
  drawFood(ctx, id, m.bites, x, y, size, dir * (0.12 - 0.32 * m.lift));
  on(ctx, null, () => drawLongArm(look, [dir * 84, 330], hand, -6, 0.92));
  drawCrumbs(ctx, dir * 14, 128, m.crumbs, 1);
  return [x, y];
}
