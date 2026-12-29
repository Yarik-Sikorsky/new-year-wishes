// Небо й краєвид за вікном: Чумацький Шлях, зорі, сніг, зимова ніч. Салютів у грі немає (рішення власника 29.12: війна).
import { hash, lin } from "./brush.js";
import { drawPlace } from "./misto.js";

const TAU = Math.PI * 2, clamp = (t) => Math.min(1, Math.max(0, t)), TINT = ["#ffffff", "#ffffff", "#ffeccb", "#cfe0ff"];
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const soft = (g, x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c + "00"); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
/** Чотирикутна зірка, що м'яко світиться. */
export function spark(g, x, y, r, c = "#fff", a = 1) {
  if (r < 0.2 || a <= 0) return;
  g.save(); g.globalCompositeOperation = "lighter"; soft(g, x, y, r * 1.7, c, a * 0.45); g.restore();
  g.globalAlpha = a; g.fillStyle = c; g.beginPath(); for (let i = 0; i < 4; i++) { const q = (i * Math.PI) / 2; g[i ? "lineTo" : "moveTo"](x + Math.cos(q) * r, y + Math.sin(q) * r); g.quadraticCurveTo(x, y, x + Math.cos(q + Math.PI / 2) * r, y + Math.sin(q + Math.PI / 2) * r); } g.fill(); g.globalAlpha = 1;
}
/** Чумацький Шлях і зорі на прямокутнику неба. */
export function nightSky(g, x, y, w, h, seed = 1) {
  const big = Math.min(w, h * 1.5), len = Math.hypot(w, h), at = (t, off) => { const X = x + w * (0.02 + t * 0.96), Y = y + h * (1.02 - t * 1.06) + Math.sin(t * 5 + seed) * h * 0.05; return [X + off * (h / len), Y + off * (w / len)]; };
  g.save(); g.globalCompositeOperation = "lighter";
  const steps = Math.ceil(len / (big * 0.05)), cols = ["#5a6cff", "#a065ff", "#ff7ac8", "#5ab4ff"];
  for (let i = 0; i <= steps; i++) { const t = i / steps, [X, Y] = at(t, (hash(i + seed) - 0.5) * big * 0.2); soft(g, X, Y, big * (0.17 + hash(i * 3 + seed) * 0.13), cols[i % 4], 0.13); const [a, b] = at(t, (hash(i * 5 + seed) - 0.5) * big * 0.06); soft(g, a, b, big * (0.07 + hash(i * 7) * 0.05), "#ffe6ff", 0.13); }
  g.globalCompositeOperation = "source-over";
  for (let i = 0; i <= steps; i++) { const [X, Y] = at(i / steps, (Math.sin(i * 0.5 + seed) * 0.35 + hash(i * 11 + seed) - 0.5) * big * 0.07); soft(g, X, Y, big * (0.025 + hash(i * 13) * 0.035), "#141a58", 0.34); }
  for (let i = 0, n = Math.min(900, (w * h) / 55); i < n; i++) { const o = (hash(i * 3 + seed) + hash(i * 5 + 2) + hash(i * 7 + 4) - 1.5) * big * 0.34, [X, Y] = at(hash(i * 1.7 + seed), o); g.globalAlpha = 0.3 + hash(i * 9) * 0.6; g.fillStyle = TINT[i % 4]; dot(g, X, Y, 0.28 + hash(i * 2.3) ** 4 * 0.75); }
  for (let i = 0, n = Math.min(420, (w * h) / 190); i < n; i++) { g.globalAlpha = 0.35 + hash(i + seed) * 0.65; g.fillStyle = TINT[Math.floor(hash(i * 4.4) * 4)]; dot(g, x + hash(i * 7 + seed) * w, y + hash(i * 13 + seed) * h, 0.4 + hash(i * 3 + seed) ** 5 * 1.3); }
  for (let i = 0; i < 5 + w / 90; i++) spark(g, x + hash(i * 17 + seed) * w, y + hash(i * 23 + seed) * h * 0.8, 2.4 + hash(i * 29) * 2.6, TINT[i % 4], 0.9);
  g.restore();
}
/** Те саме ім'я, що було в brush.js: кімнати кличуть stars() після кольору неба й перед землею. */
export const stars = (g, x, y, w, h, n, seed = 1) => nightSky(g, x, y, w, Math.max(h, w * 0.4), seed);

/* ---------- Краєвиди ---------- */
/** Небо й земля. seed: щоб у різних кімнатах краєвид трохи відрізнявся. */
let city = 1, wood = 5; // поки власник обирає в ескізі
globalThis.addEventListener?.("variant", (e) => { const n = +e.detail || 1; if (n > 4 ? n !== wood : n !== city) { if (n > 4) wood = n; else city = n; dispatchEvent(new Event("nebo")); } });
export function drawLand(g, o, seed = 1, forest = false) {
  g.fillStyle = lin(g, 0, o.y, 0, o.bottom - (o.lift ?? 0), [0, "#070a30"], [0.42, "#171d68"], [0.72, "#3f3aa0"], [1, "#8f74d6"]); g.fillRect(o.x, o.y, o.w, o.h + 2);
  nightSky(g, o.x, o.y, o.w, o.h * 0.8, seed); drawPlace(g, o, forest ? wood : city, seed);
}

/* ---------- Рухоме ---------- */
/** Падає зірка. t 0…1, від (x, y) ліворуч униз на len. */
export function comet(g, x, y, len, t, w = 1.6) {
  if (t <= 0 || t >= 1) return;
  const e = t * (2 - t), X = x - len * e, Y = y + len * 0.42 * e, tail = len * 0.42 * Math.sin(t * Math.PI), q = g.createLinearGradient(X, Y, X + tail, Y - tail * 0.42), a = Math.sin(t * Math.PI);
  q.addColorStop(0, "#fffbe8"); q.addColorStop(1, "#fffbe800"); g.globalAlpha = a; g.strokeStyle = q; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + tail, Y - tail * 0.42); g.stroke(); spark(g, X, Y, w * 2.6, "#fffbe8", a); g.globalAlpha = 1;
}
/** Зорі мерехтять, зрідка одна падає. */
export function drawTwinkle(g, o, sec, calm) {
  const n = Math.round(6 + o.w / 60);
  for (let i = 0; i < n; i++) { const a = calm ? 0.7 : 0.5 + 0.5 * Math.sin(sec * (0.7 + hash(i) * 0.9) + i * 2.1); spark(g, o.x + (0.04 + hash(i * 31 + 5) * 0.92) * o.w, o.y + (0.05 + hash(i * 37 + 3) * 0.3) * o.h, (2 + hash(i * 41) * 2.8) * (0.5 + a * 0.6), TINT[i % 4], 0.2 + a * 0.8); }
  if (calm) return;
  const T = 7.5, k = Math.floor(sec / T), t = (sec % T) / 1.3; comet(g, o.x + o.w * (0.55 + hash(k) * 0.45), o.y + o.h * (0.05 + hash(k * 3) * 0.18), Math.min(o.w * 0.6, 150), t);
}
/** Показ побажань: на стіні спалахують і гаснуть тихі зірочки, падає сніг. */
export function drawGlitter(g, W, sec, calm) {
  for (let i = 0; i < 9; i++) { const len = 3.4 + i * 0.37, q = sec + i * 1.7, n = Math.floor(q / len), t = calm ? 0.5 : (q % len) / len, h = hash(n * 5.1 + i * 13), a = Math.sin(t * Math.PI); spark(g, W * (0.05 + 0.9 * h), 90 + 290 * hash(n * 3 + i * 7), (9 + (i % 3) * 6) * (0.4 + a * 0.6), i % 3 ? "#ffffff" : "#ffe08a", a * 0.95); }
  if (!calm) flakes(g, W, 560, sec, 34);
}
function flakes(g, W, H, sec, n) { g.fillStyle = "#fff"; for (let i = 0; i < n; i++) { const y = (hash(i * 3) * H + sec * (22 + hash(i) * 30)) % H, x = (hash(i * 7) * W + Math.sin(sec * 0.6 + i) * 16 + W) % W; g.globalAlpha = 0.75 * clamp((H - y) / 120); dot(g, x, y, 1.6 + hash(i * 5) * 2.4); } g.globalAlpha = 1; }
let dome = null;
/** Опівночі над столом відкривається зоряне небо, поверх нього летить конфеті (confetti.js). a: наскільки вже видно. */
export function drawMidnight(g, W, sec, calm, a) {
  if (dome?.w !== W) { const c = document.createElement("canvas"), d = c.getContext("2d"), H = 470; c.width = Math.round(W * 1.5); c.height = H * 1.5; d.scale(1.5, 1.5); nightSky(d, 0, 0, W, H, 3); d.globalCompositeOperation = "destination-in"; d.fillStyle = lin(d, 0, 0, 0, H, [0, "#000"], [0.45, "#000"], [1, "#0000"]); d.fillRect(0, 0, W, H); dome = { w: W, c, H }; }
  g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = a; g.drawImage(dome.c, 0, 0, W, dome.H); g.restore();
  drawTwinkle(g, { x: 0, y: 30, w: W, h: 700 }, sec, calm);
}
