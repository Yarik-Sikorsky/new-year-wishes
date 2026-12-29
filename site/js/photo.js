// Спільне фото: усі котики столу на одній картинці 1080×1350. Лише малює; сцена зі зйомкою в shoot.js.
import { INK, P, catSide, drawCat, drawFace, drawLongArm, garland, on } from "./paint.js";
import { drawBack, drawFrameOf, drawGarlandOf, drawHatOf, drawLive, drawTreeOf, drawView, hangOf, paneOf } from "./rooms.js";
import { drawSky } from "./view.js";
import { drawSparks, drawWand } from "./sparkler.js";
import { INSTA, W, H, brand, insta } from "./postcard.js";
import { hash } from "./cats.js";

export const LOOKS = ["Кімната", "Фотобудка", "Салют"];
const font = (n, w = 900) => `${w} ${n}px Rubik, Arial, sans-serif`, TAU = Math.PI * 2;

/** Де хто стоїть: ряди ззаду наперед, у задніх не менше котиків, ніж у передніх. top і bottom: між ними маківки першого й останнього ряду. */
export function rows(n, w, top, bottom, most = 1.18, apart = 300) {
  const count = n <= 3 ? 1 : n <= 8 ? 2 : n <= 14 ? 3 : 4, list = Array.from({ length: count }, (_, i) => Math.floor(n / count) + (i < n % count ? 1 : 0));
  const wide = Math.max(...list), s = Math.min(most, w / (wide * 226 + 50), (bottom - top) / (100 + 245 * (count - 1))), step = Math.min(300, (bottom - top - 100 * s) / Math.max(1, count - 1) / s) * s, out = [];
  list.forEach((k, r) => {
    const gap = Math.min(apart * s, (w - 250 * s) / Math.max(1, k - 1)), shift = k === list[r - 1] ? Math.min(gap * 0.3, w / 2 - ((k - 1) / 2) * gap - 95 * s) * (r % 2 ? 1 : -1) : 0;
    const line = Array.from({ length: k }, (_, i) => ({ x: w / 2 + (i - (k - 1) / 2) * gap + shift, y: bottom - (count - 1 - r) * step + Math.abs(i - (k - 1) / 2) * 9 * s, s, row: r, edge: k < 2 ? 0 : i === 0 ? -1 : i === k - 1 ? 1 : 0 }));
    out.push(...line.sort((a, b) => Math.abs(b.x - w / 2) - Math.abs(a.x - w / 2))); // середні поверх крайніх
  });
  return out;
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
function crowd(g, d, w, top, bottom, set, t, most) {
  const seats = rows(d.people.length, w, top, bottom, most);
  seats.forEach((p, i) => {
    const q = d.people[i], n = hash(q.id), rise = t.rise ? t.rise(i) : 1, sway = t.ready || t.calm ? 0 : Math.sin(t.sec * 2.4 + n) * 0.02;
    const up = p.edge && set !== 1 && t.ready ? (set === 2 || set === 4 ? 1 : n % 2) : 0;
    kitty(g, q.look, p, { face: { ...faceOf(q.id, i, set, t.ready, d.take), ...(!t.ready && !t.calm && (t.sec + n % 5) % 3.7 < 0.14 && { blink: true }) }, tilt: ((n % 9) - 4) * 0.011 * (t.ready ? 1.6 : 1) + sway, rise, up });
  });
}
/** Підпис: назва столу й, якщо дозволили, імена. */
function caption(g, d, y, w, col, soft) {
  g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = col;
  let n = 66; do g.font = font(n), n -= 2; while (g.measureText(d.title).width > w && n > 30); g.letterSpacing = "-2px"; g.fillText(d.title, W / 2, y); g.letterSpacing = "0px";
  if (!d.names) return;
  const all = d.people.map((p) => p.name); let size = 34, lines;
  for (; ; size -= 2) {
    g.font = font(size, 700); lines = [""];
    all.forEach((x, i) => { const word = x + (i < all.length - 2 ? "," : i === all.length - 2 ? " і" : ""), next = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word; if (g.measureText(next).width > w && lines[lines.length - 1]) lines.push(word); else lines[lines.length - 1] = next; });
    if (lines.length <= 2 || size <= 20) break;
  }
  g.fillStyle = soft; lines.slice(0, 3).forEach((l, i) => g.fillText(l, W / 2, y + 48 + i * size * 1.16, w));
}
const foot = (g) => { g.fillStyle = INK; g.fillRect(0, 1190, W, 160); brand(g, 400, 1272, "#ffc93c", "#ffffff"); };
const frame = (g, x, y, w, h, draw) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(); g.restore(); g.strokeStyle = INK; g.lineWidth = 8; g.lineJoin = "round"; g.strokeRect(x, y, w, h); };

/* ---------- Три фото ---------- */
const DRAW = [
  // 1. Кімната, яку прикрасив організатор; у білій рамці
  (g, d, t) => {
    g.fillStyle = "#fffdf7"; g.fillRect(0, 0, W, H);
    const w = W - 88, h = 1000;
    frame(g, 44, 44, w, h, () => {
      g.drawImage(d.room ??= roomPicture(d.style, w, h), 0, 0, w, h);
      crowd(g, d, w, 90, h - 400, 0, t);
      g.save(); g.translate(w / 2, h - 118); g.scale(2.35, 2.35); drawHatOf(g, d.style[3], 0, 0, 0); g.restore();
    });
    caption(g, d, d.names ? 1126 : 1172, w - 20, INK, "#5b5762");
    g.save(); g.textAlign = "center"; g.font = font(32, 700); g.fillStyle = "#5b5762"; const text = `Котошапка · ${INSTA}`, half = g.measureText(text).width / 2; insta(g, W / 2 - half - 6, 1297, "#5b5762"); g.fillText(text, W / 2 + 24, 1308); g.restore();
  },
  // 2. Фотобудка: чотири кадри, на кожному інші обличчя
  (g, d, t) => {
    g.fillStyle = "#fffdf7"; g.fillRect(0, 0, W, H);
    const w = 482, h = 470, shot = t.shot ?? 4;
    ["#7a5cff", "#ffc93c", "#ff6b57", "#2fcf9a"].forEach((col, i) => frame(g, 44 + (i % 2) * (w + 28), 44 + (i >> 1) * (h + 28), w, h, () => {
      g.fillStyle = i > shot ? "#2b2a2b" : col; g.fillRect(0, 0, w, h);
      if (i > shot) return;
      g.fillStyle = "rgba(255,255,255,.16)"; for (let k = 0; k < 12; k++) { const a = (k * TAU) / 12 + i; g.beginPath(); g.moveTo(w / 2, h * 0.7); g.lineTo(w / 2 + 800 * Math.cos(a), h * 0.7 + 800 * Math.sin(a)); g.lineTo(w / 2 + 800 * Math.cos(a + 0.26), h * 0.7 + 800 * Math.sin(a + 0.26)); g.fill(); }
      crowd(g, d, w, 50, h - 205, i + 1, i < shot ? { ready: true, calm: true, sec: 0 } : t, 0.68);
    }));
    caption(g, d, d.names ? 1080 : 1108, W - 120, INK, "#5b5762"); foot(g);
  },
  // 3. Селфі на вулиці під салютом: знімає ваш котик
  (g, d, t) => {
    const h = 1190, q = 2.6; if (!d.street) { d.street = sheet(W, h); const s = d.street.getContext("2d"), o = { x: 0, y: -8, w: W / q, h: 330, bottom: 322, cols: 1, wide: false, R: 56 }; s.scale(q, q); on(s, 29, () => drawView(s, 0, o)); s.fillStyle = "#e8edff"; s.fillRect(0, 300, W / q, 200); }
    g.drawImage(d.street, 0, 0, W, h);
    g.save(); g.scale(q, q); on(g, 29, () => drawSky(g, { x: 0, y: 30, w: W / q, h: 290, bottom: 322, cols: 1, wide: true, R: 58 }, t.calm ? 2.05 : t.sec, false, -1, 1)); g.restore();
    const mine = d.people.find((p) => p.me) ?? d.people[0], rest = d.people.filter((p) => p !== mine), few = rest.length;
    g.save(); g.beginPath(); g.rect(0, 0, W, h); g.clip();
    // Рік бенгальськими вогниками
    const spots = [...String(d.year)].map((c, i) => [c, W / 2 + (i - 1.5) * 176]); g.textAlign = "center"; g.font = font(230); g.lineJoin = "round";
    for (const [c, x] of spots) { g.strokeStyle = "rgba(255,170,60,.35)"; g.lineWidth = 40; g.strokeText(c, x, 285); g.strokeStyle = INK; g.lineWidth = 22; g.strokeText(c, x, 285); g.fillStyle = "#ffd84a"; g.fillText(c, x, 285); }
    const s = few > 14 ? 1 : few > 8 ? 1.1 : 1.28, x = 60 + 170 * s, y = h - 330 * s, seats = rows(Math.max(1, few), W, 400, y - 125 * s, 0.98, 400).slice(0, few);
    seats.forEach((p, i) => {
      const r = rest[i], n = hash(r.id), rise = t.rise ? t.rise(i) : 1;
      kitty(g, r.look, p, { face: faceOf(r.id, i, 0, t.ready, d.take), tilt: ((n % 9) - 4) * 0.014, rise });
      if (p.edge || i % 3 === 1) { g.save(); g.translate(p.x, p.y + (1 - rise) * 900); const dir = p.edge || 1, [x, y] = (g.scale(p.s, p.s), drawWand(g, r.look, dir, 0.8, t.calm ? 0 : Math.sin(t.sec * 5 + n) * 0.4)); drawSparks(g, 2, x, y, 105, rise, t.sec, i, t.calm); g.restore(); }
    });
    const rise = t.rise ? t.rise(0) : 1;
    kitty(g, mine.look, { x, y, s, edge: 0 }, { face: { mood: t.ready ? ["laugh", "love", "wink"][(d.take ?? 0) % 3] : undefined, look: [0.5, 0] }, tilt: -0.07, rise });
    if (rise > 0.98) drawLongArm(mine.look, [x + 100 * s, y + 300 * s], [1230, h - 150], 40, 2 * s); // лапа тримає телефон, тож виходить за край кадру
    g.restore();
    foot(g);
  },
];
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
  const c = sheet(W, H); drawPhoto(c.getContext("2d"), kind, d); return c;
}
export { W, H };
