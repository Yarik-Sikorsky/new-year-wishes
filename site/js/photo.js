// Спільне фото: селфі, яке робить котик гравця, і вертикальний фотосет із трьох кадрів. Лише малює; сцена зі зйомкою в shoot.js.
import { INK, P, catSide, drawCat, drawFace, garland, nameLift, on } from "./paint.js";
import { drawBack, drawFrameOf, drawGarlandOf, drawHatOf, drawLive, drawTreeOf, drawView, hangOf, paneOf } from "./rooms.js";
import { drawSky } from "./view.js";
import { drawSparks, drawWand } from "./sparkler.js";
import { INSTA, W, H, brand, insta } from "./postcard.js";
import { hash } from "./cats.js";

export const LOOKS = ["Селфі", "Фотосет"];
const font = (n, w = 900) => `${w} ${n}px Rubik, Arial, sans-serif`, TAU = Math.PI * 2;

/** Де хто стоїть: ряди ззаду наперед, у задніх не менше котиків, ніж у передніх. Рядів стільки, щоб котики вийшли найбільшими. top і bottom: між ними маківки першого й останнього ряду. */
export function rows(n, w, top, bottom, most = 1.18, apart = 300, tight = 226) {
  let best = null;
  for (let count = 1; count <= Math.min(4, n); count++) { const s = Math.min(most, w / (Math.ceil(n / count) * tight + 50), (bottom - top) / (100 + 245 * (count - 1))); if (!best || s > best.s * 1.04) best = { count, s }; }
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
/** Поза в кадрі фотосету: хто нахилився, хто підстрибнув, хто присів. Повертає місце з поправкою. */
function pose(p, n, set, k = 1) {
  if (!set || k <= 0) return { p, tilt: 0 };
  const [tilt, hop] = [[-0.15, 0], [0, -62], [0.15, 0], [-0.06, 46], [0.09, -34]][(n + set * 2) % 5];
  return { p: { ...p, y: p.y + hop * p.s * k }, tilt: tilt * k };
}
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
const keep = (d, key, make) => ((d.kept ??= {})[key] ??= make()); // важкі картинки малюємо раз
/** Тло: вулиця під салютом або кімната, яку прикрасив організатор. */
function ground(g, d, t, w, h) {
  if (d.place === "room") return g.drawImage(keep(d, `room${w}x${h}`, () => roomPicture(d.style, w, h, w > h * 1.2 ? Math.max(760, w / 2.2) : 400)), 0, 0, w, h);
  const q = 2.6, line = Math.round(h * 0.7); // де кінчається місто й починається сніг
  g.drawImage(keep(d, `street${w}x${h}`, () => { const c = sheet(w, h), s = c.getContext("2d"), end = line / q; s.scale(q, q); on(s, 29, () => drawView(s, 0, { x: 0, y: -8, w: w / q, h: end + 8, bottom: end, cols: 1, wide: false, R: 56 })); s.fillStyle = "#e8edff"; s.fillRect(0, end - 20, w / q, h); return c; }), 0, 0, w, h);
  g.save(); g.scale(q, q); on(g, 29, () => drawSky(g, { x: 0, y: 30, w: w / q, h: line / q - 30, bottom: line / q, cols: 1, wide: true, R: 58 }, t.calm ? 2.05 : t.sec, false, -1, 1)); g.restore();
}
/** Сніг під ногами: тло для селфі, знятого згори. */
const snow = (d, w, h) => keep(d, `snow${w}x${h}`, () => {
  const c = sheet(w, h), g = c.getContext("2d"), q = g.createRadialGradient(w / 2, h * 0.75, 60, w / 2, h * 0.6, h * 0.8); q.addColorStop(0, "#8f9ae0"); q.addColorStop(0.45, "#5a5fc4"); q.addColorStop(1, "#2a2b80"); g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.fillStyle = "#ffffff"; for (let i = 0; i < 150; i++) { g.globalAlpha = 0.25 + ((i * 37) % 60) / 100; g.beginPath(); g.arc((i * 397) % w, (i * 733) % h, 2 + (i % 5) * 1.4, 0, TAU); g.fill(); }
  g.globalAlpha = 0.28; g.fillStyle = "#23246e"; for (let i = 0; i < 16; i++) { const x = ((i * 311) % w), y = 120 + ((i * 457) % (h * 0.7)); for (const [a, b, z] of [[0, 0, 15], [-15, -17, 6], [0, -22, 6], [15, -17, 6]]) { g.beginPath(); g.arc(x + a, y + b, z, 0, TAU); g.fill(); } } // котячі сліди
  return c;
});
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
  const tall = h > w * 1.25, broad = Math.min(w, 1700), left = (w - broad) / 2, end = h - low * (1 - walk) * 0.25, big = tall ? 1.6 : 1.3;
  const angle = d.angle ?? "near", old = angle === "old", top = angle === "top", rim = (k) => (old ? 0 : 1 - k);
  const near = !old ? { x: tall ? w * 0.46 : w / 2 + 330, y: tall ? h - (h < 1720 ? 590 : 690) : h - 450, s: tall ? (h < 1720 ? 2.05 : 2.35) : 1.95, step: 0, gap: 420 } : { x: w > 1200 ? w / 2 + 400 : w - 330 - (big - 1.3) * 120, y: end - 222 * (big / 1.3) - (tall ? 60 : 0), s: big, step: 0, gap: 420 };
  const base = old ? near.y - (tall ? 390 : 323) : tall ? near.y - (h < 1720 ? 340 : 400) : 620, sky = 430 + high, up = Math.min(sky, base - 170), wide = old || tall ? broad - 200 : near.x - 400;
  const a = rows(few, wide, Math.max(few > 12 ? up - 38 : up, base - 760), few < 5 ? base - 45 : base, few < 3 ? 1.1 : tall ? 1.02 : 0.92, 330), last = h - 450 - low * (tall ? 0.8 : 0.3);
  const b = rows(all.length, broad - 190, Math.max(few > 12 ? sky - 30 : sky + 20, last - 780), few < 5 ? last - 50 : last, tall ? 1.15 : 1, 330);
  a.forEach((p) => {
    p.x += left + (old ? (few < 4 ? -30 : 78) : 100);
    if (old) return;
    if (!tall) { p.x += 60 - left; return; } // на широкому екрані друзі ліворуч від нього
    const side = (p.x - near.x) / (w / 2); p.y += side * side * 210; p.lean = side * 0.2; // тісняться навколо голови того, хто знімає
  }); b.forEach((p) => { p.x += left + 95; });
  const place = (q, i, k) => ({ ...(k < 1 ? q : i), x: mix(q.x, i.x, k), y: mix(q.y, i.y, k), s: mix(q.s, i.s, k) });
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  g.translate(w / 2, h / 2); g.rotate((old ? -0.045 : 0.05) * (1 - walk)); g.scale(1.1, 1.1); g.translate(-w / 2, -h / 2); // камеру тримають криво, як завжди
  ground(g, d, t, w, h);
  if (top && walk < 1) { g.save(); g.globalAlpha = 1 - walk; g.drawImage(snow(d, w, h), 0, 0); g.restore(); }
  digits(g, d.year, w / 2, 268 + high, 210, 168, true);
  const lit = [], tags = [], small = few > 12 ? 25 : 31; let arm = null;
  const flat = g, bend = top && walk < 1 ? 1 - walk : 0; // знято згори: тіла донизу звужуються
  if (bend) { const c = (d.kept.bend ??= sheet(w, h)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g = c.getContext("2d"); g.clearRect(0, 0, w, h); }
  on(g, null, () => {
  all.forEach((q, i) => {
    if (i === me && walk < 1) return;
    const j = i < me ? i : i - 1, n = hash(q.id), move = pose(i === me ? b[i] : place(a[j], b[i], walk), n, t.set, walk), p = move.p, rise = t.rise ? t.rise(j) : 1;
    const blink = !t.calm && t.set == null && (t.sec + (n % 5)) % 3.7 < 0.14;
    kitty(g, q.look, p, { face: { ...faceOf(q.id, i, t.set, d.take), ...(blink && { blink }) }, tilt: ((n % 9) - 4) * 0.014 + (p.lean ?? 0) * (1 - walk) + move.tilt + (t.calm ? 0 : Math.sin(t.sec * 2.4 + n) * 0.018), rise });
    lit.push(wand(g, q.look, p, side(p), t, n, rise)); if (rise > 0.98) tags.push([q, p]);
  });
  sparks(g, lit, t, 95);
  if (d.names) tags.forEach(([q, p]) => tag(g, q.name, q.look, p, small));
  if (walk < 1) { // котик гравця: великий, бо тримає телефон; потім розвертається, підстрибом іде до своїх і стає обличчям
    const q = all[me], rise = t.rise ? t.rise(0) : 1, p = place(near, b[me], walk), going = walk > 0.02;
    if (going) p.y -= Math.abs(Math.sin(walk * Math.PI * 4)) * 34 * (1.2 - walk);
    kitty(g, q.look, p, { face: { mood: t.set == null ? undefined : ["laugh", "love", "wink"][(d.take ?? 0) % 3], look: old ? [0.2, 0.2] : [0.15, -0.1] }, tilt: going ? Math.sin(walk * Math.PI * 8) * 0.03 : old ? 0.09 : -0.07, rise, back: going && walk < 0.86 });
    sparks(g, [wand(g, q.look, p, -1, t, 3, rise)], t, old ? 95 : 70);
    arm = [q.look, p, rise];
    if (d.names && rise > 0.98) tag(g, q.name, q.look, { ...p, x: p.x + (going ? 0 : 26), s: p.s * 0.94, step: 0, gap: 420 }, Math.round(mix(old ? 38 : 46, small, walk)));
  }
  });
  if (bend) { const c = g.canvas, from = Math.round(h * 0.6), n = Math.round((h - from) / 4), step = (h - from) / n; g = flat; g.drawImage(c, 0, 0, w, from, 0, 0, w, from); for (let i = 0; i < n; i++) { const k = 1 - bend * 0.5 * ((i + 0.5) / n) ** 1.3, y = from + i * step; g.drawImage(c, 0, y, w, step + 1, w * 0.47 * (1 - k), y, w * k, step + 1); } }
  if (arm && !old && walk < 0.25) on(g, null, () => { // лапа тримає телефон і вертається, щойно котик рушає
    const [look, p, rise] = arm, k = Math.min(1, walk / 0.22), hand = [mix(w + 120, p.x + 260, k), mix(h * (top ? 0.62 : 0.74), p.y + 420, k) + (1 - rise) * 900], shoulder = [p.x + 100 * p.s, p.y + 335 * p.s + (1 - rise) * 900];
    reach(g, look, shoulder, hand, 25 * p.s, mix(tall ? 215 : 170, 40, k));
  });
  g.restore();
}
/** Колір стін кімнати: щоб тло екрана з ними не зливалося. */
export function wallColor(d) { if (d.place !== "room") return [40, 36, 110]; const c = sheet(1, 1), g = c.getContext("2d"); g.drawImage(keep(d, `room${W}x${HIGH}`, () => roomPicture(d.style, W, HIGH, 400)), 0, 260, 130, 420, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); }
/** Чорна смуга під час фотосету: місця для трьох кадрів, які заповнюються. */
export function drawSlots(g, shots) {
  g.fillStyle = INK; g.fillRect(0, HIGH, W, H - HIGH);
  for (let i = 0; i < 3; i++) { const x = 126 + i * 290, y = HIGH + 14; g.fillStyle = "#fffdf7"; g.fillRect(x - 5, y - 5, 258, 134); if (shots[i]) g.drawImage(shots[i], x, y, 248, 124); else { g.fillStyle = "#2f2e33"; g.fillRect(x, y, 248, 124); } }
}
const FW = 1000, FH = 500;
/** Один кадр фотосету, 1000×500. i: місце на стрічці, d.poses: у якій позі їх упіймали. */
function shot(g, d, i) {
  const t = { calm: true, sec: i * 1.3 }, set = d.poses?.[i] ?? i + 1, lean = [-0.03, 0.028, -0.01][i], zoom = [1.05, 1.12, 1.06][i];
  g.save(); g.translate(FW / 2, FH / 2); g.rotate(lean); g.scale(zoom, zoom); g.translate(-FW / 2, -FH / 2);
  if (d.place === "room") g.drawImage(keep(d, "wall", () => roomPicture(d.style, FW, FH, 560)), 0, 0, FW, FH);
  else { const c = sheet(W, HIGH), s = c.getContext("2d"); on(s, 7, () => ground(s, d, { sec: 2.05 + i * 1.37 }, W, HIGH)); g.drawImage(c, 90, 300, 900, 450, 0, 0, FW, FH); }
  const many = d.people.length > 8; crowd(g, d, FW, many ? 98 : 132, FH - (many ? 112 : 212), set, t, 0.93, i ? 0 : many ? 22 : 29); // імена лише на першому кадрі
  g.restore();
}
export function frameOf(d, i) { const c = sheet(FW, FH); on(c.getContext("2d"), 7, (g) => shot(g, d, i)); return c; }
const DRAW = [
  (g, d) => { const high = d.tall ? 1760 : HIGH; drawScene(g, d, { calm: true, sec: 0, set: 0 }, [W, high], { high: d.tall ? 60 : 0 }); g.save(); g.translate(0, high - HIGH); foot(g); g.restore(); },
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
  const c = sheet(W, kind || d.tall ? 1920 : H); drawPhoto(c.getContext("2d"), kind, d); return c;
}
export { W, H };
