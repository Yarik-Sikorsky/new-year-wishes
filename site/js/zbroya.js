// Зброя для гри біля вікна: малюнки й список (вибір власника 29.12: список збоку, перша завжди страва гравця). Лише малює.
import { FOODS, drawFood } from "./food.js";

const INK = "#0f0e0f", M = "#8f9bb8", D = "#5c6b92", W = "#c47a3d", G = "#7fa650", R = "#ff6b57", Y = "#ffc93c";
const C = (x, y, r, q = r) => `M${x - r},${y} a${r},${q} 0 1 0 ${2 * r},0 a${r},${q} 0 1 0 ${-2 * r},0Z`;
/** id, назва, підказка, пауза між пострілами в секундах, hold: палець тримають (інакше постріл, коли відпустили). */
export const WEAPONS = [
  { id: "strava", name: "", hint: "Торкніться цілі, котик кине", wait: 0.35 },
  { id: "avt", name: "Автомат", hint: "Тримайте й ведіть за шахедом", wait: 0.09, hold: true },
  { id: "rpg", name: "РПГ", hint: "Наведіть і відпустіть", wait: 1.5 },
  { id: "pzrk", name: "ПЗРК", hint: "Тримайте на цілі, ракета долетить сама", wait: 1, hold: true },
  { id: "drn", name: "Дрон", hint: "Тримайте й ведіть дрон у шахеда", wait: 0.7, hold: true },
  { id: "bnk", name: "Банка", hint: "Торкніться цілі, помідори розлетяться", wait: 0.8 },
];
export const nameOf = (w, food) => w.name || FOODS[food].name;
// Кожна дивиться праворуч, приблизно 200 на 100, середина в нулі
const ART = {
  avt: [["M38,-6 H92 V2 H38Z M78,-16 H85 V-5 H78Z",M],["M8,10 Q10,38 30,50 L45,41 Q29,30 28,10Z",R],["M-20,10 L-28,36 H-14 L-5,10Z",W],["M-25,-10 L-68,-2 V20 L-58,22 L-25,10Z",W],["M-28,-13 H38 V11 H-28Z",M],["M33,-11 H64 V8 H33Z",W]],
  rpg: [["M-78,-7 L-97,-17 V17 L-78,7Z",D],["M-80,-7 H38 V7 H-80Z",G],["M-4,11 L-10,37 H5 L10,11Z",W],["M-36,11 L-41,30 H-28 L-23,11Z",W],["M-40,-11 H14 V11 H-40Z",W],["M-6,-11 V-26 H9 V-11Z",D],["M38,-5 H50 L63,-18 L98,0 L63,18 L50,5 H38Z",R]],
  pzrk: [["M2,11 H40 L34,40 H21 L18,24 H2Z",D],["M46,11 H60 V31 H46Z",Y],["M-88,-12 H86 V12 H-88Z",G],["M-98,-15 H-86 V15 H-98Z",D],["M84,-15 H97 V15 H84Z",D],["M-4,-12 V-30 H26 V-12Z",M],["M-56,-12 H-44 V12 H-56Z",Y]],
  drn: [["M-58,-24 L58,-24 L58,-17 L18,-6 H-18 L-58,-17Z",D],["M-62,-42 H-54 V-16 H-62Z M54,-42 H62 V-16 H54Z",D],[C(-58,-43,36,6),"#dfe7ff"],[C(58,-43,36,6),"#dfe7ff"],["M-24,-18 Q0,-32 24,-18 L30,8 Q0,24 -30,8Z",Y],["M-30,10 L-38,32 H-24 M30,10 L38,32 H24",null],[C(0,1,11),INK],[C(3,-2,4),"#fff"]],
  bnk: [["M-32,-30 H32 Q40,-26 40,-16 V34 Q40,46 28,46 H-28 Q-40,46 -40,34 V-16 Q-40,-26 -32,-30Z","#dff3ff"],[C(-18,28,15),R],[C(16,30,14),R],[C(1,6,15),R],[C(-24,-2,12),R],[C(25,2,12),R],["M-6,-14 Q4,-26 16,-18 Q8,-8 -6,-14Z","#2fcf9a"],["M-36,-46 H36 V-30 H-36Z",Y]],
};
const paths = new Map(), path = (d) => { if (!paths.has(d)) paths.set(d, new Path2D(d)); return paths.get(d); };
/** flip: -1, коли зброя дивиться ліворуч, щоб не була догори дном. */
export function drawWeapon(g, w, food, x, y, s, a = 0, flip = 1) {
  if (w.id === "strava") return drawFood(g, food, 0, x, y, 118 * s, a);
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s * flip); g.lineJoin = g.lineCap = "round"; g.lineWidth = 6; g.strokeStyle = INK;
  for (const [d, fill] of ART[w.id]) { g.stroke(path(d)); if (fill) { g.fillStyle = fill; g.fill(path(d)); } }
  g.restore();
}
/** Прожектор у лапці друга: світить праворуч, a повертає. */
export function drawLamp(g, x, y, a, s) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.lineJoin = "round"; g.lineWidth = 7; g.strokeStyle = INK;
  for (const [d, fill] of [["M-34,-16 H2 L22,-30 V30 L2,16 H-34Z", D], ["M-42,-10 H-32 V10 H-42Z", M], ["M20,-32 H32 V32 H20Z", Y], ["M31,-25 Q42,0 31,25Z", "#fffbe6"]]) { g.stroke(path(d)); g.fillStyle = fill; g.fill(path(d)); }
  g.restore();
}
/** Ракета в польоті, носом уперед. */
export function drawRocket(g, x, y, a, s) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.lineJoin = "round"; g.lineWidth = 6; g.strokeStyle = INK;
  for (const [d, fill] of [["M-24,-6 L-38,-17 V17 L-24,6Z", D], ["M-30,-7 H12 V7 H-30Z", "#fff"], ["M10,-7 Q28,-6 34,0 Q28,6 10,7Z", R]]) { g.stroke(path(d)); g.fillStyle = fill; g.fill(path(d)); }
  g.restore();
}
