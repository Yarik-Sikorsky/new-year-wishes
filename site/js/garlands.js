// Гірлянди під стелею: форма вогників і їхнє світло. Де висять, рахує garland() у paint.js. Номер 0 звичайна, її малює paint.js.
// Номери лежать у базі: не переставляй, нові додавай у кінець.
import { INK, drawGarland, glow, mix, on } from "./paint.js";
import { O, S, put } from "./brush.js";

const TAU = Math.PI * 2;
export const GARLANDS = ["Лампочки", "Зірочки", "Сердечка", "Лапки", "Рибки", "Прапорці", "Мандарини", "Сніжинки", "Ліхтарики", "Шкарпетки", "Кульки", "Бурульки", "Хвойна", "Сосиски", "Перчики", "Дзвіночки"];
const hook = (g, d = 6) => S(g, `M0,-2 V${d}`, null, 2.2);
/** colors: по черзі. item(g, колір, номер): одна прикраса, (0, 0) місце на дроті. */
const KINDS = {
  1: { colors: ["#ffd23f", "#fff1b8", "#ffb52e"], item(g, c) { hook(g); S(g, "M0,2 L3.7,9.5 L12,10.4 L6,16 L7.7,24 L0,20 L-7.7,24 L-6,16 L-12,10.4 L-3.7,9.500Z", c, 2.4); } },
  2: { colors: ["#e8343c", "#ff8fb0", "#fff0f0"], item(g, c) { hook(g); S(g, "M0,25 C-20,11 -11,-2 0,7 C11,-2 20,11 0,25Z", c, 2.4); } },
  3: { colors: ["#ff9f5a", "#f7c3cf", "#fff0d8", "#9fd0e8"], item(g, c) { hook(g, 4); for (const [x, y] of [[-9, 10], [-3.4, 5.5], [3.4, 5.5], [9, 10]]) O(g, x, y, 3.3, 4.1, c, 2); S(g, "M0,11 Q9,12 9,19 Q8,25 0,22 Q-8,25 -9,19 Q-9,12 0,11Z", c, 2.4); } },
  4: { colors: ["#5fb8e8", "#ff9f5a", "#8fe0c0", "#ffd23f"], item(g, c) { hook(g, 3); S(g, "M0,2 Q12,12 2,24 L8,31 H-8 L-2,24 Q-12,12 0,2Z", c, 2.4); O(g, 2.6, 10, 1.5, 1.7, INK); S(g, "M-4,15 q4,3 8,0 M-3,20 q3,2.5 6,0", null, 1.5); } },
  5: { colors: ["#3f7fe0", "#ffd23f"], item(g, c) { S(g, "M-13,-1 H13 L0,25Z", c, 2.4); S(g, "M-7,5 H7", null, 1.8, "#ffffff99"); } },
  6: { colors: ["#ff9524", "#ffab42"], item(g, c) { O(g, 0, 14, 11, 10, c, 2.4); S(g, "M0,5 Q8,-3 13,3 Q7,8 0,5Z", "#4aa05c", 1.8); S(g, "M-6,11 q1.5,-3 4,-3.5", null, 2, "#ffffffbb"); } },
  7: { colors: ["#ffffff", "#cfe8ff"], item(g, c) { hook(g, 3); for (const [w, q] of [[5.4, INK], [2.6, c]]) for (let k = 0; k < 3; k++) put(g, 0, 14, 1, () => S(g, "M0,-11 V11 M-4,-8.5 L0,-4.5 L4,-8.5 M-4,8.5 L0,4.5 L4,8.5", null, w, q), (k * TAU) / 6); } },
  8: { colors: ["#e8343c", "#ffb52e", "#ff7a4a"], item(g, c) { hook(g); O(g, 0, 15, 12, 10.5, c, 2.4); S(g, "M-5,6 Q-9,15 -5,24 M5,6 Q9,15 5,24 M0,5 V25", null, 1.4, "#00000055"); S(g, "M-5,5 H5 M-5,25 H5", null, 3.4); S(g, "M0,26 V32", null, 2.4, "#ffd23f"); } },
  9: { colors: ["#d8343c", "#2f8f62", "#3f7fe0"], item(g, c, i) { put(g, 0, 0, 1, () => { g.scale(i % 2 ? -1 : 1, 1); hook(g, 3); S(g, "M-6,6 H5 V16 Q14,18 13,23 Q11,28 2,26 Q-6,24 -6,17Z", c, 2.4); S(g, "M-8,2 H7 V9 H-8Z", "#fffaf0", 2.2); S(g, "M-5,13 H4", null, 1.8, "#ffffffaa"); }); } },
  10: { colors: ["#d8343c", "#ffb52e", "#7a5cff", "#2fae8a"], item(g, c) { S(g, "M-3.5,0 H3.5 V6 H-3.500Z", "#e8c868", 2); O(g, 0, 16, 10.5, 10.5, c, 2.4); S(g, "M-5.5,13 q1.5,-4 5,-4.5", null, 2.6, "#ffffffcc"); } },
  11: { colors: ["#dff2ff", "#a8d8ff", "#ffffff"], item(g, c, i) { const l = [20, 31, 25, 34, 22][i % 5]; S(g, `M-13,-1 H13 L10,${l * 0.7} L6,8 L0.5,${l} L-5,8 L-9,${l * 0.55}Z`, c, 2); S(g, `M-1,3 L0,${l * 0.6}`, null, 1.8, "#ffffff"); } },
  12: { colors: ["#e8343c", "#ffd23f", "#ff7a4a"], pine: true, item(g, c) { O(g, 0, 11, 6.5, 6.5, c, 2.4); S(g, "M-3,9 q1,-2.5 3,-2.5", null, 1.8, "#ffffffcc"); } },
  13: { colors: ["#c8503c", "#e07a4c"], item(g, c, i) { hook(g, 4); put(g, 0, 14, 1, () => { S(g, "M-12,-3 Q0,6 12,-3", null, 14.5); S(g, "M-12,-3 Q0,6 12,-3", null, 10, c); S(g, "M-9,-4 Q0,2 9,-4", null, 2, "#ffffff88"); }, i % 2 ? 0.16 : -0.16); } },
  14: { colors: ["#e02c2c", "#f0483a", "#c81f28"], item(g, c, i) { g.save(); g.scale(i % 2 ? -1 : 1, 1); S(g, "M-5,4 Q0,1 5,4 Q8,18 -7,30 Q-3,16 -5,4Z", c, 2.4); S(g, "M-6,5 Q0,-2 6,5 Q0,8 -6,5Z M0,1 q0,-4 3,-5", "#3f9a4a", 2); S(g, "M1,9 q1,6 -2,10", null, 1.8, "#ffffff99"); g.restore(); } },
  15: { colors: ["#ffd23f", "#ffe48a"], item(g, c) { hook(g, 4); O(g, 0, 25, 3.4, 3.4, "#a8641c", 2); S(g, "M-11,23 Q-7,19 -7,12 Q-7,4 0,4 Q7,4 7,12 Q7,19 11,23Z", c, 2.4); S(g, "M-3.5,12 q0,-4 3,-5", null, 2, "#ffffffcc"); } },
};
const colorOf = (kind, i) => kind.colors[i % kind.colors.length];
/** Дріт і прикраси без світла. lights: те, що дав garland(). */
export function drawGarlandOf(g, id, lights) {
  const kind = KINDS[id]; if (!kind) return on(g, null, () => drawGarland(lights));
  const { n, w, y, bulbs } = lights, wires = Array.from({ length: n }, (_, i) => `M${i * w},${y} Q${(i + 0.5) * w},${y + 38} ${(i + 1) * w},${y}`).join(" ");
  if (kind.pine) { S(g, wires, null, 5.5, "#2f6b46"); for (let i = 0; i < n; i++) for (let t = 0.01; t < 1; t += 5 / w) { const x = (i + t) * w, q = y + 76 * t * (1 - t), k = Math.round(t * w / 5) % 2 ? 1 : -1; S(g, `M${x},${q} l${3 * k},${-9} M${x},${q} l${-3 * k},10`, null, 5); S(g, `M${x},${q} l${3 * k},${-9} M${x},${q} l${-3 * k},10`, null, 2.6, k > 0 ? "#3f9a62" : "#2f7a50"); } }
  else S(g, wires, null, 2.4);
  bulbs.forEach((b, i) => put(g, b.x, b.y, 1, () => kind.item(g, colorOf(kind, i), i)));
}
/** Вогник номер i: power 0 темний, 1 яскравий, зі світлом на стіні. */
export function glowOf(g, id, b, i, power) {
  const kind = KINDS[id]; if (!kind) return on(g, null, () => glow(b, power));
  const c = colorOf(kind, i), y = b.y + 14;
  g.save(); g.globalAlpha = power * 0.8; const q = g.createRadialGradient(b.x, y, 3, b.x, y, 40); q.addColorStop(0, mix(c, "#ffffff", 0.3)); q.addColorStop(0.4, c + "77"); q.addColorStop(1, c + "00"); g.fillStyle = q; g.fillRect(b.x - 40, y - 40, 80, 80); g.restore();
  put(g, b.x, b.y, 1, () => kind.item(g, power < 0.5 ? mix(mix(c, INK, 0.3), c, power * 2) : mix(c, "#ffffff", (power - 0.5) * 0.7), i));
}
