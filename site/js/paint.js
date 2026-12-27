// Каляки на canvas: рівна заливка й жива чорнильна лінія. Лише малює, нічого не знає про гру.
export const INK = "#17110c";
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
/** Рівна заливка; inside малює візерунок, обрізаний по контуру. */
export function water(p, c, { inside } = {}) { g.save(); trace(p); g.closePath(); g.clip(); g.fillStyle = c; g.fill(); inside?.(); g.restore(); }
export function shape(p, c, o) { water(p, c, o); ink(p, 2); }
export function shadow(x, y, a, b) { g.save(); g.globalAlpha = 0.2; flat(el(x, y, a, b), INK); g.restore(); }

/* ---------- Коти ---------- */
// Кіт намальований у власних одиницях: (0, 0) це маківка, голова завширшки близько 100.
const paths = new Map();
/** Контур у записі SVG. */
function P(d, fill, line, w = 1.9) {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  const p = paths.get(d);
  if (fill) { g.fillStyle = fill; g.fill(p); }
  if (line) { g.strokeStyle = line; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(p); }
}
const L = (d, w = 2) => P(d, null, INK, w);
const E = (x, y, a, b, fill, line, w = 1.9) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };
const both = (f) => { f(-1); f(1); };
/** Точки вздовж контуру, щоб обвести його живою лінією. */
function points(d) {
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path"), out = [];
  p.setAttribute("d", d);
  for (let i = 0, n = p.getTotalLength(); i < n; i += 5) { const q = p.getPointAtLength(i); out.push([q.x, q.y]); }
  return out;
}
const BODY = {
  slim: "M-80,330 C-80,180 -70,96 -54,50 C-50,36 -46,24 -43,17 L-49,-6 Q-40,-9 -26,3 Q0,-8 26,3 Q40,-9 49,-6 L43,17 C46,24 50,36 54,50 C70,96 80,180 80,330Z",
  round: "M-90,330 C-94,170 -80,90 -60,48 C-54,34 -48,24 -43,18 Q-54,8 -52,0 Q-42,-6 -29,4 Q0,-10 29,4 Q42,-6 52,0 Q54,8 43,18 C48,24 54,34 60,48 C80,90 94,170 90,330Z",
  floppy: "M-80,330 C-80,180 -70,96 -54,50 C-50,36 -47,28 -43,18 Q-62,30 -60,14 Q-50,2 -28,3 Q0,-9 28,3 Q50,2 60,14 Q62,30 43,18 C47,28 50,36 54,50 C70,96 80,180 80,330Z",
};
const CREAM = "#feeccd", TAN = "#cfb07a", ORANGE = "#ffab0a", BROWN = "#ab823e", GREY = "#a68e68", SAND = "#efd7a3", PEACH = "#fee0ae";
export const CATS = [
  { col: ORANGE, face: "cool" }, { col: CREAM, face: "stare", stripes: 1, whiskers: 1 }, { col: BROWN, body: "round", face: "puppy" }, { col: CREAM, body: "round", face: "wink", patch: BROWN },
  { col: TAN, body: "round", face: "grin", stripes: 1, collar: 1 }, { col: ORANGE, body: "floppy", face: "grump", stripes: 1, whiskers: 1 }, { col: SAND, face: "heart", stripes: 1 }, { col: PEACH, body: "round", face: "shy", bow: 1 },
  { col: GREY, body: "round", face: "side" }, { col: ORANGE, face: "star", whiskers: 1 }, { col: TAN, face: "lol", stripes: 1 }, { col: GREY, face: "sleep", fringe: 1 }, { col: SAND, body: "floppy", face: "bliss", stripes: 1 }, { col: PEACH, face: "cry", patch: "#c79a55" },
];
export const BODY_WIDTH = 190, BODY_TOP = 24;
/** Тулуб без обличчя: його домальовує drawFace, щоб емоції могли змінюватися. */
export function drawCat(c) {
  const d = BODY[c.body ?? "slim"];
  P(d, c.col);
  g.save(); g.clip(paths.get(d));
  if (c.stripes) P("M-19,-9 h7 l1,20 q-4,8 -7,0z M-7,-9 h6 l0,25 q-3,7 -6,0z M4,-9 h6 l-1,24 q-4,7 -6,0z M14,-9 h6 l-2,18 q-4,7 -6,0z", INK);
  if (c.fringe) P("M-26,-9 H28 Q30,12 20,17 Q14,8 9,19 Q0,12 -5,20 Q-12,9 -18,14 Q-26,10 -26,-9Z", INK);
  if (c.patch) { P("M-24,-9 Q-28,16 -14,12 Q-6,20 2,13 Q14,22 24,13 Q30,8 26,-9Z", c.patch, INK, 1.2); P("M90,86 Q44,92 46,126 Q52,150 100,146Z", c.patch, INK, 1.6); }
  g.restore();
  if (c.body !== "floppy") both((k) => { g.save(); g.scale(k, 1); g.globalAlpha = 0.4; P("M47,-3 L43,13 L31,4Z", "#7a5a30"); g.globalAlpha = 1; L("M46,0 q-6,2 -7,9", 1.2); g.restore(); });
  ink(points(d), 2.2);
  if (c.whiskers) L("M-40,42 l-15,-3 M-41,47 l-15,1 M-40,52 l-13,5 M40,42 l15,-3 M41,47 l15,1 M40,52 l13,5", 1.3);
  if (c.collar) { L("M-66,80 Q0,98 66,80 M-67,84 Q0,102 67,84", 1.4); E(0, 99, 5, 5, "#ffffff", INK, 1.6); }
  if (c.bow) { P("M27,0 Q14,-12 13,2 Q14,8 27,0Z M27,0 Q42,-13 43,1 Q40,8 27,0Z", "#dc4a4a", INK, 1.6); }
}
const STAR = "M0,-11 L3,-3.5 L11,-3 L5,2.5 L7,10 L0,6 L-7,10 L-5,2.5 L-11,-3 L-3,-3.5Z";
const brows = () => L("M-20,14 l-3,-6 M-14,13 l-2,-6 M20,14 l3,-6 M14,13 l2,-6", 1.4);
const laugh = () => { P("M-12,48 Q0,51 12,48 Q11,69 0,69 Q-11,69 -12,48Z", INK); E(0, 63, 6, 4.5, "#ffffff"); };
// Обличчя: x, y це погляд від -1 до 1. Очі, що вміють кліпати, намальовані окремо.
const FACES = {
  star: { mouth() { both((k) => { g.save(); g.translate(21 * k, 30); P(STAR, "#ffe000", INK, 1.5); g.restore(); }); laugh(); } },
  cool: { mouth() { P("M-37,24 H37 Q37,42 20,42 Q6,42 4,29 H-4 Q-6,42 -20,42 Q-37,42 -37,24Z", INK); P("M-30,38 l8,-11 M-23,39 l8,-11 M11,38 l8,-11 M18,39 l8,-11", null, "#ffffff", 1.6); P("M-11,53 H11 Q10,66 0,66 Q-10,66 -11,53Z", "#ffffff", INK); } },
  cry: { mouth() { both((k) => { g.save(); g.scale(k, 1); P("M15,32 q-3,9 1,17 q-4,10 1,24 h9 q4,-12 0,-22 q4,-9 1,-19z", "#ffffff", INK, 1.6); L("M11,31 h20 M30,31 l4,-4", 2.2); g.restore(); }); L("M-8,60 Q0,50 8,60"); brows(); } },
  wink: { eyes(x, y) { E(-20 + x * 2, 31 + y * 2, 6.5, 7, INK); E(-18 + x * 2, 28 + y * 2, 2, 2, "#ffffff"); }, mouth() { L("M27,25 L15,31 L27,37", 2.2); laugh(); P("M34,62 c-8,-6 -4,-13 0,-8 c4,-5 8,2 0,8z", "#e02424", INK, 1.4); }, blink: "M-27,31 h14" },
  heart: { mouth() { both((k) => { g.save(); g.translate(20 * k, 0); P("M0,41 c-14,-10 -8,-20 0,-11 c8,-9 14,1 0,11z", "#e02424", INK, 1.6); g.restore(); }); L("M-5,54 q9,-1 3,4 q8,2 -2,5", 1.8); brows(); } },
  grin: { eyes(x, y) { both((k) => { E(19 * k, 30, 5, 5.6, INK); E(19 * k + x * 2, 30 + y * 2, 1.8, 1.8, "#ffffff"); }); }, mouth() { P("M-27,49 Q0,55 27,49 Q24,67 0,67 Q-24,67 -27,49Z", "#ffffff", INK); L("M-20,51 V62 M-14,52 V65 M-8,52 V67 M-2,53 V67 M4,53 V67 M10,52 V66 M16,51 V64 M22,50 V60", 1.1); } },
  puppy: { eyes(x, y) { both((k) => { E(21 * k, 31, 12, 12, INK); E(21 * k + 3 + x, 26 + y, 5, 5.5, "#ffffff"); E(21 * k - 4 + x, 36 + y, 2, 2, "#ffffff"); }); }, mouth() { P("M-13,64 Q-11,52 0,52 Q11,52 13,63 Q0,59 -13,64Z", INK); brows(); } },
  sleep: { mouth() { L("M-29,32 h15 M14,32 h15"); E(0, 56, 3, 3.5, "#ffffff", INK, 1.8); L("M34,20 h5 l-5,6 h5", 1.4); L("M25,10 h7 l-7,8 h7", 1.6); } },
  grump: { eyes(x, y) { both((k) => { g.save(); g.translate(20 * k, 0); P("M-12,28 h24 q0,11 -12,11 t-12,-11z", "#ffffff", INK, 1.8); E(x * 4, 32 + Math.max(0, y) * 1.5, 4, 3.8, INK); g.restore(); }); }, mouth() { L("M-37,28 H37", 2.4); L("M-9,60 L0,51 L9,60 M0,51 V46", 2.2); }, blink: "M-32,33 h24 M8,33 h24" },
  lol: { mouth() { L("M-30,23 L-14,30 L-30,37 M30,23 L14,30 L30,37", 2.2); P("M-8,49 H8 V68 Q7,82 0,82 Q-7,82 -8,68Z", INK); P("M-4.5,58 H4.5 V70 Q3,78 0,78 Q-3,78 -4.5,70Z", "#e67a4d"); } },
  side: { eyes(x) { both((k) => { g.save(); g.translate(20 * k, 0); P("M-13,30 Q-6,23 13,29 Q4,38 -13,30Z", "#ffffff", INK, 1.8); E(x < 0 ? -5 : 4, 30, 4, 3.8, INK); g.restore(); }); }, mouth() { P("M-13,51 H13 Q12,60 0,60 Q-12,60 -13,51Z", "#ffffff", INK, 1.8); L("M-7,52 V59 M-2,52 V60 M3,52 V60 M8,52 V58", 1); brows(); } },
  stare: { eyes(x, y) { both((k) => { E(21 * k, 30, 11.5, 12, "#ffffff", INK); E(21 * k + x * 4, 30 + y * 4, 6, 6.5, INK); }); }, mouth() { L("M-9,54 Q0,57 9,54"); } },
  shy: { eyes(x, y) { both((k) => { E(19 * k, 31, 6, 7, INK); E(19 * k + 1 + x * 2, 29 + y * 2, 2, 2.2, "#ffffff"); }); }, mouth() { L("M-26,25 l-5,-4 M-27,30 l-6,-2 M26,25 l5,-4 M27,30 l6,-2 M-37,45 l4,-6 M-31,46 l4,-6 M30,45 l4,-6 M36,46 l4,-6", 1.5); L("M-7,52 Q0,59 7,52"); } },
  bliss: { mouth() { L("M-30,29 q8,9 16,0 M14,29 q8,9 16,0"); L("M-7,52 Q0,59 7,52"); brows(); } },
  wow: { mouth() { both((k) => { E(21 * k, 29, 13, 14, "#ffffff", INK); E(21 * k, 29, 3.4, 3.6, INK); }); E(0, 60, 8, 10, INK); E(0, 65, 4.5, 3.5, "#e67a4d"); } },
};
/** face: своя емоція кота або та, якою він відповідає на побажання. */
export function drawFace(face, { blink, look = [0, 0] } = {}) {
  const f = FACES[face];
  if (f.eyes) blink ? L(f.blink ?? "M-28,31 h15 M13,31 h15") : f.eyes(...look);
  f.mouth();
  P("M-5,40 Q0,38 5,40 Q3,46 0,46 Q-3,46 -5,40Z", INK);
}
export function drawPaw(c, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  E(0, 0, 13, 9.5, c.col, INK, 2); L("M-4,1 v6 M4,1 v6", 1.5);
  g.restore();
}

/* ---------- Предмети ---------- */
export function slipPath(x, y, w, a, squash = 0.62) { return [[-w, -w * 0.7], [w, -w * 0.8], [w, w * 0.75], [-w, w * 0.7]].map(([u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), y + (u * Math.sin(a) + v * Math.cos(a)) * squash]); }
export function drawSlip(x, y, w, a, squash) { const q = slipPath(x, y, w, a, squash); flat(q, "#fff8e4"); g.save(); g.strokeStyle = INK; g.lineWidth = 1.2; g.lineJoin = "round"; trace(q); g.closePath(); g.stroke(); g.restore(); }
export function drawHat(x, y, s, count) {
  const c = "#8a6a45";
  shape([...el(x, y + s * 0.45, s * 0.48, s * 0.15, 18, 0, Math.PI), [x - s * 0.58, y], [x + s * 0.58, y]], c);
  shape([...el(x, y + s * 0.24, s * 0.55, s * 0.16, 18, 0, Math.PI), ...el(x, y + s * 0.05, s * 0.585, s * 0.17, 18, Math.PI, 0)], "#d9282a");
  shape(el(x, y - s * 0.05, s * 1.04, s * 0.33, 60), c);
  shape(el(x, y - s * 0.05, s * 0.62, s * 0.185, 50), "#2b1d18");
  g.save(); trace([...el(x, y - s * 0.05, s * 0.61, s * 0.18, 22, 0, Math.PI), [x - s * 0.8, y - s], [x + s * 0.8, y - s]]); g.clip();
  for (let i = 0; i < Math.min(count, 14); i++) drawSlip(x + J(0.42) * s, y - s * 0.06 + J(0.09) * s - (i > 8 ? s * 0.06 : 0), s * 0.15, J(0.8));
  g.restore();
}
function mug(x, y, s, c) {
  shadow(x + 2, y + s * 0.46, s * 0.62, s * 0.18); g.save(); g.lineCap = "round";
  for (const [w, k] of [[s * 0.17 + 3.4, INK], [s * 0.17, c]]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.ellipse(x + s * 0.45, y, s * 0.24, s * 0.21, 0, -1.45, 1.45); g.stroke(); }
  g.restore();
  shape([...el(x, y + s * 0.36, s * 0.42, s * 0.13, 16, 0, Math.PI), [x - s * 0.46, y - s * 0.4], ...el(x, y - s * 0.4, s * 0.46, s * 0.15, 16, Math.PI, Math.PI * 2), [x + s * 0.46, y - s * 0.4]], c);
  shape(el(x, y - s * 0.4, s * 0.46, s * 0.15, 40), mix(c, "#ffffff", 0.45));
  flat(el(x, y - s * 0.385, s * 0.36, s * 0.1, 40), "#7d4a2e");
}
function mandarin(x, y, r) { shadow(x + 1, y + r * 0.75, r, r * 0.28); shape(spl(el(x, y, r, r * 0.88, 12)), "#ffab0a"); shape(spl([[x, y - r * 0.8], [x + r * 0.5, y - r * 1.25], [x + r, y - r * 1.02], [x + r * 0.5, y - r * 0.74]]), "#7f9b3c"); }

/* ---------- Кімната і стіл ---------- */
export function drawRoom(W, H) { g.fillStyle = "#e4c98f"; g.fillRect(0, 0, W, H); }
const BULBS = ["#e02424", "#ffc21a", "#fff8e4", "#3f9a6b"];
/** Гірлянда під стелею. Повертає місця лампочок. */
export function garland(W, y) {
  const n = Math.max(2, Math.round(W / 210)), w = W / n, out = [];
  for (let i = 0; i < n; i++) for (const t of [0.12, 0.31, 0.5, 0.69, 0.88]) out.push({ x: (i + t) * w, y: y + 4 * t * (1 - t) * 26, col: BULBS[out.length % BULBS.length] });
  return { n, w, y, bulbs: out };
}
export function drawGarland({ n, w, y, bulbs }) {
  for (let i = 0; i < n; i++) ink(Array.from({ length: 25 }, (_, j) => [(i + j / 24) * w, y + 4 * (j / 24) * (1 - j / 24) * 26]), 1.8, false);
  for (const b of bulbs) { flat([[b.x - 3.4, b.y - 1], [b.x + 3.4, b.y - 1], [b.x + 3.4, b.y + 6], [b.x - 3.4, b.y + 6]], INK); E(b.x, b.y + 14, 6.4, 8.8, b.col, INK, 1.8); }
}
/** Світло лампочки: power від 0 до 1. */
export function glow({ x, y, col }, power) {
  g.save(); g.globalAlpha = power;
  const q = g.createRadialGradient(x, y + 14, 2, x, y + 14, 26); q.addColorStop(0, col); q.addColorStop(1, col + "00");
  g.fillStyle = q; g.fillRect(x - 26, y - 12, 52, 52); E(x, y + 14, 4.6, 7, col === "#fff8e4" ? "#ffffff" : mix(col, "#ffffff", 0.35)); g.restore();
}
export const tableEdge = (W) => { const rx = Math.max(250, W * 0.62); return (x) => 836 - 360 * Math.sqrt(Math.max(0, 1 - ((x - W / 2) / rx) ** 2)); };
export function drawTable(W, H, front) {
  const rx = Math.max(250, W * 0.62), y = tableEdge(W);
  shape(el(W / 2, 829, rx, 360, 160), "#a56c28");
  shape(el(W / 2, 836, rx, 360, 160), "#d59a4c", { inside() {
    for (let i = Math.round(W / 26); i > 0; i--) { const x = R() * W, a = 500 + R() * 330, w = 20 + R() * 26; ink(spl([[x, a], [x + w, a - 5], [x + w * 2, a + 1]], false), 1.4, false, "#a56c28", 0.8); }
  } });
  for (const c of front) for (const k of [-1, 1]) { const x = c.x + k * 25 * c.u + (W / 2 - c.x) * 0.06; drawPaw(c.look, x, y(x) + 4, c.u); }
  shadow(W / 2 + 3, 588, 66, 13);
  mug(W / 2 - 128, 570, 27, "#d9282a"); mug(W / 2 + 122, 568, 27, "#fff8e4"); mandarin(W / 2 - 93, 598, 12); mandarin(W / 2 + 90, 598, 12);
  if (W > 700) { mug(W / 2 - 280, 640, 32, "#ffab0a"); mandarin(W / 2 + 270, 640, 15); mandarin(W / 2 + 298, 652, 14); }
}

/* ---------- Перша сторінка: лапки тягнуться до шапки ---------- */
/** Лапка, що дивиться вгору: кінчики пальців біля (x, 0), рука тягнеться вниз на length. */
export function drawArm(c, x, length) {
  const M = (q) => q.map(([a, b]) => [x + a, b]), side = [[-31, 26], [-30, 48], [-24, 70], [-26, 110], [-34, 240], [-44, length]];
  const toes = [[-27, 13], [-19, 8], [-14.5, 14], [-11, 3], [-4, 0], [0, 9], [4, 0], [11, 3], [14.5, 14], [19, 8], [27, 13]];
  const arm = spl(M([...side.slice().reverse(), ...toes, ...side.map(([a, b]) => [-a, b])]), true, 8);
  water(arm, c.col, { inside() {
    if (c.spot) for (const [a, b, r] of [[-24, 150, 24], [26, 215, 28], [-18, 300, 30], [22, 390, 30], [-24, 480, 34], [20, 580, 34]]) if (b < length) dab(x + a, b, r, r * 1.35, 0.3, c.spot, 0.95);
    if (c.stripe) for (let b = 120; b < length; b += 52) { flat(spl(M([[-60, b - 11], [-8, b - 3], [2, b + 3], [-8, b + 8], [-60, b + 13]])), c.stripe); flat(spl(M([[60, b + 15], [10, b + 23], [0, b + 28], [10, b + 33], [60, b + 39]])), c.stripe); }
    if (c.sock) { const q = spl(M([[-60, -20], [60, -20], [60, 92], [24, 84], [6, 98], [-14, 86], [-60, 96]])); flat(q, c.sock); water(q, c.sock); }
    for (let i = 0; i < 26; i++) { const k = R() < 0.5 ? -1 : 1, b = 90 + R() * (length - 90); curve(M([[k * 34, b], [k * (27 + R() * 5), b - 12 - R() * 10]]), 0.8); }
  } });
  ink(arm, 2.6);
  if (c.palm) {
    shape(spl(M([[-15, 40], [-7, 32], [0, 35], [7, 32], [15, 40], [13, 52], [0, 49], [-13, 52]])), "#ef9d95");
    for (const [a, b] of [[-20, 23], [-7.5, 17], [7.5, 17], [20, 23]]) shape(spl(el(x + a, b, 4.8, 6, 9)), "#ef9d95");
  } else for (const a of [-14.5, 0, 14.5]) curve(M([[a, a ? 14 : 9], [a * 0.94, a ? 24 : 21]]), 2.2);
}
export function drawHatTop(x, y, r) {
  shadow(x + 5, y + 10, r * 1.06, r * 1.04);
  shape(spl(el(x, y, r, r * 0.95, 16).map(([a, b]) => [a + J(1.6), b + J(1.6)])), "#8a6a45");
  shape(el(x, y, r * 0.69, r * 0.65, 50), "#d9282a");
  const hole = el(x, y, r * 0.6, r * 0.56, 50);
  shape(hole, "#2b1d18");
  g.save(); trace(hole); g.clip();
  for (let i = 0; i < 13; i++) drawSlip(x + J(0.38) * r, y + J(0.34) * r, r * 0.15, R() * 3, 0.95);
  g.restore();
}
export function drawBoard(W, H) {
  g.fillStyle = "#e4c98f"; g.fillRect(0, 0, W, H);
  for (let x = (W / 2) % 74; x < W; x += 74) ink(spl(Array.from({ length: 10 }, (_, i) => [x + J(1.6), (i * H) / 9]), false), 1.4, false, "#a56c28", 0.55);
}
export const ARMS = [
  { angle: 2, reach: 72, col: CREAM, spot: BROWN }, { angle: 53, reach: 88, col: GREY, palm: 1, slip: 1 }, { angle: 103, reach: 74, col: BROWN, sock: CREAM }, { angle: 152, reach: 90, col: ORANGE, stripe: INK },
  { angle: 207, reach: 74, col: PEACH, slip: 1, spot: "#c79a55" }, { angle: 258, reach: 90, col: ORANGE, palm: 1 }, { angle: 309, reach: 76, col: TAN, stripe: INK, slip: 1 },
];
