// Велика й Мала Ведмедиці біля вікна: сім дотиків у формі ковша, і сузір'я лишається на небі. Форми за справжніми зорями.
import { spark } from "./nebo.js";

const INK = "#0f0e0f", YEL = "#ffd23f", clamp = (t) => Math.min(1, Math.max(0, t)), ease = (t) => t * t * (3 - 2 * t);
// Середина в нулі, середня відстань до зір 1. Ручка ліворуч, порядок: ручка, потім ківш. body: де в сузір'ї тулуб ведмедиці.
const BEARS = {
  big: { name: "Велика Ведмедиця", short: "Велика", at: [[-1.581, 0.105], [-0.904, -0.207], [-0.441, -0.101], [0.138, -0.018], [0.378, 0.409], [1.218, 0.201], [1.192, -0.388]], body: [0.72, 0.08, -0.14, 1] },
  small: { name: "Мала Ведмедиця", short: "Мала", at: [[-1.586, -0.239], [-1.057, 0.049], [-0.386, 0.245], [0.33, 0.044], [0.559, 0.392], [1.244, -0.081], [0.895, -0.41]], body: [0.74, 0.02, -0.62, 0.86] },
};
const LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]];
const ORDERS = []; (function walk(a, rest) { if (!rest.length) ORDERS.push(a); rest.forEach((x, i) => walk([...a, x], rest.filter((_, j) => j !== i))); })([], [0, 1, 2, 3, 4, 5, 6]);
const PATH = ORDERS[0], BACK = [...PATH].reverse();
/** Наскільки сім точок схожі на ківш: 0 точно він. Місце, розмір і поворот байдужі, дзеркальний не рахується. */
function fit(p, T, orders) {
  const mx = p.reduce((s, q) => s + q.x, 0) / 7, my = p.reduce((s, q) => s + q.y, 0) / 7, q = p.map((a) => [a.x - mx, a.y - my]), size = Math.sqrt(q.reduce((s, a) => s + a[0] ** 2 + a[1] ** 2, 0) / 7);
  let best = { c: 0 }; if (size < 1) return { off: 1 };
  for (const o of orders) { let re = 0, im = 0; for (let i = 0; i < 7; i++) { const t = T[i], a = q[o[i]]; re += t[0] * a[0] + t[1] * a[1]; im += t[0] * a[1] - t[1] * a[0]; } const c = Math.hypot(re, im) / 7 / size; if (c > best.c) best = { c, re: re / 7, im: im / 7, order: o }; }
  return { ...best, off: Math.sqrt(Math.max(0, 1 - best.c ** 2)), size, x: mx, y: my };
}
/** Сім дотиків [{x, y}] → { id, off, near, x, y, re, im, from } або null. Підряд уздовж ковша можна неточно, у довільному порядку точніше. */
export function findBear(points) {
  if (points.length !== 7) return null;
  let best = null;
  for (const [orders, limit] of [[[PATH, BACK], 0.36], [ORDERS, 0.23]]) for (const id in BEARS) { const f = fit(points, BEARS[id].at, orders), k = f.off / limit; if (!best || k < best.k) best = { ...f, id, k }; }
  if (!best.order || best.size < 26) return null;
  return { ...best, ok: best.k <= 1, near: best.k <= 1.3, from: best.order.map((i) => ({ x: points[i].x, y: points[i].y })) };
}
/** Де на екрані точка сузір'я b. */
const put = (b, [x, y]) => [b.x + b.re * x - b.im * y, b.y + b.re * y + b.im * x];

/** Силует ведмедиці: м'яка біла лінія, спить усміхнена. */
function figure(g, id, a) {
  const [bx, by, turn, s] = BEARS[id].body;
  g.save(); g.translate(bx, by); g.rotate(turn); g.scale(s, s); g.lineJoin = g.lineCap = "round"; g.lineWidth = 0.045; g.strokeStyle = "#fff"; g.fillStyle = "#cfd8ff";
  const shape = new Path2D("M-0.86,-0.2 C-0.78,-0.62 -0.2,-0.66 0.2,-0.58 C0.42,-0.54 0.6,-0.6 0.74,-0.72 C0.66,-0.98 0.94,-1.08 1.04,-0.88 C1.16,-0.92 1.28,-0.9 1.38,-0.84 C1.52,-1.02 1.76,-0.86 1.64,-0.62 C1.76,-0.42 1.72,-0.12 1.5,0.02 C1.32,0.14 1.08,0.14 0.94,0.1 C0.94,0.3 0.92,0.4 0.9,0.52 L0.94,0.98 Q0.94,1.08 0.84,1.08 H0.6 Q0.5,1.08 0.49,0.98 L0.44,0.6 Q0.1,0.7 -0.26,0.6 L-0.28,0.98 Q-0.29,1.08 -0.39,1.08 H-0.64 Q-0.74,1.08 -0.75,0.98 L-0.8,0.5 C-0.92,0.3 -0.94,0.02 -0.86,-0.2Z");
  g.globalAlpha = 0.16 * a; g.fill(shape); g.globalAlpha = 0.62 * a; g.stroke(shape);
  g.stroke(new Path2D("M1.06,-0.5 q0.07,0.08 0.14,0 M1.4,-0.5 q0.07,0.08 0.14,0 M1.24,-0.17 q0.06,0.08 0.12,0 q0.06,0.08 0.12,0")); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(1.36, -0.27, 0.08, 0.055, 0, 0, 7); g.fill(); g.restore();
}
/** Сузір'я, що лишилося на небі. age: мілісекунди. a: видимість (під час тривоги тьмяніше). */
export function drawBear(g, b, age, now, calm, a = 1) {
  const t = ease(clamp(age / 700)), show = ease(clamp((age - 500) / 1200)), rest = 1 - 0.35 * clamp((age - 5000) / 2500), at = BEARS[b.id].at.map((p, i) => { const [x, y] = put(b, p); return [b.from[i].x + (x - b.from[i].x) * t, b.from[i].y + (y - b.from[i].y) * t]; });
  g.save(); g.save(); g.translate(b.x, b.y); g.transform(b.re, b.im, -b.im, b.re, 0, 0); figure(g, b.id, show * rest * a); g.restore();
  g.strokeStyle = "#fff"; g.lineCap = "round"; g.lineWidth = 2.6; g.globalAlpha = 0.8 * a; for (const [i, j] of LINES) { g.beginPath(); g.moveTo(...at[i]); g.lineTo(...at[j]); g.stroke(); }
  const flash = calm ? 0 : Math.sin(clamp(age / 1400) * Math.PI) * 9;
  at.forEach(([x, y], i) => spark(g, x, y, 17 + flash + (calm ? 0 : Math.sin(now / 420 + i * 1.9) * 2.5), i % 3 ? "#ffffff" : "#ffe9a8", a));
  g.restore();
}
/** Назва під сузір'ям, поверх снігу. */
export function drawBearName(g, b, age, W, a = 1) {
  const ys = BEARS[b.id].at.map((p) => put(b, p)[1]), size = Math.hypot(b.re, b.im), y = Math.max(...ys, b.y + size * 0.9) + 30; g.save(); g.globalAlpha = ease(clamp((age - 900) / 700)) * a; g.font = "700 15px Rubik, sans-serif"; g.textAlign = "center"; const w = g.measureText(BEARS[b.id].name).width / 2 + 10;
  g.fillStyle = "#fff"; g.shadowColor = "#070a30"; g.shadowBlur = 8; g.fillText(BEARS[b.id].name, Math.max(w, Math.min(W - w, b.x)), y); g.restore();
}
/** Зразки вгорі: які сузір'я ще можна намалювати. found: { big, small } з часом, коли знайшли. */
export function drawSamples(g, found, now, y = 90) {
  let x = 12;
  for (const id of ["big", "small"]) {
    const f = found[id], a = f ? 1 - clamp((now - f.born - 2200) / 600) : 1; if (a <= 0) continue;
    g.save(); g.globalAlpha = a; g.fillStyle = f ? YEL : "rgba(255,255,255,.17)"; g.beginPath(); g.roundRect ? g.roundRect(x, y, 98, 72, 16) : g.rect(x, y, 98, 72); g.fill();
    const c = f ? INK : "#fff", at = BEARS[id].at.map(([u, v]) => [x + 53 + u * 24, y + 28 + v * 24]); g.strokeStyle = c; g.lineWidth = 1.6; g.globalAlpha = a * 0.6; for (const [i, j] of LINES) { g.beginPath(); g.moveTo(...at[i]); g.lineTo(...at[j]); g.stroke(); }
    g.globalAlpha = a; g.fillStyle = c; for (const [u, v] of at) { g.beginPath(); g.arc(u, v, 3.2, 0, 7); g.fill(); } g.font = "700 13px Rubik, sans-serif"; g.textAlign = "center"; g.fillText(BEARS[id].short, x + 49, y + 62); g.restore(); x += 106;
  }
}
