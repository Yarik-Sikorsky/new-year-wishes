// Краєвиди за вікном: буденне вечірнє місто й ліс для бліндажа. Малюються раз, рухоме дає view.js.
import { fir, glow, hash, lin } from "./brush.js";

const WARM = ["#ffd873", "#ffe6a0", "#ffbf5e", "#fff0c0"], SNOW = "#eef3ff", SHADE = "#c3cdf5", INKY = "#141a4c";
let g = null;
const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const P = (d, c) => { g.fillStyle = c; g.fill(new Path2D(d)); };
const S = (d, c, w = 1) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(new Path2D(d)); };
const O = (x, y, r, c, k = 1) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * k, 0, 0, 7); g.fill(); };
const light = (x, y, r, c = "#ffb545", a = 0.5) => glow(g, x, y, r, c, a);
/** Вікно квартири: світло, штори, рама. */
function pane(x, y, w, h, n, dark = "#20265f") {
  const q = hash(n), on = q > 0.42; R(x, y, w, h, on ? (q > 0.95 ? "#9fd4ff" : WARM[Math.floor(q * 97) % 4]) : dark);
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

/* ---------- Місто: чотири варіанти на вибір ---------- */
/** 1. Двір між панельками. */
function yard(w, f, seed) {
  for (let x = -10, i = 0; x < w; i++) { const c = 3 + Math.floor(hash(i + seed) * 3); panel(x, -16, c, 6 + Math.floor(hash(i * 3 + seed) * 4), 4, false, 0.5); x += c * 9 + 14 + hash(i * 5) * 14; }
  drift(w, -14, 1.5, 30, seed, "#a9b8f0");
  const m = f * w, c = w > 150 ? 6 : 5; for (let x = m - 28 - (c * 9 + 34) * 10, i = 0; x < w; i++) { const n = i + seed; panel(x, -8, c, [4, 7, 5, 6][i % 4], n, true); x += c * 9 + 34; }
  drift(w, -7, 1.4, 26, seed + 2, "#dfe7ff");
  for (let x = m - 30 - 110 * 7, i = 0; x < w + 20; i++) { car(x + 33, -5, ["#5ab4ff", "#2fcf9a", "#ffc93c", "#ff6b57"][i % 4], 0.95); car(x + 72, -4.4, ["#ffc93c", "#ff9fd0", "#e9ecff"][i % 3], 0.95); lantern(x + 25, -4, 31, 1); tree(x + 100, -4, 34, i); x += 110; }
  drift(w, -1, 1.6, 22, seed + 4, SNOW); snowman(m + 33, 0, 0.9);
}
/** 2. Вулиця з крамничками й трамваєм. */
function avenue(w, f, seed) {
  const WALL = ["#a0628c", "#3f78a8", "#b8745f", "#6a5cc0", "#4a8a90", "#8a5aa8"], SHOP = [["КАВА", "#6a3f3a"], ["ХЛІБ", "#b8602f"], ["КВІТИ", "#2f8a68"], ["КНИГИ", "#3a4aa8"], ["АПТЕКА", "#2a9a70"]];
  for (let x = -8, i = 0; x < w; i++) { const c = 3 + (i % 2); panel(x, -30, c, 6 + Math.floor(hash(i * 3 + seed) * 4), 4, false, 0.5); x += c * 9 + 20 + hash(i) * 20; }
  const m = f * w; for (let x = m - 26 - 52 * 14, i = 0; x < w; i++) {
    const bw = 52, fl = 3 + ((i * 2 + seed) % 2), h = fl * 13 + 21, y = -8, top = y - h, c = WALL[(i + seed) % 6], [name, col] = SHOP[(i + 2) % 5]; R(x, top, bw, h, c); g.globalAlpha = 0.2; R(x + bw - 9, top, 9, h, INKY); g.globalAlpha = 1;
    for (let r = 0; r < fl; r++) for (let k = 0; k < 4; k++) { const X = x + 4.5 + k * 11.7, Y = top + 5 + r * 13; R(X - 1, Y - 1, 8.4, 9.6, "#e8e2ff"); pane(X, Y, 6.4, 7.6, i * 19 + r * 5 + k * 3 + seed); R(X - 1.4, Y + 8.4, 9.2, 1, SNOW); }
    R(x - 1, top - 2, bw + 2, 2.6, "#e8e2ff"); if (i % 2) { P(`M${x - 2},${top - 1} L${x + 8},${top - 13} H${x + bw - 8} L${x + bw + 2},${top - 1}Z`, SNOW); R(x + 20, top - 12, 11, 9, c); pane(x + 22.4, top - 10, 6, 6, i + 50); P(`M${x + 18},${top - 11} L${x + 25.5},${top - 17} L${x + 33},${top - 11}Z`, SHADE); } else { P(`M${x - 2},${top - 1.6} Q${x + bw / 2},${top - 6} ${x + bw + 2},${top - 1.6}Z`, SNOW); R(x + 34, top - 11, 6, 8, "#6a3f5a"); R(x + 33, top - 12, 8, 2, SNOW); }
    light(x + 24, y - 8, 34, "#ffb545", 0.55); R(x + 3, y - 12, 30, 12, "#ffe6a0"); R(x + 3, y - 12, 30, 12, "#ffbf5e55"); R(x + 17.6, y - 12, 0.9, 12, col); R(x + 37, y - 13, 9, 13, col); R(x + 39, y - 11, 5, 6, "#ffe6a0"); for (let k = 0; k < 4; k++) O(x + 7 + k * 7, y - 2.4, 1.7, ["#ff9fd0", "#c98f4e", "#ff6b57", "#8fd0b0"][k]);
    R(x + 1.5, y - 19, bw - 3, 6.4, col); g.fillStyle = "#fff"; g.font = "900 5.4px Rubik, Arial"; g.textAlign = "center"; g.fillText(name, x + 20, y - 14); P(`M${x + 1},${y - 19} q${bw / 2 - 1},-2.4 ${bw - 2},0Z`, SNOW); x += bw;
  }
  drift(w, -7, 0.4, 40, 1, "#dfe7ff"); R(0, -3.4, w, 0.7, "#7a86c4"); R(0, -1, w, 0.8, "#7a86c4");
  S(`M-5,-52 Q${w / 2},-46 ${w + 5},-52`, "#5a64b8", 0.5);const tx = 0; g.save(); g.translate(m + (w > 150 ? 58 : 25), -1); g.scale(0.82, 0.8); S(`M${tx + 5},-24 l4,-13 l-5,-14`, "#5a64b8", 0.8); light(tx + 24, -12, 40, "#ffd070", 0.3); P(`M${tx},-3 V-20 Q${tx},-24 ${tx + 4},-24 H${tx + 48} Q${tx + 52},-24 ${tx + 52},-20 V-3Z`, "#ff6b57"); R(tx, -10, 52, 2, "#fff6e0"); for (let k = 0; k < 6; k++) { R(tx + 3 + k * 8, -20.5, 6, 8.4, "#ffe6a0"); if (k % 2) { O(tx + 6 + k * 8, -14.6, 1.9, "#5b3a6a"); R(tx + 4 + k * 8, -13.8, 4, 1.7, "#5b3a6a"); } } P(`M${tx + 1},-23.4 Q${tx + 26},-28 ${tx + 51},-23.4Z`, SNOW); for (const k of [9, 15, 37, 43]) O(tx + k, -2.6, 2, "#171c4e"); O(tx + 1.4, -6, 1.1, "#fff6d0"); light(tx + 1, -6, 12, "#ffe6a0", 0.7); g.restore();
  for (let x = m + 24 - 104 * 7; x < w + 20; x += 104) lantern(x, -5, 40, -1); drift(w, 2, 1, 30, 2, SNOW);
}
/** 3. Дахи: вид із верхнього поверху. */
function roofs(w, f, seed) {
  for (let x = -10, i = 0; x < w; i++) { const c = 3 + (i % 3); panel(x, -36, c, 3 + Math.floor(hash(i * 3 + seed) * 5), 4, false, 0.45); x += c * 9 + 10 + hash(i) * 18; }
  const smoke = (x, y) => { for (let i = 0; i < 7; i++) { g.globalAlpha = 0.34 - i * 0.045; O(x + Math.sin(i * 0.9) * 2 + i * 1.7, y - 3 - i * 4.4, 2 + i * 0.95, "#dfe6ff"); } g.globalAlpha = 1; };
  const roof = (x, y, bw, h, c, n, cat) => { // y: низ схилу
    R(x + 3, y - 1, bw - 6, 120, c); P(`M${x},${y} L${x + bw * 0.2},${y - h} H${x + bw * 0.8} L${x + bw},${y}Z`, SNOW); P(`M${x + bw * 0.62},${y - h} H${x + bw * 0.8} L${x + bw},${y} H${x + bw * 0.74}Z`, SHADE); P(`M${x},${y} q${bw / 8},3.4 ${bw / 4},0 t${bw / 4},0 t${bw / 4},0 t${bw / 4},0 V${y - 1} H${x}Z`, SNOW);
    const X = x + bw * 0.42; light(X, y - h * 0.4, 16, "#ffb545", 0.3); R(X - 5, y - h * 0.72, 10, h * 0.6, c); pane(X - 3.2, y - h * 0.62, 6.4, h * 0.44, 3 + n * 0); P(`M${X - 7},${y - h * 0.68} L${X},${y - h * 1.08} L${X + 7},${y - h * 0.68}Z`, "#fff"); S(`M${X - 7},${y - h * 0.68} L${X},${y - h * 1.08} L${X + 7},${y - h * 0.68}`, SHADE, 0.9);
    const C = x + bw * 0.7; smoke(C + 3, y - h - 9); R(C, y - h - 8, 6, 12, "#b8745f"); R(C, y - h - 3, 6, 0.6, "#7a4a58"); R(C - 1, y - h - 9.4, 8, 2.2, SNOW); S(`M${x + bw * 0.27},${y - h} v-15 m-5,2 h10 m-8,4 h6`, "#aab4e6", 0.8);
    if (cat) { const k = x + bw * 0.52; P(`M${k - 3},${y - h + 0.6} Q${k - 3.6},${y - h - 6} ${k - 1.8},${y - h - 7.6} L${k - 2.6},${y - h - 11.4} L${k - 0.6},${y - h - 9.8} H${k + 1} L${k + 3},${y - h - 11.4} L${k + 2.4},${y - h - 7.4} Q${k + 4},${y - h - 4} ${k + 3.4},${y - h + 0.6}Z`, INKY); S(`M${k + 3},${y - h} q5,0.6 5.4,-4.4`, INKY, 1.5); }
    for (let r = 0; r < 3; r++) for (let k = 0; k < Math.floor((bw - 10) / 11); k++) pane(x + 7 + k * 11, y + 6 + r * 13, 6, 7.4, n * 17 + r * 3 + k * 7);
  };
  const m = f * w; for (let x = m - 60 - 62 * 11, i = 0; x < w; i++, x += 62) roof(x + 20, -26 - hash(i * 3 + seed) * 6, 58, 20, ["#5661b8", "#7a5cb0", "#3f78a8"][i % 3], i);
  for (let x = m - 34 - 78 * 10, i = 0; x < w; i++, x += 78) roof(x, -2 - hash(i * 5 + seed) * 3, 74, 24, ["#a0628c", "#4a8a90", "#6a5cc0"][i % 3], i + 9, i % 2 === 0);
}
/** 4. Місто за річкою: міст і вогні у воді. */
function river(w, f, seed) {
  const y = -27, lit = []; for (let layer = 0; layer < 2; layer++) for (let x = -10, i = 0; x < w; i++) { const c = 2 + Math.floor(hash(i + seed + layer * 9) * 4), fl = (layer ? 2 : 5) + Math.floor(hash(i * 3 + seed + layer) * (layer ? 4 : 4)); panel(x, y, c, fl, layer ? i + seed : 4, false, layer ? 0 : 0.5); if (layer) lit.push([x + 6 + hash(i) * c * 7, WARM[i % 4]]); x += c * 9 + 4 + (layer ? 9 + hash(i * 5) * 16 : 8); }
  R(0, y - 1.4, w, 2.4, SNOW); g.fillStyle = lin(g, 0, y, 0, 0, "#6a62cc", "#343a9a", "#1a2068"); g.fillRect(0, y + 0.6, w, 60);
  g.save(); g.globalCompositeOperation = "lighter"; for (const [x, c] of lit) for (let i = 0; i < 8; i++) { g.globalAlpha = 0.5 - i * 0.055; R(x - 4 + hash(i + x) * 3, y + 2.4 + i * 2.7, 6 - i * 0.4 + hash(i * 3 + x) * 3, 1, c); } g.restore(); g.globalAlpha = 1;
  const m = f * w, b = -36; for (let x = m - 40 - 50 * 13, i = 0; x < w + 50; i++, x += 50) { S(`M${x},${b} Q${x + 25},${b - 25} ${x + 50},${b}`, "#8a94ec", 2); for (let k = 1; k < 8; k++) { const t = k / 8; S(`M${x + 50 * t},${b} V${b - 50 * t * (1 - t)}`, "#8a94ec", 0.7); } R(x - 2, b, 4, 15, "#4a53ac"); R(x - 3.4, b + 13, 6.8, 2, SNOW); for (const k of [8, 25, 42]) { O(x + k, b - 3.4, 0.9, "#fff6d0"); light(x + k, b - 3.4, 7, "#ffc860", 0.6); S(`M${x + k},${b} v-3`, "#4a53ac", 0.6); } } R(0, b, w, 2.8, "#4a53ac"); R(0, b - 0.8, w, 1, SNOW); for (let x = 12; x < w; x += 46) { car(x, b + 0.6, ["#ffc93c", "#ff6b57", "#e9ecff"][Math.floor(x) % 3], 0.34); }
  drift(w, -3, 1.6, 34, seed, SNOW); for (let x = m - 14 - 96 * 7, i = 0; x < w + 20; i++, x += 96) { lantern(x, -2, 27, 1); S(`M${x + 22},-5 h14 M${x + 24},-5 v4 M${x + 34},-5 v4 M${x + 22},-9 h14`, "#5b3a4a", 1.3); R(x + 21.4, -6.4, 15.2, 1.2, "#fff"); tree(x + 58, -1, 32, i + 3); }
}
const CITY = [yard, avenue, roofs, river];

/* ---------- Ліс для бліндажа ---------- */
/** Сосна: рівний рудуватий стовбур, крона вгорі. */
function pine(x, y, h, n, near) {
  const w = h * (near ? 0.045 : 0.034), c = near ? ["#5a3a58", "#8a5a68"] : ["#33397f", "#4a52a0"]; g.fillStyle = lin(g, 0, y - h, 0, y, c[1], c[0]); g.fill(new Path2D(`M${x - w},${y + 3} L${x - w * 0.5},${y - h} H${x + w * 0.5} L${x + w},${y + 3}Z`)); if (near) S(`M${x - w * 0.7},${y} L${x - w * 0.4},${y - h}`, "#e6ecffcc", w * 0.4);
  const leaf = near ? ["#14235a", "#1c3068"] : ["#28317c", "#303a8c"], blob = (dx, dy, r, k) => { const X = x + dx * h, Y = y - h + dy * h, q = r * h; O(X, Y, q, leaf[k % 2], 0.62); O(X - q * 0.62, Y + q * 0.16, q * 0.56, leaf[k % 2], 0.6); O(X + q * 0.66, Y + q * 0.12, q * 0.52, leaf[k % 2], 0.6); g.globalAlpha = near ? 1 : 0.4; P(`M${X - q * 0.82},${Y - q * 0.2} Q${X - q * 0.4},${Y - q * 0.86} ${X + q * 0.1},${Y - q * 0.62} Q${X + q * 0.7},${Y - q * 0.6} ${X + q * 0.86},${Y - q * 0.12} Q${X + q * 0.4},${Y - q * 0.34} ${X},${Y - q * 0.26} T${X - q * 0.82},${Y - q * 0.2}Z`, SNOW); g.globalAlpha = 1; };
  const t = hash(n) > 0.5 ? 1 : -1; S(`M${x},${y - h * 0.62} l${t * h * 0.09},${-h * 0.05} M${x},${y - h * 0.72} l${-t * h * 0.1},${-h * 0.05}`, c[0], w * 0.5); // суха гілка й нижні
  blob(t * 0.1, 0.32, 0.062, 1); blob(-t * 0.1, 0.22, 0.078, 0); blob(t * 0.085, 0.14, 0.085, 1); blob(-t * 0.04, 0.05, 0.09, 0); blob(t * 0.02, -0.045, 0.062, 1);
}
/** 5. Сосновий ліс: стовбури, стежка, місячне світло. */
function pines(w, seed) {
  g.fillStyle = lin(g, 0, -120, 0, 0, "#4a55b800", "#6a78d8aa"); g.fillRect(0, -120, w, 130); for (let x = -4, i = 0; x < w + 6; i++) { pine(x, -20, 78 + hash(i + seed) * 26, i, false); x += 6 + hash(i * 3 + seed) * 7; } drift(w, -19, 2, 26, seed, "#a9b8f0");
  for (let x = 2, i = 0; x < w + 6; i++) { if (Math.abs(x / w - 0.42) > 0.09) pine(x, -11, 98 + hash(i * 5 + seed) * 24, i + 3, true); x += 17 + hash(i * 7 + seed) * 12; } drift(w, -10, 2.4, 34, seed + 2, "#dfe7ff"); P(`M${w * 0.42 - 2},-12 Q${w * 0.5},-6 ${w * 0.36},4 H${w * 0.62} Q${w * 0.56},-6 ${w * 0.42 + 2},-12Z`, "#b4c2f4"); drift(w, 2, 1, 20, 1, SNOW);
  for (const [q, s] of [[0.1, 0.24], [0.7, 0.3], [0.9, 0.22]]) fir(g, w * q, -3, s, "#101a4c", "#1c2a6a", "#dfe8ff");
}
/** 6. Густий ялиновий ліс у снігу. */
function spruces(w, seed) {
  for (const [y, step, size, c] of [[-34, 9, 0.44, ["#2a3282", "#3a44a0", "#a9b8ff66"]], [-22, 14, 0.56, ["#1c2468", "#2a3584", "#c4d0ffaa"]], [-10, 25, 0.72, ["#101a4c", "#1c2e6e", "#e6ecff"]]]) { for (let x = -6, i = 0; x < w + 12; i++) { fir(g, x, y, size * (0.8 + hash(i * 3 + y + seed) * 0.45), ...c); x += step * (0.7 + hash(i + seed + y) * 0.7); } g.globalAlpha = 0.5; drift(w, y + 1, 2, 30, y, "#7a86e0"); g.globalAlpha = 1; }
  drift(w, -8, 2.4, 30, seed, SNOW); for (let i = 0; i < 9; i++) { O(w * 0.36 + i * 3.6 + Math.sin(i) * 2, -7 + i * 0.9, 0.9, "#b4c2f4", 0.6); } // сліди лапок на снігу
}
const WOOD = [pines, spruces];

/** Місто й ліс далеко й низько: більшість вікна займає небо, на ньому малюють сузір'я (власник 29.12).
    Намалювати землю: n 1–4 місто, 5–6 ліс. o як у вікна; lift піднімає землю, house: де цікаве, щоб його не закривали котики. */
export function drawPlace(ctx, o, n, seed = 1) {
  const s = o.lift ? 0.84 : o.kind === "slit" ? 0.46 : 0.64, was = g; g = ctx; g.save(); g.translate(o.x, o.bottom - (o.lift ?? 0)); g.scale(s, s);
  const w = o.w / s, f = o.house ?? (o.wide ? 0.68 : 0.34); n > 4 ? WOOD[n - 5](w, seed) : CITY[n - 1](w, f, seed); g.globalAlpha = 1; g.restore(); g = was;
}
