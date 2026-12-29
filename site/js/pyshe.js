// Котик пише побажання: як це малюється за столом і біля вашого листочка та коли друзям про це казати. Самого тексту ніхто не бачить.
import { INK, drawCat, drawFace, drawLongArm, drawPaw, on } from "./paint.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (t) => Math.min(1, Math.max(0, t)), soft = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
/** Як котик пише: 1 блокнот, 2 великий олівець, 3 хмаринка. В ескізі перемикають кнопками; після вибору лишити один. */
export const kind = () => Number(document.body.dataset.variant) || 1;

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
/** Каракулі замість слів: рядок від x завширшки w, написано частку p. */
function scrawl(g, x, y, w, p, seed, size, thick) {
  if (p <= 0) return;
  g.beginPath(); let pen = false;
  const n = w < 60 ? 22 : 40;
  for (let i = 0; i <= n * p; i++) {
    const gap = (i + seed * 5) % 13 > 10; // проміжок між «словами»
    const a = x + (w * i) / n, b = y + Math.sin(i * 1.9 + seed) * size;
    if (gap) pen = false; else if (pen) g.lineTo(a, b); else { g.moveTo(a, b); pen = true; }
  }
  stroke(g, thick);
}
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
  body(); stroke(g, w < 12 ? 2.2 : Math.max(5, w * 0.17)); g.restore();
}
const mixed = (a, b, t) => a + (b - a) * t;

/** 1. Блокнот на грудях: пише рядок за рядком, а як задумався, гризе олівець. */
function notepad(g, look, dir, t) {
  const { think, line, p, wag } = moment(t), x0 = -dir * 26, w = 132, h = 122, y0 = 176;
  g.save(); g.translate(x0, y0 + h / 2); g.rotate(-dir * 0.07); g.translate(-x0, -y0 - h / 2);
  g.beginPath(); g.rect(x0 - w / 2, y0, w, h); g.fillStyle = "#fff2ad"; g.fill(); stroke(g, 7);
  g.beginPath(); g.rect(x0 - w / 2, y0, w, 20); g.fillStyle = "#7a5cff"; g.fill(); stroke(g, 7);
  for (let i = 0; i <= line; i++) scrawl(g, x0 - w / 2 + 16, y0 + 41 + i * 22, w - 32, i < line ? (i % 3 === 2 ? 0.7 : 1) : p, i + 1, 4.5, 5);
  g.restore();
  drawLongArm(look, [-dir * 92, 340], [x0 - dir * 56, 286], -8, 0.8); // друга лапка тримає блокнот
  const px = x0 - w / 2 + 16 + (w - 32) * p, py = y0 + 41 + line * 22 + wag * 5;
  // Задумався: гумка олівця біля рота
  const x = mixed(px, dir * 74, think), y = mixed(py, 196, think), a = mixed(dir * 0.95, -dir * 0.8, think);
  pencil(g, x, y, a, 122, 24);
  const grip = mixed(64, 40, think);
  drawLongArm(look, [dir * 100, 345], [x + Math.sin(a) * grip, y - Math.cos(a) * grip + 8], -14, 0.8);
}
/** 2. Олівець завбільшки з самого котика: тримає обома лапками, старається. */
function giant(g, look, dir, t) {
  const { think, line, p, wag } = moment(t), w = 210, x0 = dir * 8, y0 = 262;
  g.beginPath(); g.moveTo(x0 - w / 2 + 20, y0); g.lineTo(x0 + w / 2 - 20, y0); g.lineTo(x0 + w / 2 + 8, y0 + 62); g.lineTo(x0 - w / 2 - 8, y0 + 62); g.closePath(); g.fillStyle = "#fff2ad"; g.fill(); stroke(g, 7);
  const two = line % 2, row = (i) => y0 + 18 + i * 21;
  if (two) scrawl(g, x0 - 74, row(0), 148, 1, 2, 5, 6);
  scrawl(g, x0 - 74, row(two), 148, p, line + 3, 5, 6);
  const x = x0 - 74 + 148 * p, y = row(two) + wag * 4, a = dir * mixed(0.6, 0.5, think) + (0.5 - p) * 0.1 + wag * 0.025;
  pencil(g, x, y, a, 330, 46);
  const at = (d) => [x + Math.sin(a) * d, y - Math.cos(a) * d];
  drawLongArm(look, [-dir * 92, 330], at(92), 16, 0.85); drawLongArm(look, [dir * 104, 335], at(150), -4, 0.85);
}
/** Котик із папером і олівцем, в одиницях кота. dir: у який бік олівець, show 0…1: наскільки вже дістав. back: сидить у задньому ряду, тож блокнот тримає вище, щоб його було видно. */
export function drawWriter(ctx, look, which, dir, t, show, back) {
  if (which === 3 || show <= 0.01) return;
  on(ctx, null, (g) => { g.save(); g.translate(0, (1 - show) * (which === 2 ? 420 : 210) - (back && which === 1 ? 76 : 0)); (which === 2 ? giant : notepad)(g, look, dir, t); g.restore(); });
}
/** 3. Хмаринка, у якій пише олівець. x, y: кінчик хвостика біля голови, dir: у який бік хмаринка, s: розмір. */
export function drawCloud(g, x, y, dir, t, show, s = 1) {
  if (show <= 0.01) return;
  const { think, line, p, wag } = moment(t), w = 66, h = 40, a = dir > 0 ? 4 : -w - 4, b = -h - 8, r = 14;
  g.save(); g.translate(x, y); g.scale(s * show, s * show);
  g.beginPath(); g.moveTo(a + r, b); g.arcTo(a + w, b, a + w, b + h, r); g.arcTo(a + w, b + h, a, b + h, r); 
  if (dir > 0) { g.lineTo(a + 24, b + h); g.lineTo(0, 0); g.lineTo(a + 10, b + h - 2); } else { g.lineTo(a + w - 10, b + h); g.lineTo(0, 0); g.lineTo(a + w - 24, b + h); }
  g.arcTo(a, b + h, a, b, r); g.arcTo(a, b, a + w, b, r); g.closePath();
  g.fillStyle = "#ffffff"; g.fill(); stroke(g, 3);
  const x0 = a + 10, y0 = b + 28;
  if (think > 0.5) for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(a + 19 + i * 14, b + 20 - Math.max(0, Math.sin(t * 6 - i * 0.8)) * 4, 4, 0, 7); g.fillStyle = INK; g.fill(); }
  else { scrawl(g, x0, y0, 40, p, line + 1, 2.6, 2.8); pencil(g, x0 + 40 * p, y0 + wag * 2.4, 0.6, 30, 8); }
  g.restore();
}

/* ---------- Коли котик пише ---------- */
const PAUSE = 7000, FRESH = 45000; // стільки без жодної літери, і котик відкладає олівець; стільки віримо запису друга
/** Стежить за вашим листочком і за друзями. text: поле, onList(номери): хто з друзів пише, onSent(номер): хто щойно кинув записку. */
export function createWriting(text, store, roomId, me, onList, onSent) {
  let last = 0, told = 0, since = 0, writers = [];
  const tell = (state) => { told = state === "on" ? Date.now() : 0; store.saveWriting?.(roomId, state).catch(console.warn); };
  const typed = () => { if (!text.value.trim()) return; last = Date.now(); since ||= performance.now(); if (!told || last - told > 20000) tell("on"); };
  const stop = (state = "off") => { last = since = 0; if (told) tell(state); };
  const show = () => onList(writers.filter((w) => w.id !== me && !w.sent && store.now() - w.at < FRESH).map((w) => w.id));
  text.addEventListener("input", typed);
  const seen = new Map(), un = store.watchWriting?.(roomId, (list) => { for (const w of list) if (w.sent && seen.get(w.id) !== w.at) { seen.set(w.id, w.at); if (w.id !== me && store.now() - w.at < 5000) onSent(w.id); } writers = list; show(); });
  const timer = setInterval(() => { if (last && Date.now() - last > PAUSE) stop(); show(); }, 1000);
  return { stop, sent: () => stop("sent"), get since() { return since; }, end() { stop(); clearInterval(timer); un?.(); onList([]); } };
}

const W = 340, H = 220, EDGE = H - 11, CX = W - 78;
/** Ваш котик пише разом із вами: виростає над стікером. own: кнопка з котиком, state(): { look, since, away }. Повертає, як прибрати. */
export function mountWriter(h, own, state) {
  const k = Math.min(devicePixelRatio || 1, 2), canvas = h("canvas", { id: "pencat", ariaHidden: "true" }), g = canvas.getContext("2d");
  canvas.width = W * k; canvas.height = H * k; own.after(canvas);
  let show = 0, born = 0, shown = false, last = 0, id = requestAnimationFrame(function step(now) {
    id = requestAnimationFrame(step);
    if (document.hidden || now - last < 30) return;
    last = now;
    const { look, since, away } = state(), want = since && look && !away ? 1 : 0;
    if (since) born = since;
    show = calm || away ? want : show + Math.sign(want - show) * Math.min(Math.abs(want - show), 0.08);
    if (!show || !look) { if (shown) { shown = false; canvas.style.visibility = "hidden"; if (!away) own.style.opacity = ""; } return; }
    if (!shown) { shown = true; canvas.style.visibility = "visible"; }
    own.style.opacity = 0;
    const t = (now - born) / 1000, which = kind(), up = soft(0, 1, show), s = 0.3, rise = which === 3 ? 10 : 62, cy = H - 49 - rise * up;
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    g.save(); g.beginPath(); g.rect(0, 0, W, EDGE); g.clip(); g.translate(CX, cy); g.scale(s, s);
    on(g, 3, () => { drawCat(look); drawFace(look, penFace(t)); });
    drawWriter(g, look, which, -1, t, up); g.restore();
    if (which === 3) { on(g, null, () => { for (const q of [-1, 1]) drawPaw(look, CX + q * 25, EDGE + 1, 0.33); }); drawCloud(g, CX - 30, cy - 4, -1, t, up, 0.95); }
  });
  return () => { cancelAnimationFrame(id); own.style.opacity = ""; canvas.remove(); };
}
