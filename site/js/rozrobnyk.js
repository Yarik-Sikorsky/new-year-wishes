// Котик-розробник: темна рись у ковпаку, великі голубі очі, зелена куртка, джинси, кросівки (вибір власника 29.12). Лише малює, рух у treat.js і ways.js.
import { INK, catSide, drawCat, drawFace, drawPaw } from "./paint.js";
import { fromCode, lookOf } from "./cats.js";

export const LOOK = lookOf(fromCode("kcaaamb")), CROWN = { ...LOOK, hat: 5 }; // темна рись у касці; CROWN: танцює в короні
const COAT = "#56685a", JEANS = "#3f78c9", CORAL = "#ff6b57", CHIN = 188; // CHIN: нижче голову закінчує підборіддя
const S = (g, d, f, l, c = INK) => { const p = new Path2D(d); if (f) { g.fillStyle = f; g.fill(p); } if (l) { g.lineWidth = l; g.lineCap = g.lineJoin = "round"; g.strokeStyle = c; g.stroke(p); } };

const O = (g, x, y, a, b, f, l, c = INK) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = f; g.fill(); if (l) { g.lineWidth = l; g.strokeStyle = c; g.stroke(); } };
/** Обличчя. mood: як у drawFace; sweet 0…1: просить, очі ще більші й блищать; sh: тремтіння відблисків. */
export function devFace(g, look, { mood, blink, look: [lx, ly] = [0, 0], sweet = 0, sh = 0 }) {
  const cry = mood === "cry";
  drawFace(look, { mood, blink });
  if (mood && !cry) return;
  const wet = cry ? 1 : sweet, r = cry ? 38 : 34 + 7 * sweet, y = 71;
  for (const e of [-1, 1]) {
    const x = 54 * e, px = x + lx * (1 - sweet) * 6, py = y + ly * (1 - sweet) * 5;
    if (blink) { O(g, x, y, r, r * 0.98, LOOK.col); S(g, `M${x - 28},74 Q${x},90 ${x + 28},74`, null, 7); continue; }
    O(g, x, y, r, r * 0.98, "#fdfdfb", 6.5); O(g, px, py, r * 0.74, r * 0.76, "#4db4f5", 3.5); O(g, px, py - 1, r * 0.5, r * 0.54, INK);
    O(g, px + r * 0.24 + sh, py - r * 0.32, r * 0.2, r * 0.2, "#fff"); O(g, px - r * 0.24 + sh, py + r * 0.3, r * 0.1, r * 0.1, "#fff");
    if (wet > 0.05) O(g, x + sh * 0.6, y + r * 0.62, r * 0.4 * wet, r * 0.14 * wet, "rgba(214,242,255,.95)");
    if (cry) S(g, `M${e * 30},14 Q${e * 56},16 ${e * 82},34`, null, 8);
  }
}
/** Кросівок. k: куди дивиться носок (-1 вліво, 1 вправо). */
export function shoe(g, x, y, k, a = 0) {
  g.save(); g.translate(x, y); g.rotate(a); if (k < 0) g.scale(-1, 1);
  S(g, "M-15,-8 H15 Q36,-3 36,14 H-15Z", "#ffffff", 5.4); S(g, "M-13,8 H34", null, 5, CORAL); S(g, "M10,-7 L6,0 M18,-5 L14,1", null, 3.2); g.restore();
}
/** Нога в джинсах: x1 біля куртки, (x2, y2) над кросівком. */
export const leg = (g, x1, x2, y2) => { const d = `M${x1},256 L${x2},${y2 + 10}`; S(g, d, null, 38); S(g, d, null, 27, JEANS); };
/** Рукав куртки й лапка. */
export const arm = (g, x1, y1, x2, y2, bend) => { const d = `M${x1},${y1} Q${(x1 + x2) / 2 + bend},${(y1 + y2) / 2 + 14} ${x2},${y2}`; S(g, d, null, 31); S(g, d, null, 20, COAT); drawPaw(LOOK, x2, y2, 0.8); };
export const tail = (g, d) => { S(g, d, null, 27); S(g, d, null, 16, LOOK.col); };
/** Куртка й голова. look: у ковпаку чи в короні, turn і low: куди зсунуто обличчя, face(): малює обличчя. */
export function figure(g, look, turn, low, face) {
  S(g, "M106,196 Q98,236 102,268 H198 Q202,236 194,196Z", COAT, 5.8);
  S(g, "M150,212 V268", null, 9); S(g, "M150,214 V266", null, 3.5, "#dfe5da"); S(g, "M114,248 h20 M166,248 h20", null, 5);
  const w = catSide(LOOK.size, 134) * 0.74, chin = `M${150 - w},184 C${156 - w},204 100,216 150,216 C200,216 ${144 + w},204 ${150 + w},184`;
  S(g, chin, LOOK.col); S(g, chin, null, 5.8);
  g.save(); g.beginPath(); g.rect(-20, -90, 340, CHIN + 90); g.clip(); g.translate(150, 88); g.scale(0.74, 0.74); drawCat(look);
  // Піксельні чохли на вуха прямо в касці
  if (look.hat === 12) for (const e of [-1, 1]) {
    S(g, `M${e * 40},-56 L${e * 80},-96 Q${e * 92},-104 ${e * 96},-88 L${e * 92},-38 Q${e * 68},-54 ${e * 40},-56 Z`, "#6e7d53", 7.5);
    S(g, `M${e * 56},-58 L${e * 80},-82 L${e * 83},-54 Z`, "#4e5c3b");
    S(g, `M${e * 66},-68 h12 v10 h-12 Z`, "#9aa37a");
  }
  g.restore();
  g.save(); g.translate(150 + turn, 88 + low); g.scale(0.74, 0.74); face(); g.restore();
}
