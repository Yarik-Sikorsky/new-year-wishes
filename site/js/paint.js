// Малюнок на canvas: рівна заливка й товста чорна лінія. Лише малює, нічого не знає про гру.
export const INK = "#0f0e0f";
let g, seed = 5;
/** Малює на вказаному полотні. Однакове зерно дає однаковий малюнок. */
export function on(ctx, grain, draw) { const was = g; g = ctx; if (grain != null) seed = (grain % 2147483646) + 1; draw(ctx); g = was; }
export const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function mix(a, b, t) { a = rgb(a); b = rgb(b); return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join(""); }

const paths = new Map();
/** Контур у записі SVG: заливка й лінія. */
function P(d, fill, w, line = INK) {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  const p = paths.get(d);
  if (fill) { g.fillStyle = fill; g.fill(p); }
  if (w) { g.strokeStyle = line; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(p); }
}
function E(x, y, a, b, fill, w, line = INK) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } }
const at = (x, y, a, f, sx = 1, sy = sx) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(sx, sy); f(); g.restore(); };
const inside = (d, f) => { g.save(); g.clip(paths.get(d)); f(); g.restore(); };
const both = (f) => { f(-1); f(1); };
const shade = (x, y, a, b) => E(x, y, a, b, "rgba(0,0,0,.25)");

/* ---------- Коти ---------- */
// Одиниці кота: (0, 0) це маківка між вухами, голова завширшки близько 215.
export const CAT = { half: 190, top: 60 };
const BODY = "M-182,1100 L-172,720 C-160,440 -140,210 -108,76 C-99,40 -96,-6 -86,-34 Q-80,-46 -70,-36 L-46,1 Q0,-5 46,1 L70,-36 Q80,-46 86,-34 C96,-6 99,40 108,76 C140,210 160,440 172,720 L182,1100Z";
const SCARF = "M-142,190 Q0,226 142,186 Q156,216 140,240 Q0,280 -140,246 Q-158,220 -142,190Z", MILK = "#ebe6dd";
export const CATS = [
  { col: "#6b4a65" }, { col: "#dd979e", lash: 1 }, { col: "#d8a034" }, { col: "#e9e5dd", scarf: "#cb4a3b" }, { col: "#b99d7f", bib: MILK }, { col: "#28506a" }, { col: "#4d4a4c", bib: MILK }, { col: "#d9763a", stripes: "#a9521f" },
  { col: "#9aa1a4", stripes: "#6b7276" }, { col: "#7f8f45", bib: MILK }, { col: "#a893c4", lash: 1 }, { col: "#7c4a3a", scarf: "#e8b23c" }, { col: "#e9e5dd", patch: "#4d4a4c" }, { col: "#f0c9a0", scarf: "#227f7e" }, { col: "#227f7e", bib: MILK },
];
/** Тулуб без обличчя: обличчя домальовує drawFace, щоб воно могло змінюватися. */
export function drawCat(c) {
  P(BODY, c.col);
  inside(BODY, () => {
    if (c.bib) P("M0,42 C-12,72 -34,96 -58,118 C-92,170 -86,330 -88,520 V1100 H88 V520 C86,330 92,170 58,118 C34,96 12,72 0,42Z", c.bib);
    if (c.patch) { P("M16,-60 H130 V96 Q74,128 34,84 Q8,44 16,-60Z", c.patch); P("M-190,300 Q-96,300 -92,390 Q-96,480 -190,480Z", c.patch); }
    if (c.stripes) { P("M-30,-8 h16 v34 q-8,16 -16,0z M-8,-8 h16 v46 q-8,18 -16,0z M14,-8 h16 v34 q-8,16 -16,0z", c.stripes); both((k) => { g.save(); g.scale(k, 1); P("M190,210 Q112,212 96,228 Q112,244 190,246Z M200,290 Q124,292 106,308 Q124,324 200,326Z M200,370 Q134,372 116,388 Q134,404 200,406Z", c.stripes); g.restore(); }); }
    P("M108,60 C128,240 140,460 142,720 V1100 H210 V60Z", "rgba(0,0,0,.07)");
  });
  both((k) => { g.save(); g.scale(k, 1); P("M77,-24 Q88,8 91,22 Q72,12 56,10 Q68,-8 77,-24Z", "rgba(0,0,0,.17)"); g.restore(); });
  P(BODY, null, 8);
  if (c.scarf) { P(SCARF, c.scarf); inside(SCARF, () => { for (const a of [-120, -84, -46, -6, 34, 74, 110]) P(`M${a},180 Q${a + 5},220 ${a - 2},280`, null, 5, mix(c.scarf, INK, 0.3)); }); P(SCARF, null, 8); }
}
const RED = "#7c1f22", TEAR = "#a9dcec";
/** mood: null звичайне обличчя | wide очі широко відкриті | laugh | love | cry | grump | cool. look: погляд від -1 до 1. */
export function drawFace(c, { mood, blink, look = [0, 0] } = {}) {
  const [lx, ly] = look;
  both((k) => {
    const x = 54 * k;
    if (mood === "laugh") { g.save(); g.scale(k, 1); P("M84,46 L34,70 L84,92", null, 8); P("M102,92 q16,22 0,30 q-16,-8 0,-30Z", TEAR, 4.5); g.restore(); }
    else if (!mood) {
      // звичайні очі
      if (blink) P(`M${x - 24},74 Q${x},84 ${x + 24},74`, null, 7);
      else { E(x, 72, 25, 23, "#fdfdfb", 6.5); E(x + lx * 8, 72 + ly * 6, 12.5, 14.5, INK); E(x + lx * 8 + 4, 66 + ly * 6, 4.4, 4.4, "#ffffff"); }
    } else {
      const r = mood === "wide" ? 41 : 38;
      E(x, 70, r, r, "#fdfdfb", 6.5);
      if (mood === "love") P(`M${x},96 C${x - 38},70 ${x - 22},42 ${x},58 C${x + 22},42 ${x + 38},70 ${x},96Z`, "#d8392f", 4);
      else if (mood === "cry") { E(x, 64, 13, 14, INK); E(x + 5, 58, 4.5, 4.5, "#ffffff"); }
      else E(x + lx * 14, 70 + ly * 14, 5, 5, INK);
      if (mood === "grump" || mood === "cool") { const y = mood === "cool" ? 66 : 62; P(`M${x - 38},${y} A38 38 0 0 1 ${x + 38},${y}Z`, c.patch && k > 0 ? c.patch : c.col, 6.5); if (mood === "grump") P(`M${x - 34 * k},52 L${x + 34 * k},24`, null, 8); }
      if (mood === "cry") P(`M${x - 13},106 q-5,22 2,40 q-7,20 1,40 q12,10 22,0 q6,-22 0,-40 q7,-20 0,-40Z`, TEAR, 4.5);
      if (mood === "wide") { g.save(); g.scale(k, 1); P("M122,-30 l22,-14 M130,-10 l28,-4", null, 5, "#ffffff"); g.restore(); }
    }
    g.save(); g.scale(k, 1);
    if (c.lash && mood !== "laugh") P(mood ? "M78,38 l9,-9 M86,47 l11,-6 M69,32 l5,-10" : "M69,52 l8,-10 M76,60 l11,-7", null, 4);
    P("M113,80 Q134,74 154,74 M116,94 Q136,94 156,100", null, 5);
    g.restore();
  });
  P("M-7,84 Q0,80 7,84 Q6,92 0,94 Q-6,92 -7,84Z", INK, 2);
  if (mood === "laugh") { P("M-36,106 Q0,116 36,106 Q34,160 0,160 Q-34,160 -36,106Z", RED, 6); P("M-20,150 Q0,128 20,150 Q12,157 0,157 Q-12,157 -20,150Z", "#ee8f8a"); }
  else if (mood === "love") P("M-22,108 Q0,132 22,108", null, 6);
  else if (mood === "cry" || mood === "grump") P("M-20,126 Q0,104 20,126", null, 6);
  else if (mood === "cool") P("M-14,114 Q8,122 26,104", null, 6);
  else P("M0,92 Q-4,104 -14,102 M0,92 Q4,104 14,102", null, 4.5);
}
export function drawPaw(c, x, y, s) { at(x, y, 0, () => { E(0, 0, 29, 22, c.bib ?? c.col, 7.5); P("M-8,5 v12 M8,5 v12", null, 4.5); }, s); }

/* ---------- Кімната і стіл ---------- */
export const SCALE = 0.359; // предмети намальовано у великих одиницях
const FRAME = "#e2ddd4", PANE = "M-183,71 H183 V334 H-183Z";
function drawWindow(x, y) {
  at(x, y, 0, () => {
    P("M-203,52 H202 V340 H-203Z", FRAME, 8); P(PANE, "#26475a");
    inside(PANE, () => {
      E(109, 145, 35, 35, "#f6e8b8");
      [[-136, 120], [-77, 96], [-35, 64], [30, 48], [83, 120], [147, 96], [5, 40], [-163, 50]].forEach(([a, h], i) => P(`M${a},${334 - h} L${a + h * 0.22},${334 - h * 0.52} h-${h * 0.08} L${a + h * 0.38},334 H${a - h * 0.38} L${a - h * 0.14},${334 - h * 0.52} h-${h * 0.08}Z`, i % 3 === 1 ? "#1d3947" : "#172e3a"));
      for (let i = 0; i < 44; i++) { const q = 1.8 + R() * 3.2; E(-177 + R() * 354, 78 + R() * 240, q, q, "rgba(255,255,255,.85)"); }
    });
    P("M-9,71 H7 V334 H-9Z M-183,201 H183 V217 H-183Z", FRAME, 6); P("M-6,196 H4 V222 H-6Z", FRAME); P(PANE, null, 7); P("M-215,334 H216 V356 H-215Z", FRAME, 8);
  }, SCALE);
}
export function drawRoom(W, H) {
  g.fillStyle = "#8fb5ad"; g.fillRect(0, 0, W, H);
  for (const x of W > 900 ? [W / 2, W / 2 - 330, W / 2 + 330] : [W / 2]) drawWindow(x, 113);
}
const BULBS = ["#cb4a3b", "#e8b23c", "#f3ecd9", "#227f7e"];
/** Гірлянда під стелею. */
export function garland(W, y) {
  const n = Math.max(2, Math.round(W / 210)), w = W / n, bulbs = [];
  for (let i = 0; i < n; i++) for (const t of [0.12, 0.31, 0.5, 0.69, 0.88]) bulbs.push({ x: (i + t) * w, y: y + 76 * t * (1 - t), col: BULBS[bulbs.length % BULBS.length] });
  return { n, w, y, bulbs };
}
export function drawGarland({ n, w, y, bulbs }) {
  for (let i = 0; i < n; i++) P(`M${i * w},${y} Q${(i + 0.5) * w},${y + 38} ${(i + 1) * w},${y}`, null, 2.4);
  for (const b of bulbs) { P(`M${b.x - 3},${b.y - 1} h6 v6 h-6z`, INK, 1.5); E(b.x, b.y + 13, 6, 8.4, b.col, 2.6); }
}
/** Світло лампочки: power від 0 до 1. */
export function glow({ x, y, col }, power) {
  g.save(); g.globalAlpha = power;
  const q = g.createRadialGradient(x, y + 13, 2, x, y + 13, 26); q.addColorStop(0, col); q.addColorStop(1, col + "00");
  g.fillStyle = q; g.fillRect(x - 26, y - 13, 52, 52); E(x, y + 13, 4.4, 6.8, mix(col, "#ffffff", 0.3)); g.restore();
}
/** Край столу: висота для кожного x. */
export const tableEdge = (W) => { const rx = Math.max(400, W * 0.72); return (x) => 830 - 330 * Math.sqrt(Math.max(0, 1 - ((x - W / 2) / rx) ** 2)); };
function drawMug(x, y, c) { at(x, y, 0, () => { shade(4, 48, 56, 12); const h = "M42,-22 q34,-6 32,22 q-2,28 -34,24"; P(h, null, 23); P(h, null, 9, c); P("M-41,-40 L-38,34 Q0,56 38,34 L41,-40Z", c, 7.5); E(0, -40, 41, 12, c, 7); E(0, -38, 30, 7, "#4c3227"); }, SCALE); }
function drawOrange(x, y) { at(x, y, 0, () => { shade(0, 32, 42, 10); E(0, 0, 40, 33, "#e88a2a", 7.5); P("M0,-30 Q6,-52 36,-52 Q32,-28 0,-30Z", "#4f8a3f", 6); }, SCALE); }
export function drawTable(W, H, front) {
  const rx = Math.max(400, W * 0.72), y = tableEdge(W), top = `M${W / 2 - rx},830 A${rx},330 0 0 1 ${W / 2 + rx},830 V${H + 20} H${W / 2 - rx}Z`;
  P(top, "#946b4a");
  inside(top, () => { const n = Math.ceil(W / 65); for (let i = -n; i <= n; i++) P(`M${W / 2 + i * 33},490 L${W / 2 + i * 88},${H + 10}`, null, 1.7, "#75523a"); });
  P(top, null, 2.9);
  for (const c of front) for (const k of [-1, 1]) { const x = c.x + k * 52 * c.s + (W / 2 - c.x) * 0.06; drawPaw(c.look, x, y(x) + 2, c.s); }
  const m = W / 2; drawMug(m - 107, 553, "#227f7e"); drawMug(m + 109, 553, "#eeeae2"); drawOrange(m - 75, 585); drawOrange(m + 84, 584);
  if (W > 700) { drawMug(m - 290, 610, "#cb4a3b"); drawOrange(m + 280, 612); drawOrange(m + 306, 622); }
}
/** Листочок паперу. */
export function drawSlip(x, y, w, a, squash = 1) { at(x, y, a, () => P("M-1,-.72 H1 V.72 H-1Z", "#f7eaa6"), w, w * squash); at(x, y, a, () => { g.beginPath(); g.rect(-w, -w * 0.72 * squash, w * 2, w * 1.44 * squash); g.strokeStyle = INK; g.lineWidth = Math.min(2.6, 1.2 + w * 0.05); g.lineJoin = "round"; g.stroke(); }); }
const HEAP = [[-30, 13, 8], [23, 14, -6], [53, 7, 4], [-24, -4, 14], [10, -6, 24], [-52, 6, -10], [38, -8, -16], [-4, 8, 2], [0, -16, -8]];
export function drawHat(x, y, count) {
  at(x, y, 0, () => {
    shade(0, 100, 142, 38);
    P("M-92,35 L-76,95 Q-2,130 74,95 L92,35Z", "#4c4748", 8); P("M-90,40 L-82,68 Q0,92 82,68 L90,40 Q0,68 -90,40Z", "#a8323a", 6);
    E(0, 0, 166, 49, "#575254", 8); E(0, 0, 99, 28, "#2c2829", 7);
    for (const [a, b, q] of HEAP.slice(0, count)) at(a, b, (q * Math.PI) / 180, () => P("M-24,-11 L22,-13 L25,11 L-23,12Z", "#f7eaa6", 5.5));
  }, SCALE);
}

/* ---------- Перша сторінка: великі лапи тягнуться до шапки ---------- */
const TOES = "C-42,100 -57,80 -55,54 C-54,35 -41,25 -28,29 C-29,8 -5,1 1,16 C6,1 31,7 30,28 C43,24 56,35 55,54 C57,80 43,100 44,122";
export const ARM_WIDTH = 220, ARM_TOP = 22;
/** Лапа, що дивиться вгору: кінчики пальців біля (0, 0), рука тягнеться вниз на length. */
export function drawArm(c, length) {
  const arm = `M-104,${length} L-60,300 L-44,122 ${TOES} L60,300 L104,${length}Z`;
  if (c.claws) for (const [x, y, a] of [[-46, 32, -0.45], [-15, 9, -0.12], [17, 8, 0.12], [47, 31, 0.45]]) at(x, y, a, () => P("M-6,8 Q-4,-6 1,-12 Q6,-4 7,8Z", "#ffffff", 3));
  P(arm, c.col);
  inside(arm, () => {
    if (c.sock) P("M-90,-20 H90 V104 Q66,82 46,100 Q28,120 8,100 Q-10,84 -28,104 Q-50,126 -90,106Z", c.sock);
    if (c.cuff) { P(`M-130,150 Q0,136 130,150 V${length} H-130Z`, c.cuff, 5); for (let x = -88; x < 100; x += 22) P(`M${x},146 V192`, null, 3, mix(c.cuff, INK, 0.3)); P("M-130,194 Q0,180 130,194", null, 3.4); }
  });
  P(arm, null, 4.6);
  if (c.palm) {
    P("M-25,86 C-29,68 -13,58 1,62 C15,56 30,68 27,86 C24,101 11,95 1,93 C-9,97 -22,101 -25,86Z", c.palm, 3.8);
    for (const [x, y, a] of [[-40, 53, -0.3], [-14, 35, -0.1], [16, 35, 0.1], [41, 53, 0.3]]) at(x, y, a, () => P("M-8,0 C-8,-13 8,-13 8,0 C8,12 -8,12 -8,0Z", c.palm, 3.4));
  } else P("M-28,29 Q-27,43 -20,51 M1,16 V42 M30,28 Q29,42 22,50", null, 3.8);
}
export function drawHatTop(x, y, s) {
  at(x, y, 0, () => {
    shade(5, 9, 94, 91); E(0, 0, 90, 87, "#575254", 4.6); E(0, 0, 63, 61, "#a8323a", 4); E(0, 0, 54, 52, "#2c2829", 4);
    for (const [a, b, q] of [[-22, -20, -32], [18, -24, 14], [-26, 16, 24], [4, 2, -12], [24, 14, 40], [-2, 28, 8], [2, -32, 60]]) drawSlip(a, b, 15, (q * Math.PI) / 180);
  }, s);
}
export function drawBoard(W, H) { g.fillStyle = "#946b4a"; g.fillRect(0, 0, W, H); for (let x = (W / 2) % 67; x < W; x += 67) P(`M${x},0 V${H}`, null, 1.8, "#75523a"); }
// Лапи тих самих котів. Порядок важливий: хто нижче в списку, той лежить зверху.
export const ARMS = [
  { angle: 62, reach: 70, col: "#dd979e", palm: "#f6d3d0" }, { angle: 5, reach: 62, col: "#e9e5dd", cuff: "#cb4a3b", slip: 1 }, { angle: 243, reach: 66, col: "#6b4a65" },
  { angle: 120, reach: 64, col: "#28506a", slip: 1 }, { angle: 303, reach: 72, col: "#d8a034", palm: "#f3c6b8", claws: 1 }, { angle: 181, reach: 66, col: "#b99d7f", sock: MILK, claws: 1, slip: 1 },
];
