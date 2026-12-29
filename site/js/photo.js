// Спільне фото: усі котики столу на одній картинці 1080×1350. Лише малює; сцена зі зйомкою в shoot.js.
import { INK, P, catSide, drawCat, drawFace, drawLongArm, garland, nameLift, on } from "./paint.js";
import { drawBack, drawFrameOf, drawGarlandOf, drawHatOf, drawLive, drawTreeOf, drawView, hangOf, paneOf } from "./rooms.js";
import { drawSky } from "./view.js";
import { drawSparks, drawWand } from "./sparkler.js";
import { INSTA, W, H, brand, insta } from "./postcard.js";
import { hash } from "./cats.js";

export const LOOKS = ["Кімната", "Фотобудка", "Селфі"];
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
const POSES = [
  ["wink", "laugh", undefined, "love", "purr", "wide", "laugh", undefined, "cool"], // хто як уміє
  [undefined], ["laugh"], ["wide", "grump", "cool", "hiss", "meow", "cry"], ["love", "purr", "love"],
];
/** Обличчя котика. set: набір поз; один на все фото якраз кліпнув, як завжди буває. */
function faceOf(id, i, set, ready, take = 0) {
  if (!ready) return { look: [Math.sin(hash(id) % 7) * 0.8, 0.1] };
  const moods = POSES[set], mood = moods[(i + (hash(id) % 2) + take * 2) % moods.length];
  return { mood, blink: set < 2 && i === (2 + take) % 5, look: [0, 0.15] };
}
function kitty(g, look, p, { face, up = 0, tilt = 0, rise = 1 }) {
  g.save(); g.translate(p.x, p.y + (1 - rise) * 900); g.translate(0, 480 * p.s); g.rotate(tilt); g.translate(0, -480 * p.s); g.scale(p.s, p.s);
  const e = catSide(look.size, 720); P(`M${-e},1060 V2300 H${e} V1060Z`, look.col, 8); drawCat(look); P(`M${-e + 4},1040 H${e - 4} V1130 H${-e + 4}Z`, look.col, 0.01); // довгий тулуб: низ ніколи не в кадрі
  drawFace(look, face);
  if (up) for (const k of up === 2 ? [-1, 1] : [p.edge || 1]) drawLongArm(look, [k * 92, 322], [k * 168, 118], -20, 0.92);
  g.restore();
}
function crowd(g, d, w, top, bottom, set, t, most, names = 0) {
  const seats = rows(d.people.length, w, top, bottom, most);
  seats.forEach((p, i) => {
    const q = d.people[i], n = hash(q.id), rise = t.rise ? t.rise(i) : 1, sway = t.ready || t.calm ? 0 : Math.sin(t.sec * 2.4 + n) * 0.02;
    const up = p.edge && set !== 1 && t.ready ? (set === 2 || set === 4 ? 1 : n % 2) : 0;
    kitty(g, q.look, p, { face: { ...faceOf(q.id, i, set, t.ready, d.take), ...(!t.ready && !t.calm && (t.sec + n % 5) % 3.7 < 0.14 && { blink: true }) }, tilt: ((n % 9) - 4) * 0.011 * (t.ready ? 1.6 : 1) + sway, rise, up });
  });
  if (d.names && names) seats.forEach((p, i) => { if (!t.rise || t.rise(i) > 0.98) tag(g, d.people[i].name, d.people[i].look, p, names); });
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

/* ---------- Три фото ---------- */
export const SIZES = [[W, H], [760, 1920], [W, H]];
const FRAMES = ["#7a5cff", "#ffc93c", "#ff6b57", "#2fcf9a"], FW = 680, FH = 400;
/** Один кадр фотобудки, 680×400. */
function booth(g, d, i, t) {
  g.fillStyle = FRAMES[i]; g.fillRect(0, 0, FW, FH);
  g.fillStyle = "rgba(255,255,255,.16)"; for (let k = 0; k < 12; k++) { const a = (k * TAU) / 12 + i; g.beginPath(); g.moveTo(FW / 2, FH * 0.7); g.lineTo(FW / 2 + 800 * Math.cos(a), FH * 0.7 + 800 * Math.sin(a)); g.lineTo(FW / 2 + 800 * Math.cos(a + 0.26), FH * 0.7 + 800 * Math.sin(a + 0.26)); g.fill(); }
  const many = d.people.length > 8; crowd(g, d, FW, many ? 62 : 88, FH - (many ? 92 : 150), i + 1, t, 0.74, i ? 0 : many ? 17 : 24); // імена лише на першому кадрі
}
const DRAW = [
  // 1. Кімната, яку прикрасив організатор; у білій рамці, попереду цифри року
  (g, d, t) => {
    g.fillStyle = "#fffdf7"; g.fillRect(0, 0, W, H);
    const w = W - 88, h = 1060;
    frame(g, 44, 44, w, h, () => {
      g.drawImage(d.room ??= roomPicture(d.style, w, h), 0, 0, w, h);
      crowd(g, d, w, 165, h - (d.people.length < 5 ? 540 : 455), 0, t, 1.18, d.people.length > 14 ? 28 : 33);
      digits(g, d.year, w / 2, h - 34, 300, 232);
      g.save(); g.translate(w / 2 - 1.5 * 232 + 8, h - 268); g.rotate(-0.13); g.scale(1.5, 1.5); drawHatOf(g, d.style[3], 0, 0, 0); g.restore();
    });
    caption(g, d, 1208, w - 20, INK); sign(g, W / 2, 1298, 32, "#5b5762");
  },
  // 2. Фотобудка: стрічка з чотирьох кадрів, на кожному інші обличчя
  (g, d) => {
    g.fillStyle = "#fffdf7"; g.fillRect(0, 0, 760, 1920); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(3, 3, 754, 1914);
    FRAMES.forEach((_, i) => frame(g, 40, 40 + i * (FH + 18), FW, FH, () => booth(g, d, i, { ready: true, calm: true, sec: 0 })));
    g.save(); g.translate(380 - W / 2, 0); caption(g, d, 1786, 660, INK, 56); g.restore(); sign(g, 380, 1858, 30, "#5b5762");
  },
  // 3. Селфі на вулиці під салютом: ваш котик найближче до камери
  (g, d, t) => {
    const h = 1190, q = 2.6; if (!d.street) { d.street = sheet(W, h); const s = d.street.getContext("2d"), o = { x: 0, y: -8, w: W / q, h: 330, bottom: 322, cols: 1, wide: false, R: 56 }; s.scale(q, q); on(s, 29, () => drawView(s, 0, o)); s.fillStyle = "#e8edff"; s.fillRect(0, 300, W / q, 200); }
    const mine = d.people.find((p) => p.me) ?? d.people[0], rest = d.people.filter((p) => p !== mine), few = rest.length;
    g.save(); g.beginPath(); g.rect(0, 0, W, h); g.clip();
    g.translate(W / 2, h / 2); g.rotate(-0.045); g.scale(1.07, 1.07); g.translate(-W / 2, -h / 2); // камеру тримають криво, як завжди
    g.drawImage(d.street, 0, 0, W, h);
    g.save(); g.scale(q, q); on(g, 29, () => drawSky(g, { x: 0, y: 30, w: W / q, h: 290, bottom: 322, cols: 1, wide: true, R: 58 }, t.calm ? 2.05 : t.sec, false, -1, 1)); g.restore();
    digits(g, d.year, W / 2, 268, 210, 168, true);
    const s = 1.3, x = W - 330, y = h - 222, size = few > 13 ? 25 : 31, seats = rows(few, W - 200, few > 12 ? 392 : 430, few < 5 ? 600 : 645, few < 3 ? 1.1 : 0.92, 330);
    seats.forEach((p, i) => {
      const r = rest[i], n = hash(r.id), rise = t.rise ? t.rise(i) : 1; p.x += few < 4 ? -30 : 78;
      kitty(g, r.look, p, { face: faceOf(r.id, i, 0, t.ready, d.take), tilt: ((n % 9) - 4) * 0.014, rise });
      if (p.edge || i % 3 === 1) { g.save(); g.translate(p.x, p.y + (1 - rise) * 900); const dir = p.edge || 1, [x, y] = (g.scale(p.s, p.s), drawWand(g, r.look, dir, 0.8, t.calm ? 0 : Math.sin(t.sec * 5 + n) * 0.4)); drawSparks(g, 2, x, y, 105, rise, t.sec, i, t.calm); g.restore(); }
    });
    if (d.names) seats.forEach((p, i) => { if (!t.rise || t.rise(i) > 0.98) tag(g, rest[i].name, rest[i].look, p, size); });
    const rise = t.rise ? t.rise(0) : 1;
    // Найближчий котик: великий, бо тримає телефон; вільною лапкою махає
    kitty(g, mine.look, { x, y, s, edge: -1 }, { face: { mood: t.ready ? ["laugh", "love", "wink"][(d.take ?? 0) % 3] : undefined, look: [0.2, 0.2] }, tilt: 0.09, rise, up: 1 });
    if (d.names && rise > 0.98) tag(g, mine.name, mine.look, { x: x + 20 * s, y, s: s * 0.94, step: 0, gap: 420 }, 38);
    g.restore(); foot(g);
  },
];
/** Зйомка у фотобудці: великий кадр наживо, під ним уже зняті. */
export function drawBooth(g, d, t, shot) {
  on(g, 7, () => {
    g.fillStyle = "#c9203a"; g.fillRect(0, 0, W, H); g.fillStyle = "rgba(0,0,0,.16)"; for (let x = 0; x < W; x += 90) g.fillRect(x, 0, 38, H); // завіса
    const put = (x, y, w, i, state) => { const k = w / FW; g.save(); g.translate(x, y); g.fillStyle = "#fffdf7"; g.fillRect(-14, -14, w + 28, FH * k + 28); g.scale(k, k); frame(g, 0, 0, FW, FH, () => { if (state) booth(g, d, i, state); else { g.fillStyle = "#2b2a2b"; g.fillRect(0, 0, FW, FH); } }); g.restore(); };
    put(60, 150, 960, Math.min(3, shot), t);
    for (let i = 0; i < 4; i++) put(60 + i * 247, 900, 219, i, i < shot ? { ready: true, calm: true, sec: 0 } : null);
  });
}
/** Кілька фото на одній картинці: лежать на столі, як справжні. list: номери фото. */
export function drawAlbum(g, list, shots) {
  g.fillStyle = "#ffc93c"; g.fillRect(0, 0, W, H); g.fillStyle = "#ffd669"; for (let k = 0; k < 12; k++) { const a = (k * TAU) / 12; g.beginPath(); g.moveTo(W / 2, 620); g.lineTo(W / 2 + 1500 * Math.cos(a), 620 + 1500 * Math.sin(a)); g.lineTo(W / 2 + 1500 * Math.cos(a + 0.26), 620 + 1500 * Math.sin(a + 0.26)); g.fill(); }
  const key = list.join(""), place = { "012": [[0, 320, 392, 580, -0.045], [2, 330, 842, 510, 0.05], [1, 838, 600, 420, 0.035]], "02": [[0, 305, 372, 540, -0.05], [2, 755, 800, 560, 0.045]], "01": [[0, 350, 600, 610, -0.035], [1, 855, 600, 410, 0.035]], "12": [[2, 350, 600, 610, -0.035], [1, 855, 600, 410, 0.035]] }[key];
  for (const [n, x, y, w, a] of place) { const c = shots[n], h = (w * c.height) / c.width; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "#0f0e0f40"; g.fillRect(-w / 2 + 12, -h / 2 + 14, w, h); g.drawImage(c, -w / 2, -h / 2, w, h); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(-w / 2, -h / 2, w, h); g.restore(); }
  on(g, 7, () => foot(g));
}
const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
/** Кімната без столу: стіна, вікно, гірлянда, ялинка й підлога. */
function roomPicture(style, w, h) {
  const c = sheet(w, h), g = c.getContext("2d"), q = 2.48, U = 400, [id, , tree, , wire] = style, cord = hangOf(id, 66), o = paneOf(id, U, cord);
  g.scale(q, q); g.translate(0, -44); g.fillStyle = "#7a5cff"; g.fillRect(0, 0, U, 844);
  on(g, 29, () => { drawBack(g, id, U, o); drawLive(g, id, o, 3.1); drawSky(g, o, 2.4, true, -1, 1); drawFrameOf(g, id, U, o); drawGarlandOf(g, wire, garland(U, cord)); }); drawTreeOf(g, tree, U);
  return c;
}
/** Готове фото. d: { people: [{ id, name, look, me }], title, year, style, names }. */
export function drawPhoto(g, kind, d, t = { ready: true, calm: true, sec: 0 }) { on(g, 7, () => DRAW[kind](g, d, t)); }
export async function photo(kind, d) {
  try { await Promise.all(["900 40px Rubik", "700 40px Rubik"].map((f) => Promise.all([document.fonts.load(f, "Кит"), document.fonts.load(f, "abc")]))); } catch { /* звичайний шрифт */ }
  const c = sheet(...SIZES[kind]); drawPhoto(c.getContext("2d"), kind, d); return c;
}
/** Картинка для надсилання: одне фото, як є, або кілька разом. */
export function album(list, shots) { if (list.length === 1) return shots[list[0]]; const c = sheet(W, H); drawAlbum(c.getContext("2d"), list, shots); return c; }
export { W, H };
