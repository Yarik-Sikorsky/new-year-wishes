// Шахед, дим і вибух для гри біля вікна (вигляд обрав власник 29.12: темний, під кутом; вибух у небі). Лише малює.
const TAU = Math.PI * 2, clamp = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t));
// Частини корпусу від дальніх до ближніх: контур, заливка, лінія, товщина. Ніс праворуч, гвинт окремо
const PARTS = [
  ["M-9.3,44.2 L-24.9,56.8 L-39.5,56.8 L-30.8,33 L-18,33.0Z", "#1b1f2b", "#a9b4cc", 2.2],
  ["M-17.7,39.1 L-31.4,39.1 L-43.1,5 L-34.9,5.0Z", "#343b4e", "#a9b4cc", 1.3],
  ["M43.8,2.6 L-14.5,43.4 L-30,43.4 L-43.9,2.6Z", "#262b3a", "#a9b4cc", 2.4],
  ["M-51.5,3.3 L-49.1,8.7 L-54.5,8.7 L-57,3.3Z", "#6d7585", "#a9b4cc", 1.8],
  ["M-61.6,0.3 L-61.6,-1.1 L-61.4,-2.5 L-61,-3.7 L-60.6,-4.6 L-60.1,-5.2 L-59.5,-5.5 L-51.3,-6.5 L-50.6,-6.4 L-50,-5.8 L-49.4,-4.8 L-48.9,-3.5 L-48.6,-2 L-48.5,-0.3 L-48.6,1.4 L-48.8,3 L-49.2,4.3 L-49.7,5.5 L-50.3,6.2 L-51,6.5 L-59.3,5.5 L-59.9,5.4 L-60.4,4.9 L-60.9,4.1 L-61.3,3 L-61.5,1.7Z", "#555c6b", "#a9b4cc", 2.0],
  ["M-54.5,-3.3 L-56.9,-8.7 L-62.4,-8.7 L-60,-3.3Z", "#6d7585", "#a9b4cc", 1.8],
  ["M-53.3,-39.9 L-67,-39.9 L-48,-5.7 L-39.7,-5.7Z", "#343b4e", "#a9b4cc", 1.3],
  ["M36.7,4.4 L38.7,8.7 L-38.1,8.7 L-40,4.4Z", "#48516a", "none", 0.0],
  ["M40.8,-4.1 L-54.4,-44.9 L-69.9,-44.9 L-46.9,-4.1Z", "#262b3a", "#a9b4cc", 2.4],
  ["M-54,0.4 L-53.9,-1.5 L-53.7,-3.2 L-53.3,-4.7 L-52.7,-5.9 L-52,-6.7 L-51.3,-7 L-40.4,-9.6 L45.5,-9.6 L56.5,-8 L57.3,-7.8 L63.5,-4.9 L64,-4.5 L66,-1.3 L66.2,-1.1 L66.3,-0.8 L66.4,-0.5 L66.4,-0.1 L66.4,0.3 L66.3,0.7 L66.2,1 L66.1,1.3 L64.1,4.2 L63.7,4.8 L57.6,7.6 L56.8,8 L45.9,9.6 L-40,9.6 L-41,9.4 L-51.8,6.8 L-52.5,6.2 L-53.1,5.2 L-53.5,3.8 L-53.9,2.2Z", "#30374a", "#a9b4cc", 2.6],
  ["M-49.2,-44.2 L-64.8,-31.5 L-79.4,-31.5 L-70.7,-55.3 L-57.9,-55.3Z", "#1b1f2b", "#a9b4cc", 2.2],
  ["M40.3,0.5 L40.4,-2 L40.8,-4.5 L41.3,-6.6 L42.1,-8.2 L43.1,-9.3 L44.1,-9.8 L45.5,-9.8 L46.5,-9.6 L47.5,-8.7 L48.3,-7.3 L49,-5.3 L49.5,-3 L49.7,-0.5 L49.6,2 L49.2,4.5 L48.6,6.6 L47.9,8.2 L46.9,9.3 L45.9,9.8 L44.5,9.8 L43.5,9.6 L42.5,8.7 L41.6,7.3 L41,5.3 L40.5,3.0Z", "#343b4e", "#a9b4cc", 1.0],
];
const SCALE = 3; // запас чіткості
let sprite = null;
const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
function body() {
  if (sprite) return sprite;
  sprite = canvas(180 * SCALE, 180 * SCALE); const g = sprite.getContext("2d"); g.scale(SCALE, SCALE); g.translate(90, 90); g.lineJoin = "round";
  for (const [d, fill, line, w] of PARTS) { const p = new Path2D(d); g.fillStyle = fill; g.fill(p); if (line !== "none") { g.strokeStyle = line; g.lineWidth = w; g.stroke(p); } }
  return sprite;
}
/** dir: 1 летить праворуч, -1 ліворуч; tilt: наскільки ніс донизу; faint: ледь видно в темряві. */
export function drawShahed(g, x, y, dir, tilt, s, sec, faint = false) {
  g.save(); g.translate(x, y); g.scale(s * dir, s); g.rotate(tilt); if (faint) g.globalAlpha = 0.3;
  g.fillStyle = "rgba(223,231,255,.2)"; g.beginPath(); g.ellipse(-63, 0, 10, 25, 0, 0, TAU); g.fill();
  const b = Math.sin(sec * 31) * 24; g.strokeStyle = "#a9b4cc"; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.moveTo(-63 - b * 0.3, -b); g.lineTo(-63 + b * 0.3, b); g.stroke();
  g.drawImage(body(), -90, -90, 180, 180); g.restore();
}
let jet = null;
function jetBody() { // той самий корпус без гвинта: сопло, повітрозабірник і червоний ніс (вибір власника 30.12)
  if (jet) return jet;
  jet = canvas(180 * SCALE, 180 * SCALE); const g = jet.getContext("2d"); g.scale(SCALE, SCALE); g.translate(90, 90); g.lineJoin = "round";
  const part = (d, fill, line, w) => { const p = new Path2D(d); g.fillStyle = fill; g.fill(p); if (line !== "none") { g.strokeStyle = line; g.lineWidth = w; g.stroke(p); } };
  PARTS.forEach((p, i) => { if (i < 3 || i > 5) part(...p); });
  part("M-50,-9 L-68,-7 V7 L-50,9Z", "#6d7585", "#a9b4cc", 2); part("M-68,-7 L-73,-5.5 V5.5 L-68,7Z", "#1b1f2b", "#a9b4cc", 1.6); part("M-6,9 Q2,19 -8,19 H-30 L-38,9Z", "#1b1f2b", "#a9b4cc", 2); part("M57.6,7.6 V-7.6 Q63,-6 66.4,-0.5 Q64,5 57.6,7.6Z", "#ff6b57", "#ffd0c6", 1.6);
  return jet;
}
/** Реактивний: замість гвинта полум'я. Решта, як у drawShahed. */
export function drawJet(g, x, y, dir, tilt, s, sec) {
  g.save(); g.translate(x, y); g.scale(s * dir, s); g.rotate(tilt); puffAt(g, -88, 0, 46, "glow", 0.8);
  const long = 70 * (1 + Math.sin(sec * 23) * 0.1);
  for (const [k, w, tone] of [[1, 10, "#ff7a2a"], [0.68, 7, "#ffc04a"], [0.36, 4, "#fff8e0"]]) { const l = long * k, q = g.createLinearGradient(-72, 0, -72 - l, 0); q.addColorStop(0, tone); q.addColorStop(1, tone + "00"); g.fillStyle = q; g.beginPath(); g.moveTo(-72, -w); g.quadraticCurveTo(-72 - l * 0.55, -w, -72 - l, 0); g.quadraticCurveTo(-72 - l * 0.55, w, -72, w); g.fill(); }
  g.drawImage(jetBody(), -90, -90, 180, 180); g.restore();
}
// М'які плями: малюються один раз, далі лише копіюються
const soft = new Map(), TONES = { smoke: [[0, "rgba(74,76,98,.8)"], [0.6, "rgba(59,61,84,.5)"], [1, "rgba(44,46,72,0)"]], glow: [[0, "rgba(255,154,60,.55)"], [1, "rgba(255,90,30,0)"]], red: [[0, "rgba(224,69,28,.95)"], [1, "rgba(163,42,20,0)"]], org: [[0, "rgba(255,138,42,1)"], [1, "rgba(255,90,30,0)"]], yel: [[0, "rgba(255,215,102,1)"], [1, "rgba(255,154,46,0)"]], wht: [[0, "rgba(255,251,230,1)"], [0.5, "rgba(255,233,160,.8)"], [1, "rgba(255,192,74,0)"]] };
export function puffAt(g, x, y, r, tone, alpha) {
  if (alpha <= 0.01 || r <= 0) return;
  if (!soft.has(tone)) { const c = canvas(96, 96), q = c.getContext("2d"), f = q.createRadialGradient(48, 48, 0, 48, 48, 48); for (const [at, col] of TONES[tone]) f.addColorStop(at, col); q.fillStyle = f; q.fillRect(0, 0, 96, 96); soft.set(tone, c); }
  g.globalAlpha = Math.min(1, alpha); g.drawImage(soft.get(tone), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
}
const rnd = (a, b) => a + Math.random() * (b - a);
export const BOOM = 1.9; // секунди
/** Новий вибух: клуби, іскри, уламки. vx: куди летів шахед, туди ж несе й уламки. */
export function makeBoom(x, y, size, vx, born) {
  const ring = (n, far, r0, r1) => Array.from({ length: n }, () => { const a = rnd(0, TAU), d = rnd(0.15, 1) * far; return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.9, r: rnd(r0, r1) }; });
  return { x, y, size, vx, born, smoke: ring(13, 46, 22, 36), red: ring(11, 32, 18, 28), org: ring(10, 23, 15, 23), yel: ring(7, 13, 10, 16),
    sparks: Array.from({ length: 30 }, () => ({ a: rnd(0, TAU), v: rnd(70, 260), w: rnd(1.4, 3.4), life: rnd(0.45, 1.1) })),
    shards: Array.from({ length: 8 }, (_, i) => ({ a: (i / 8) * TAU + rnd(-0.3, 0.3), v: rnd(70, 150), spin: rnd(-9, 9), hot: i % 2 === 0, p: [0, 1.3, 2.5, 3.7, 5].map((t) => [Math.cos(t) * rnd(4, 10), Math.sin(t) * rnd(3, 8)]) })) };
}
/** Вогонь швидко розгортається, холоне від жовтого до червоного, лишається дим. Без миготіння: спалах один і м'який. */
export function drawBoom(g, b, time) {
  if (time - b.born > BOOM) return;
  const t = time - b.born, s = b.size, open = 1 - (1 - clamp(t / 0.42)) ** 3, up = -16 * t * t, drift = b.vx * 0.25 * (1 - Math.exp(-t * 2));
  g.save(); g.translate(b.x + drift, b.y); g.scale(s, s);
  puffAt(g, 0, 0, 150 * (0.5 + 0.5 * open), "glow", clamp(t / 0.06) * (1 - clamp(t / 0.95)));
  for (const p of b.smoke) puffAt(g, p.x * (0.4 + open * 1.1 + t * 0.22), p.y * (0.4 + open * 1.1 + t * 0.22) + up, p.r * (0.6 + open * 0.6 + t * 0.35), "smoke", 0.9 * clamp(t / 0.12) * (1 - clamp((t - 0.6) / 1.3)));
  for (const [tone, end] of [["red", 0.95], ["org", 0.72], ["yel", 0.52]]) for (const p of b[tone]) puffAt(g, p.x * (0.25 + open), p.y * (0.25 + open) + up, p.r * (0.45 + open * 0.75), tone, 0.95 * (1 - clamp((t - end * 0.35) / (end * 0.65))));
  puffAt(g, 0, 0, 34 * (0.5 + open * 0.7), "wht", 1 - clamp(t / 0.32));
  g.lineCap = "round";
  for (const k of b.sparks) { if (t > k.life) continue; const e = 1 - Math.exp(-t * 3), d = (k.v / 3) * e * 1.7 + 8, l = 16 * (1 - t / k.life) + 2, c = Math.cos(k.a), q = Math.sin(k.a), fall = 60 * t * t; g.globalAlpha = 1 - (t / k.life) ** 2; g.strokeStyle = "#ffd98a"; g.lineWidth = k.w; g.beginPath(); g.moveTo(c * d, q * d + fall); g.lineTo(c * (d + l), q * (d + l) + fall); g.stroke(); }
  g.globalAlpha = 1;
  for (const k of b.shards) {
    const e = 1 - Math.exp(-t * 2.2), x = (Math.cos(k.a) * k.v * e) / 1.25, y = (Math.sin(k.a) * k.v * e) / 1.25 + 95 * t * t, out = 1 - clamp((t - 0.9) / 0.9); if (k.hot) puffAt(g, x, y, 24, "org", 0.7 * out * (1 - clamp(t / 1.3)));
    g.save(); g.globalAlpha = out; g.translate(x, y); g.rotate(k.spin * t); g.beginPath(); k.p.forEach(([a, c], i) => g[i ? "lineTo" : "moveTo"](a, c)); g.closePath(); g.lineJoin = "round"; g.lineWidth = 2; g.fillStyle = "#262b3a"; g.strokeStyle = k.hot && t < 0.9 ? "#ffb14a" : "#a9b4cc"; g.stroke(); g.fill(); g.restore();
  }
  g.restore();
}
