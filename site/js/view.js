// Вікно за столом: нічне місто, сніг, салют або тривога. Одне, посередині стіни.
import { ALARM_TOP, INK, SCALE, drawAlarm, on } from "./paint.js";

const FRAME = "#f3ecd9", TAU = Math.PI * 2, COLORS = ["#ffd34d", "#ff6f61", "#7fe0d4", "#ff9fd0", "#fff3cf", "#9fc4ff"];
/** Де вікно: x, y, w, h і скільки стулок. hang: висота гірлянди, на низьких екранах вікно починається нижче. */
export function windowAt(W, hang = 66) {
  const wide = W > 760, w = wide ? 680 : 234, bottom = wide ? 262 : 252, y = Math.max(wide ? 104 : 102, hang + 30);
  return { x: W / 2 - w / 2, y, w, h: bottom - y, bottom, cols: wide ? 5 : 3, wide };
}
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const glass = (g, o) => { g.save(); if (o.path) o.path(g, o); else g.beginPath(), o.kind === "round" && g.roundRect ? g.roundRect(o.x, o.y, o.w, o.h, o.h / 2) : g.rect(o.x, o.y, o.w, o.h); g.clip(); };
/** Те, що не рухається: небо, місяць, місто, сніг на дахах. */
export function drawOutside(g, o) {
  glass(g, o);
  const sky = g.createLinearGradient(0, o.y, 0, o.bottom); sky.addColorStop(0, "#141b45"); sky.addColorStop(0.65, "#2b3775"); sky.addColorStop(1, "#55539c"); g.fillStyle = sky; g.fillRect(o.x, o.y, o.w, o.h);
  g.fillStyle = "#fff"; for (let i = 0; i < o.w / 9; i++) { const q = 0.6 + hash(i + 3) * 0.9; g.globalAlpha = 0.35 + hash(i) * 0.6; g.beginPath(); g.arc(o.x + hash(i * 3.1) * o.w, o.y + hash(i * 7.7) * (o.bottom - o.y - 40), q, 0, TAU); g.fill(); } g.globalAlpha = 1;
  // місяць
  const mx = o.x + (o.wide ? 70 : 36), my = o.y + 34, r = 15; g.save(); g.beginPath(); g.arc(mx, my, r, 0, TAU); g.fillStyle = "#fff0b8"; g.fill(); g.clip(); g.beginPath(); g.arc(mx + r * 0.55, my - r * 0.3, r * 0.92, 0, TAU); g.fillStyle = "#1d2652"; g.fill(); g.restore();
  const G = o.bottom, seed = Math.round(o.x) % 17;
  // дальні пагорби
  g.fillStyle = "#3b4283"; g.beginPath(); g.moveTo(o.x, G); for (let x = 0; x <= o.w; x += 10) g.lineTo(o.x + x, G - 34 - Math.sin(x / 47 + seed) * 11 - Math.sin(x / 23) * 4); g.lineTo(o.x + o.w, G + 5); g.fill();
  // будинки
  let x = o.x - 8, i = seed + 1;
  while (x < o.x + o.w) {
    const w = 24 + hash(i) * 18, h = (28 + hash(i * 5.3) * 46) * 0.92, y = G - h, roof = hash(i * 9.1) > 0.45; g.fillStyle = i % 2 ? "#1a2250" : "#121939"; g.fillRect(x, y, w, h + 300);
    if (roof) { g.beginPath(); g.moveTo(x - 3, y + 1); g.lineTo(x + w / 2, y - 13); g.lineTo(x + w + 3, y + 1); g.fill(); g.strokeStyle = "#f2f5ff"; g.lineWidth = 3.2; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x + w / 2, y - 13); g.lineTo(x + w + 2, y); g.stroke(); if (hash(i * 2.2) > 0.4) { g.fillRect(x + w * 0.68, y - 15, 5, 12); g.fillStyle = "#f2f5ff"; g.fillRect(x + w * 0.68 - 1, y - 17, 7, 3); } }
    else { g.fillStyle = "#f2f5ff"; g.fillRect(x - 1, y - 2, w + 2, 3.4); }
    for (let a = 0; a < Math.floor(w / 9); a++) for (let b = 0; b < Math.floor(h / 11); b++) if (hash(i * 31 + a * 7 + b * 13) > 0.42) { g.fillStyle = hash(i + a * 3 + b) > 0.75 ? "#ffb35c" : "#ffdf85"; g.fillRect(x + 4 + a * 9, y + 6 + b * 11, 4.4, 5.6); }
    x += w + 2 + hash(i * 4) * 5; i++;
  }
  // сніг унизу і ялинки
  g.fillStyle = "#dfe6ff"; g.beginPath(); g.moveTo(o.x, G + 400); for (let a = 0; a <= o.w; a += 8) g.lineTo(o.x + a, G - 7 - Math.sin(a / 31 + seed) * 4); g.lineTo(o.x + o.w, G + 400); g.fill();
  for (let a = 14 + seed; a < o.w; a += 58 + hash(a) * 30) { const q = 0.7 + hash(a * 2) * 0.4, X = o.x + a, Y = G - 5; for (const [t, w, c] of [[0, 11, "#1f5a4a"], [-8, 8.5, "#256b57"], [-15, 6, "#2d7d66"]]) { g.fillStyle = c; g.beginPath(); g.moveTo(X, Y + (t - 14) * q); g.lineTo(X + w * q, Y + t * q); g.lineTo(X - w * q, Y + t * q); g.fill(); } g.strokeStyle = "#f2f5ff"; g.lineWidth = 1.8; g.beginPath(); g.moveTo(X - 3 * q, Y - 23 * q); g.lineTo(X, Y - 29 * q); g.lineTo(X + 3 * q, Y - 23 * q); g.stroke(); }
  g.restore();
}
/** Рухоме: салют і сніг, а під час тривоги (at0 ≥ 0) прожектори й ціль. */
export function drawSky(g, o, sec, calm, at0, side) {
  glass(g, o);
  if (at0 >= 0) { const s = SCALE * (o.kind === "slit" ? 0.8 : 1.25); on(g, null, () => drawAlarm(o.x + o.w / 2, o.y + 6 - ALARM_TOP * s, at0, side, s)); }
  else {
    const R = o.R ?? 44, many = o.wide ? 6 : 4;
    for (let i = 0; i < many; i++) {
      const len = 2.7 + i * 0.27, T = (calm ? 1.9 : sec) + i * 1.63, k = Math.floor(T / len), t = (T % len) / len, q = hash(k * 3.7 + i * 11), x = o.x + 26 + ((i + q * 0.9) / many) * (o.w - 52), y = o.y + 28 + hash(k + i * 5) * (o.h * 0.36), col = COLORS[Math.floor(q * 997) % 6], up = 0.26;
      if (t < up) { const e = t / up, yy = o.bottom - 20 - (o.bottom - 20 - y) * e; g.strokeStyle = "#fff3cf"; g.lineWidth = 2; g.lineCap = "round"; g.beginPath(); g.moveTo(x, yy); g.lineTo(x, yy + 10 * (1 - e) + 3); g.stroke(); continue; }
      const e = (t - up) / (1 - up), r = R * (0.72 + 0.4 * hash(k * 2 + i)) * (1 - (1 - e) ** 3), fall = 15 * e * e; g.globalAlpha = Math.max(0, 1 - e * e);
      const h = g.createRadialGradient(x, y, 1, x, y, R * 1.25); h.addColorStop(0, col + "66"); h.addColorStop(1, col + "00"); g.fillStyle = h; g.fillRect(x - R * 1.3, y - R * 1.3, R * 2.6, R * 2.6);
      g.strokeStyle = col; g.lineCap = "round"; g.lineWidth = 2.7;
      for (let j = 0; j < 14; j++) { const a = (j / 14) * TAU, c = Math.cos(a), s = Math.sin(a); g.beginPath(); g.moveTo(x + c * r * 0.52, y + s * r * 0.52 + fall * 0.5); g.lineTo(x + c * r, y + s * r + fall); g.stroke(); if (j % 2) { g.fillStyle = "#fff"; g.beginPath(); g.arc(x + Math.cos(a + 0.22) * r * 0.7, y + Math.sin(a + 0.22) * r * 0.7 + fall, 1.7, 0, TAU); g.fill(); } }
      g.globalAlpha = 1;
    }
  }
  g.fillStyle = "rgba(255,255,255,.85)"; const flakes = o.wide ? 75 : 30;
  for (let i = 0; i < flakes; i++) { const sp = 11 + hash(i) * 15, y = o.y + ((hash(i * 3) * o.h + (calm ? 0 : sec * sp)) % o.h), x = o.x + ((hash(i * 7) * o.w + (calm ? 0 : Math.sin(sec * 0.7 + i) * 7) + o.w) % o.w); g.beginPath(); g.arc(x, y, 0.8 + hash(i * 5) * 1.3, 0, TAU); g.fill(); }
  g.restore();
}
/** Рама й підвіконня зі снігом: поверх салюту. */
export function drawSash(g, o) {
  g.lineJoin = g.lineCap = "round";
  const bar = (x, y, w, h, line = 2.6) => { g.beginPath(); g.rect(x, y, w, h); g.fillStyle = FRAME; g.fill(); g.strokeStyle = INK; g.lineWidth = line; g.stroke(); };
  for (let i = 1; i < o.cols; i++) bar(o.x + (o.w * i) / o.cols - 3, o.y, 6, o.h);
  bar(o.x, o.y + Math.round(o.h * 0.3) - 3, o.w, 6);
  for (const [w, col] of [[13, INK], [7.5, FRAME]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.rect(o.x - 3, o.y - 3, o.w + 6, o.h + 6); g.stroke(); }
  const s = o.bottom + 4, end = o.x + o.w - 2; bar(o.x - 12, s, o.w + 24, 9, 3);
  g.beginPath(); g.moveTo(o.x + 2, s); for (let a = 0; a <= o.w - 4; a += 12) g.quadraticCurveTo(o.x + 8 + a, s - 9 - hash(a) * 3, Math.min(end, o.x + 14 + a), s - 4); g.lineTo(end, s); g.closePath(); g.fillStyle = "#ffffff"; g.fill();
}
