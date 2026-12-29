// Сузір'я біля вікна: намалюєте дотиками потрібну форму, і воно лишається на небі. Форми за справжніми зорями.
import { spark } from "./nebo.js";

const INK = "#0f0e0f", YEL = "#ffd23f", clamp = (t) => Math.min(1, Math.max(0, t)), ease = (t) => t * t * (3 - 2 * t);
const BEAR = "M-0.86,-0.2 C-0.78,-0.62 -0.2,-0.66 0.2,-0.58 C0.42,-0.54 0.6,-0.6 0.74,-0.72 C0.66,-0.98 0.94,-1.08 1.04,-0.88 C1.16,-0.92 1.28,-0.9 1.38,-0.84 C1.52,-1.02 1.76,-0.86 1.64,-0.62 C1.76,-0.42 1.72,-0.12 1.5,0.02 C1.32,0.14 1.08,0.14 0.94,0.1 C0.94,0.3 0.92,0.4 0.9,0.52 L0.94,0.98 Q0.94,1.08 0.84,1.08 H0.6 Q0.5,1.08 0.49,0.98 L0.44,0.6 Q0.1,0.7 -0.26,0.6 L-0.28,0.98 Q-0.29,1.08 -0.39,1.08 H-0.64 Q-0.74,1.08 -0.75,0.98 L-0.8,0.5 C-0.92,0.3 -0.94,0.02 -0.86,-0.2Z";
const BEAR_FACE = "M1.06,-0.5 q0.07,0.08 0.14,0 M1.4,-0.5 q0.07,0.08 0.14,0 M1.24,-0.17 q0.06,0.08 0.12,0 q0.06,0.08 0.12,0", LADLE = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]];
// at: зорі в тому порядку, як їх зручно торкатися; середня відстань від середини 1. body: де й під яким кутом силует. low: наскільки він сягає вниз. Нове дописуй у кінець.
const SKY = {
  big: { name: "Велика Ведмедиця", short: "Велика", at: [[-1.581, 0.105], [-0.904, -0.207], [-0.441, -0.101], [0.138, -0.018], [0.378, 0.409], [1.218, 0.201], [1.192, -0.388]], lines: LADLE, body: [0.72, 0.08, -0.14, 1], shape: BEAR, face: BEAR_FACE, nose: [1.36, -0.27], low: 1 },
  small: { name: "Мала Ведмедиця", short: "Мала", at: [[-1.586, -0.239], [-1.057, 0.049], [-0.386, 0.245], [0.33, 0.044], [0.559, 0.392], [1.244, -0.081], [0.895, -0.41]], lines: LADLE, body: [0.74, 0.02, -0.62, 0.86], shape: BEAR, face: BEAR_FACE, nose: [1.36, -0.27], low: 1 },
  cas: { name: "Кассіопея", short: "Кассіопея", at: [[-1.409, -0.325], [-0.615, 0.218], [0.037, -0.088], [0.743, 0.521], [1.243, -0.325]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]], inOrder: true, // корона цариці
    shape: "M-1.2,1.02 L-1.62,-0.52 L-0.68,0 L0,-0.68 L0.74,0.18 L1.52,-0.58 L1.2,1.02 Q0,1.2 -1.2,1.02Z", face: "M-1.13,0.76 Q0,0.94 1.15,0.76 M-1.74,-0.62 a0.12,0.12 0 1 0 0.24,0 a0.12,0.12 0 1 0 -0.24,0 M-0.12,-0.8 a0.12,0.12 0 1 0 0.24,0 a0.12,0.12 0 1 0 -0.24,0 M1.42,-0.68 a0.12,0.12 0 1 0 0.24,0 a0.12,0.12 0 1 0 -0.24,0", low: 1.15 },
  ori: { name: "Оріон", short: "Оріон", at: [[-0.706, -1.253], [0.396, -1.092], [0.144, -0.114], [-0.01, 0.018], [-0.176, 0.126], [-0.43, 1.266], [0.782, 1.05]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [4, 5], [5, 6], [6, 2]], // кіт із поясом
    shape: "M-0.86,1.56 C-1.02,0.5 -1.12,-0.6 -1.06,-1.3 C-1.08,-1.6 -1.1,-1.9 -1.08,-2.14 Q-1.06,-2.24 -0.96,-2.17 L-0.64,-1.9 Q-0.2,-1.97 0.2,-1.8 L0.58,-2 Q0.69,-2.05 0.69,-1.93 C0.69,-1.7 0.7,-1.4 0.7,-1.1 C0.8,-0.4 1.06,0.5 1.16,1.36 Q0.2,1.64 -0.86,1.56Z", face: "M-0.62,-1.58 q0.09,0.1 0.18,0 M0.08,-1.5 q0.09,0.1 0.18,0 M-0.3,-1.3 q0.06,0.08 0.12,0 q0.06,0.08 0.12,0 M-1.04,0.42 Q0,0.4 0.86,-0.3 M-1.05,0.16 Q-0.1,0.12 0.8,-0.56", nose: [-0.18, -1.38], low: 1.7 },
  cyg: { name: "Лебідь", short: "Лебідь", at: [[-1.101, -0.045], [-0.378, 0.059], [0.476, -0.017], [1.555, -0.045], [-0.324, -0.933], [-0.228, 0.982]], lines: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]],
    shape: "M-1.42,-0.2 C-1.05,-0.24 -0.82,-0.22 -0.64,-0.16 C-0.86,-0.5 -0.9,-1 -0.52,-1.32 C-0.28,-0.95 0.06,-0.55 0.24,-0.18 C0.6,-0.12 0.95,-0.12 1.3,-0.18 C1.42,-0.28 1.6,-0.26 1.68,-0.13 L1.98,-0.04 L1.68,0.03 C1.58,0.13 1.42,0.12 1.3,0.05 C0.95,0.06 0.6,0.12 0.24,0.2 C0.1,0.62 -0.14,1.04 -0.36,1.38 C-0.78,1.06 -0.8,0.5 -0.62,0.18 C-0.82,0.24 -1.1,0.22 -1.42,0.14 L-1.26,-0.02Z", face: "M-0.62,-0.5 Q-0.42,-0.42 -0.2,-0.5 M-0.55,0.55 Q-0.36,0.48 -0.14,0.58", low: 1.35 },
};
export const ALL = Object.keys(SKY), nameOf = (id) => SKY[id].name;
const ORDERS = {}; const orders = (n) => (ORDERS[n] ??= (() => { const out = []; (function walk(a, rest) { if (!rest.length) out.push(a); rest.forEach((x, i) => walk([...a, x], rest.filter((_, j) => j !== i))); })([], [...Array(n).keys()]); return out; })());
/** Наскільки точки схожі на сузір'я: 0 точно воно. Місце, розмір і поворот байдужі, дзеркальне не рахується. */
function fit(p, T, list) {
  const n = p.length, mx = p.reduce((s, q) => s + q.x, 0) / n, my = p.reduce((s, q) => s + q.y, 0) / n, q = p.map((a) => [a.x - mx, a.y - my]), size = Math.sqrt(q.reduce((s, a) => s + a[0] ** 2 + a[1] ** 2, 0) / n);
  let best = { c: 0 }; if (size < 26) return { off: 1 };
  for (const o of list) { let re = 0, im = 0; for (let i = 0; i < n; i++) { const t = T[i], a = q[o[i]]; re += t[0] * a[0] + t[1] * a[1]; im += t[0] * a[1] - t[1] * a[0]; } const c = Math.hypot(re, im) / n / size; if (c > best.c) best = { c, re: re / n, im: im / n, order: o }; }
  return { ...best, off: Math.sqrt(Math.max(0, 1 - best.c ** 2)), x: mx, y: my };
}
/** Дотики [{x, y}] → { id, ok, near, x, y, re, im, from } або null: сузір'я з такою самою кількістю зір. Підряд можна неточно, у довільному порядку точніше. */
export function findSky(points) {
  let best = null; const n = points.length;
  for (const id of ALL) {
    if (SKY[id].at.length !== n) continue; const all = orders(n);
    for (const [list, limit] of [[[all[0], all[all.length - 1]], SKY[id].inOrder ? 0.27 : 0.35], ...(SKY[id].inOrder ? [] : [[all, 0.23]])]) { const f = fit(points, SKY[id].at, list), k = f.off / limit; if (f.order && (!best || k < best.k)) best = { ...f, id, k }; }
  }
  return best && { ...best, ok: best.k <= 1, near: best.k <= 1.3, from: best.order.map((i) => ({ x: points[i].x, y: points[i].y })) };
}
/** Де на екрані точка сузір'я b. */
const put = (b, [x, y]) => [b.x + b.re * x - b.im * y, b.y + b.re * y + b.im * x];

/** Силует: м'яка біла лінія. */
function figure(g, id, a) {
  const { body: [bx, by, turn, s] = [0, 0, 0, 1], shape, face, nose } = SKY[id], way = new Path2D(shape);
  g.save(); g.translate(bx, by); g.rotate(turn); g.scale(s, s); g.lineJoin = g.lineCap = "round"; g.lineWidth = 0.045; g.strokeStyle = "#fff"; g.fillStyle = "#cfd8ff";
  g.globalAlpha = 0.16 * a; g.fill(way); g.globalAlpha = 0.62 * a; g.stroke(way); g.stroke(new Path2D(face)); if (nose) { g.fillStyle = "#fff"; g.beginPath(); g.ellipse(...nose, 0.08, 0.055, 0, 0, 7); g.fill(); } g.restore();
}
/** Сузір'я, що лишилося на небі. age: мілісекунди. a: видимість (під час тривоги тьмяніше). */
export function drawFound(g, b, age, now, calm, a = 1) {
  const t = ease(clamp(age / 700)), show = ease(clamp((age - 500) / 1200)), rest = 1 - 0.35 * clamp((age - 5000) / 2500), at = SKY[b.id].at.map((p, i) => { const [x, y] = put(b, p); return [b.from[i].x + (x - b.from[i].x) * t, b.from[i].y + (y - b.from[i].y) * t]; });
  g.save(); g.save(); g.translate(b.x, b.y); g.transform(b.re, b.im, -b.im, b.re, 0, 0); figure(g, b.id, show * rest * a); g.restore();
  g.strokeStyle = "#fff"; g.lineCap = "round"; g.lineWidth = 2.6; g.globalAlpha = 0.8 * a; for (const [i, j] of SKY[b.id].lines) { g.beginPath(); g.moveTo(...at[i]); g.lineTo(...at[j]); g.stroke(); }
  const flash = calm ? 0 : Math.sin(clamp(age / 1400) * Math.PI) * 9;
  const r = Math.max(8, Math.min(17, Math.hypot(b.re, b.im) * 0.26)); at.forEach(([x, y], i) => spark(g, x, y, r + flash + (calm ? 0 : Math.sin(now / 420 + i * 1.9) * 2.5), i % 3 ? "#ffffff" : "#ffe9a8", a));
  g.restore();
}
/** Назва під сузір'ям, поверх снігу. */
export function drawName(g, b, age, W, a = 1) {
  const { at, name, low } = SKY[b.id], y = Math.min(556, Math.max(...at.map((p) => put(b, p)[1]), b.y + Math.hypot(b.re, b.im) * low) + 24); g.save(); g.globalAlpha = ease(clamp((age - 900) / 700)) * a; g.font = "700 15px Rubik, sans-serif"; g.textAlign = "center"; const w = g.measureText(name).width / 2 + 10;
  g.fillStyle = "#fff"; g.shadowColor = "#070a30"; g.shadowBlur = 8; g.fillText(name, Math.max(w, Math.min(W - w, b.x)), y); g.restore();
}
/** Зразки вгорі: три сузір'я, які ще можна намалювати. Знайшли: картка жовтіє, зникає, приходить наступна. found: { назва: { born } }. */
export function drawSamples(g, found, now, y = 90) {
  const list = ALL.filter((id) => !found[id] || now - found[id].born < 2800).slice(0, 3), done = Object.keys(found).length;
  list.forEach((id, n) => {
    const f = found[id], a = f ? 1 - clamp((now - f.born - 2200) / 600) : 1, x = 12 + n * 106, { at, lines, short } = SKY[id], xs = at.map((p) => p[0]), ys = at.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, k = Math.min(72 / w, 36 / h);
    g.save(); g.globalAlpha = a; g.fillStyle = f ? YEL : "rgba(255,255,255,.17)"; g.beginPath(); g.roundRect ? g.roundRect(x, y, 98, 72, 16) : g.rect(x, y, 98, 72); g.fill();
    const c = f ? INK : "#fff", dots = at.map(([u, v]) => [x + 49 + (u - x0 - w / 2) * k, y + 27 + (v - y0 - h / 2) * k]); g.strokeStyle = c; g.lineWidth = 1.6; g.globalAlpha = a * 0.6; for (const [i, j] of lines) { g.beginPath(); g.moveTo(...dots[i]); g.lineTo(...dots[j]); g.stroke(); }
    g.globalAlpha = a; g.fillStyle = c; for (const [u, v] of dots) { g.beginPath(); g.arc(u, v, 3, 0, 7); g.fill(); } g.font = "700 13px Rubik, sans-serif"; g.textAlign = "center"; g.fillText(short, x + 49, y + 63); g.restore();
  });
  if (done && list.length) { g.save(); g.fillStyle = "#fff"; g.globalAlpha = 0.85; g.font = "700 13px Rubik, sans-serif"; g.textAlign = "left"; g.fillText(`Знайдено ${done} з ${ALL.length}`, 14, y + 92); g.restore(); }
}
