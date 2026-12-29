// Малюнок на canvas: рівна заливка й товста чорна лінія. Лише малює, нічого не знає про гру.
import { COATS, HATS as MORE_HATS, IRIS, beard, bridge, face, mouth, overEye, shine, underEye } from "./looks.js";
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
const mirror = (f) => both((k) => { g.save(); g.scale(k, 1); f(); g.restore(); });
const shade = (x, y, a, b) => E(x, y, a, b, "rgba(0,0,0,.25)");

/* ---------- Коти ---------- */
// Одиниці кота: (0, 0) це маківка між вухами, голова завширшки близько 215. half і top: скільки місця треба пухкому котові й шапці.
export const CAT = { half: 242, top: 116 };
const MILK = "#ebe6dd";
// боки: худий, звичайний, пухкий, тоненький, груша, качок, кулька, вухань, капловухий, щокатий, рись, пухнастий
const SIDES = [[116, 190, 122, 400, 126], [140, 210, 160, 440, 172], [186, 140, 226, 280, 234], [72, 150, 62, 330, 86], [104, 250, 226, 330, 236], [262, 110, 168, 330, 118], [312, 96, 262, 400, 96], [136, 210, 156, 440, 166], [150, 170, 186, 380, 196], [214, 76, 92, 250, 150], [150, 190, 180, 400, 190], [172, 150, 196, 340, 204]];
const EAR = "L-46,1 Q0,-5 46,1 L70,-36 Q80,-46 86,-34 C96,-6 99,40 108,76";
const HEADS = { 7: ["C-104,40 -122,-34 -112,-82 Q-106,-98 -92,-84 L-40,1", "Q0,-5 40,1 L92,-84 Q106,-98 112,-82 C122,-34 104,40 108,76"], 8: ["C-106,34 -88,-2 -50,-6", "Q0,-12 50,-6 C88,-2 106,34 108,76"] };
const BODY = SIDES.map(([x1, y1, x2, y2, e], i) => {
  const [left, right] = HEADS[i] ?? ["C-99,40 -96,-6 -86,-34 Q-80,-46 -70,-36", EAR];
  if (i !== 11) return `M${-e},1100 L${-e},720 C${-x2},${y2} ${-x1},${y1} -108,76 ${left} ${right} C${x1},${y1} ${x2},${y2} ${e},720 L${e},1100Z`;
  let l = "", r = ""; // пухнастий: шерсть пасмами по боках
  for (let y = 84; y < 720; y += 44) { const a = catSide(i, y + 32) + 15, b = catSide(i, y + 44) - 7; r += ` Q${a - 8},${y + 8} ${a},${y + 34} L${b},${y + 44}`; l = ` L${-a},${y + 34} Q${8 - a},${y + 8} ${7 - catSide(i, y)},${y}` + l; }
  return `M${-e},1100 L${-e},720${l} L-108,76 ${left} ${right}${r} L${e},1100Z`;
});
/** Половина ширини кота на висоті y. */
export function catSide(size, y) {
  const [x1, y1, x2, y2, e] = SIDES[size];
  if (y < 76) return 108;
  for (let t = 0; t <= 1; t += 0.01) { const u = 1 - t; if (u * u * u * 76 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * 720 >= y) return Math.round(u * u * u * 108 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * e); }
  return e;
}
/** На скільки над маківкою писати ім'я, щоб не закрити шапку. */
export const nameLift = (c) => (c.hat === 4 || c.hat === 11 ? (c.size === 7 ? 104 : 66) : c.hat ? 116 : c.size === 7 ? 104 : c.size === 10 ? 82 : 50);
/** Тулуб і шапка без обличчя: обличчя домальовує drawFace, щоб воно могло змінюватися. */
export function drawCat(c) {
  const body = BODY[c.size], [x1, y1, x2, y2, e] = SIDES[c.size], side = (y) => catSide(c.size, y);
  P(body, c.col);
  if (c.coat === 1) { const a = Math.round((58 * e) / 172), b = Math.round((88 * e) / 172); P(`M0,42 C-12,72 -34,96 ${-a},118 C${-b},170 ${-b},330 ${-b},520 V1100 H${b} V520 C${b},330 ${b},170 ${a},118 C34,96 12,72 0,42Z`, c.bib); }
  if (c.coat === 2) { P("M-30,2 h16 v24 q-8,16 -16,0z M-8,0 h16 v38 q-8,18 -16,0z M14,2 h16 v24 q-8,16 -16,0z", c.dark); for (const y of [200, 275, 350]) { const a = side(y), b = side(y + 34); mirror(() => P(`M${a},${y} Q${a - 56},${y + 2} ${a - 72},${y + 17} Q${a - 56},${y + 32} ${b},${y + 34}Z`, c.dark)); } }
  if (c.coat === 3) { P("M16,-1 L46,1 L70,-36 Q80,-46 86,-34 C96,-6 99,40 106,72 Q74,128 34,84 Q8,44 16,-1Z", c.dark); E(52 - side(215), 215, 34, 28, c.dark); E(side(290) - 66, 285, 42, 34, c.dark); E(70 - side(340), 345, 26, 22, c.dark); }
  COATS[c.coat]?.(c, body, side);
  P(`M108,76 C${x1},${y1} ${x2},${y2} ${e},720 V1100 H${e - 30} V720 C${x2 - 28},${y2} ${x1 - 16},${y1} 108,76Z`, "rgba(0,0,0,.08)");
  if (c.size === 7) mirror(() => P("M99,-68 Q108,-20 100,24 Q76,8 56,6 Q80,-30 99,-68Z", "rgba(0,0,0,.17)"));
  else if (c.size !== 8) mirror(() => P("M77,-24 Q88,8 91,22 Q72,12 56,10 Q68,-8 77,-24Z", "rgba(0,0,0,.17)"));
  P(body, null, 8);
  if (c.size === 8 && c.hat !== 9 && c.hat !== 12) mirror(() => P("M44,-7 Q88,-20 106,34 Q108,46 96,44 Q62,36 44,-7Z", c.coat === 4 ? c.dark : mix(c.col, "#000000", 0.14), 7)); // капловухий
  if (c.size === 10) mirror(() => { P("M80,-42 L98,-78 M76,-42 L80,-76 M85,-34 L108,-60", null, 7); P("M106,82 L146,104 L116,112 L142,138 L110,136", c.col, 7); }); // китички й баки рисі
  if (c.size === 9) mirror(() => P("M126,116 q10,14 2,30", null, 5));
  if (c.size === 5) P("M-86,214 Q-44,250 0,222 Q44,250 86,214 M0,222 V262", null, 6); // груди качка
  if (c.size === 2 || c.size === 6) P("M-46,150 Q0,176 46,150", null, 5);
  (HATS[c.hat] ?? MORE_HATS[c.hat])?.();
}
const HATS = [
  null,
  () => { P("M-52,4 C-46,-50 -14,-98 26,-104 C62,-108 88,-86 96,-54 C76,-68 58,-64 48,-48 L52,4Z", "#cb4a3b", 7); E(96, -46, 17, 17, "#f7f1e2", 6.5); P("M-58,-12 Q0,-24 58,-12 Q70,4 58,18 Q0,6 -58,18 Q-70,4 -58,-12Z", "#f7f1e2", 7); },
  () => { E(0, -88, 19, 18, "#fbdc7c", 6.5); P("M-54,6 C-54,-58 -30,-74 0,-74 C30,-74 54,-58 54,6Z", "#227f7e", 7); P("M-24,-62 Q-32,-34 -30,-10 M0,-70 V-12 M24,-62 Q32,-34 30,-10", null, 4.5, "#145453"); P("M-58,-14 Q0,-26 58,-14 Q66,2 58,16 Q0,4 -58,16 Q-66,2 -58,-14Z", "#fbdc7c", 7); },
  () => at(0, 0, -0.12, () => { E(0, 0, 76, 14, "#575254", 7); P("M-44,-2 L-51,-84 Q0,-98 51,-84 L44,-2 Q0,10 -44,-2Z", "#575254", 7); P("M-45,-22 Q0,-10 45,-22 L43,-2 Q0,10 -43,-2Z", "#a8323a", 5.5); }),
  () => {
    mirror(() => P("M58,-4 q28,-20 40,4 q-22,18 -40,-4Z M16,-18 q8,-28 30,-22 q-2,26 -30,22Z", "#4f8a3f", 5));
    for (const [x, y, col] of [[-58, 6, "#fbdc7c"], [58, 6, "#fbdc7c"], [-30, -9, "#cb4a3b"], [30, -9, "#cb4a3b"], [0, -15, "#f7f1e2"]]) { for (let i = 0; i < 5; i++) E(x + 11 * Math.sin(i * 1.257), y - 11 * Math.cos(i * 1.257), 9, 9, col, 4); E(x, y, 7, 7, col === "#fbdc7c" ? "#a9521f" : "#fbdc7c", 3); }
  },
  () => { P("M-46,6 L-56,-54 L-27,-28 L0,-70 L27,-28 L56,-54 L46,6 Q0,-4 -46,6Z", "#f0bf3a", 7); E(0, -18, 8, 9, "#cb4a3b", 4); E(-28, -12, 6, 6, "#227f7e", 4); E(28, -12, 6, 6, "#227f7e", 4); E(0, -74, 7, 7, "#cb4a3b", 4); },
];
const WHISKERS = { 1: "M108,82 Q160,58 222,84 M112,94 Q164,82 226,122 M110,106 Q150,110 196,154", 2: "M110,82 Q160,86 176,64 Q184,42 166,40 Q152,42 158,56 M112,96 Q160,122 186,108 Q202,92 188,82 Q174,80 176,94" };
const MOUSTACHE = { 3: "M0,98 C24,88 58,94 70,120 C80,144 80,176 70,206 C62,178 54,152 38,136 C24,122 10,118 0,114Z", 4: "M0,98 C18,84 46,92 58,106 C70,118 88,112 86,92 C108,118 88,146 56,140 C30,136 12,124 0,112Z" };
const RED = "#7c1f22", TEAR = "#a9dcec";
/** mood: null звичайне обличчя | wide очі широко відкриті | laugh | love | cry | grump | cool. look: погляд від -1 до 1. */
export function drawFace(c, { mood, blink, look = [0, 0] } = {}) {
  const [lx, ly] = look;
  if (c.eyes === 7) mirror(() => underEye(c, mood));
  both((k) => {
    const x = 54 * k;
    if (mood === "purr") { P(`M${x - 25},80 Q${x},50 ${x + 25},80`, null, 8); E(82 * k, 104, 17, 10, "rgba(236,110,110,.5)"); }
    else if (mood === "hiss") { g.save(); g.scale(k, 1); E(54, 74, 27, 25, "#fdfdfb", 6.5); E(50, 78, 6, 12, INK); P("M22,58 L86,42 L92,20 L20,36Z", c.patch && k > 0 ? c.patch : c.col); P("M26,56 L82,42", null, 8); g.restore(); E(84 * k, 108, 15, 9, "rgba(236,110,110,.5)"); }
    else if (mood === "wink" && k > 0) P("M34,78 Q54,60 76,78", null, 8);
    else if (mood === "laugh") { g.save(); g.scale(k, 1); P("M84,46 L34,70 L84,92", null, 8); P("M102,92 q16,22 0,30 q-16,-8 0,-30Z", TEAR, 4.5); g.restore(); }
    else if (!mood || mood === "meow" || mood === "wink") {
      // звичайні очі, а поверх них вдача: сонні, хитрі, з віями чи різнокольорові
      const low = c.eyes === 1 ? 6 : 0, px = x + lx * 8, py = 72 + low + ly * (low ? 3 : 6);
      if (blink) P(`M${x - 24},74 Q${x},84 ${x + 24},74`, null, 7);
      else {
        E(x, 72, 25, 23, "#fdfdfb", 6.5);
        if (c.eyes === 4) { E(px, py, 15.5, 16.5, k < 0 ? "#58b4d6" : "#e8b23c", 3); E(px, py, 7.5, 11, INK); } else if (IRIS[c.eyes]) { const big = c.eyes === 8 ? 18 : 15.5; E(px, py, big, big + 1, IRIS[c.eyes], 3); if (c.eyes === 9) E(px, py, 3.8, 14, INK); else E(px, py, 8.5, 10, INK); }
        else E(px, py, 12.5, low ? 12 : 14.5, INK);
        if (c.eyes === 8) shine(c, px, py); else E(px + 4, py - (low ? 2 : 6), 4.4, 4.4, "#ffffff");
      }
      const lid = c.patch && k > 0 ? c.patch : c.col;
      g.save(); g.scale(k, 1);
      if (c.eyes === 1 && !blink) P("M29,72 A25 23 0 0 1 79,72Z", lid, 6.5);
      if (c.eyes === 2) { if (!blink) P("M30,78 A25 23 0 0 1 77.5,64Z", lid, 6.5); P("M34,46 L76,28", null, 7); }
      g.restore();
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
    if (c.eyes === 3 && mood !== "laugh") P(mood && mood !== "meow" && mood !== "wink" ? "M78,38 l9,-9 M86,47 l11,-6 M69,32 l5,-10" : "M66,50 l7,-14 M74,57 l13,-11 M79,66 l15,-5", null, 5);
    if (c.eyes === 5) { const big = ["wide", "love", "cry", "grump", "cool"].includes(mood) ? 7 : 0; E(54, 72, 39 + big, 37 + big, big ? null : "rgba(255,255,255,.25)", 7, "#b5352c"); }
    overEye(c, mood, blink);
    P(WHISKERS[c.whisk] ?? "M113,80 Q134,74 154,74 M116,94 Q136,94 156,100", null, 5);
    g.restore();
  });
  if (c.eyes === 5) P("M-15,68 Q0,58 15,68", null, 7, "#b5352c");
  bridge(c, mood); beard(c);
  if (c.whisk === 5) { P("M-84,104 Q-62,96 -40,108 Q0,96 40,108 Q62,96 84,104 Q104,136 84,158 Q84,190 54,196 Q38,226 0,232 Q-38,226 -54,196 Q-84,190 -84,158 Q-104,136 -84,104Z", "#fbf8f0", 6.5); P("M-34,168 q-6,14 4,26 M34,168 q6,14 -4,26 M0,176 v26", null, 4, "#b9b1a0"); }
  if (mouth(c, mood)) { /* помаду намальовано */ }
  else if (mood === "laugh") { P("M-36,106 Q0,116 36,106 Q34,160 0,160 Q-34,160 -36,106Z", RED, 6); P("M-20,150 Q0,128 20,150 Q12,157 0,157 Q-12,157 -20,150Z", "#ee8f8a"); }
  else if (mood === "love") P("M-22,108 Q0,132 22,108", null, 6);
  else if (mood === "cry" || mood === "grump") P("M-20,126 Q0,104 20,126", null, 6);
  else if (mood === "cool") P("M-14,114 Q8,122 26,104", null, 6);
  else if (mood === "purr") P("M0,92 Q-6,112 -24,104 M0,92 Q6,112 24,104", null, 5.5);
  else if (mood === "meow") { P("M-17,104 Q0,98 17,104 Q18,142 0,142 Q-18,142 -17,104Z", RED, 6); P("M-10,136 Q0,122 10,136 Q5,140 0,140 Q-5,140 -10,136Z", "#ee8f8a"); }
  else if (mood === "hiss") { P("M-22,122 Q0,100 22,122 Q16,136 0,136 Q-16,136 -22,122Z", RED, 5.5); P("M-13,114 L-9,123 L-4,111Z", "#ffffff", 2); }
  else P("M0,92 Q-4,104 -14,102 M0,92 Q4,104 14,102", null, 4.5);
  face(c);
  if (MOUSTACHE[c.whisk]) mirror(() => P(MOUSTACHE[c.whisk], c.hair, 5.5));
  P("M-7,84 Q0,80 7,84 Q6,92 0,94 Q-6,92 -7,84Z", INK, 2);
}
/** Наїжачена шерсть по боках: amount від 0 до 1. */
export function drawFluff(c, amount) {
  both((k) => { g.save(); g.scale(k, 1); g.globalAlpha = Math.min(1, amount * 2);
    for (const y of [72, 122, 178]) at(catSide(c.size, y) - 4, y, 0, () => P("M-8,-16 L30,-22 L4,2 L34,2 L-2,20Z", c.col, 6), amount, 1);
    g.restore(); });
}
export function drawHeart(x, y, s, alpha) { g.save(); g.globalAlpha = alpha; at(x, y, 0, () => P("M0,10 C-17,-2 -9,-14 0,-5 C9,-14 17,-2 0,10Z", "#d8392f", 2.6), s); g.restore(); }
/** Котик плеще лапками перед грудьми. open: 0 лапки разом, 1 розведені; up: наскільки підняті. */
export function drawClap(c, open, up) {
  const y = 330 - 150 * up;
  both((k) => drawLongArm(c, [k * 92, 350], [k * (24 + 42 * open), y], -10, 0.95));
  if (open < 0.3 && up > 0.8) both((k) => { g.save(); g.scale(k, 1); P(`M34,${Math.round(y - 42)} l12,-20 M58,${Math.round(y - 26)} l22,-10`, null, 6); g.restore(); });
}
export function drawPaw(c, x, y, s) { at(x, y, 0, () => { E(0, 0, 29, 22, c.bib ?? c.col, 7.5); P("M-8,5 v12 M8,5 v12", null, 4.5); }, s); }

export { P, E, at, inside, mirror }; // для food.js і looks.js
/* ---------- Кімната і стіл ---------- */
export const SCALE = 0.359; // предмети намальовано у великих одиницях
const FRAME = "#e2ddd4";
const PANE = "M-183,71 H183 V334 H-183Z";
export function drawWindow(x, y) {
  at(x, y, 0, () => {
    P("M-203,52 H202 V340 H-203Z", FRAME, 8); P(PANE, "#26475a");
    inside(PANE, () => {
      [[-136, 120], [-77, 96], [-35, 64], [30, 48], [83, 120], [147, 96], [5, 40], [-163, 50]].forEach(([a, h], i) => P(`M${a},${334 - h} L${a + h * 0.22},${334 - h * 0.52} h-${h * 0.08} L${a + h * 0.38},334 H${a - h * 0.38} L${a - h * 0.14},${334 - h * 0.52} h-${h * 0.08}Z`, i % 3 === 1 ? "#1d3947" : "#172e3a"));
      for (let i = 0; i < 44; i++) { const q = 1.8 + R() * 3.2; E(-177 + R() * 354, 78 + R() * 240, q, q, "rgba(255,255,255,.85)"); }
    });
    P("M-9,71 H7 V334 H-9Z M-183,201 H183 V217 H-183Z", FRAME, 6); P("M-6,196 H4 V222 H-6Z", FRAME); P(PANE, null, 7); P("M-215,334 H216 V356 H-215Z", FRAME, 8);
  }, SCALE);
}
export const SPRUCE = "M0,0 C24,48 54,88 92,116 Q72,132 50,124 C76,176 116,214 152,238 Q122,256 90,244 C118,306 164,352 206,380 Q166,402 130,388 C160,462 208,514 256,546 Q130,592 0,588 Q-130,592 -256,546 C-208,514 -160,462 -130,388 Q-166,402 -206,380 C-164,352 -118,306 -90,244 Q-122,256 -152,238 C-116,214 -76,176 -50,124 Q-72,132 -92,116 C-54,88 -24,48 0,0Z";
const TREE_LIGHTS = [[-28, 96], [34, 88], [-64, 208], [8, 176], [72, 196], [-108, 344], [-30, 300], [54, 318], [120, 340], [-176, 508], [-86, 456], [10, 440], [96, 470], [186, 512]];
export const treeAt = (W) => (W > 700 ? W / 2 + 500 : W / 2 + 134);
/** Ялинка в кутку кімнати. Повертає місця вогників. */
export function drawTree(x, y, z = 1) {
  at(x, y, 0, () => {
    P("M-30,570 H30 V1100 H-30Z", "#6b4630", 8); P(SPRUCE, "#3e7350", 8);
    inside(SPRUCE, () => P("M40,0 C90,160 150,330 170,600 H300 V0Z", "rgba(0,0,0,.1)"));
    P("M-48,126 Q0,146 48,124 M-88,246 Q0,274 88,244 M-128,390 Q0,424 128,388", null, 5, "#2c5539");
    P("M-60,102 Q10,142 80,120 M-104,214 Q10,276 142,234 M-168,356 Q0,434 196,376 M-226,520 Q0,592 238,536", null, 6, "#e8b23c");
    for (const [a, b, c] of [[-8, 60, "#cb4a3b"], [-20, 226, "#e8b23c"], [104, 268, "#cb4a3b"], [-84, 298, "#227f7e"], [-40, 372, "#cb4a3b"], [92, 408, "#f3ecd9"], [-130, 462, "#e8b23c"], [-14, 520, "#227f7e"], [148, 490, "#cb4a3b"]]) { E(a, b, 17, 17, c, 5.5); P(`M${a - 7},${b - 6} q3,-5 8,-5`, null, 3.5, "rgba(255,255,255,.8)"); }
    at(0, -8, 0, () => P("M0,-44 L12,-14 L44,-13 L19,7 L28,38 L0,20 L-28,38 L-19,7 L-44,-13 L-12,-14Z", "#f4c63f", 7));
  }, SCALE * z);
  return TREE_LIGHTS.map(([a, b], i) => ({ x: x + a * SCALE * z, y: y + b * SCALE * z, col: ["#ffd75e", "#ff8a70", "#fff3cf", "#7fe0d4"][i % 4] }));
}
export function sparkle({ x, y, col }, power) {
  g.save(); g.globalAlpha = 0.25 + 0.75 * power;
  const q = g.createRadialGradient(x, y, 0.5, x, y, 9); q.addColorStop(0, col); q.addColorStop(1, col + "00"); g.fillStyle = q; g.fillRect(x - 9, y - 9, 18, 18);
  E(x, y, 2, 2, mix(col, "#ffffff", 0.5 * power)); g.restore();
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
/** Лампочка: power 0 темна, 1 яскрава, зі світлом на стіні. */
export function glow({ x, y, col }, power) {
  g.save(); g.globalAlpha = power;
  const q = g.createRadialGradient(x, y + 13, 2, x, y + 13, 38); q.addColorStop(0, mix(col, "#ffffff", 0.25)); q.addColorStop(0.35, col + "88"); q.addColorStop(1, col + "00");
  g.fillStyle = q; g.fillRect(x - 38, y - 25, 76, 76); g.restore();
  E(x, y + 13, 6, 8.4, power < 0.5 ? mix(mix(col, INK, 0.45), col, power * 2) : mix(col, "#ffffff", (power - 0.5) * 1.1), 2.6);
  if (power > 0.6) { g.save(); g.globalAlpha = (power - 0.6) * 2.2; E(x - 1, y + 11, 2, 3.4, "#ffffff"); g.restore(); }
}
/** Край столу: висота для кожного x. */
export const tableEdge = (W) => { const rx = Math.max(400, W * 0.72); return (x) => 830 - 330 * Math.sqrt(Math.max(0, 1 - ((x - W / 2) / rx) ** 2)); };
function drawMug(x, y, c) { at(x, y, 0, () => { shade(4, 48, 56, 12); const h = "M42,-22 q34,-6 32,22 q-2,28 -34,24"; P(h, null, 23); P(h, null, 9, c); P("M-41,-40 L-38,34 Q0,56 38,34 L41,-40Z", c, 7.5); E(0, -40, 41, 12, c, 7); E(0, -38, 30, 7, "#4c3227"); }, SCALE); }
function drawOrange(x, y) { at(x, y, 0, () => { shade(0, 32, 42, 10); E(0, 0, 40, 33, "#e88a2a", 7.5); P("M0,-30 Q6,-52 36,-52 Q32,-28 0,-30Z", "#4f8a3f", 6); }, SCALE); }
/** Радіоприймач. on: грає; sec: час для стрибків і ноток. Одиниці великі, як у чашки. */
export function drawRadio(x, y, on, sec, size = 1) {
  const hop = on ? Math.abs(Math.sin(sec * 5.2)) * 5 : 0, lean = on ? Math.sin(sec * 5.2) * 0.025 : 0;
  at(x, y, 0, () => {
    shade(4, 62, 92, 12);
    at(0, -hop, lean, () => {
      P("M52,-56 L98,-128", null, 7); E(99, -130, 7, 7, "#ffc93c", 5);
      P("M-44,-54 Q-44,-86 -14,-86 H14 Q44,-86 44,-54", null, 17); P("M-44,-54 Q-44,-86 -14,-86 H14 Q44,-86 44,-54", null, 6, "#eeeae2");
      P("M-74,-56 H74 Q92,-56 92,-38 V38 Q92,56 74,56 H-74 Q-92,56 -92,38 V-38 Q-92,-56 -74,-56Z", "#ff6b57", 8);
      P("M-92,30 V38 Q-92,56 -74,56 H74 Q92,56 92,38 V30 Q92,42 74,42 H-74 Q-92,42 -92,30Z", "#d9503f");
      E(-42, 2, 37, 37, "#eeeae2", 7); E(-42, 2, 25 + hop * 0.6, 25 + hop * 0.6, "#4a464c", 0); E(-42, 2, 9, 9, "#eeeae2");
      P("M8,-36 H72 Q78,-36 78,-30 V-8 Q78,-2 72,-2 H8 Q2,-2 2,-8 V-30 Q2,-36 8,-36Z", on ? "#ffe9a0" : "#8d877c", 6);
      const n = on ? 40 + Math.sin(sec * 0.7) * 22 : 18; g.save(); g.translate(n, 0); P("M0,-33 V-5", null, 5, on ? "#d8392f" : "#4a464c"); g.restore();
      E(20, 26, 13, 13, on ? "#2fcf9a" : "#eeeae2", 6); E(60, 26, 13, 13, "#eeeae2", 6); P("M20,26 L26,17 M60,26 L52,19", null, 5);
    });
    if (on) for (let i = 0; i < 3; i++) {
      const p = (sec * 0.42 + i / 3) % 1, a = Math.min(1, p * 6, (1 - p) * 2.4); g.globalAlpha = a;
      at(-30 + i * 34 + Math.sin(p * 7 + i * 2) * 14, -96 - p * 118, Math.sin(p * 6 + i) * 0.25, () => { P("M9,8 V-32 L30,-39 V-28 L9,-21", INK, 6); E(0, 9, 11, 8.5, INK); });
      g.globalAlpha = 1;
    }
  }, SCALE * size);
}
/** Де стоїть приймач. */
export const radioAt = (W) => [W / 2 - 116, 549];
/** Де на краю столу лежить лапка кота: k ліва чи права. */
export const pawAt = (W, c, k) => { const x = c.x + k * 52 * c.s + (W / 2 - c.x) * 0.06; return [x, tableEdge(W)(x) + 2]; };
export function drawTable(W, H, top0) {
  const rx = Math.max(400, W * 0.72), top = `M${W / 2 - rx},830 A${rx},330 0 0 1 ${W / 2 + rx},830 V${H + 20} H${W / 2 - rx}Z`;
  P(top, "#ffc93c");
  if (top0) inside(top, top0);
  P(top, null, 2.9);
  const m = W / 2; drawMug(m + 109, 553, "#eeeae2"); drawOrange(m - 75, 585); W > 700 ? drawOrange(m + 84, 584) : drawOrange(m - 47, 597); // на телефоні праворуч сидить ваш котик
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

const BURST = ["#ffffff", "#ffc93c", "#ff6b57", "#7a5cff"];
/** Пласкі салюти на тлі показу. */
export function drawBursts(W, sec, calm, big = 1) {
  for (let i = 0; i < (big > 1 ? 9 : 6); i++) {
    const len = 2.4 + i * 0.31, n = Math.floor((sec + i * 1.3) / len), t = calm ? 0.45 : ((sec + i * 1.3) % len) / len, q = Math.abs(Math.sin((n + 1) * 91.7 + i * 47.3));
    const x = W * (0.08 + 0.84 * ((q * 7.13) % 1)), y = (big > 1 ? 110 : 215) + (big > 1 ? 330 : 190) * ((q * 13.7) % 1), r = 46 * big * (1 - (1 - t) ** 3), w = 5 * big * (1 - t);
    if (w < 0.3) continue;
    g.strokeStyle = BURST[(n + i) % 4]; g.lineCap = "round"; g.lineWidth = w;
    for (let j = 0; j < 8; j++) { const a = (j * Math.PI) / 4 + i, c = Math.cos(a), d = Math.sin(a); g.beginPath(); g.moveTo(x + c * r * 0.5, y + d * r * 0.5); g.lineTo(x + c * r, y + d * r); g.stroke(); }
  }
}

/* ---------- Ніч в Україні: за вікном збивають шахеди ---------- */
export const ALARM = { hit: 3.1, calm: 5.2, end: 9 }; // секунди: влучання, видих, кінець
const DRONE = "M-30,14 L0,-34 L30,14 L10,9 L0,17 L-10,9Z";
export const ALARM_TOP = 75; // верх видимого неба в одиницях drawAlarm
/** Небо під час тривоги: прожектори шукають, ціль падає. Без різких спалахів. Межі вікна дає той, хто малює. */
export function drawAlarm(x, y, t, side, size) {
  at(x, y, 0, () => {
    const go = Math.min(t, ALARM.hit) / ALARM.hit, a = side * (-150 + 215 * go), b = 108 + 26 * go, fade = Math.max(0, Math.min(1, t * 2, (ALARM.calm + 1.6 - t) / 1.4));
    for (const [base, sway] of [[-125, 0.9], [120, -0.7]]) {
      const lock = Math.min(1, Math.max(0, (t - 1.1) / 1.2)), free = base + 120 * Math.sin(t * 1.5 * sway + base), aim = free + (a - free) * lock;
      g.fillStyle = `rgba(255,246,205,${0.26 * fade})`; g.beginPath(); g.moveTo(base - 7, 340); g.lineTo(aim - 30, b - 46); g.lineTo(aim + 30, b - 46); g.lineTo(base + 7, 340); g.fill();
    }
    if (t > 1.7 && t < ALARM.hit) for (let i = 0; i < 7; i++) { const e = ((t * 1.9 + i / 7) % 1), px = 40 * side + (a - 40 * side) * e, py = 340 + (b - 340) * e; g.strokeStyle = "#ffd98a"; g.lineCap = "round"; g.lineWidth = 5; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (a - 40 * side) * 0.05, py + (b - 340) * 0.05); g.stroke(); }
    if (t < ALARM.hit) at(a, b, side * 1.35, () => P(DRONE, "#1a1c22", 3, "#8f98a3"));
    else {
      const e = t - ALARM.hit, r = 74 * (1 - Math.exp(-e * 3.4)), glow = Math.max(0, 1 - e / 1.7), smoke = Math.max(0, Math.min(1, e * 2, (4 - e) / 2.6));
      for (const [sx, sy, sr] of [[-20, 0, 26], [16, -10, 32], [2, 14, 24], [34, 8, 20]]) E(a + sx * (1 + e * 0.25), b + sy - e * 9, sr * (0.7 + e * 0.16), sr * (0.6 + e * 0.14), `rgba(150,156,170,${0.42 * smoke})`);
      const halo = g.createRadialGradient(a, b, 3, a, b, r * 1.9 + 1); halo.addColorStop(0, `rgba(255,214,120,${0.95 * glow})`); halo.addColorStop(0.4, `rgba(255,120,50,${0.6 * glow})`); halo.addColorStop(1, "rgba(255,90,40,0)"); g.fillStyle = halo; g.fillRect(-400, -60, 800, 500);
      for (let i = 0; i < 7; i++) { const w = i * 0.9 + 0.3, sp = 46 + (i % 3) * 22; g.globalAlpha = Math.max(0, 1 - e / 2.1); E(a + Math.cos(w) * sp * e, b + Math.sin(w) * sp * 0.6 * e + 46 * e * e, 5, 5, i % 2 ? "#ffb14a" : "#ff7a3a"); }
      g.globalAlpha = 1;
    }
  }, size);
}
/** Лапа, що обіймає сусіда: dir куди тягнеться, reach як далеко, low на якій висоті. */
export function drawHug(c, dir, reach, low) {
  const d = `M${dir * 66},${low - 16} Q${Math.round(dir * reach * 0.55)},${low + 34} ${Math.round(dir * reach)},${low}`, col = c.bib ?? c.col;
  const line = (w, s) => { g.strokeStyle = s; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(new Path2D(d)); };
  line(54, INK); line(39, c.col); at(Math.round(dir * reach), low, dir * -0.25, () => { E(0, 0, 30, 24, col, 7.5); P("M-8,6 v12 M8,6 v12", null, 4.5); });
}

/** Довга лапа від плеча кота до цілі: from і to на екрані, bend: наскільки вигинається вгору, s: розмір кота. */
export function drawLongArm(c, from, to, bend, s) {
  const mx = (from[0] + to[0]) / 2, my = Math.min(from[1], to[1]) - bend, p = new Path2D(`M${from[0]},${from[1]} Q${mx},${my} ${to[0]},${to[1]}`);
  g.lineCap = "round"; g.lineJoin = "round";
  g.strokeStyle = INK; g.lineWidth = 62 * s; g.stroke(p); g.strokeStyle = c.col; g.lineWidth = 45 * s; g.stroke(p);
  g.fillStyle = c.col; g.beginPath(); g.arc(from[0], from[1], 34 * s, 0, 7); g.fill(); // плече зливається з тілом
  at(to[0], to[1], Math.atan2(to[1] - my, to[0] - mx) - Math.PI / 2, () => { E(0, 0, 32, 27, c.bib ?? c.col, 8); P("M-9,8 v13 M9,8 v13", null, 5); }, s);
}
