// Акварель на canvas: плями фарби, бризки, чорнильна лінія. Лише малює, нічого не знає про гру.
export const INK = "#17130f";
let g, seed = 5;
/** Малює на вказаному полотні. Однакове зерно дає однаковий малюнок. */
export function on(ctx, grain, draw) { const was = g; g = ctx; if (grain != null) seed = (grain % 2147483646) + 1; draw(ctx); g = was; }
export const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export const J = (a) => (R() - 0.5) * 2 * a;
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function mix(a, b, t) { a = rgb(a); b = rgb(b); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join(""); }

/** Плавна крива через точки. */
export function spl(P, closed = true, n = 8) {
  const out = [], N = P.length, at = (k) => (closed ? P[(k + N) % N] : P[Math.max(0, Math.min(N - 1, k))]);
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n, h = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      out.push([h(0), h(1)]);
    }
  }
  if (!closed) out.push(P[N - 1]);
  return out;
}
export const el = (x, y, rx, ry, n = 30, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: n }, (_, i) => { const t = a0 + ((a1 - a0) * i) / n; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
export const trace = (p) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); };
export const dot = (x, y, r, c = INK) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const flat = (p, c) => { trace(p); g.closePath(); g.fillStyle = c; g.fill(); };
export function curve(P, w, c = INK) { g.save(); g.lineCap = g.lineJoin = "round"; g.strokeStyle = c; g.lineWidth = w; trace(spl(P, false)); g.stroke(); g.restore(); }

/** Чорнильна лінія змінної товщини. */
export function ink(p, w = 2, closed = true, c = INK, alpha = 0.95) {
  g.save(); g.strokeStyle = c; g.lineCap = "round";
  const f = R() * 9;
  for (let k = 0; k < 2; k++) {
    g.globalAlpha = k ? alpha * 0.45 : alpha;
    let last = null;
    for (let i = 0; i < p.length + (closed ? 1 : 0); i++) {
      const q = p[i % p.length], x = q[0] + Math.sin(i * 0.31 + f) * 0.5 + (k ? J(0.5) + 0.5 : 0), y = q[1] + Math.cos(i * 0.27 + f) * 0.5 + (k ? J(0.5) : 0);
      if (last) { g.lineWidth = w * (k ? 0.5 : 0.65 + 0.5 * Math.abs(Math.sin(i * 0.09 + f))); g.beginPath(); g.moveTo(...last); g.lineTo(x, y); g.stroke(); }
      last = [x, y];
    }
  }
  g.restore();
}
export function dab(x, y, rx, ry, rot, c, a) {
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = a; g.fillStyle = c; g.beginPath();
  for (let i = 0; i < 14; i++) { const t = (i / 14) * 6.283, k = 0.78 + R() * 0.32; g.lineTo(Math.cos(t) * rx * k, Math.sin(t) * ry * k); }
  g.fill(); g.restore();
}
/** Акварельна заливка: шари плям, затікання донизу, бризки. */
export function water(p, c, { inside, n = 70, shade = "aa" } = {}) {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), a = Math.min(...xs), b = Math.min(...ys), w = Math.max(...xs) - a, h = Math.max(...ys) - b;
  g.save(); trace(p); g.closePath(); g.clip();
  g.fillStyle = mix(c, "#fff8ea", 0.12); g.fillRect(a - 1, b - 1, w + 2, h + 2);
  for (let i = 0; i < n; i++) dab(a + R() * w, b + R() * h, w * (0.1 + R() * 0.2), h * (0.05 + R() * 0.12), J(0.8), R() < 0.5 ? mix(c, "#fff8ea", 0.55) : mix(c, INK, 0.3), 0.09);
  if (shade) {
    const dark = mix(c, INK, 0.55), v = g.createLinearGradient(0, b + h * 0.25, 0, b + h), s = g.createLinearGradient(a, 0, a + w, 0);
    v.addColorStop(0, dark + "00"); v.addColorStop(1, dark + shade); g.fillStyle = v; g.fillRect(a, b, w, h);
    s.addColorStop(0, dark + "66"); s.addColorStop(0.18, dark + "00"); s.addColorStop(0.82, dark + "00"); s.addColorStop(1, dark + "66"); g.fillStyle = s; g.fillRect(a, b, w, h);
  }
  inside?.();
  for (let i = Math.min(3500, (w * h) / 90); i > 0; i--) { g.globalAlpha = 0.12 + R() * 0.3; dot(a + R() * w, b + Math.sqrt(R()) * h, 0.25 + R() * R() * 1.1, R() < 0.65 ? mix(c, INK, 0.6) : "#fff8ea"); }
  g.restore();
}
export function shape(p, c, o) { water(p, c, o); ink(p, 2); }
export function shadow(x, y, a, b) { for (let i = 0; i < 8; i++) dab(x + J(4), y + J(2), a * (0.8 + R() * 0.3), b * (0.8 + R() * 0.4), 0, "#1a1008", 0.07); }

/* ---------- Коти ---------- */
export const CATS = [
  { col: "#137f7c", st: "#9fdcd2" }, { col: "#e8635c", eyes: "big", w: 0.02 }, { col: "#f0a31f", st: "#b8690e", bib: 1 }, { col: "#a9b83a", eyes: "happy" },
  { col: "#f7efdf", st: "#7d7266", scarf: "#d8453e" }, { col: "#1f4b61", st: "#0e2531", eyes: "sleep" }, { col: "#8d8175", st: "#d6cdbf", eyes: "big", mouth: "sad" }, { col: "#e07a2f", st: "#a34a12", scarf: "#137f7c" },
  { col: "#c9a27c", eyes: "happy", bib: 1 }, { col: "#7a4b6b", st: "#c79dbb" }, { col: "#4f8f5b", bib: 1, eyes: "big" }, { col: "#e6a3a0", st: "#b5635f", eyes: "sleep" }, { col: "#4a4643", st: "#9d948b", scarf: "#f0a31f" }, { col: "#5b9bb0", mouth: "sad" },
];
/** Тулуб без очей і рота: їх домальовує drawFace, щоб кіт міг кліпати. */
export function drawCat(c, x, t, s, bottom) {
  const M = (q) => q.map(([a, b]) => [x + a * s, t + b * s]), w = c.w || 0, b = (bottom - t) / s;
  const half = [[0.15, 0.02], [0.18, 0], [0.33, -0.215], [0.335, -0.215], [0.37, 0], [0.37, 0.03], [0.42, 0.16], [0.5 + w, 0.5], [0.56 + w, 0.95], [0.56 + w, b]];
  const body = spl(M([...half.map(([a, y]) => [-a, y]).reverse(), [0, 0.028], ...half]), true, 7);
  shape(body, c.col, { inside() {
    if (c.bib) { const q = spl(M([[0, 0.17], [0.24, 0.24], [0.34, 0.5], [0.36, b + 0.1], [-0.36, b + 0.1], [-0.34, 0.5], [-0.24, 0.24]])); water(q, "#fbf4e4", { shade: "77" }); ink(q, 1.2, true, INK, 0.8); }
    g.save(); g.lineCap = "round";
    if (c.st) { g.strokeStyle = c.st; g.globalAlpha = 0.85; for (let i = 0; i < 7; i++) { const a = -0.105 + i * 0.035 + J(0.006); g.lineWidth = s * (i % 2 ? 0.014 : 0.022); g.beginPath(); g.moveTo(x + a * s, t); g.lineTo(x + a * 0.9 * s, t + (0.1 + R() * 0.06) * s); g.stroke(); } }
    g.strokeStyle = INK;
    for (let i = 0; i < 16; i++) { const k = R() < 0.5 ? -1 : 1, a = (0.3 + R() * 0.24) * k; g.globalAlpha = 0.35 + R() * 0.4; g.lineWidth = 0.6 + R() * 0.7; g.beginPath(); g.moveTo(x + a * s, t + b * 0.72 * s); g.quadraticCurveTo(x + (a + 0.02 * k) * s, t + b * 0.6 * s, x + (a + J(0.05)) * s, t + (0.62 + R() * 0.3) * s); g.stroke(); }
    g.restore();
  } });
  for (const k of [-1, 1]) {
    g.save(); g.globalAlpha = 0.5; flat(spl(M([[0.32 * k, -0.15], [0.345 * k, 0], [0.225 * k, 0.005]]), true, 6), mix(c.col, INK, 0.32)); g.restore();
    dab(x + 0.3 * k * s, t + 0.39 * s, s * 0.05, s * 0.034, 0, "#ee7f72", 0.6); dab(x + 0.3 * k * s, t + 0.39 * s, s * 0.034, s * 0.022, 0, "#ee7f72", 0.45);
    for (const d of [-0.04, 0.005, 0.05]) curve(M([[0.36 * k, 0.38 + d * 0.6], [0.48 * k, 0.365 + d], [0.62 * k, 0.375 + d * 1.7]]), 1);
  }
  flat(spl(M([[-0.022, 0.335], [0.022, 0.335], [0, 0.36]]), true, 5), INK);
  if (c.scarf) shape(spl(M([[-0.56 - w, 0.6], [0, 0.68], [0.56 + w, 0.6], [0.58 + w, 0.77], [0, 0.86], [-0.58 - w, 0.77]])), c.scarf, { shade: "55", inside() { for (let i = -7; i < 8; i++) curve(M([[i * 0.08, 0.6], [i * 0.08 + 0.02, 0.86]]), 0.8); } });
}
/** Обличчя. mood: null | wow | glad | sulk; look: зсув зіниць від -1 до 1. */
export function drawFace(c, x, t, s, { mood, blink, look = [0, 0] }) {
  const M = (q) => q.map(([a, b]) => [x + a * s, t + b * s]);
  const eyes = blink ? "shut" : mood === "wow" ? "wow" : mood === "glad" ? "happy" : mood === "sulk" ? "flat" : c.eyes;
  for (const k of [-1, 1]) {
    const a = 0.2 * k, b = 0.3, X = x + a * s, Y = t + b * s;
    if (eyes === "big" || eyes === "wow") {
      const r = s * (eyes === "wow" ? 0.095 : 0.073), q = el(X, Y, r, r * 1.03);
      flat(q, "#fdfaf2"); g.save(); g.strokeStyle = INK; g.lineWidth = 1.4; trace(q); g.closePath(); g.stroke(); g.restore();
      dot(X + look[0] * r * 0.42, Y + look[1] * r * 0.42, s * (eyes === "wow" ? 0.024 : 0.027));
    } else if (eyes === "happy") curve(M([[a - 0.05, b + 0.02], [a, b - 0.03], [a + 0.05, b + 0.02]]), 2);
    else if (eyes === "sleep") curve(M([[a - 0.05, b - 0.01], [a, b + 0.024], [a + 0.05, b - 0.01]]), 2);
    else if (eyes === "shut" || eyes === "flat") curve(M([[a - 0.045, b], [a + 0.045, b]]), 2);
    else { g.fillStyle = INK; g.beginPath(); g.ellipse(X + look[0] * s * 0.014, Y + look[1] * s * 0.014, s * 0.027, s * 0.036, 0, 0, 7); g.fill(); dot(X + look[0] * s * 0.014 - s * 0.008, Y - s * 0.013, s * 0.009, "#ffffff"); }
  }
  if (mood === "wow") { const q = spl(M([[-0.045, 0.385], [0.045, 0.385], [0.034, 0.46], [-0.034, 0.46]])); flat(q, "#e8776c"); g.save(); g.strokeStyle = INK; g.lineWidth = 1.4; trace(q); g.closePath(); g.stroke(); g.restore(); }
  else if (mood === "sulk" || (!mood && c.mouth === "sad")) curve(M([[-0.05, 0.405], [0, 0.372], [0.05, 0.405]]), 1.6);
  else curve(M([[-0.07, 0.37], [-0.035, 0.4], [0, 0.365], [0.035, 0.4], [0.07, 0.37]]), 1.6);
}
export function drawPaw(c, x, y, s) {
  const w = s * 0.095;
  shape(spl([[x - w, y - 3], [x - w * 0.75, y - w * 0.95], [x + w * 0.75, y - w * 0.95], [x + w, y - 3], [x + w * 0.85, y + w * 0.6], [x - w * 0.85, y + w * 0.6]]), c.bib ? "#fffdf6" : c.col, { n: 3, shade: "" });
  for (const d of [-0.3, 0.3]) curve([[x + d * w, y], [x + d * w, y + w * 0.5]], 1.1);
}

/* ---------- Предмети ---------- */
export function slipPath(x, y, w, a, squash = 0.62) { return [[-w, -w * 0.7], [w, -w * 0.8], [w, w * 0.75], [-w, w * 0.7]].map(([u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), y + (u * Math.sin(a) + v * Math.cos(a)) * squash]); }
export function drawSlip(x, y, w, a, squash) { const q = slipPath(x, y, w, a, squash); flat(q, "#ffe9a0"); g.save(); g.strokeStyle = INK; g.lineWidth = 1.2; g.lineJoin = "round"; trace(q); g.closePath(); g.stroke(); g.restore(); }
export function drawHat(x, y, s, count) {
  const c = "#5a4a44";
  shape([...el(x, y + s * 0.45, s * 0.48, s * 0.15, 18, 0, Math.PI), [x - s * 0.58, y], [x + s * 0.58, y]], c, { n: 20, shade: "88" });
  shape([...el(x, y + s * 0.24, s * 0.55, s * 0.16, 18, 0, Math.PI), ...el(x, y + s * 0.05, s * 0.585, s * 0.17, 18, Math.PI, 0)], "#d8453e", { n: 8, shade: "44" });
  shape(el(x, y - s * 0.05, s * 1.04, s * 0.33, 60), mix(c, "#ffffff", 0.14), { n: 26, shade: "44" });
  shape(el(x, y - s * 0.05, s * 0.62, s * 0.185, 50), "#2b1d18", { n: 8, shade: "" });
  g.save(); trace([...el(x, y - s * 0.05, s * 0.61, s * 0.18, 22, 0, Math.PI), [x - s * 0.8, y - s], [x + s * 0.8, y - s]]); g.clip();
  for (let i = 0; i < Math.min(count, 14); i++) drawSlip(x + J(0.42) * s, y - s * 0.06 + J(0.09) * s - (i > 8 ? s * 0.06 : 0), s * 0.15, J(0.8));
  g.restore();
}
function mug(x, y, s, c) {
  shadow(x + 2, y + s * 0.46, s * 0.62, s * 0.18); g.save(); g.lineCap = "round";
  for (const [w, k] of [[s * 0.17 + 3.4, INK], [s * 0.17, c]]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.ellipse(x + s * 0.45, y, s * 0.24, s * 0.21, 0, -1.45, 1.45); g.stroke(); }
  g.restore();
  shape([...el(x, y + s * 0.36, s * 0.42, s * 0.13, 16, 0, Math.PI), [x - s * 0.46, y - s * 0.4], ...el(x, y - s * 0.4, s * 0.46, s * 0.15, 16, Math.PI, Math.PI * 2), [x + s * 0.46, y - s * 0.4]], c, { n: 12, shade: "66" });
  shape(el(x, y - s * 0.4, s * 0.46, s * 0.15, 40), mix(c, "#ffffff", 0.45), { n: 4, shade: "" });
  flat(el(x, y - s * 0.385, s * 0.36, s * 0.1, 40), "#7d4a2e");
}
function mandarin(x, y, r) { shadow(x + 1, y + r * 0.75, r, r * 0.28); shape(spl(el(x, y, r, r * 0.88, 12)), "#ee8a2c", { n: 10, shade: "55" }); shape(spl([[x, y - r * 0.8], [x + r * 0.5, y - r * 1.25], [x + r, y - r * 1.02], [x + r * 0.5, y - r * 0.74]]), "#7f9b3c", { n: 2, shade: "" }); }

/* ---------- Кімната і стіл ---------- */
export function drawRoom(W, H) {
  water([[-5, -5], [W + 5, -5], [W + 5, H + 5], [-5, H + 5]], "#cfa676", { n: 260, shade: "" });
  const v = g.createRadialGradient(W / 2, 250, 90, W / 2, 250, Math.max(330, W * 0.6)); v.addColorStop(0, "rgba(255,240,205,.55)"); v.addColorStop(1, "rgba(90,50,25,.35)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  const at = W > 900 ? [W / 2, W / 2 - 330, W / 2 + 330] : [W / 2];
  for (const c of at) {
    const x = c - 79;
    water([[x, 54], [x + 158, 54], [x + 158, 170], [x, 170]], "#1f5468", { n: 40, inside() {
      dot(x + 122, 86, 13, "#fdf1cc");
      for (const [d, h] of [[18, 62], [44, 48], [68, 58], [96, 44], [124, 52], [146, 64]]) { const p = [[x + d - 16, 172], [x + d, 172 - h], [x + d + 16, 172]]; water(p, "#0f4a48", { n: 6 }); ink(p, 1.1, false); }
      for (let i = 0; i < 60; i++) dot(x + R() * 158, 54 + R() * 116, 0.6 + R() * 1.5, "#ffffff");
    } });
    for (const [a, b, w, h] of [[-9, 44, 176, 11], [-9, 169, 176, 12], [-9, 46, 11, 130], [156, 46, 11, 130], [75, 54, 8, 116], [0, 108, 158, 7]]) {
      const q = [[x + a, b], [x + a + w, b], [x + a + w, b + h], [x + a, b + h]];
      shape(q.flatMap((p, i) => { const z = q[(i + 1) % 4]; return [p, [(p[0] + z[0]) / 2, (p[1] + z[1]) / 2]]; }), "#f1e2c0", { n: 5, shade: "" });
    }
  }
}
export const tableEdge = (W) => { const rx = Math.max(345, W * 0.62); return (x) => 836 - 350 * Math.sqrt(Math.max(0, 1 - ((x - W / 2) / rx) ** 2)); };
export function drawTable(W, H, front) {
  const rx = Math.max(345, W * 0.62), y = tableEdge(W);
  shape(el(W / 2, 836, rx, 350, 160), "#8a5a34", { n: 200, shade: "", inside() {
    const n = Math.ceil(W / 60) + 3;
    for (let i = -n; i <= n; i++) { const a = i * 40; ink(spl([[W / 2 + a * 0.6, 480], [W / 2 + a * 1.05, 640], [W / 2 + a * 1.7, 860]], false), 1.2, false, "#2c1a10", 0.7); }
    const q = g.createRadialGradient(W / 2, 560, 30, W / 2, 580, Math.max(260, W * 0.45)); q.addColorStop(0, "rgba(255,205,130,.5)"); q.addColorStop(1, "rgba(40,20,10,.45)"); g.fillStyle = q; g.fillRect(0, 470, W, H);
  } });
  for (const c of front) for (const k of [-1, 1]) { const x = c.x + k * 0.2 * c.s + (W / 2 - c.x) * 0.05; drawPaw(c.look, x, y(x), c.s); }
  shadow(W / 2 + 3, 616, 66, 17);
  mug(W / 2 - 125, 582, 30, "#1c8a86"); mug(W / 2 + 123, 578, 30, "#f4ead4"); mandarin(W / 2 - 89, 614, 13); mandarin(W / 2 + 91, 614, 13);
  if (W > 700) { mug(W / 2 - 280, 640, 32, "#e8635c"); mandarin(W / 2 + 270, 640, 15); mandarin(W / 2 + 298, 652, 14); }
}

/* ---------- Перша сторінка: лапки тягнуться до шапки ---------- */
/** Лапка, що дивиться вгору: кінчики пальців біля (x, 0), рука тягнеться вниз на length. */
export function drawArm(c, x, length) {
  const M = (q) => q.map(([a, b]) => [x + a, b]), side = [[-31, 26], [-30, 48], [-24, 70], [-26, 110], [-34, 240], [-44, length]];
  const toes = [[-27, 13], [-19, 8], [-14.5, 14], [-11, 3], [-4, 0], [0, 9], [4, 0], [11, 3], [14.5, 14], [19, 8], [27, 13]];
  const arm = spl(M([...side.slice().reverse(), ...toes, ...side.map(([a, b]) => [-a, b])]), true, 8);
  water(arm, c.col, { n: 110, shade: "55", inside() {
    if (c.spot) for (const [a, b, r] of [[-24, 150, 24], [26, 215, 28], [-18, 300, 30], [22, 390, 30], [-24, 480, 34], [20, 580, 34]]) if (b < length) dab(x + a, b, r, r * 1.35, 0.3, c.spot, 0.95);
    if (c.stripe) for (let b = 120; b < length; b += 52) { flat(spl(M([[-60, b - 11], [-8, b - 3], [2, b + 3], [-8, b + 8], [-60, b + 13]])), c.stripe); flat(spl(M([[60, b + 15], [10, b + 23], [0, b + 28], [10, b + 33], [60, b + 39]])), c.stripe); }
    if (c.sock) { const q = spl(M([[-60, -20], [60, -20], [60, 92], [24, 84], [6, 98], [-14, 86], [-60, 96]])); flat(q, c.sock); water(q, c.sock, { n: 30, shade: "" }); }
    for (let i = 0; i < 26; i++) { const k = R() < 0.5 ? -1 : 1, b = 90 + R() * (length - 90); curve(M([[k * 34, b], [k * (27 + R() * 5), b - 12 - R() * 10]]), 0.8); }
  } });
  ink(arm, 2.6);
  if (c.palm) {
    shape(spl(M([[-15, 40], [-7, 32], [0, 35], [7, 32], [15, 40], [13, 52], [0, 49], [-13, 52]])), "#ef9d95", { n: 8, shade: "" });
    for (const [a, b] of [[-20, 23], [-7.5, 17], [7.5, 17], [20, 23]]) shape(spl(el(x + a, b, 4.8, 6, 9)), "#ef9d95", { n: 3, shade: "" });
  } else for (const a of [-14.5, 0, 14.5]) curve(M([[a, a ? 14 : 9], [a * 0.94, a ? 24 : 21]]), 2.2);
}
export function drawHatTop(x, y, r) {
  shadow(x + 5, y + 10, r * 1.06, r * 1.04);
  shape(spl(el(x, y, r, r * 0.95, 16).map(([a, b]) => [a + J(1.6), b + J(1.6)])), "#6b5a52", { n: 60, shade: "33" });
  shape(el(x, y, r * 0.69, r * 0.65, 50), "#d8453e", { n: 14, shade: "33" });
  const hole = el(x, y, r * 0.6, r * 0.56, 50);
  shape(hole, "#2b1d18", { n: 10, shade: "" });
  g.save(); trace(hole); g.clip();
  for (let i = 0; i < 13; i++) drawSlip(x + J(0.38) * r, y + J(0.34) * r, r * 0.15, R() * 3, 0.95);
  g.restore();
}
export function drawBoard(W, H) {
  water([[-5, -5], [W + 5, -5], [W + 5, H + 5], [-5, H + 5]], "#e3c187", { n: 240, shade: "" });
  for (let x = W / 2 % 74; x < W; x += 74) ink(spl(Array.from({ length: 10 }, (_, i) => [x + J(1.6), (i * H) / 9]), false), 1.2, false, "#7a5228", 0.45);
  const v = g.createRadialGradient(W / 2, 235, 80, W / 2, 235, Math.max(420, W * 0.6)); v.addColorStop(0, "rgba(255,246,215,.6)"); v.addColorStop(1, "rgba(110,60,25,.3)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
export const ARMS = [
  { angle: 2, reach: 72, col: "#f7efdf", spot: "#e07a2f" }, { angle: 53, reach: 88, col: "#137f7c", palm: 1, slip: 1 }, { angle: 103, reach: 74, col: "#4a4643", sock: "#f7efdf" }, { angle: 152, reach: 90, col: "#f0a31f", stripe: "#c97612" },
  { angle: 207, reach: 74, col: "#e8635c", slip: 1 }, { angle: 258, reach: 90, col: "#8d8175", palm: 1, spot: "#5f554c" }, { angle: 309, reach: 76, col: "#1f4b61", sock: "#5b9bb0", slip: 1 },
];
