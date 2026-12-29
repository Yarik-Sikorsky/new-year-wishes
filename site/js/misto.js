// Краєвиди за вікном: буденне вечірнє місто й ліс для бліндажа. Малюються раз, рухоме дає view.js.
import { fir, glow, hash, lin } from "./brush.js";

const WARM = ["#ffd873", "#ffe6a0", "#ffbf5e", "#fff0c0"], SNOW = "#eef3ff", SHADE = "#c3cdf5", INKY = "#141a4c";
let g = null, off = 0.42; // off: яка частка вікон темна
const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const P = (d, c) => { g.fillStyle = c; g.fill(new Path2D(d)); };
const S = (d, c, w = 1) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(new Path2D(d)); };
const O = (x, y, r, c, k = 1) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * k, 0, 0, 7); g.fill(); };
const light = (x, y, r, c = "#ffb545", a = 0.5) => glow(g, x, y, r, c, a);
/** Вікно квартири: світло, штори, рама. */
function pane(x, y, w, h, n, dark = "#20265f") {
  const q = hash(n), on = q > off; R(x, y, w, h, on ? (q > 0.95 && off < 0.5 ? "#9fd4ff" : WARM[Math.floor(q * 97) % 4]) : dark);
  if (on && hash(n * 3) > 0.55) { const c = ["#f08a5a", "#e8785f", "#c9a0ff", "#8fd0b0"][Math.floor(hash(n * 5) * 4)]; g.globalAlpha = 0.75; R(x, y, w * 0.24, h, c); R(x + w * 0.76, y, w * 0.24, h, c); g.globalAlpha = 1; }
  else if (on && hash(n * 7) > 0.8) { P(`M${x + w * 0.5},${y + h * 0.2} L${x + w * 0.78},${y + h} H${x + w * 0.22}Z`, "#2f9a68"); O(x + w * 0.5, y + h * 0.2, 0.6, "#ff6b57"); }
  R(x + w / 2 - 0.25, y, 0.5, h, on ? "#a86f3a" : "#39408a");
}
const PLASTER = ["#5661b8", "#7a5cb0", "#3f78a8", "#a0628c", "#4a56a4", "#8a6ab4"];
/** Панельний будинок: x зліва, y земля, cols вікон, floors поверхів. */
function panel(x, y, cols, floors, n, door = false, haze = 0) { // haze: дальній, у вечірньому серпанку
  const cw = 9, fh = 9, w = cols * cw + 4, h = floors * fh + (door ? 5 : 3), top = y - h, c = PLASTER[n % 6];
  R(x, top, w, h + 40, c); g.globalAlpha = 0.22; R(x + w * 0.72, top, w * 0.28, h + 40, INKY); for (let f = 1; f <= floors; f++) R(x, top + f * fh + 1, w, 0.5, INKY); for (let k = 1; k < cols; k++) if (k % 2 === 0) R(x + 2 + k * cw, top, 0.5, h, INKY); g.globalAlpha = 1;
  for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
    const X = x + 2 + k * cw + 1.7, Y = top + f * fh + 3; if (door && f === floors - 1 && k === Math.floor(cols / 2)) continue; pane(X, Y, 5.6, 5, n * 31 + f * 7 + k * 13);
    if (k % 4 === 1) { R(X - 1, Y + 3, 7.6, 3.3, ["#dfe4ff", "#f0c0a0", "#a8d8e8"][(f + n) % 3]); R(X - 1.3, Y + 2.5, 8.2, 0.9, SNOW); if (hash(f * 9 + n) > 0.72) for (let i = 0; i < 4; i++) O(X - 0.2 + i * 2, Y + 4.4 + (i % 2) * 0.6, 0.55, ["#ff6b57", "#ffd23f", "#2fcf9a", "#ff9fd0"][i]); }
    else R(X - 0.3, Y + 5, 6.2, 0.7, SNOW);
  }
  R(x - 1.2, top - 2, w + 2.4, 2.6, SNOW); R(x + 4, top - 8, 7, 6, "#3a4390"); R(x + 3.4, top - 9.2, 8.2, 1.6, SNOW); S(`M${x + w - 9},${top - 2} v-10 m-3,2 h6 m-5,3 h4`, "#8a94dc", 0.7);
  if (door) { const X = x + 2 + Math.floor(cols / 2) * cw; light(X + 4.5, y - 9, 20, "#ffb545", 0.55); R(X + 1.4, y - 8, 6.2, 8, "#6a3f3a"); R(X + 2.6, y - 6.8, 3.8, 2.6, "#ffd873"); R(X - 1.5, y - 11, 12, 1.6, "#8a94dc"); P(`M${X - 2},${y - 11} q6.5,-3 13,0Z`, SNOW); O(X + 4.5, y - 8.8, 0.8, "#fff3c0"); }
  if (haze) { g.globalAlpha = haze; R(x - 1.2, top - 2, w + 2.4, h + 42, "#3a3f9f"); R(x + 3.4, top - 9.2, 8.2, 7.2, "#3a3f9f"); g.globalAlpha = 1; }
}
/** Ліхтар: світло конусом на сніг. */
function lantern(x, y, h = 30, side = 1) {
  const X = x + side * 6; g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = lin(g, 0, y - h, 0, y + 2, "#ffcf7088", "#ffcf7010"); g.beginPath(); g.moveTo(X - 1.5, y - h + 1); g.lineTo(X + 1.5, y - h + 1); g.lineTo(X + 13, y + 2); g.lineTo(X - 13, y + 2); g.fill(); g.restore();
  S(`M${x},${y} V${y - h + 3} Q${x},${y - h - 1} ${X},${y - h}`, "#2a3178", 1.3); R(X - 2.4, y - h - 0.6, 4.8, 1.6, "#2a3178"); R(X - 2.6, y - h - 1.6, 5.2, 1.1, SNOW); O(X, y - h + 1.4, 1.5, "#fff6d0"); light(X, y - h + 1.5, 13, "#ffc860", 0.7);
}
/** Авто під снігом. */
function car(x, y, c, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = 0.25; O(9, 0.4, 12, INKY, 0.16); g.globalAlpha = 1; P("M-2,-1.6 Q-2.4,-6 1,-6.4 L4,-6.8 L7,-10.6 H14 L17.6,-6.8 Q21,-6.4 20.6,-1.6Z", c); P("M5.6,-6.8 L7.8,-9.7 H10.2 V-6.8Z M11,-6.8 V-9.7 H13.6 L16,-6.8Z", "#27307c");
  P("M6.2,-10 Q6.6,-12.6 10.4,-12.6 Q14.4,-12.6 14.8,-10 Q10.6,-10.9 6.2,-10Z", SNOW); P("M-1.8,-5.6 Q-1.2,-7.8 3.8,-7.2 L4.6,-6.6Z", SNOW); O(3, -1.4, 2.2, "#171c4e"); O(15.6, -1.4, 2.2, "#171c4e"); O(3, -1.4, 0.9, "#aab4e6"); O(15.6, -1.4, 0.9, "#aab4e6"); R(19.4, -4.8, 1.2, 1.6, "#ff6b57"); g.restore();
}
/** Голе дерево з інеєм. */
function tree(x, y, h, n = 1) {
  const go = (X, Y, a, l, w, d) => { const U = X + Math.sin(a) * l, V = Y - Math.cos(a) * l; S(`M${X},${Y} L${U},${V}`, "#232a6c", w); if (w > 0.7) S(`M${X - w * 0.25},${Y} L${U - w * 0.25},${V}`, "#dfe8ffaa", w * 0.32); if (d) for (const k of [-1, 1, 0]) if (k || hash(d * 7 + n) > 0.4) go(U, V, a + k * (0.42 + hash(d * 3 + k + n) * 0.2), l * 0.72, w * 0.64, d - 1); }; go(x, y, 0, h * 0.34, h * 0.055, 4);
}
/** Сніговий намет: хвиляста земля. */
const drift = (w, y, amp, f, seed, c) => { let d = `M-4,300 L-4,${y}`; for (let a = -4; a <= w + 8; a += 5) d += ` L${a},${y - Math.sin(a / f + seed) * amp}`; P(d + ` V300Z`, c); };
function snowman(x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); O(0, -3.4, 4.2, SNOW); O(0, -9, 3.1, SNOW); O(0, -13.4, 2.3, SNOW); O(-0.8, -13.8, 0.35, INKY); O(0.9, -13.8, 0.35, INKY); P("M0,-13.2 L3.4,-12.6 L0,-12.3Z", "#ff8a3c"); P("M-2.4,-11.6 Q0,-10.2 2.4,-11.6 L2.2,-10.4 Q0,-9.4 -2.2,-10.4Z", "#ff6b57"); R(-2.4, -16.2, 4.8, 1, "#3a4390"); R(-1.6, -19, 3.2, 3, "#3a4390"); S("M-2.8,-9.6 l-4,-2.4 M2.8,-9.6 l4,-2.8", "#5b3a4a", 0.7); g.restore(); }

/* ---------- Місто: двір між панельками (вибір власника 29.12) ---------- */
function yard(w, f, seed) {
  for (let x = -10, i = 0; x < w; i++) { const c = 3 + Math.floor(hash(i + seed) * 3); panel(x, -16, c, 6 + Math.floor(hash(i * 3 + seed) * 4), 4, false, 0.5); x += c * 9 + 14 + hash(i * 5) * 14; }
  drift(w, -14, 1.5, 30, seed, "#a9b8f0");
  const m = f * w, c = w > 150 ? 6 : 5; for (let x = m - 28 - (c * 9 + 34) * 10, i = 0; x < w; i++) { const n = i + seed; panel(x, -8, c, [4, 7, 5, 6][i % 4], n, true); x += c * 9 + 34; }
  drift(w, -7, 1.4, 26, seed + 2, "#dfe7ff");
  for (let x = m - 30 - 110 * 7, i = 0; x < w + 20; i++) { car(x + 33, -5, ["#5ab4ff", "#2fcf9a", "#ffc93c", "#ff6b57"][i % 4], 0.95); car(x + 72, -4.4, ["#ffc93c", "#ff9fd0", "#e9ecff"][i % 3], 0.95); if (off < 0.5 || i % 2) lantern(x + 25, -4, 31, 1); tree(x + 100, -4, 34, i); x += 110; }
  drift(w, -1, 1.6, 22, seed + 4, SNOW); snowman(m + 33, 0, 0.9);
}
/* ---------- Ліс для бліндажа ---------- */
/** Густий ялиновий ліс у снігу. */
function spruces(w, seed) {
  for (const [y, step, size, c] of [[-34, 9, 0.44, ["#2a3282", "#3a44a0", "#a9b8ff66"]], [-22, 14, 0.56, ["#1c2468", "#2a3584", "#c4d0ffaa"]], [-10, 25, 0.72, ["#101a4c", "#1c2e6e", "#e6ecff"]]]) { for (let x = -6, i = 0; x < w + 12; i++) { fir(g, x, y, size * (0.8 + hash(i * 3 + y + seed) * 0.45), ...c); x += step * (0.7 + hash(i + seed + y) * 0.7); } g.globalAlpha = 0.5; drift(w, y + 1, 2, 30, y, "#7a86e0"); g.globalAlpha = 1; }
  drift(w, -8, 2.4, 30, seed, SNOW); for (let i = 0; i < 9; i++) { O(w * 0.36 + i * 3.6 + Math.sin(i) * 2, -7 + i * 0.9, 0.9, "#b4c2f4", 0.6); } // сліди лапок на снігу
}
/** Місто й ліс далеко й низько: більшість вікна займає небо, на ньому малюють сузір'я (власник 29.12).
    o як у вікна; lift піднімає землю, house: де цікаве, щоб його не закривали котики. forest: ліс. dark: без світла, горить лише кілька вікон. */
export function drawPlace(ctx, o, seed = 1, { forest = false, dark = false } = {}) {
  const s = o.lift ? 0.84 : o.kind === "slit" ? 0.46 : 0.64, was = g; g = ctx; off = dark ? 0.93 : 0.42; g.save(); g.translate(o.x, o.bottom - (o.lift ?? 0)); g.scale(s, s);
  const w = o.w / s; if (forest) spruces(w, seed); else yard(w, o.house ?? (o.wide ? 0.68 : 0.34), seed); g.globalAlpha = 1; g.restore(); g = was;
}
