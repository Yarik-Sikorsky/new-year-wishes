// Спільне фото: селфі, яке робить котик гравця, і вертикальний фотосет із трьох кадрів. Лише малює; сцена зі зйомкою в shoot.js.
import { INK, P, catSide, drawCat, drawFace, garland, nameLift, on } from "./paint.js";
import { drawBack, drawFrameOf, drawGarlandOf, drawHatOf, drawLive, drawTreeOf, drawView, hangOf, paneOf } from "./rooms.js";
import { drawSky } from "./view.js";
import { drawSparks, drawWand } from "./sparkler.js";
import { INSTA, W, H, brand, insta } from "./postcard.js";
import { hash } from "./cats.js";

export const LOOKS = ["Селфі", "Фотосет"];
export const SIZES = [[W, H], [W, 1920]];
const font = (n, w = 900) => `${w} ${n}px Rubik, Arial, sans-serif`, TAU = Math.PI * 2;

/** Де хто стоїть: ряди ззаду наперед, у задніх не менше котиків, ніж у передніх. Рядів стільки, щоб котики вийшли найбільшими. top і bottom: між ними маківки першого й останнього ряду. */
export function rows(n, w, top, bottom, most = 1.18, apart = 300) {
  let best = null;
  for (let count = 1; count <= Math.min(4, n); count++) { const s = Math.min(most, w / (Math.ceil(n / count) * 226 + 50), (bottom - top) / (100 + 245 * (count - 1))); if (!best || s > best.s * 1.04) best = { count, s }; }
  const { count, s } = best, list = Array.from({ length: count }, (_, i) => Math.floor(n / count) + (i < n % count ? 1 : 0)), step = Math.min(300 * s, (bottom - top - 100 * s) / Math.max(1, count - 1)), out = [];
  list.forEach((k, r) => {
    const gap = Math.min(apart * s, (w - 250 * s) / Math.max(1, k - 1)), shift = k === list[r - 1] ? Math.max(0, Math.min(gap * 0.3, w / 2 - ((k - 1) / 2) * gap - 95 * s)) * (r % 2 ? 1 : -1) : 0;
    const line = Array.from({ length: k }, (_, i) => ({ i, x: w / 2 + (i - (k - 1) / 2) * gap + shift, y: bottom - (count - 1 - r) * step + Math.abs(i - (k - 1) / 2) * 9 * s, s, row: r, gap, step: r ? step : 0, edge: k < 2 ? 0 : i === 0 ? -1 : i === k - 1 ? 1 : 0 }));
    out.push(...line.sort((a, b) => Math.abs(b.x - w / 2) - Math.abs(a.x - w / 2))); // середні поверх крайніх
  });
  return out;
}
/** Ім'я над котиком. За ним стоїть інший ряд, тож вище за чуже підборіддя не піднімаємо. */
function tag(g, name, look, p, size = 32) {
  const high = nameLift(look) * p.s * 0.92, lift = p.step ? Math.max(8 * p.s, Math.min(high, p.step - 158 * p.s - size * 1.2)) : high;
  g.font = font(size, 700); g.textAlign = "center"; g.textBaseline = "middle"; g.letterSpacing = "0px";
  let text = name; const most = Math.max(70, p.gap * 0.98 - size * 0.8); while (text.length > 3 && g.measureText(text).width > most) text = text.replace(/…$/, "").slice(0, -1).trimEnd() + "…";
  const w = g.measureText(text).width + size * 0.8, h = size * 1.32, y = Math.max(h / 2 + 8, p.y - lift - h / 2);
  g.beginPath(); const x0 = p.x - w / 2, r = h / 2; g.moveTo(x0 + r, y - r); g.arcTo(x0 + w, y - r, x0 + w, y + r, r); g.arcTo(x0 + w, y + r, x0, y + r, r); g.arcTo(x0, y + r, x0, y - r, r); g.arcTo(x0, y - r, x0 + w, y - r, r); g.closePath();
  g.fillStyle = "#ffffff"; g.fill(); g.fillStyle = INK; g.fillText(text, p.x, y + size * 0.05);
}
const SMILES = ["laugh", "wink", "love", "laugh", "purr", undefined, "wide"], GRIMACES = ["wide", "cool", "laugh", "hiss", "wink", "meow", "grump", "love"]; // хто як уміє
/** Обличчя котика. set: 0 селфі, 1–3 кадри фотосету; поки не знімають, усі просто дивляться. */
const faceOf = (id, i, set, take = 0) => (set == null ? { look: [Math.sin(hash(id) % 7) * 0.8, 0.1] } : { mood: set ? GRIMACES[(i * 3 + set * 3 + take) % GRIMACES.length] : SMILES[(i + (hash(id) % 2) + take * 2) % SMILES.length], look: [0, 0.15] });
/** Котик на своєму місці. back: іде від нас, обличчя не видно. */
function kitty(g, look, p, { face, tilt = 0, rise = 1, back = false }) {
  g.save(); g.translate(p.x, p.y + (1 - rise) * 900); g.translate(0, 480 * p.s); g.rotate(tilt); g.translate(0, -480 * p.s); g.scale(p.s, p.s);
  const e = catSide(look.size, 720); P(`M${-e},1060 V2300 H${e} V1060Z`, look.col, 8); drawCat(back ? { ...look, back: true, coat: look.coat === 1 ? 0 : look.coat } : look); P(`M${-e + 4},1040 H${e - 4} V1130 H${-e + 4}Z`, look.col, 0.01); // довгий тулуб: низ ніколи не в кадрі
  if (!back) drawFace(look, face);
  g.restore();
}
/** Бенгальський вогник у лапці. Повертає, де горить, щоб іскри лягли поверх сусідів. */
function wand(g, look, p, dir, t, n, rise = 1) {
  g.save(); g.translate(p.x, p.y + (1 - rise) * 900); g.scale(p.s, p.s);
  const [x, y] = drawWand(g, look, dir, 0.86, t.calm ? Math.sin(n) * 0.25 : Math.sin(t.sec * 5 + n) * 0.4); g.restore();
  return { x: p.x + x * p.s, y: p.y + (1 - rise) * 900 + y * p.s, s: p.s, rise };
}
const sparks = (g, list, t, r) => list.forEach((q, i) => drawSparks(g, 2, q.x, q.y, Math.max(26, r * q.s), q.rise, t.sec, i, t.calm));
const side = (p) => p.edge || (p.i % 2 ? 1 : -1);
function crowd(g, d, w, top, bottom, set, t, most, names) {
  const seats = rows(d.people.length, w, top, bottom, most), lit = [];
  seats.forEach((p, i) => {
    const q = d.people[i], n = hash(q.id);
    kitty(g, q.look, p, { face: faceOf(q.id, i, set, d.take), tilt: ((n % 9) - 4) * 0.018 }); lit.push(wand(g, q.look, p, side(p), t, n));
  });
  sparks(g, lit, t, 88);
  if (d.names && names) seats.forEach((p, i) => tag(g, d.people[i].name, d.people[i].look, p, names));
}
/** Підпис: назва столу. */
function caption(g, d, y, w, col, n = 66) {
  g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = col;
  do g.font = font(n), n -= 2; while (g.measureText(d.title).width > w && n > 30); g.letterSpacing = "-2px"; g.fillText(d.title, W / 2, y); g.letterSpacing = "0px";
}
const foot = (g) => { g.fillStyle = INK; g.fillRect(0, 1190, W, 160); brand(g, 400, 1272, "#ffc93c", "#ffffff"); };
const frame = (g, x, y, w, h, draw) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(); g.restore(); g.strokeStyle = INK; g.lineWidth = 8; g.lineJoin = "round"; g.strokeRect(x, y, w, h); };

/** Великі цифри року. Стоять на підлозі перед усіма або світяться в небі. */
function digits(g, year, x, y, size, gap, glow) {
  g.save(); g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = font(size); g.letterSpacing = "0px"; g.lineJoin = "round";
  [...String(year)].forEach((c, i) => {
    const at = x + (i - 1.5) * gap;
    if (glow) { g.strokeStyle = "rgba(255,170,60,.35)"; g.lineWidth = size * 0.16; g.strokeText(c, at, y); }
    g.strokeStyle = INK; g.lineWidth = size * 0.09; if (!glow) { g.strokeText(c, at + size * 0.045, y + size * 0.03); g.fillStyle = "#e09a00"; g.fillText(c, at + size * 0.045, y + size * 0.03); }
    g.strokeText(c, at, y); g.fillStyle = "#ffd84a"; g.fillText(c, at, y);
  });
  g.restore();
}
const sign = (g, x, y, size, col) => { g.save(); g.textAlign = "center"; g.textBaseline = "alphabetic"; g.letterSpacing = "0px"; g.font = font(size, 700); const text = `Котошапка · ${INSTA}`, half = g.measureText(text).width / 2; insta(g, x - half - 6, y - size * 0.34, col); g.fillStyle = col; g.fillText(text, x + 24, y); g.restore(); };

/* ---------- Сцена: селфі й гурт ---------- */
const HIGH = 1190; // нижче чорна смуга з назвою
const mix = (a, b, k) => a + (b - a) * k;
/** Тло: вулиця під салютом або кімната, яку прикрасив організатор. */
function ground(g, d, t) {
  if (d.place === "room") return g.drawImage(d.room ??= roomPicture(d.style, W, HIGH, 400), 0, 0, W, HIGH);
  const q = 2.6; if (!d.street) { d.street = sheet(W, HIGH); const s = d.street.getContext("2d"), o = { x: 0, y: -8, w: W / q, h: 330, bottom: 322, cols: 1, wide: false, R: 56 }; s.scale(q, q); on(s, 29, () => drawView(s, 0, o)); s.fillStyle = "#e8edff"; s.fillRect(0, 300, W / q, 200); }
  g.drawImage(d.street, 0, 0, W, HIGH);
  g.save(); g.scale(q, q); on(g, 29, () => drawSky(g, { x: 0, y: 30, w: W / q, h: 290, bottom: 322, cols: 1, wide: true, R: 58 }, t.calm ? 2.05 : t.sec, false, -1, 1)); g.restore();
}
/** walk: 0 котик глядача робить селфі, 1 він уже стоїть серед усіх. t.set: яке обличчя (faceOf), t.rise: як котики збігаються. */
export function drawScene(g, d, t) {
  const walk = t.walk ?? 0, all = d.people, me = Math.max(0, all.findIndex((p) => p.me)), rest = all.filter((_, i) => i !== me), few = rest.length, h = HIGH;
  const near = { x: W - 330, y: h - 222, s: 1.3, step: 0, gap: 420 };
  const a = rows(few, W - 200, few > 12 ? 392 : 430, few < 5 ? 600 : 645, few < 3 ? 1.1 : 0.92, 330), b = rows(all.length, W - 70, few > 12 ? 400 : 450, few < 5 ? 690 : 740, 1, 330);
  a.forEach((p) => { p.x += few < 4 ? -30 : 78; });
  const place = (q, i, k) => ({ ...(k < 1 ? q : i), x: mix(q.x, i.x, k), y: mix(q.y, i.y, k), s: mix(q.s, i.s, k) });
  g.save(); g.beginPath(); g.rect(0, 0, W, h); g.clip();
  g.translate(W / 2, h / 2); g.rotate(-0.045 * (1 - walk)); g.scale(1.07, 1.07); g.translate(-W / 2, -h / 2); // камеру тримають криво, як завжди
  ground(g, d, t); digits(g, d.year, W / 2, 268, 210, 168, true);
  const lit = [], tags = [];
  all.forEach((q, i) => {
    if (i === me && walk < 1) return;
    const j = i < me ? i : i - 1, p = i === me ? b[i] : place(a[j], b[i], walk), n = hash(q.id), rise = t.rise ? t.rise(j) : 1;
    const blink = !t.calm && t.set == null && (t.sec + (n % 5)) % 3.7 < 0.14;
    kitty(g, q.look, p, { face: { ...faceOf(q.id, i, t.set, d.take), ...(blink && { blink }) }, tilt: ((n % 9) - 4) * 0.014 + (t.calm || t.set != null ? 0 : Math.sin(t.sec * 2.4 + n) * 0.018), rise });
    lit.push(wand(g, q.look, p, side(p), t, n, rise)); if (rise > 0.98) tags.push([q, p]);
  });
  sparks(g, lit, t, 95);
  if (d.names) tags.forEach(([q, p]) => tag(g, q.name, q.look, p, few > 12 ? 25 : 31));
  if (walk < 1) { // котик гравця: великий, бо тримає телефон; потім розвертається, підстрибом іде до своїх і стає обличчям
    const q = all[me], rise = t.rise ? t.rise(0) : 1, p = place(near, b[me], walk), going = walk > 0.02;
    if (going) p.y -= Math.abs(Math.sin(walk * Math.PI * 4)) * 34 * (1.2 - walk);
    kitty(g, q.look, p, { face: { mood: t.set == null ? undefined : ["laugh", "love", "wink"][(d.take ?? 0) % 3], look: [0.2, 0.2] }, tilt: going ? Math.sin(walk * Math.PI * 8) * 0.03 : 0.09, rise, back: going && walk < 0.86 });
    sparks(g, [wand(g, q.look, p, -1, t, 3, rise)], t, 95);
    if (d.names && rise > 0.98) tag(g, q.name, q.look, { ...p, x: p.x + (going ? 0 : 26), s: p.s * 0.94, step: 0, gap: 420 }, Math.round(mix(38, few > 12 ? 25 : 31, walk)));
  }
  g.restore();
}
/** Чорна смуга під час фотосету: місця для трьох кадрів, які заповнюються. */
export function drawSlots(g, shots) {
  g.fillStyle = INK; g.fillRect(0, HIGH, W, H - HIGH);
  for (let i = 0; i < 3; i++) { const x = 126 + i * 290, y = HIGH + 14; g.fillStyle = "#fffdf7"; g.fillRect(x - 5, y - 5, 258, 134); if (shots[i]) g.drawImage(shots[i], x, y, 248, 124); else { g.fillStyle = "#2f2e33"; g.fillRect(x, y, 248, 124); } }
}
const FW = 1000, FH = 500;
/** Один кадр фотосету, 1000×500. */
function shot(g, d, i) {
  const t = { calm: true, sec: i * 1.3 };
  if (d.place === "room") g.drawImage(d.wall ??= roomPicture(d.style, FW, FH, 560), 0, 0, FW, FH);
  else { d.sky ??= sheet(W, HIGH); const s = d.sky.getContext("2d"); on(s, 7, () => ground(s, d, { sec: 2.05 + i * 1.37 })); g.drawImage(d.sky, 90, 300, 900, 450, 0, 0, FW, FH); }
  const many = d.people.length > 8; crowd(g, d, FW, many ? 88 : 122, FH - (many ? 112 : 222), i + 1, t, 0.95, i ? 0 : many ? 22 : 29); // імена лише на першому кадрі
}
export function frameOf(d, i) { const c = sheet(FW, FH); on(c.getContext("2d"), 7, (g) => shot(g, d, i)); return c; }
const DRAW = [
  (g, d) => { drawScene(g, d, { calm: true, sec: 0, set: 0 }); foot(g); },
  // Фотосет: три кадри один під одним, внизу рік, назва столу й гри
  (g, d) => {
    g.fillStyle = "#fffdf7"; g.fillRect(0, 0, W, 1920);
    for (let i = 0; i < 3; i++) frame(g, 40, 40 + i * (FH + 20), FW, FH, () => shot(g, d, i));
    digits(g, d.year, W / 2, 1772, 176, 146);
    g.save(); g.translate(W / 2 - 1.5 * 146 - 8, 1632); g.rotate(-0.13); g.scale(0.95, 0.95); drawHatOf(g, d.style[3], 0, 0, 0); g.restore();
    caption(g, d, 1840, W - 120, INK, 46); sign(g, W / 2, 1888, 30, "#5b5762");
  },
];
const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
/** Кімната без столу: стіна, вікно, гірлянда, ялинка й підлога. */
function roomPicture(style, w, h, U) {
  const c = sheet(w, h), g = c.getContext("2d"), q = w / U, [id, , tree, , wire] = style, cord = hangOf(id, 66), o = paneOf(id, U, cord);
  g.scale(q, q); g.translate(0, U > 400 ? -92 : -30); g.fillStyle = "#7a5cff"; g.fillRect(0, 0, U, 844);
  on(g, 29, () => { drawBack(g, id, U, o); drawLive(g, id, o, 3.1); drawSky(g, o, 2.4, true, -1, 1); drawFrameOf(g, id, U, o); drawGarlandOf(g, wire, garland(U, cord)); }); drawTreeOf(g, tree, U);
  return c;
}
/** Готове фото. d: { people: [{ id, name, look, me }], title, year, style, names }. */
export function drawPhoto(g, kind, d) { on(g, 7, () => DRAW[kind](g, d)); }
export async function photo(kind, d) {
  try { await Promise.all(["900 40px Rubik", "700 40px Rubik"].map((f) => Promise.all([document.fonts.load(f, "Кит"), document.fonts.load(f, "abc")]))); } catch { /* звичайний шрифт */ }
  const c = sheet(...SIZES[kind]); drawPhoto(c.getContext("2d"), kind, d); return c;
}
export { W, H };
