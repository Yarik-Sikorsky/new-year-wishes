// Вікно за столом: зимовий краєвид, зорі, сніг або тривога. Одне, посередині стіни.
import { ALARM_TOP, INK, SCALE, drawAlarm, on } from "./paint.js";
import { drawLand, drawTwinkle } from "./nebo.js";

const FRAME = "#fffaf0", TAU = Math.PI * 2;
/** Де вікно: x, y, w, h і скільки стулок. hang: висота гірлянди, на низьких екранах вікно починається нижче. */
export function windowAt(W, hang = 66) {
  const wide = W > 760, w = wide ? 680 : 234, bottom = wide ? 262 : 252, y = Math.max(wide ? 104 : 102, hang + 30);
  return { x: W / 2 - w / 2, y, w, h: bottom - y, bottom, cols: wide ? 3 : 2, wide };
}
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const glass = (g, o) => { g.save(); if (o.path) o.path(g, o); else g.beginPath(), o.kind === "round" && g.roundRect ? g.roundRect(o.x, o.y, o.w, o.h, o.h / 2) : g.rect(o.x, o.y, o.w, o.h); g.clip(); };
/** Те, що не рухається: небо й краєвид. */
export function drawOutside(g, o) { glass(g, o); drawLand(g, o); g.restore(); }
/** Рухоме: зорі мерехтять, зрідка одна падає, іде сніг, а під час тривоги (at0 ≥ 0) прожектори й ціль. */
export function drawSky(g, o, sec, calm, at0, side) {
  glass(g, o);
  if (at0 >= 0) { const s = SCALE * (o.kind === "slit" ? 0.8 : 1.25); on(g, null, () => drawAlarm(o.x + o.w / 2, o.y + 6 - ALARM_TOP * s, at0, side, s)); }
  else drawTwinkle(g, o, sec, calm);
  g.fillStyle = "rgba(255,255,255,.85)"; const flakes = o.wide ? 75 : 30;
  for (let i = 0; i < flakes; i++) { const sp = 11 + hash(i) * 15, y = o.y + ((hash(i * 3) * o.h + (calm ? 0 : sec * sp)) % o.h), x = o.x + ((hash(i * 7) * o.w + (calm ? 0 : Math.sin(sec * 0.7 + i) * 7) + o.w) % o.w); g.beginPath(); g.arc(x, y, 0.8 + hash(i * 5) * 1.3, 0, TAU); g.fill(); }
  g.restore();
}
/** Рама й підвіконня зі снігом. */
export function drawSash(g, o) {
  g.lineJoin = g.lineCap = "round";
  const bar = (x, y, w, h, line = 2.6) => { g.beginPath(); g.rect(x, y, w, h); g.fillStyle = FRAME; g.fill(); g.strokeStyle = INK; g.lineWidth = line; g.stroke(); };
  for (let i = 1; i < o.cols; i++) bar(o.x + (o.w * i) / o.cols - 3, o.y, 6, o.h);
  for (const [w, col] of [[13, INK], [7.5, FRAME]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.rect(o.x - 3, o.y - 3, o.w + 6, o.h + 6); g.stroke(); }
  const s = o.bottom + 4, end = o.x + o.w - 2; bar(o.x - 12, s, o.w + 24, 9, 3);
}
