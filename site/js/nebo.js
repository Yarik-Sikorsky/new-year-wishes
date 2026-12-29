// Небо й краєвид за вікном: Чумацький Шлях, зорі, сніг, зимова ніч. Салютів у грі немає (рішення власника 29.12: війна).
import { fir, glow, hash, lin } from "./brush.js";

const TAU = Math.PI * 2, clamp = (t) => Math.min(1, Math.max(0, t)), TINT = ["#ffffff", "#ffffff", "#ffeccb", "#cfe0ff"];
let land = 1; // який краєвид, поки власник обирає в ескізі
globalThis.addEventListener?.("variant", (e) => { const n = e.detail || 1; if (n !== land) { land = n; dispatchEvent(new Event("nebo")); } });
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
function hill(g, o, up, amp, f, seed, fill) { const G = o.bottom; g.fillStyle = fill; g.beginPath(); g.moveTo(o.x - 2, G + 300); for (let a = -2; a <= o.w + 6; a += 5) g.lineTo(o.x + a, G - up - Math.sin(a / f + seed) * amp - Math.sin(a / f / 0.43 + seed * 2) * amp * 0.35); g.lineTo(o.x + o.w + 6, G + 300); g.fill(); }
const hillY = (o, a, up, amp, f, seed) => o.bottom - up - Math.sin(a / f + seed) * amp - Math.sin(a / f / 0.43 + seed * 2) * amp * 0.35;
function firs(g, o, up, amp, f, seed, step, size, c, gap = -99, half = 0) { for (let a = -6, i = 0; a < o.w + 10; i++) { if (Math.abs(a - gap) > half) fir(g, o.x + a, hillY(o, a, up, amp, f, seed) + 3, size * (0.75 + hash(i * 3 + seed) * 0.5), ...c); a += step * (0.6 + hash(i + seed) * 0.9); } }
/** Хатка: засніжений дах, тепле вікно, дим. */
function home(g, x, y, s, white) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (let i = 0; i < 6; i++) soft(g, 11 + Math.sin(i * 0.9) * 3 + i * 1.6, -33 - i * 7, 4 + i * 1.7, "#dfe6ff", 0.3 - i * 0.04); g.globalAlpha = 1;
  g.fillStyle = white ? "#cfd6f7" : "#5b3a4a"; g.fillRect(-15, -15, 30, 17); g.fillStyle = white ? "#aab4e6" : "#432a3c"; g.fillRect(-15, -15, 8, 17);
  g.fillStyle = "#4a3550"; g.fillRect(8, -34, 5, 12); g.fillStyle = "#f4f7ff"; g.fillRect(7, -36, 7, 4);
  g.beginPath(); g.moveTo(-21, -12); g.quadraticCurveTo(-12, -22, -9, -30); g.lineTo(9, -30); g.quadraticCurveTo(12, -22, 21, -12); g.quadraticCurveTo(0, -16, -21, -12); g.fill(); g.fillStyle = "#c3cdf5"; g.beginPath(); g.moveTo(-21, -12); g.quadraticCurveTo(0, -17, 21, -12); g.quadraticCurveTo(0, -13.5, -21, -12); g.fill();
  g.fillStyle = "#ffd873"; g.fillRect(-4, -11, 7, 7); g.fillRect(6, -11, 6, 7); g.fillStyle = white ? "#7a86c4" : "#432a3c"; g.fillRect(-1, -11, 1, 7); g.fillRect(8.6, -11, 1, 7); g.restore();
  glow(g, x, y - 7 * s, (white ? 17 : 30) * s, "#ffb545", white ? 0.3 : 0.5);
}
const FAR = ["#1d2468", "#29327f", "#93a6ff66"], NEAR = ["#101a4c", "#1c2a6a", "#dfe8ff"];
/** Небо й земля. seed: щоб у різних кімнатах краєвид трохи відрізнявся. */
export function drawLand(g, pane, seed = 1) {
  const o = { ...pane, bottom: pane.bottom - (pane.lift ?? 0) }, G = o.bottom, s = Math.min(1.7, Math.max(1, o.h / 165)), sky = o.h * 0.8; // lift: підняти землю, щоб її не закривали котики
  g.fillStyle = lin(g, 0, o.y, 0, G, [0, "#070a30"], [0.42, "#171d68"], [0.72, "#3f3aa0"], [1, "#8f74d6"]); g.fillRect(o.x, o.y, o.w, o.h + 2);
  nightSky(g, o.x, o.y, o.w, sky, seed);
  if (land === 1) { // Карпати
    const tops = []; for (let a = -20, i = 0; a < o.w + 60; i++) { tops.push([o.x + a, G - (46 + hash(i * 3 + seed) * 34) * s]); a += (34 + hash(i + seed) * 26) * s; }
    g.fillStyle = lin(g, 0, G - 84 * s, 0, G - 14 * s, "#5560cc", "#3a3f9f"); g.beginPath(); g.moveTo(o.x - 40, G + 9); tops.forEach(([X, Y], i) => { g.lineTo(X, Y); const n = tops[i + 1]; if (n) g.lineTo((X + n[0]) / 2, Math.max(Y, n[1]) + 20 * s); }); g.lineTo(o.x + o.w + 80, G + 9); g.fill();
    tops.forEach(([X, Y], i) => { const a = tops[i - 1], b = tops[i + 1]; if (!a || !b) return; const L = [(a[0] + X) / 2, Math.max(a[1], Y) + 20 * s], R = [(b[0] + X) / 2, Math.max(b[1], Y) + 20 * s], q = (P, t) => [X + (P[0] - X) * t, Y + (P[1] - Y) * t]; const l = q(L, 0.62), r = q(R, 0.62); g.fillStyle = "#eef2ff"; g.beginPath(); g.moveTo(X, Y); g.lineTo(...l); g.lineTo(X - 5 * s, Y + 10 * s); g.lineTo(X, Y + 17 * s); g.lineTo(X + 4 * s, Y + 9 * s); g.lineTo(...r); g.fill(); g.fillStyle = "#aab6f2"; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + 1.5 * s, Y + 12 * s); g.lineTo(X + 4 * s, Y + 9 * s); g.lineTo(...r); g.fill(); });
    hill(g, o, 24 * s, 7 * s, 44 * s, seed, "#232a78"); firs(g, o, 24 * s, 7 * s, 44 * s, seed, 11 * s, 0.24 * s, FAR);
    hill(g, o, 11 * s, 4 * s, 60 * s, seed + 2, "#cfdaff"); hill(g, o, 6 * s, 3 * s, 50 * s, seed + 4, "#eef3ff");
    home(g, o.x + o.w * (o.house ?? (o.wide ? 0.7 : 0.3)), G - 9 * s, 0.85 * s); firs(g, o, 5 * s, 3 * s, 50 * s, seed + 4, (o.wide ? 62 : 48) * s, 0.42 * s, NEAR, o.w * (o.house ?? (o.wide ? 0.7 : 0.3)), 26 * s);
  } else if (land === 2) { // озеро, у якому відбиваються зорі
    hill(g, o, 50 * s, 9 * s, 62 * s, seed, "#3a3d9c"); hill(g, o, 42 * s, 6 * s, 38 * s, seed + 3, "#262c7c"); firs(g, o, 41 * s, 4 * s, 38 * s, seed + 3, 9 * s, 0.24 * s, FAR);
    const y = G - 37 * s; g.fillStyle = lin(g, 0, y, 0, G, "#8f7ee0", "#3b3fa8", "#141a5c"); g.fillRect(o.x, y, o.w, 40 * s); g.fillStyle = "#e9efff"; g.fillRect(o.x, y - 1.5 * s, o.w, 2.4 * s);
    for (let i = 0; i < o.w / 5; i++) { g.globalAlpha = 0.25 + hash(i * 3) * 0.6; g.fillStyle = TINT[i % 4]; const w = 1.4 + hash(i * 5) * 4; g.fillRect(o.x + hash(i * 7 + seed) * o.w, y + 4 * s + hash(i * 11) * 30 * s, w, 0.7); } g.globalAlpha = 1;
    const X = o.x + o.w * (o.house ?? (o.wide ? 0.68 : 0.3)); home(g, X, y, 0.72 * s); g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 7; i++) { g.globalAlpha = 0.5 - i * 0.06; g.fillStyle = "#ffb545"; const w = (13 - i) * s * (0.6 + hash(i) * 0.5); g.fillRect(X - w / 2 + 2, y + (3 + i * 3.6) * s, w, 1.5 * s); } g.restore();
    const bank = (d) => { g.fillStyle = "#eef3ff"; g.beginPath(); const e = d < 0 ? o.x : o.x + o.w; g.moveTo(e, G - 20 * s); g.quadraticCurveTo(e - d * o.w * 0.2, G - 14 * s, e - d * o.w * 0.42, G + 2); g.lineTo(e, G + 9); g.fill(); }; bank(-1); bank(1); g.fillStyle = "#eef3ff"; g.fillRect(o.x, G - 3 * s, o.w, 300);
    for (const [q, z] of [[0.03, 0.62], [0.13, 0.42], [0.97, 0.7], [0.87, 0.46], [0.8, 0.3]]) fir(g, o.x + o.w * q, G - (q < 0.1 || q > 0.9 ? 12 : 6) * s, z * s, ...NEAR);
  } else { // село під снігом
    hill(g, o, 48 * s, 8 * s, 70 * s, seed, "#454bb0"); hill(g, o, 38 * s, 7 * s, 46 * s, seed + 1, "#6f7cd6"); firs(g, o, 38 * s, 7 * s, 46 * s, seed + 1, 16 * s, 0.2 * s, FAR);
    hill(g, o, 25 * s, 6 * s, 54 * s, seed + 2, "#a9b8f5"); for (let a = 16 * s, i = 0; a < o.w - 8; i++) { home(g, o.x + a, hillY(o, a, 25 * s, 6 * s, 54 * s, seed + 2) + 3, (0.42 + hash(i + seed) * 0.14) * s, true); a += (34 + hash(i * 3 + seed) * 22) * s; }
    hill(g, o, 9 * s, 4 * s, 40 * s, seed + 5, "#eef3ff"); const at = []; for (let a = (o.wide ? 60 : 46) * s, i = 0; a < o.w; i++) { at.push(a); home(g, o.x + a, hillY(o, a, 9 * s, 4 * s, 40 * s, seed + 5) + 4 * s, 0.8 * s, true); a += (92 + hash(i * 5 + seed) * 40) * s; }
    at.forEach((a, i) => { const X = a + (at[i + 1] ? (at[i + 1] - a) / 2 : 44 * s); fir(g, o.x + X, hillY(o, X, 9 * s, 4 * s, 40 * s, seed + 5) + 5 * s, 0.4 * s, ...NEAR); }); fir(g, o.x + 6 * s, G - 6 * s, 0.44 * s, ...NEAR);
  }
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
  for (let i = 0; i < n; i++) { const a = calm ? 0.7 : 0.5 + 0.5 * Math.sin(sec * (0.7 + hash(i) * 0.9) + i * 2.1); spark(g, o.x + (0.04 + hash(i * 31 + 5) * 0.92) * o.w, o.y + (0.06 + hash(i * 37 + 3) * 0.38) * o.h, (2 + hash(i * 41) * 2.8) * (0.5 + a * 0.6), TINT[i % 4], 0.2 + a * 0.8); }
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
/** Опівночі над столом відкривається зоряне небо. a: наскільки вже видно. */
export function drawMidnight(g, W, sec, calm, a) {
  if (dome?.w !== W) { const c = document.createElement("canvas"), d = c.getContext("2d"), H = 470; c.width = Math.round(W * 1.5); c.height = H * 1.5; d.scale(1.5, 1.5); nightSky(d, 0, 0, W, H, 3); d.globalCompositeOperation = "destination-in"; d.fillStyle = lin(d, 0, 0, 0, H, [0, "#000"], [0.45, "#000"], [1, "#0000"]); d.fillRect(0, 0, W, H); dome = { w: W, c, H }; }
  g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = a; g.drawImage(dome.c, 0, 0, W, dome.H); g.restore();
  drawTwinkle(g, { x: 0, y: 30, w: W, h: 700 }, sec, calm);
  if (!calm) { for (let i = 0; i < 3; i++) { const T = 2.6 + i * 0.5, q = sec + i * 0.9, k = Math.floor(q / T); comet(g, W * (0.35 + hash(k + i * 9) * 0.65), 40 + hash(k * 3 + i) * 150, Math.min(W * 0.55, 330), (q % T) / 1.25, 3); } flakes(g, W, 640, sec, 46); }
}
