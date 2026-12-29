// Друг пише побажання: як його котик пише в блокнот за столом і коли друзям про це казати. Самого тексту ніхто не бачить.
import { INK, drawLongArm, on } from "./paint.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (t) => Math.min(1, Math.max(0, t)), soft = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const LINE = 1.15, LINES = 4, THINK = 2.2, ROUND = LINE * LINES + THINK; // чотири рядки, потім задумався
/** Що робить котик у секунду t: think 0…1, line і p: який рядок і скільки його написано. */
function moment(t) {
  if (calm) return { think: 0, line: 2, p: 0.6, wag: 0 };
  const r = t % ROUND, w = LINE * LINES, think = r < w ? 0 : soft(w, w + 0.45, r) * (1 - soft(ROUND - 0.45, ROUND, r));
  const line = Math.min(LINES - 1, Math.floor(r / LINE)), p = r < w ? soft(0, 0.84, (r % LINE) / LINE) : 1;
  return { think, line, p, wag: r < w && p < 1 ? Math.sin(t * 24) : 0 };
}
/** Обличчя, поки пише: дивиться в папірець, а як думає, то вгору. */
export function penFace(t) { const { think, p } = moment(t); return { mood: null, look: think > 0.5 ? [0.45, -1] : [(p - 0.5) * 0.6, 1] }; }

const stroke = (g, w, col = INK) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.stroke(); };
/** Олівець: кінчик у (x, y), a: нахил, 0 означає догори. */
function pencil(g, x, y, a, length, w) {
  g.save(); g.translate(x, y); g.rotate(a);
  const tip = w * 1.15, end = -length, box = (from, to, col) => { g.beginPath(); g.rect(-w / 2, to, w, from - to); g.fillStyle = col; g.fill(); };
  const body = () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(-w / 2, -tip); g.lineTo(-w / 2, end); g.quadraticCurveTo(0, end - w * 0.5, w / 2, end); g.lineTo(w / 2, -tip); g.closePath(); };
  body(); g.fillStyle = "#ffe3b8"; g.fill();
  box(-tip, end + w * 1.1, "#ff6b57"); g.fillStyle = "#d9503f"; g.fillRect(w * 0.16, end + w * 1.1, w * 0.34, length - w * 1.1 - tip);
  box(end + w * 1.1, end + w * 0.6, "#ffffff");
  g.beginPath(); g.moveTo(-w / 2, end + w * 0.6); g.lineTo(-w / 2, end); g.quadraticCurveTo(0, end - w * 0.5, w / 2, end); g.lineTo(w / 2, end + w * 0.6); g.closePath(); g.fillStyle = "#ffb3c7"; g.fill();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(-w * 0.2, -tip * 0.4); g.lineTo(w * 0.2, -tip * 0.4); g.closePath(); g.fillStyle = INK; g.fill();
  body(); stroke(g, 5); g.restore();
}
const mixed = (a, b, t) => a + (b - a) * t;

/** Котик пише в блокнот, повернутий до нього: нам видно лише обкладинку, лапку й олівець над нею. В одиницях кота.
 *  dir: у який бік олівець, show 0…1: наскільки вже дістав, back: сидить у задньому ряду, тож тримає блокнот вище, щоб його було видно. */
export function drawWriter(ctx, look, dir, t, show, back) {
  if (show <= 0.01) return;
  const { think, line, p, wag } = moment(t), x0 = -dir * 14, w = 136, h = 118, y0 = 196;
  on(ctx, null, (g) => {
    g.save(); g.translate(0, (1 - show) * 230 - (back ? 52 : 0));
    // Лапка з олівцем за блокнотом: кінчик не видно. Задумався: гумка олівця біля рота
    const x = mixed(x0 - 46 + 78 * p, dir * 72, think), y = mixed(y0 + 32 + line * 6 + wag * 4, 184, think), a = mixed(dir * 0.5 + wag * 0.05, -dir * 0.8, think), grip = 42;
    pencil(g, x, y, a, 128, 24);
    drawLongArm(look, [dir * 100, 345], [x + Math.sin(a) * grip, y - Math.cos(a) * grip + 6], -14, 0.8);
    // Обкладинка: пружинка вгорі, лапка-відбиток посередині
    g.save(); g.translate(x0, y0 + h / 2); g.rotate(-dir * 0.06 + wag * 0.006);
    g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.fillStyle = "#ffc93c"; g.fill(); stroke(g, 7);
    for (let i = 0; i < 6; i++) { const q = -w / 2 + 18 + i * 20; g.beginPath(); g.moveTo(q, -h / 2 - 9); g.lineTo(q, -h / 2 + 11); stroke(g, 6); }
    g.fillStyle = INK; for (const [a, b, r, q] of [[0, 20, 15, 12], [-19, 2, 6, 8], [-7, -9, 6, 8], [7, -9, 6, 8], [19, 2, 6, 8]]) { g.beginPath(); g.ellipse(a, b, r, q, 0, 0, 7); g.fill(); }
    g.restore();
    drawLongArm(look, [-dir * 94, 345], [x0 - dir * 62, y0 + 84], -8, 0.8); // друга лапка тримає блокнот
    g.restore();
  });
}

/* ---------- Коли котик пише ---------- */
const PAUSE = 7000, FRESH = 45000; // стільки без жодної літери, і котик відкладає олівець; стільки віримо запису друга
/** Стежить за вашим листочком і за друзями. text: поле, onList(номери): хто з друзів пише, onSent(номер): хто щойно кинув записку. */
export function createWriting(text, store, roomId, me, onList, onSent) {
  let last = 0, told = 0, writers = [];
  const tell = (state) => { told = state === "on" ? Date.now() : 0; store.saveWriting?.(roomId, state).catch(console.warn); };
  const typed = () => { if (!text.value.trim()) return; last = Date.now(); if (!told || last - told > 20000) tell("on"); };
  const stop = (state = "off") => { last = 0; if (told) tell(state); };
  const show = () => onList(writers.filter((w) => w.id !== me && !w.sent && store.now() - w.at < FRESH).map((w) => w.id));
  text.addEventListener("input", typed);
  const seen = new Map(), un = store.watchWriting?.(roomId, (list) => { for (const w of list) if (w.sent && seen.get(w.id) !== w.at) { seen.set(w.id, w.at); if (w.id !== me && store.now() - w.at < 5000) onSent(w.id); } writers = list; show(); });
  const timer = setInterval(() => { if (last && Date.now() - last > PAUSE) stop(); show(); }, 1000);
  return { stop, sent() { last = 0; tell("sent"); }, // кинув: кажемо завжди, навіть якщо перед тим довго думав
    end() { stop(); clearInterval(timer); un?.(); onList([]); } };
}
