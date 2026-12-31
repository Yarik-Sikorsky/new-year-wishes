// Спільне фото: селфі, яке робить котик гравця, і вертикальний фотосет із трьох кадрів. Лише малює; сцена зі зйомкою в shoot.js.
import { cut } from "./fit.js";
import { INK, P, catSide, drawCat, drawFace, garland, nameLift, on } from "./paint.js";
import { drawBack, drawFrameOf, drawGarlandOf, drawHatOf, drawLive, drawTreeOf, hangOf, paneOf } from "./rooms.js";
import { drawSky } from "./view.js";
import { drawSparks, drawWand } from "./sparkler.js";
import { INSTA, W, brand, insta } from "./postcard.js";
import { hash } from "./cats.js";

export const LOOKS = ["Селфі", "Фотосет"];
const font = (n, w = 900) => `${w} ${n}px Rubik, Arial, sans-serif`, TAU = Math.PI * 2;

/** Де хто стоїть: ряди ззаду наперед, у задніх не менше котиків, ніж у передніх. Рядів стільки, щоб котики вийшли найбільшими. top і bottom: між ними маківки першого й останнього ряду. */
export function rows(n, w, top, bottom, most = 1.18, apart = 300, tight = 226) {
  let best = null;
  for (let count = 1; count <= Math.min(8, n); count++) { const s = Math.min(most, w / (Math.ceil(n / count) * tight + 50), (bottom - top) / (100 + 245 * (count - 1))); if (!best || s > best.s * 1.04) best = { count, s }; }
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
  const text = cut(g, name, Math.max(70, p.gap * 0.98 - size * 0.8));
  const w = g.measureText(text).width + size * 0.8, h = size * 1.32, y = Math.max(h / 2 + 8, p.y - lift - h / 2);
  const m = g.getTransform(), at = m.a * p.x + m.c * y + m.e, half = (m.a * w) / 2 + 4, end = g.canvas.width; // котик біля краю: ім'я трохи зсуваємо, щоб не обрізалося
  const x = at > 0 && at < end && end > half * 2 ? p.x + (Math.max(half, Math.min(end - half, at)) - at) / m.a : p.x;
  g.beginPath(); const x0 = x - w / 2, r = h / 2; g.moveTo(x0 + r, y - r); g.arcTo(x0 + w, y - r, x0 + w, y + r, r); g.arcTo(x0 + w, y + r, x0, y + r, r); g.arcTo(x0, y + r, x0, y - r, r); g.arcTo(x0, y - r, x0 + w, y - r, r); g.closePath();
  g.fillStyle = "#ffffff"; g.fill(); g.fillStyle = INK; g.fillText(text, x, y + size * 0.05);
}
const SMILES = ["laugh", "wink", "love", "laugh", "purr", undefined, "wide"], GRIMACES = ["wide", "cool", "laugh", "hiss", "wink", "meow", "grump", "love"]; // хто як уміє
/** Обличчя котика. set: 0 селфі, 1–3 кадри фотосету; поки не знімають, усі просто дивляться. */
const faceOf = (id, i, set, take = 0) => (set == null ? { look: [Math.sin(hash(id) % 7) * 0.8, 0.1] } : { mood: set ? GRIMACES[(i * 3 + set * 3 + take) % GRIMACES.length] : SMILES[(i + (hash(id) % 2) + take * 2) % SMILES.length], look: [0, 0.15] });
/** Поза в кадрі фотосету: хто нахилився, хто підстрибнув, хто присів. Повертає місце з поправкою. */
function pose(p, n, set, k = 1) {
  if (!set || k <= 0) return { p, tilt: 0 };
  const [tilt, hop] = [[-0.15, 0], [0, -62], [0.15, 0], [-0.06, 46], [0.09, -34]][(n + set * 2) % 5];
  return { p: { ...p, y: p.y + hop * p.s * k }, tilt: tilt * k };
}
/** Котик на своєму місці. back: іде від нас, обличчя не видно. */
function kitty(g, look, p, { face, tilt = 0, rise = 1, back = false }) {
  g.save(); g.translate(p.x, p.y + (1 - rise) * 900); g.translate(0, 480 * p.s); g.rotate(tilt); g.translate(0, -480 * p.s); g.scale(p.s, p.s);
  // На фото котики пухкі: донизу ширшають, а не звужуються (вибір власника 29.12). Голова й шапка ті самі, тулуб свій
  const hip = Math.min(222, 176 + (catSide(look.size, 720) - 126) * 0.3), body = `M108,74 C118,170 ${hip},270 ${hip},400 C${hip * 1.03},560 ${hip * 1.12},760 ${hip * 1.16},1000 V2300 H${-hip * 1.16} V1000 C${-hip * 1.12},760 ${-hip * 1.03},560 ${-hip},400 C${-hip},270 -118,170 -108,74`, wide = (y) => 108 + (hip - 108) * Math.min(1, (y - 76) / 260);
  P(body + "Z", look.col, 0.01);
  if (look.coat === 1 && !back) P(`M0,60 C-60,110 ${-hip * 0.6},240 ${-hip * 0.62},400 V2300 H${hip * 0.62} V400 C${hip * 0.6},240 60,110 0,60Z`, look.bib, 0.01);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1);
    if (look.coat === 2) for (const y of [190, 265, 340]) P(`M${wide(y)},${y} Q${wide(y) - 56},${y + 2} ${wide(y) - 72},${y + 14} Q${wide(y) - 50},${y + 32} ${wide(y + 32)},${y + 32}Z`, look.dark, 0.01);
    if (look.coat === 3 && k > 0) { g.fillStyle = look.dark; for (const [x, y, a, b] of [[-60, 215, 34, 28], [70, 285, 42, 34], [-20, 350, 26, 22]]) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); } }
    if (look.size === 10) P("M106,82 L146,104 L116,112 L142,138 L110,136", look.col, 7);
    g.restore(); }
  P(body, null, 8);
  g.save(); g.beginPath(); g.rect(-400, -400, 800, 477); g.clip(); drawCat(back ? { ...look, back: true, coat: look.coat === 1 ? 0 : look.coat } : look); g.restore();
  if (!back) drawFace(look, face);
  g.restore();
}
/** Бенгальський вогник у лапці. Повертає, де горить, щоб іскри лягли поверх сусідів. */
function wand(g, look, p, dir, t, n, rise = 1) {
  g.save(); g.translate(p.x, p.y + (1 - rise) * 900); g.scale(p.s, p.s);
  const [x, y] = drawWand(g, look, dir, 0.86, t.calm ? Math.sin(n) * 0.25 : Math.sin(t.sec * 5 + n) * 0.4, [[88, 322], [128, 148]]); g.restore(); // лапку піднято вище, щоб іскри не закривали обличчя
  return { x: p.x + x * p.s, y: p.y + (1 - rise) * 900 + y * p.s, s: p.s, rise };
}
const sparks = (g, list, t, r) => list.forEach((q, i) => drawSparks(g, 2, q.x, q.y, Math.max(26, r * q.s), q.rise, t.sec, i, t.calm));
const side = (p) => p.edge || (p.i % 2 ? 1 : -1);
function crowd(g, d, w, top, bottom, set, t, most, names) {
  const seats = rows(d.people.length, w - 70, top, bottom, most, 300, 200), lit = [], tags = [];
  seats.forEach((q0, i) => {
    const q = d.people[i], n = hash(q.id), { p, tilt } = pose({ ...q0, x: q0.x + 35 }, n, set);
    kitty(g, q.look, p, { face: faceOf(q.id, i, set, d.take), tilt: ((n % 9) - 4) * 0.018 + tilt }); lit.push(wand(g, q.look, p, side(p), t, n)); tags.push([q, p]);
  });
  sparks(g, lit, t, 88);
  if (d.names && names) tags.forEach(([q, p]) => tag(g, q.name, q.look, p, names));
}
/** Підпис: назва столу. */
function caption(g, d, y, w, col, n = 66) {
  g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = col;
  do g.font = font(n), n -= 2; while (g.measureText(d.title).width > w && n > 30); g.letterSpacing = "-2px"; g.fillText(d.title, W / 2, y); g.letterSpacing = "0px";
}
/** Назва столу великими святковими літерами: з підсвіткою в небі (селфі) або з тінню внизу (фотосет). */
function banner(g, text, x, y, maxW, maxSize, glow) {
  g.save(); g.textAlign = "center"; g.textBaseline = "alphabetic"; g.letterSpacing = "-1px"; g.lineJoin = "round";
  let size = maxSize;
  do { g.font = font(size); size -= 4; } while (g.measureText(text).width > maxW && size > 48);
  size += 4; const w = g.measureText(text).width;
  if (glow) { g.strokeStyle = "rgba(255,170,60,.35)"; g.lineWidth = size * 0.16; g.strokeText(text, x, y); }
  g.strokeStyle = INK; g.lineWidth = size * 0.09;
  if (!glow) { g.strokeText(text, x + size * 0.045, y + size * 0.03); g.fillStyle = "#e09a00"; g.fillText(text, x + size * 0.045, y + size * 0.03); }
  g.strokeText(text, x, y); g.fillStyle = "#ffd84a"; g.fillText(text, x, y);
  g.restore(); return { size, w };
}
const foot = (g, d) => { g.fillStyle = INK; g.fillRect(0, 1164, W, 186); if (d?.year) { g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = font(52, 900); g.fillStyle = "#ffffff"; g.fillText(String(d.year), W / 2, 1226); } brand(g, 400, 1296, "#ffc93c", "#cccccc"); };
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
const keep = (d, key, make) => ((d.kept ??= {})[key] ??= make()); // важкі картинки малюємо раз
/** Тло: кімната, яку прикрасив організатор (вибір власника 29.12). */
const ground = (g, d, w, h) => g.drawImage(keep(d, `room${w}x${h}`, () => roomPicture(d.style, w, h, w > h * 1.2 ? Math.max(760, w / 2.2) : 400)), 0, 0, w, h);
/** Лапа, що тримає телефон: від плеча тонка, біля самої камери величезна й виходить за край кадру. */
function reach(g, look, from, to, thin, wide) {
  const a = Math.atan2(to[1] - from[1], to[0] - from[0]), nx = -Math.sin(a), ny = Math.cos(a), mid = [(from[0] + to[0]) / 2 + nx * 40, (from[1] + to[1]) / 2 + ny * 40], w2 = mix(thin, wide, 0.42);
  g.beginPath(); g.moveTo(from[0] - nx * thin, from[1] - ny * thin); g.quadraticCurveTo(mid[0] - nx * w2, mid[1] - ny * w2, to[0] - nx * wide, to[1] - ny * wide); g.lineTo(to[0] + nx * wide, to[1] + ny * wide); g.quadraticCurveTo(mid[0] + nx * w2, mid[1] + ny * w2, from[0] + nx * thin, from[1] + ny * thin);
  g.fillStyle = look.col; g.fill(); g.strokeStyle = INK; g.lineWidth = 15; g.lineJoin = g.lineCap = "round"; g.stroke();
}
/** walk: 0 котик глядача робить селфі, 1 він уже стоїть серед усіх. t.set: яке обличчя (faceOf), t.rise: як котики збігаються.
    size: ширина й висота сцени. low: скільки місця внизу закривають кнопки, high: скільки вгорі назва. */
export function drawScene(g, d, t, [w, h] = [W, HIGH], { low = 0, high = 0 } = {}) {
  const walk = t.walk ?? 0, all = d.people, me = Math.max(0, all.findIndex((p) => p.me)), rest = all.filter((_, i) => i !== me), few = rest.length;
  const tall = h > w * 1.25, short = tall && h < 1720, broad = Math.min(w, 1700), left = (w - broad) / 2;
  const near = { x: tall ? w * 0.46 : w / 2 + 330, y: tall ? h - (short ? 590 : 680) : h - 450, s: tall ? (short ? 1.9 : 2.15) : 1.95, step: 0, gap: 420 };
  // на телефоні двоє друзів стоять обабіч, решта рядами над головою того, хто знімає; на широкому екрані всі ліворуч
  const huge = few > 25, pair = tall && few > 2 ? 2 : 0, back = few - pair, sky = 430 + high, base = tall ? near.y - (!pair ? 340 : huge ? 70 : back > 6 ? 400 : short ? 440 : 545) : 620, up = huge ? sky - 135 : Math.min(sky, base - 170);
  const a = rows(Math.max(1, back), tall ? (huge ? broad - 60 : broad - 150) : near.x - 450, huge ? up : Math.max(back > 12 ? up - 38 : up, base - 760), base - (!tall && few < 5 ? 45 : 0), few < 3 ? 1.1 : tall ? 0.95 : 0.92, huge ? 220 : 300, huge ? 168 : 226), most = few > 12 ? sky - 30 : sky + 20, last = Math.max(most + (few > 6 ? 330 : 190), h - 450 - low * (tall ? 0.8 : 0.3)); // на низькому екрані ряди не злипаються
  const b = rows(all.length, broad - 190, Math.max(most, last - 780), few < 5 ? last - 50 : last, tall ? 1.15 : 1, 330);
  a.forEach((p) => {
    p.x += left + (tall ? (huge ? 30 : 75) : 115 - left); if (!tall) return;
    const off = (p.x - w / 2) / (w / 2); p.y += off * off * 45; p.lean = off * 0.16;
  });
  if (pair) { const s = Math.max(0.8, Math.min(0.96, a[0].s * 1.12)); for (const k of [-1, 1]) a.push({ i: 0, x: w / 2 + k * (w / 2 - 185), y: near.y - (short ? 225 : 250), s, gap: 300, step: back > 6 ? 200 * s : 0, edge: k, lean: k * 0.1 }); }
  b.forEach((p) => { p.x += left + 95; });
  const place = (q, i, k) => ({ ...(k < 1 ? q : i), x: mix(q.x, i.x, k), y: mix(q.y, i.y, k), s: mix(q.s, i.s, k) });
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  g.translate(w / 2, h / 2); g.rotate(0.05 * (1 - walk)); g.scale(1.1, 1.1); g.translate(-w / 2, -h / 2); // камеру тримають криво, як завжди
  ground(g, d, w, h);
  banner(g, d.title || String(d.year), w / 2, 250 + high, w - 230, 134, true);
  const lit = [], tags = [], small = few > 12 ? 25 : 31; let arm = null;
  on(g, null, () => {
  all.forEach((q, i) => {
    if (i === me && walk < 1) return;
    const j = i < me ? i : i - 1, n = hash(q.id), move = pose(i === me ? b[i] : place(a[j], b[i], walk), n, t.set, walk), p = move.p, rise = t.rise ? t.rise(j) : 1;
    const blink = !t.calm && t.set == null && (t.sec + (n % 5)) % 3.7 < 0.14;
    kitty(g, q.look, p, { face: { ...faceOf(q.id, i, t.set, d.take), ...(blink && { blink }) }, tilt: ((n % 9) - 4) * 0.014 + (p.lean ?? 0) * (1 - walk) + move.tilt + (t.calm ? 0 : Math.sin(t.sec * 2.4 + n) * 0.018), rise });
    lit.push(wand(g, q.look, p, side(p), t, n, rise)); if (rise > 0.98) tags.push([q, p]);
  });
  sparks(g, lit, t, 95);
  if (d.names && few <= 25) tags.forEach(([q, p]) => tag(g, q.name, q.look, p, small));
  if (walk < 1) { // котик гравця: великий, бо тримає телефон; потім розвертається, підстрибом іде до своїх і стає обличчям
    const q = all[me], rise = t.rise ? t.rise(0) : 1, p = place(near, b[me], walk), going = walk > 0.02;
    if (going) p.y -= Math.abs(Math.sin(walk * Math.PI * 4)) * 34 * (1.2 - walk);
    kitty(g, q.look, p, { face: { mood: t.set == null ? undefined : ["laugh", "love", "wink"][(d.take ?? 0) % 3], look: [0.15, -0.1] }, tilt: going ? Math.sin(walk * Math.PI * 8) * 0.03 : -0.06, rise, back: going && walk < 0.86 });
    sparks(g, [wand(g, q.look, p, -1, t, 3, rise)], t, 70);
    arm = [q.look, p, rise];
    if (d.names && rise > 0.98) tag(g, q.name, q.look, { ...p, x: p.x + (going ? 0 : 26), s: p.s * 0.94, step: 0, gap: 420 }, Math.round(mix(44, small, walk)));
  }
  });
  if (arm && walk < 0.25) on(g, null, () => { // лапа тримає телефон і вертається, щойно котик рушає
    const [look, p, rise] = arm, k = Math.min(1, walk / 0.22), hand = [mix(w + 120, p.x + 260, k), mix(h * 0.6, p.y + 420, k) + (1 - rise) * 900], shoulder = [p.x + 95 * p.s, p.y + 262 * p.s + (1 - rise) * 900];
    reach(g, look, shoulder, hand, 24 * p.s, mix(125, 40, k));
    const q = Math.atan2(hand[1] - shoulder[1], hand[0] - shoulder[0]); g.strokeStyle = look.col; g.lineCap = "butt"; g.lineWidth = 48 * p.s - 13; g.beginPath(); g.moveTo(shoulder[0] - 14, shoulder[1] - 14 * Math.tan(q)); g.lineTo(shoulder[0] + 85 * p.s * Math.cos(q), shoulder[1] + 85 * p.s * Math.sin(q) + 5); g.stroke(); // плече зливається з тулубом
  });
  g.restore();
}
/** Колір стін кімнати: щоб тло екрана з ними не зливалося. */
export function wallColor(d) { const c = sheet(1, 1), g = c.getContext("2d"); g.drawImage(keep(d, `room${W}x${HIGH}`, () => roomPicture(d.style, W, HIGH, 400)), 0, 260, 130, 420, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); }
const FW = 1000, FH = 500;
/** Один кадр фотосету, 1000×500. i: місце на стрічці, d.poses: у якій позі їх упіймали. */
function shot(g, d, i) {
  const t = { calm: true, sec: i * 1.3 }, set = d.poses?.[i] ?? i + 1, lean = [-0.03, 0.028, -0.01][i], zoom = [1.05, 1.12, 1.06][i];
  g.save(); g.translate(FW / 2, FH / 2); g.rotate(lean); g.scale(zoom, zoom); g.translate(-FW / 2, -FH / 2);
  g.drawImage(keep(d, "wall", () => roomPicture(d.style, FW, FH, 560)), 0, 0, FW, FH);
  const many = d.people.length > 8, huge = d.people.length > 25; crowd(g, d, FW, huge ? 54 : many ? 98 : 132, FH - (huge ? 56 : many ? 112 : 212), set, t, 0.93, i || huge ? 0 : many ? 22 : 29); // імена лише на першому кадрі (до 25 котиків)
  g.restore();
}
export function frameOf(d, i) { const c = sheet(FW, FH); on(c.getContext("2d"), 7, (g) => shot(g, d, i)); return c; }
const DRAW = [
  (g, d) => { const high = 1760; drawScene(g, d, { calm: true, sec: 0, set: 0 }, [W, high], { high: 60 }); g.save(); g.translate(0, high - HIGH); foot(g, d); g.restore(); },
  // Фотосет: три кадри один під одним, внизу назва столу, рік і гра
  (g, d) => {
    g.fillStyle = "#fffdf7"; g.fillRect(0, 0, W, 1920);
    for (let i = 0; i < 3; i++) frame(g, 40, 40 + i * (FH + 20), FW, FH, () => shot(g, d, i));
    const b = banner(g, d.title || String(d.year), W / 2, 1756, W - 140, 132, false);
    g.save(); g.translate(W / 2 - b.w / 2 + 12, 1756 - b.size * 0.78); g.rotate(-0.13); g.scale(0.85, 0.85); drawHatOf(g, d.style[3], 0, 0, 0); g.restore();
    g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = font(50, 900); g.fillStyle = INK; g.fillText(String(d.year), W / 2, 1832); sign(g, W / 2, 1888, 30, "#5b5762");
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
  const c = sheet(W, 1920); drawPhoto(c.getContext("2d"), kind, d); return c;
}
export { W };
