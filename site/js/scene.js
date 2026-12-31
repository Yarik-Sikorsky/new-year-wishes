// Жива сцена: хто де сидить, куди дивиться, як летить листочок. Не знає правил гри і не чіпає базу.
import { cut, list } from "./fit.js";
import { B, O, S, path } from "./brush.js";
import { on, ALARM, ARM_TOP, ARM_WIDTH, ARMS, CAT, SCALE, catSide, drawArm, drawCat, drawClap, drawFace, drawFluff, drawHeart, drawHat, drawHatTop, drawHug, drawLongArm, drawPaw, drawRadio, drawSlip, garland, nameLift, pawAt, radioAt, sparkle, tableEdge, treeAt } from "./paint.js";
import { drawSparks, drawWand, waveAt } from "./sparkler.js";
import { drawSky } from "./view.js";
import { CONFETTI, drawConfetti } from "./confetti.js";
import { drawBackCat, duckAt } from "./gaze.js";
import { drawWriter, penFace } from "./pyshe.js";
import { GRUMBLE, drawSleepAbove, drawSleepFace, sleepKind } from "./sleep.js";
import { drawDoodle } from "./doodle.js";
import { CHAT_LIFE, classifyChat, drawChatBubble } from "./chat.js";
import { drawBack, drawFrameOf, drawFront, drawGarlandOf, drawHatOf, drawLive, drawMood, drawTableOf, drawTreeOf, glowOf, hangOf, isLit, paneOf } from "./rooms.js";
import { hash } from "./cats.js";
import { FOODS, IDLE, MEAL, drawFood, drawHeld, isFood, mealAt } from "./food.js";
import { SONGS, alarmSound, applause, hiss, meow, purrPitch, quietScene, radioOn, startPurr, stopPurr, stopRadio, toggleRadio } from "./sound.js";

const H = 844; // висота сцени в умовних одиницях, ширина залежить від екрана
const HAT = 544;
const BIG = 1.22; // розмір лап на першій сторінці
const HELLO = ["Няв!", "Няв?", "Мур?", "Привіт!"], SCOLD = ["Шшш!", "Ей, не туди!", "Проти шерсті?!", "Фррр!"], ENOUGH = "Досить лоскотати!";
const CLAP = 2000, BRAVO = ["Браво!", "Оце так!", "Няв-браво!", "Гарно сказано!"];
const TOGETHER = ["laugh", "love", "laugh", "cool", "wink", "meow", "laugh"]; // як підхоплює стіл
const REACTIONS = ["laugh", "love", "laugh", "cool", "laugh", "cry", "grump"]; // радісних більше
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/** З якої кількості котиків за столом вмикається горизонтальне гортання. */
export const SCROLL_AT = 20;
/** Скільки друзів уже сидять тісно, на всю ширину. */
const isFull = (n, W) => n > (W > 700 ? 7 : 6);
/** Довгий банкетний стіл (>20 котиків): 2 ряди великих котиків із горизонтальним гортанням. */
function banquet(n, W, ceil) {
  const wide = W > 700, s = wide ? 0.42 : 0.34, stepX = wide ? 116 : 86, per = Math.ceil(n / 2), y = tableEdge(W);
  const front = y(W / 2) - 313 * s, step = Math.min(275 * s, Math.max(88, front - ceil)), shift = Math.round(stepX * 0.48);
  const span = 88 + (per - 1) * stepX + shift, x0 = span < W ? (W - span) / 2 + 44 : 44, out = [];
  for (let i = 0; i < n; i++) {
    const r = i < per ? 0 : 1, col = r ? i - per : i, x = x0 + col * stepX + (r ? shift : 0);
    out.push({ x, s, row: r, t: front - r * step });
  }
  return out;
}
/** Великий стіл: сидять плече до плеча на всю ширину, але ніхто не виходить за край екрана. half(i): половина ширини кота. */
function squeeze(n, W, ceil, half) {
  const wide = W > 700, most = wide ? (n > 14 ? 10 : 8) : n > 8 ? 5 : 4, rows = Math.ceil(n / most), per = Math.ceil(n / rows), y = tableEdge(W), out = [];
  const room = Math.min(W, 900), left = (W - room) / 2, s = wide ? Math.min(0.46, room / per / 205) : Math.min(rows > 3 ? 0.31 : rows > 2 ? 0.325 : 0.345, W / per / 238);
  const front = y(W / 2) - 313 * s, step = rows > 1 ? Math.min(275 * s, (front - ceil) / (rows - 1)) : 0;
  for (let i0 = 0, r = 0; i0 < n; r++) {
    const k = Math.min(per, n - i0), a = left + half(i0) * s + 3, b = left + room - half(i0 + k - 1) * s - 3, gap = (b - a) / Math.max(1, k - 1), shift = rows > 1 ? Math.min(gap, 90) * 0.3 : 0; // ряди зсуваємо, щоб обличчя не ховалися
    const x0 = r % 2 ? a + shift : a, x1 = r % 2 ? b : b - shift;
    for (let i = 0; i < k; i++) { const x = k === 1 ? W / 2 : x0 + ((x1 - x0) * i) / (k - 1); out.push({ x, s, row: r, t: front + (y(x) - y(W / 2)) * (r ? 0.4 : 0.9) - r * step }); }
    i0 += k;
  }
  return out;
}
/** Розсадка рядами: задні вище, передні біля столу. s: розмір кота, t: висота маківки. ceil: як високо може бути задній ряд за повним столом. */
export function seat(n, W, ceil = 180, half = () => 150) {
  if (!n) return [];
  if (n > SCROLL_AT) return banquet(n, W, ceil);
  if (isFull(n, W)) return squeeze(n, W, ceil, half);
  const most = W > 700 ? 7 : n > 6 ? 4 : 3, rows = Math.ceil(n / most), per = Math.ceil(n / rows);
  const s = Math.min(rows > 3 ? 0.29 : rows > 2 ? 0.32 : W > 700 ? 0.5 : SCALE, W / per / 270), gap = Math.min(s * 290, W / per), y = tableEdge(W), out = [];
  const front = y(W / 2) - 313 * s, step = rows > 1 ? Math.min(285 * s, (front - 150) / (rows - 1)) : 0;
  for (let left = n, r = 0; left > 0; r++) {
    const k = Math.min(per, left), aside = k === per && rows > 2 ? (r % 2 ? 1 : -1) * gap * 0.2 : 0; // повні ряди зсуваємо, щоб обличчя не ховалися
    for (let i = 0; i < k; i++) { const x = Math.max(112 * s, Math.min(W - 112 * s, W / 2 + aside + (i - (k - 1) / 2) * gap)); out.push({ x, s, row: r, t: front + (y(x) - y(W / 2)) * (r ? 0.4 : 0.9) - r * step }); }
    left -= k;
  }
  return out;
}
const picture = (w, h, className, draw) => {
  const c = document.createElement("canvas"), q = Math.min(devicePixelRatio || 1, 2);
  c.width = w * q; c.height = h * q; c.className = className; c.setAttribute("aria-hidden", "true");
  on(c.getContext("2d"), 1, (g) => { g.scale(q, q); draw(g); });
  return c;
};
const whole = (g, look, x, y, s, eyes = [0, 0]) => { g.save(); g.translate(x, y); g.scale(s, s); drawCat(look); drawFace(look, { look: eyes }); g.restore(); };
const FACES = ["#ffc93c", "#2fcf9a", "#ff6b57", "#a893ff"];
/** Портрет кота для списків. */
export const portrait = (look) => picture(44, 44, "face", (g) => { g.fillStyle = FACES[(look.color * 5 + look.hat) % 4]; g.fillRect(0, 0, 44, 44); whole(g, look, 22, look.hat ? 18 : 13, look.hat ? 0.145 : 0.165); });
/** Кіт визирає з-за столу. */
export const peek = (look) => picture(240, 220, "peek", (g) => {
  whole(g, look, 120, 68, 0.56, [0, -1]);
});
/** Лапки великого кота: лежать поверх картки, ніби він визирає з-за неї. s: розмір кота на екрані. */
export function pawPair(look, s) {
  const w = Math.ceil(190 * s), c = picture(w, Math.ceil(64 * s), "", (g) => { for (const k of [-1, 1]) drawPaw(look, w / 2 + k * 54 * s, 30 * s, s * 1.15); });
  c.style.width = `${w}px`; // інакше на чітких екранах лапки були б удвічі більші
  return c;
}
/** Ваш котик визирає з-за стікера. paws: які лапки лежать на краю (коли він тримає вогник, лише права). */
export const buddy = (look, paws = [-1, 1]) => picture(116, 86, "", (g) => {
  g.save(); g.beginPath(); g.rect(0, 0, 116, 74); g.clip(); whole(g, look, 58, 37, 0.3, [-0.4, -0.6]); g.restore();
  for (const k of paws) drawPaw(look, 58 + k * 25, 75, 0.33); // лапки лежать на краю стікера
});
/** Замислений котик спирається на стікер і чухає підборіддя. */
export const thinker = (look) => picture(190, 168, "", (g) => {
  const x = 95, y = 62, s = 0.5;
  g.save(); g.beginPath(); g.rect(0, 0, 190, 156); g.clip();
  g.translate(x, y); g.rotate(0.07); g.scale(s, s); drawCat(look); drawFace(look, { look: [-0.75, -1] });
  g.lineCap = "round"; g.strokeStyle = "#0f0e0f"; g.lineWidth = 8; g.beginPath(); g.moveTo(28, 26); g.quadraticCurveTo(52, 6, 78, 20); g.stroke(); // здивована брова
  g.restore();
  g.save(); g.beginPath(); g.rect(0, 0, 190, 156); g.clip(); drawLongArm(look, [x + 33, 176], [x + 13, y + 63], -44, 0.5); g.restore();
  drawPaw(look, x - 44, 156, 0.52);
});
/** Про що він думає: хмаринка з шапкою. */
export const thought = () => picture(112, 104, "", (g) => {
  const cloud = new Path2D("M24,62 C4,62 2,38 20,35 C18,14 44,8 53,20 C66,6 92,14 90,33 C108,36 106,62 88,62 Z");
  g.lineJoin = "round"; g.lineWidth = 5; g.strokeStyle = "#0f0e0f"; g.fillStyle = "#fff"; g.stroke(cloud); g.fill(cloud);
  for (const [x, y, r] of [[84, 76, 7], [95, 91, 4.5]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.fill(); }
  g.save(); g.translate(43, 40); g.scale(0.36, 0.36); drawHat(0, 0, 0); g.restore();
  g.fillStyle = "#ff6b57"; g.font = "900 32px Rubik, sans-serif"; g.textAlign = "center"; g.fillText("?", 79, 51);
});
/** Трійця котів для картки столу. */
export const trio = (list) => picture(300, 112, "", (g) => [[232, 0], [62, 1], [148, 2]].forEach(([x, i]) => whole(g, list[i], x, 46, 0.34)));
// Яку частину кота видно на картинці вибору: лівий край, верх, ширина, висота
const PART_VIEW = { size: [-250, -104, 500, 410], eyes: [-118, -10, 236, 166], whisk: [-180, 6, 360, 295], hat: [-150, -124, 300, 246] };
export const thumb = (look, part) => { const [x, y, w, h] = PART_VIEW[part], s = 100 / w; return picture(100, h * s, "", (g) => whole(g, look, -x * s, -y * s, s)); };

// Лапа кольору котика, як на першій сторінці; далекий кінець плавно зникає
const arms = new Map();
function drawReach(g, look, x, y, a, s, length = 330) {
  const id = look.col + (look.bib ?? "") + length;
  if (!arms.has(id)) arms.set(id, picture(ARM_WIDTH, length + ARM_TOP, "", (c) => {
    c.translate(ARM_WIDTH / 2, ARM_TOP); drawArm({ col: look.col, sock: look.bib }, length);
    const f = c.createLinearGradient(0, length * 0.42, 0, length * 0.97); f.addColorStop(0.55, "#000"); f.addColorStop(1, "#0000"); c.globalCompositeOperation = "destination-in"; c.fillStyle = f; c.fillRect(-ARM_WIDTH / 2, -ARM_TOP, ARM_WIDTH, length + ARM_TOP);
  }));
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.drawImage(arms.get(id), -ARM_WIDTH / 2, -ARM_TOP, ARM_WIDTH, length + ARM_TOP); g.restore();
}
/** Дотик друга: він пірнає під стіл, вискакує поруч із вашим котиком і повертається. Скільки триває і коли що відбувається (частки від 0 до 1). */
export const TRIP = 5200;
const ramp = (t, a, b) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));
const awayAt = (t) => ramp(t, 0, 0.14) * (1 - ramp(t, 0.88, 1)); // 1: за столом його вже немає
const pressAt = (t) => (t > 0.36 && t < 0.52 ? Math.max(0, Math.sin((t - 0.36) * (Math.PI / 0.04))) : 0); // лапка двічі тисне на ручку приймача
const hereAt = (t) => ramp(t, 0.15, 0.27) * (1 - ramp(t, 0.79, 0.87)); // 1: він поруч із вами
/** Ваш котик, друг поруч і підпис. say: [ім'я, що робить] або { lead, names } для кількох, друга лінія. friend null: лише підпис про тих, хто приходив без вас. born: той самий початок, що й у сцени. */
export function visit(canvas, look, friend, kind, say, born = performance.now()) {
  const q = Math.min(devicePixelRatio || 1, 2), w = 340, h = 200, g = canvas.getContext("2d"), life = friend ? TRIP : 3800, turn = (canvas.turn = {}), own = canvas.previousElementSibling;
  canvas.width = w * q; canvas.height = h * q; canvas.style.visibility = "visible"; own.style.opacity = 0;
  let lines = null; const cx = w - 72, edge = h - 11, s = 0.3, fx = cx - 88; // edge: край стікера, fx: місце друга
  const step = (now) => {
    if (canvas.turn !== turn) return;
    const t = (now - born) / life, sec = (now - born) / 1000;
    if (t >= 1 || !canvas.isConnected) { canvas.style.visibility = "hidden"; own.style.opacity = ""; return; }
    requestAnimationFrame(step);
    const here = friend ? hereAt(t) : 0, arm = friend ? ramp(t, 0.26, 0.34) * (1 - ramp(t, 0.73, 0.79)) : 0, felt = arm > 0.9, shown = friend ? here : Math.min(1, t * 8, (1 - t) * 8);
    g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, w, h);
    const cy = h - 49 - 22 * ramp(t, 0, 0.12) * (1 - ramp(t, 0.9, 1)), fy = h + 81 - 152 * here; // ваш трохи підводиться, друг виринає з-за стікера
    const poke = kind === "poke" ? Math.max(0, Math.sin(sec * 7)) ** 3 : 0, m = calm ? 0 : Math.sin(sec * 4.2);
    const mood = !friend ? (kind === "pet" ? "love" : "meow") : felt ? (kind === "pet" ? "purr" : "meow") : null;
    on(g, 3, () => {
      g.save(); g.beginPath(); g.rect(0, -400, w, edge + 400); g.clip();
      if (here > 0) { g.save(); g.translate(fx + 8 * arm, fy); g.rotate(0.06 * arm); g.scale(s, s); drawCat(friend); drawFace(friend, { mood: felt ? (kind === "pet" ? "love" : "wink") : null, look: [0.9, 0.1] }); g.restore(); }
      g.save(); g.translate(cx + (felt && !calm ? (kind === "pet" ? Math.sin(sec * 60) * 0.7 : poke * 6) : 0), cy); g.rotate(kind === "pet" ? -0.05 * arm : 0); g.scale(s, s); drawCat(look);
      drawFace(look, { mood, look: friend ? [-0.9, 0] : [-0.6, -0.8] }); g.restore();
      if (arm > 0.02) {
        const from = [fx + 26, fy + 56], to = kind === "pet" ? [cx - 8 + m * 9, cy + 2 + Math.abs(m) * 4] : [cx - 34 + poke * 9, cy + 34];
        drawLongArm(friend, from, [from[0] + (to[0] - from[0]) * arm, from[1] + (to[1] - from[1]) * arm], kind === "pet" ? 26 * arm : -14, s);
      }
      if (kind === "pet") for (let i = 0; i < 4; i++) { const p = (sec * 0.55 + i / 4) % 1, a = friend ? arm : shown; if (a > 0.6) drawHeart(cx + [-46, 38, -22, 52][i] + Math.sin(p * 6 + i) * 5, cy - 8 - p * 62, 0.9, Math.min(1, (1 - p) * 2.5) * a); }
      g.restore();
      for (const k of [-1, 1]) drawPaw(look, cx + k * 25, edge + 1, 0.33);
      if (here > 0.6) drawPaw(friend, fx - 24, edge + 1, 0.33);
    });
    // Підпис: така сама хмаринка, як у котів за столом. Друг поруч: вона над ним, інакше збоку від вашого котика
    g.globalAlpha = friend ? Math.min(1, Math.max(0, here - 0.7) * 5) : shown; g.font = "700 16px Rubik, sans-serif"; g.textAlign = "left";
    const room = friend ? 236 : 180; // скільки місця для тексту
    lines ??= say.lead ? [say.lead, list(g, say.names, room)] : [cut(g, say[0], room - g.measureText(" " + say[1]).width) + " " + say[1]]; // імена вміщуються завжди
    const tw = Math.max(...lines.map((l) => g.measureText(l).width)), r = 12, right = friend ? Math.max(tw / 2 + 16, fx - 34) + tw / 2 + 12 : cx - 48, a = right - tw - 24, high = 16 + 20 * lines.length, b = friend ? 26 : 182 - high, d = b + high;
    g.beginPath(); g.moveTo(a + r, b); g.arcTo(right, b, right, d, r);
    if (!friend) { g.lineTo(right, b + 13); g.lineTo(right + 10, b + 23); g.lineTo(right - 1, b + 27); }
    g.arcTo(right, d, a, d, r);
    if (friend) { g.lineTo(fx + 8, d); g.lineTo(fx, d + 11); g.lineTo(fx - 8, d); }
    g.arcTo(a, d, a, b, r); g.arcTo(a, b, right, b, r); g.closePath();
    g.lineJoin = "round"; g.strokeStyle = "#0f0e0f"; g.lineWidth = 5; g.fillStyle = "#fff"; g.stroke(); g.fill(); g.fillStyle = "#0f0e0f"; lines.forEach((l, i) => g.fillText(l, a + 12, b + 24 + i * 20)); g.globalAlpha = 1;
  };
  requestAnimationFrame(step);
}

export function createScene(canvas) {
  const view = canvas.getContext("2d");
  let style = [0, 0, 0, 0, 0], mood = null, plant, pop = [0, 0, 0, 0, 0]; // вигляд столу: кімната, стіл, дерево, шапка, гірлянда. mood: шар світла. pop: коли річ щойно змінили
  let W = 390, cord = 66, k = 1, room, front, pane, lights, table, hat, count = 0, seats = [], people = [], key = "", focus = null, shake = 0, dark = 0, last60 = null;
  let boost = 0, nextCall = 0, watchers = [], gazing = false, onWindow = () => {}; // хто дивиться у вікно: [{ id, name, look }]; p: 0 за столом, 1 біля вікна
  let hint = null, onTouch = () => {}, onSong = () => {}, tuner = null; // tuner: друг, який саме перемикає приймач
  let party = 0; // коли полетіло конфеті, секунди
  let alarm = 0, nextAlarm = 0, alarmSide = 1; // тривога за вікном: коли почалася й коли наступна
  let low = 0, lit = 0, since = 0; // остання хвилина: наскільки присів повний стіл, коли запалили вогники, коли почалася секунда
  let turn = 0; // який листочок зараз показуємо
  let pan = 0, panVel = 0, panTo = null, panTouched = false, panSince = 0, panLast = 0, curPan = 0;
  const canPan = () => seats.length > SCROLL_AT && (stage === "table" || stage === "show");
  const maxPan = () => (canPan() ? Math.max(0, Math.max(...seats.map((s) => s.x + 56)) - W) : 0);
  const viewPan = (now) => {
    if (!canPan()) return 0;
    const lim = maxPan(); if (!lim) return 0;
    const since = (now - panSince) / 1000, sway = !panTouched && !calm && since < 2.4 ? Math.sin(since * Math.PI * 1.4) * Math.min(28, lim * 0.25) : 0;
    return Math.max(0, Math.min(lim, pan + sway));
  };
  const flying = new Set();
  let writers = [], sleepers = []; // хто з друзів зараз пише побажання або спить
  let doodles = new Map(), washing = new Map(), giggleUntil = 0, giggleWho = null, onSleepTap = () => {};
  let chats = new Map(); // id -> { text, bg, border, mood, born, life }
  let nextMeal = 0; // коли хтось із друзів знову відкусить від своєї страви
  let PAWS = 335, treeLights = [];
  let star = null, big = null, stage = "empty"; // star: великий кіт на екрані; stage: який екран малюємо
  let looks = new Map(), mine = false, welcome = null; // перша сторінка з лапками, малюється лише коли потрібна
  const layer = (w, h, seed, draw) => { const c = document.createElement("canvas"); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const g = c.getContext("2d"); g.scale(k, k); on(g, seed, draw); return c; };

  function resize() {
    const scale = innerHeight / H;
    W = Math.max(340, innerWidth / scale);
    k = scale * Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
    document.documentElement.style.setProperty("--u", `${scale}px`);
    cord = Math.max(62, 66 / scale); buildRoom(); buildTree();
    welcome = big = null;
    key = ""; setPeople(people, looks); setCount(count, true);
  }
  function buildRoom() {
    lights = garland(W, hangOf(style[0], cord)); pane = paneOf(style[0], W, lights.y);
    room = layer(W, H, 29, (g) => drawBack(g, style[0], W, pane)); // стіна й вид за вікном, поверх них зорі й сніг, потім front
    front = layer(W, H, 29, (g) => { drawFrameOf(g, style[0], W, pane); drawGarlandOf(g, style[4], lights); });
    mood = isLit(style[0]) ? layer(W, H, 29, (g) => drawMood(g, style[0], W, H, pane)) : null;
    boost = 0; if (mood) { shade(room, true); boost = Math.min(0.45, Math.max(0, (0.4 - brightness(room)) * 2)); } // світлішають лише темні кімнати, у світлих інакше засвічує стіни
    if (boost) add(room, boost); shade(front);
  }
  /** Наскільки світла верхня частина кімнати, 0–1. */
  function brightness(c) {
    const s = document.createElement("canvas"), q = s.getContext("2d"); s.width = s.height = 12; q.drawImage(c, 0, 0, c.width, c.height * 0.6, 0, 0, 12, 12);
    const d = q.getImageData(0, 0, 12, 12).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; return sum / 144 / 255;
  }
  /** Додає шару яскравості. */
  function add(c, much) {
    const b = c.getContext("2d"), z = document.createElement("canvas"); z.width = c.width; z.height = c.height; z.getContext("2d").drawImage(c, 0, 0); b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = "lighter"; b.globalAlpha = much; b.drawImage(z, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = "source-over";
  }
  /** Світло кімнати лягає лише на стіни й меблі: котики, шапка й імена лишаються яскраві. */
  function shade(c, only) {
    if (!mood) return;
    const t = document.createElement("canvas"), a = t.getContext("2d"), b = c.getContext("2d"); t.width = c.width; t.height = c.height;
    a.drawImage(mood, 0, 0); a.globalAlpha = 0.6; a.fillStyle = "#fff"; a.fillRect(0, 0, t.width, t.height); a.globalAlpha = 1; // світло м'яке, щоб темні кімнати не чорніли
    a.globalCompositeOperation = "destination-in"; a.drawImage(c, 0, 0);
    b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = "multiply"; b.drawImage(t, 0, 0);
    b.globalCompositeOperation = "source-over"; if (!only) add(c, Math.max(boost, 0.2));
  }
  const buildTree = () => { plant = layer(W, H, 29, (g) => { treeLights = drawTreeOf(g, style[2], W); }); shade(plant); };
  const buildTable = () => { table = layer(W, H, 41, (g) => drawTableOf(g, style[1], W, H)); shade(table); };
  function setPeople(list, cats) {
    people = list; looks = cats;
    const now = JSON.stringify([list, list.map((p) => cats.get(p.id))]);
    if (now === key) return;
    key = now;
    const wasScroll = seats.length > SCROLL_AT;
    const old = new Map(seats.map((s) => [s.id, s])), edge = tableEdge(W), edgeAt = (x) => edge(Math.max(0, Math.min(W, x)));
    const half = (i) => catSide(cats.get(list[i].id).size, 300), lower = seat(list.length, W, 206, half); // в останню хвилину задні трохи присідають: угорі потрібне місце для відліку
    seats = seat(list.length, W, 180, half).map((c, i) => {
      const p = list[i], look = cats.get(p.id), h = hash(p.id), height = Math.max(edgeAt(c.x - 235 * c.s), edgeAt(c.x + 235 * c.s)) + 8 - c.t; // аж за край столу
      return { ...c, t0: c.t, t1: lower[i].t, food: isFood(p.food) ? p.food : null, id: p.id, name: p.name, look, height, mood: null, hop: 0, next: 1500 + (h % 4000), phase: h % 7, ...pick(old.get(p.id)),
        sprite: layer(2 * CAT.half * c.s, height + CAT.top * c.s, h, (g) => { g.scale(c.s, c.s); g.translate(CAT.half, CAT.top); drawCat(look); }) };
    });
    if (!wasScroll && seats.length > SCROLL_AT) { pan = panVel = 0; panTo = null; panTouched = false; panSince = performance.now(); }
    else pan = Math.min(pan, maxPan());
    buildTable();
  }
  /** Хто з ким обіймається: сусіди в ряду парами, непарний крайній горнеться до пари. dir: куди хилиться, near: наскільки. */
  function pairUp() {
    for (const s of seats) if (s.away > 0.2) s.dir = 0;
    for (const r of new Set(seats.map((s) => s.row))) {
      const line = seats.filter((s) => s.row === r && !s.trip && !(s.away > 0.2)).sort((a, b) => a.x - b.x);
      line.forEach((s, i) => {
        const trio = line.length % 2 === 1 && i >= line.length - 3, j = trio ? i - (line.length - 3) : i % 2, friend = line.length < 2 ? null : trio ? (j === 1 ? null : line[line.length - 2]) : line[j ? i - 1 : i + 1];
        s.dir = friend ? Math.sign(friend.x - s.x) : 0; s.gap = friend ? Math.abs(friend.x - s.x) : 0; s.both = trio ? 0.5 : 1; s.near = Math.min(22 * s.s + Math.max(0, s.gap - 300 * s.s) * 0.4, s.gap * 0.3);
      });
    }
  }
  const pick = (o) => (o ? { mood: o.mood, next: o.next, trip: o.trip, away: o.away, pet: o.pet, taps: o.taps, meal: o.meal, pen: o.pen, penAt: o.penAt } : {});
  function setCount(n, force) { if (n === count && !force) return; count = n; hat = layer(170, 110, 77, (g) => drawHatOf(g, style[3], 85, 45, n)); }

  // Ім'я на білій плашці. Без roundRect: на iPhone з iOS 15 його немає, і зникав увесь стіл
  function label(s, size = Math.max(13, (13 * H) / innerHeight), shift = 0) {
    const sx = s.x - shift;
    if (shift && (sx < 16 || sx > W - 16)) return;
    const max = Math.max(60, (isFull(seats.length, W) ? 230 : 262) * s.s);
    view.font = `700 ${size}px Rubik, sans-serif`; const text = cut(view, s.name, max);
    const w = view.measureText(text).width + size * 1.4, x = Math.max(w / 2 + 3, Math.min(W - w / 2 - 3, sx)), h = size * 1.6, y = s.t - (nameLift(s.look) - 6) * s.s - s.hop - h;
    view.textAlign = "center"; view.fillStyle = focus !== null && s.id === focus ? "#ffc93c" : "#ffffff"; view.beginPath(); view.arc(x - w / 2 + h / 2, y + h / 2, h / 2, Math.PI / 2, Math.PI * 1.5); view.arc(x + w / 2 - h / 2, y + h / 2, h / 2, -Math.PI / 2, Math.PI / 2); view.fill(); view.fillStyle = "#0f0e0f"; view.fillText(text, x, y + size * 1.16);
  }
  // Лапи з усіх боків тягнуться до шапки, дехто вже тримає листочок
  function buildWelcome() {
    const length = Math.hypot(W / 2, H - PAWS) / BIG + 20;
    return { board: layer(W, H, 53, () => drawHatTop(W / 2, PAWS, BIG)), length, arms: ARMS.map((a, i) => layer(ARM_WIDTH * BIG, (length + ARM_TOP) * BIG, 300 + i, (g) => { g.scale(BIG, BIG); g.translate(ARM_WIDTH / 2, ARM_TOP); drawArm(a, length); })) };
  }
  function drawWelcome(sec) {
    welcome ??= buildWelcome();
    view.drawImage(welcome.board, 0, 0, W, H);
    ARMS.forEach((a, i) => {
      const grab = Math.max(0, Math.sin(sec * 0.9 + i * 2.4)) ** 6 * 14, away = calm ? 0 : Math.sin(sec * 1.7 + i * 1.9) * 4 - grab;
      view.save(); view.translate(W / 2, PAWS); view.scale(BIG, BIG); view.rotate((a.angle * Math.PI) / 180 + Math.PI + (calm ? 0 : Math.sin(sec * 1.1 + i) * 0.02)); view.translate(0, a.reach + away);
      if (a.slip) on(view, null, () => drawSlip(6, 2, 19, 0.3 + i));
      view.drawImage(welcome.arms[i], -ARM_WIDTH / 2, -ARM_TOP, ARM_WIDTH, welcome.length + ARM_TOP);
      view.restore();
    });
  }
  // Великий кіт над панеллю, поки його збирають. edge() каже, де починається панель
  function drawStar(now) {
    const c = star, sec = now / 1000, head = (c.head() * H) / innerHeight, want = (c.edge() * H) / innerHeight;
    c.line = c.line ? c.line + (want - c.line) * (calm ? 1 : 0.3) : want;
    const goal = Math.max(0.3, Math.min(0.84, (want - head) / 345)); // розмір рахуємо від кінцевого місця, щоб кіт не пульсував
    c.s = goal; c.x = W / 2; c.t = c.line - 226 * goal;
    const id = JSON.stringify(c.look) + goal.toFixed(3) + W;
    if (big?.id !== id) big = { id, sprite: layer(2 * CAT.half * goal, H, 9, (g) => { g.scale(goal, goal); g.translate(CAT.half, CAT.top); drawCat(c.look); }) };
    if (now > c.next + 140) c.next = now + 2200 + Math.random() * 4500;
    const pet = c.pet && now < c.pet.until ? c.pet : (c.pet = null), mood = pet ? pet.mood : now < c.sing ? "meow" : c.mood;
    c.puff = (c.puff ?? 0) + ((pet?.mood === "hiss" ? 1 : 0) - (c.puff ?? 0)) * 0.3;
    view.save(); view.beginPath(); view.rect(0, 0, W, c.line + 40); view.clip(); // нижче панелі кота не видно
    view.translate(c.x + (pet && !calm && pet.mood !== "meow" ? Math.sin(sec * 60) * 0.9 : 0), c.t - c.hop);
    if (c.puff > 0.02) { view.save(); view.scale(goal, goal); on(view, null, () => drawFluff(c.look, c.puff)); view.restore(); }
    view.drawImage(big.sprite, -CAT.half * goal, -CAT.top * goal, 2 * CAT.half * goal, H);
    view.scale(goal, goal); on(view, null, () => drawFace(c.look, { mood, blink: !calm && now > c.next, look: calm ? [0, 0.3] : [Math.sin(sec * 0.6) * 0.5, 0.3] }));
    if (c.food !== null) { drawFood(view, c.food, 0, 134, 116, 150, 0.1); on(view, null, () => drawLongArm(c.look, [96, 330], [130, 184], -6, 0.95)); } // «Що береш із собою?»
    view.restore();
    c.place(((want - (want - 226 * goal - (nameLift(c.look) - 4) * goal)) * innerHeight) / H, c.look, (goal * innerHeight) / H); // над шапкою висить питання про ім'я
  }
  // Слова й сердечка, що злітають над котом
  const words = [];
  function drawWords(now) {
    for (let i = words.length - 1; i >= 0; i--) if (now - words[i].born > words[i].life) words.splice(i, 1);
    for (const w of words) {
      const t = Math.max(0, (now - w.born) / w.life), alpha = Math.min(1, (1 - t) * 3);
      if (w.heart) { on(view, null, () => drawHeart(w.x + Math.sin(t * 5 + w.sway) * 7, w.y - t * 52, 0.75 + t * 0.35, alpha)); continue; }
      const size = Math.max(17, (17 * H) / innerHeight);
      view.save(); view.globalAlpha = alpha; view.font = `700 ${size}px Rubik, sans-serif`; view.textAlign = "center";
      const text = cut(view, w.text, W - 30), half = view.measureText(text).width / 2 + 11, h = size + 13, x = Math.max(half + 4, Math.min(W - half - 4, w.x)), y = w.y - 7 * ease(Math.min(1, t * 5)), a = x - half, b = y - h, r = 11;
      view.beginPath(); view.moveTo(a + r, b); view.arcTo(a + 2 * half, b, a + 2 * half, y, r); view.arcTo(a + 2 * half, y, a, y, r); view.lineTo(w.x + 7, y); view.lineTo(w.x, y + 9); view.lineTo(w.x - 6, y); view.arcTo(a, y, a, b, r); view.arcTo(a, b, a + r, b, r); view.closePath();
      view.fillStyle = "#fffdf5"; view.strokeStyle = "#0f0e0f"; view.lineWidth = 2.6; view.lineJoin = "round"; view.stroke(); view.fill(); view.fillStyle = "#0f0e0f"; view.fillText(text, x, y - 11); view.restore();
    }
  }
  /** Друг біля приймача: виринає з-за стікера поруч, двічі тисне лапкою на ручку, і мелодія змінюється саме тоді. Потім трохи гойдається в такт і йде. */
  function drawTuner(now, sec) {
    if (!tuner) return;
    const t = (now - tuner.born) / TRIP, here = hereAt(t), [a, b] = radioAt(W), s = 0.3, x = a + 70, y = b - 12 + 150 * (1 - here), arm = ramp(t, 0.28, 0.36) * (1 - ramp(t, 0.58, 0.66)), beat = tuner.done && !calm ? Math.sin(sec * 3.4) * here : 0;
    if (!tuner.done && t > 0.44) { tuner.done = true; tuner.turn(); words.push({ id: "radio", text: tuner.text, x, y: b - 34, born: now, life: TRIP * 0.52 }); }
    if (t >= 1) return void (tuner = null);
    if (here <= 0) return;
    on(view, null, () => {
      view.save(); view.beginPath(); view.rect(0, 0, W, b + 130); view.clip(); // нижче стікера його не видно
      view.save(); view.translate(x, y); view.rotate(-0.07 * arm + 0.05 * beat); view.scale(s, s); drawCat(tuner.look); drawFace(tuner.look, { mood: tuner.done && arm < 0.5 ? "purr" : null, look: [-0.9, 0.5] }); view.restore();
      if (arm > 0.02) { const from = [x - 24, y + 60], to = [a + 19, b + 4 + pressAt(t) * 6 - (1 - arm) * 8]; drawLongArm(tuner.look, from, [from[0] + (to[0] - from[0]) * arm, from[1] + (to[1] - from[1]) * arm], 24 * arm, s); }
      view.restore();
    });
  }
  const say = (s, text) => { for (let i = words.length - 1; i >= 0; i--) if (words[i].id === s.id && words[i].text) words.splice(i, 1); const sx = s === star || watchers.includes(s) ? s.x : s.x - curPan; words.push({ id: s.id, text, x: sx, y: s.t - (nameLift(s.look) + 14) * s.s - 14, born: performance.now(), life: 1500 }); };

  /* Дотики до котів: торкнулися, погладили вниз за шерстю або вгору проти шерсті */
  let hand = null, purrUntil = 0; // муркотіння зупиняється саме, навіть якщо кіт пішов або вкладку сховали
  const hush = () => { purrUntil = 0; stopPurr(); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) hush(); });
  const pitch = (s) => purrPitch(s.look.voice), any = (list) => list[Math.floor(Math.random() * list.length)];
  const place = (e) => [(e.clientX * W) / innerWidth, (e.clientY * H) / innerHeight];
  /** Який кіт під пальцем. Передні коти перші, стіл котів закриває. */
  function catAt([x, y]) {
    if (star) { const v = (y - star.t) / star.s; return v > (star.look.hat ? -100 : -45) && Math.abs(x - star.x) / star.s < catSide(star.look.size, v) ? star : null; }
    if ((stage !== "table" && stage !== "show") || y > tableEdge(W)(x)) return null;
    return [...seats].sort((a, b) => a.row - b.row).find((s) => { if (s.trip || s.away > 0.3) return false; const sx = s.x - curPan, v = (y - s.t) / s.s; return v > (s.look.hat ? -100 : -45) && Math.abs(x - sx) / s.s < catSide(s.look.size, v); }) ?? null;
  }
  /* Страва в лапці: друзі потроху їдять самі, а від дотику відкушують одразу. Бачить це лише той, хто дивиться */
  const foodAt = ([x, y]) => (stage === "table" && last60 === null && !alarm ? [...seats].sort((a, b) => a.row - b.row).find((s) => s.held && !s.away && !s.trip && !s.meal && Math.hypot(x - s.held[0], y - s.held[1]) < Math.max(17, 52 * s.s)) ?? null : null);
  const eat = (s) => { s.pet = null; s.meal = performance.now(); say(s, `Їсть ${FOODS[s.food].acc}`); words[words.length - 1].life = 2600; };
  const grumble = (s, now) => {
    hush();
    s.pet = { mood: "grump", until: now + 1150 };
    if (now - (s.scolded ?? 0) > 1200) { const word = any(GRUMBLE); s.scolded = now; say(s, word); /[фз]/i.test(word[0]) ? hiss(pitch(s)) : meow(s.look.voice, true); }
    tween(320, (t) => { s.hop = Math.sin(Math.PI * t) * 4; });
  };
  function stroke(s, down) {
    const now = performance.now(), was = s.pet?.mood;
    if ((s.nap ?? 0) > 0.5) return grumble(s, now);
    if (down) {
      s.pet = { mood: "purr", until: now + 1100 }; purrUntil = now + 1100; startPurr(pitch(s));
      if (was !== "purr") say(s, "Мурр…");
      if (words.filter((w) => w.heart).length < 9) words.push({ heart: 1, x: (s === star ? s.x : s.x - curPan) + (Math.random() - 0.5) * 120 * s.s, y: s.t + 10, sway: Math.random() * 6, born: now, life: 1300 });
    } else {
      hush();
      s.pet = { mood: "hiss", until: now + 1300 };
      if (was !== "hiss" || now - (s.scolded ?? 0) > 1400) { const word = any(SCOLD); s.scolded = now; say(s, word); /[шф]/i.test(word[0]) ? hiss(pitch(s)) : meow(s.look.voice, true); }
    }
  }
  function tap(s) {
    const now = performance.now();
    if ((s.nap ?? 0) > 0.5) {
      grumble(s, now);
      const r = canvas.getBoundingClientRect();
      onSleepTap({ id: s.id, name: s.name, look: s.look, sx: r.left + (s.x / W) * r.width, sy: r.top + (s.t / H) * r.height });
      return;
    }
    s.taps = (s.taps ?? []).filter((t) => now - t < 3000); s.taps.push(now);
    hush();
    const tired = s.taps.length > 4;
    s.pet = { mood: tired ? "hiss" : any(["meow", "meow", "wink", "laugh"]), until: now + 1200 };
    say(s, tired ? ENOUGH : any(HELLO)); meow(s.look.voice, tired);
    tween(380, (t) => { s.hop = Math.sin(Math.PI * t) * (tired ? 4 : 13); });
  }
  /** Чи палець на приймачі: зона трохи більша за малюнок, щоб легко влучити. */
  const onRadio = ([x, y]) => { const [a, b] = radioAt(W); return !star && (stage === "table" || stage === "show") && Math.abs(x - a) < 42 && y > b - 46 && y < b + 32; };
  /** Чи палець на вікні. */
  const onPane = ([x, y]) => stage === "table" && last60 === null && x > pane.x - 6 && x < pane.x + pane.w + 6 && y > pane.y - 10 && y < pane.bottom + 12;
  canvas.addEventListener("pointerdown", (e) => {
    const p = place(e);
    if (canPan() && last60 === null && !alarm && Math.abs(p[1] - 430) < 38) {
      if (p[0] < 48 && pan > 4) { panTouched = true; panTo = null; panVel = -680; return; }
      if (p[0] > W - 48 && pan < maxPan() - 4) { panTouched = true; panTo = null; panVel = 680; return; }
    }
    if (onRadio(p)) {
      const n = toggleRadio(), [a, b] = radioAt(W);
      for (let i = words.length - 1; i >= 0; i--) if (words[i].id === "radio") words.splice(i, 1);
      words.push({ id: "radio", text: n === null ? "Тиша" : SONGS[n][1][0].toUpperCase() + SONGS[n][1].slice(1), x: a, y: b - 50, born: performance.now(), life: 1900 });
      return onSong(n);
    }
    const eater = foodAt(p); if (eater) return eat(eater);
    const s = catAt(p);
    if (!s) {
      if (canPan() && p[1] > 76 && p[1] < tableEdge(W)(p[0]) + 40) {
        hand = { cat: null, x0: p[0], y0: p[1], x: p[0], y: p[1], sum: 0, moved: false, mode: "pan", id: e.pointerId, lastT: performance.now() };
        panVel = 0; panTo = null; canvas.setPointerCapture?.(e.pointerId); return;
      }
      return onPane(p) ? onWindow() : undefined;
    }
    hint = null; if (s !== star) onTouch(s.id);
    hand = { cat: s, x0: p[0], y0: p[1], x: p[0], y: p[1], sum: 0, moved: false, mode: null, id: e.pointerId, lastT: performance.now() };
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = place(e);
    if (!hand || hand.id !== e.pointerId) { if (e.pointerType === "mouse") canvas.style.cursor = onRadio(p) || foodAt(p) ? "pointer" : catAt(p) ? "grab" : onPane(p) ? "pointer" : ""; return; }
    if (hand.mode === null && canPan() && Math.hypot(p[0] - hand.x0, p[1] - hand.y0) > 10) {
      if (Math.abs(p[0] - hand.x0) > Math.abs(p[1] - hand.y0)) { hand.mode = "pan"; panTouched = true; panTo = null; panVel = 0; }
      else hand.mode = "cat";
    }
    if (hand.mode === "pan") {
      const now = performance.now(), dt = Math.max(8, now - hand.lastT), dx = p[0] - hand.x;
      if (Math.abs(p[0] - hand.x0) > 6) { hand.moved = true; panTouched = true; }
      pan = Math.max(0, Math.min(maxPan(), pan - dx)); panVel = (-dx / dt) * 1000;
      hand.x = p[0]; hand.lastT = now; return;
    }
    const dy = p[1] - hand.y; hand.y = p[1];
    hand.sum = Math.sign(dy) === -Math.sign(hand.sum) ? dy : hand.sum + dy; // змінили напрямок: рахуємо спочатку
    if (Math.abs(hand.sum) > 14) { const s = hand.cat; hand.moved = true; if (s) stroke(s, hand.sum > 0); hand.sum = 0; }
  });
  const letGo = (e) => {
    if (!hand || hand.id !== e.pointerId) return;
    const h = hand; hand = null;
    if (h.mode === "pan") { if (!h.moved && e.type === "pointerup" && !h.cat && onPane([h.x0, h.y0])) onWindow(); return; }
    const s = h.cat; if (s && !h.moved && e.type === "pointerup") tap(s);
    if (s && s !== star && (h.moved || e.type === "pointerup")) onTouch(s.id, h.moved ? "pet" : "poke");
  };
  canvas.addEventListener("pointerup", letGo); canvas.addEventListener("pointercancel", letGo);
  canvas.addEventListener("wheel", (e) => { if (!canPan()) return; panTouched = true; panTo = null; panVel += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 5; }, { passive: true });

  function drawScrollCues(sec, now, vp) {
    if (!canPan() || last60 !== null || alarm) return;
    const lim = maxPan(); if (lim <= 4) return;
    const progress = Math.max(0, Math.min(1, vp / lim)), since = (now - panSince) / 1000, pulse = panTouched || calm ? 0 : Math.sin(sec * 5) * 4, ay = 430;
    if (vp > 8) { const ax = 24 - pulse * 0.5; view.save(); view.globalAlpha = panTouched ? 0.72 : 0.96; O(view, ax, ay, 19, 19, "#ffffff", 2.6, "#0f0e0f"); path(view, `M${ax + 3},${ay - 7} L${ax - 4},${ay} L${ax + 3},${ay + 7}`, null, 3, "#0f0e0f"); view.restore(); }
    if (vp < lim - 8) { const ax = W - 24 + pulse * 0.5; view.save(); view.globalAlpha = panTouched ? 0.72 : 0.96; O(view, ax, ay, 19, 19, "#ffc93c", 2.6, "#0f0e0f"); path(view, `M${ax - 3},${ay - 7} L${ax + 4},${ay} L${ax - 3},${ay + 7}`, null, 3, "#0f0e0f"); view.restore(); }
    const barW = Math.min(220, W - 110), barX = W / 2 - barW / 2, barY = 72;
    B(view, barX, barY, barW, 12, "rgba(15,14,15,0.48)", 0, 6);
    const thumbW = Math.max(30, barW * (W / (W + lim)));
    B(view, barX + progress * (barW - thumbW), barY + 2, thumbW, 8, "#ffc93c", 0, 4);
    if (!panTouched && since < 3.6) {
      view.save(); view.globalAlpha = since > 2.8 ? Math.max(0, 1 - (since - 2.8) / 0.8) : 1;
      view.font = "800 13px Rubik, sans-serif"; const text = "Гортайте друзів ◀ ▶", w = view.measureText(text).width + 24, h = 26;
      B(view, W / 2 - w / 2, 92, w, h, "#ffffff", 2.4, 13, "#0f0e0f");
      view.fillStyle = "#0f0e0f"; view.textAlign = "center"; view.fillText(text, W / 2, 109);
      view.restore();
    }
  }

  /* Підказка: ваша лапа гладить найближчого кота, а він каже, що це приємно */
  function drawHint(now) {
    const s = hint && seats.find((x) => x.id === hint.id), t = hint ? (now - hint.born) / 4200 : 1;
    if (!s || t >= 1) { hint = null; return; }
    const e = (t * 2) % 1, y = s.t + s.s * (20 + 190 * ease(Math.min(1, e * 1.25))), alpha = Math.min(1, t * 9, (1 - t) * 6) * (e > 0.86 ? (1 - e) / 0.14 : Math.min(1, e * 9));
    if (e < 0.8) s.pet = { mood: "purr", until: now + 260 };
    view.save(); view.globalAlpha = alpha; on(view, null, () => drawReach(view, hint.look, s.x - curPan + 14 * s.s, y, -0.32, s.s * 1.15)); view.restore();
  }
  /* Біля вікна: котик пірнає під стіл, виринає під вікном і стоїть спиною до нас. Під час тривоги присідають, в останню хвилину вертаються за стіл */
  function walkers() {
    const can = stage === "table" && last60 === null;
    for (const w of watchers) { const to = can && w.stay ? 1 : 0, was = w.p; w.p = calm ? to : Math.min(1, Math.max(0, w.p + Math.sign(to - w.p) * Math.min(Math.abs(to - w.p), 0.04))); const now = performance.now(); if (w.p === 1 && !w.mine && !gazing && !alarm && now > nextCall) { nextCall = now + 7000; say(w, any(["Ходи до вікна!", "Там такі зорі!", "Ого, як гарно!", "Іди сюди!"])); const call = words[words.length - 1]; call.life = 2400; call.y = Math.max(call.y, (104 * H) / innerHeight); } const s = seats.find((x) => x.id === w.id); if (s) s.away = Math.max(s.away, Math.min(1, w.p * 2)); }
    watchers = watchers.filter((w) => w.stay || w.p > 0);
    const n = watchers.length, s = n > 3 ? 0.27 : 0.34, gap = Math.min(82, (pane.w - 56) / Math.max(1, n - 0.4));
    watchers.forEach((w, i) => { const x = pane.x + pane.w / 2 - (pane.wide ? 0 : 10) + (i - (n - 1) / 2) * gap; w.x = w.p < 0.5 ? x : w.x + (x - w.x) * 0.15; w.s = s; w.hop = 0; w.t = pane.bottom - Math.min(94, pane.h * 0.78) + (n > 2 && i % 2 ? 26 : 0) + duckAt(alarm ? (performance.now() - alarm) / 1000 : -1) * (Math.min(94, pane.h * 0.78) + 12) + (1 - ease(Math.max(0, w.p * 2 - 1))) * 330; });
  }
  function drawWatchers(sec) { const low = duckAt(alarm ? (performance.now() - alarm) / 1000 : -1); for (const w of watchers) if (w.p > 0.5) { if (low > 0.05 && w.p > 0.9) for (const d of [-1, 1]) on(view, null, () => drawPaw(w.look, w.x + d * 104 * w.s, pane.bottom - 1 + (1 - low) * 26, w.s)); view.save(); view.translate(w.x, w.t + (calm ? 0 : Math.sin(sec * 1.4 + w.x) * 0.8)); view.scale(w.s, w.s); drawBackCat(view, w.look, calm ? 0 : Math.sin(sec * 2 + w.x)); view.restore(); } }
  const ASK = 9000, LEAD = 6000, SOON = 6000, SIREN = 5400; // сирена випереджає шахеда: біля вікна (щоб устигнути спитати) і за столом; коли тривога після приходу; коли повторити запис сирени
const CALL = 0.75, FIGHT = 0.58; // гучність сирени: звичайна тривога і бій. На рівні голосів і «пуху» (власник 30.12: жоден звук не має лякати)
  let siren = 0;
  let last = 0, quiet = -1e9, raids = true, truce = false, clap = 0, heard = 0; // clap: коли почали плескати, heard: яку частину тривоги вже чути
  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < 30 || document.hidden) return; // близько 30 кадрів: плавно й не гріє телефон
    last = now;
    if (purrUntil && now > purrUntil) hush();
    view.setTransform(k, 0, 0, k, 0, 0);
    view.clearRect(0, 0, W, H); // тло дає сторінка: у кожного екрана свій колір
    if (stage === "home") return drawWelcome(now / 1000);
    if (star) {
      drawStar(now); drawWords(now);
      for (const f of flying) f(now);
      return;
    }
    if (stage !== "table") { alarm = 0; nextAlarm = now + 9000; } // перша тривога не раніше, ніж за 9 с за столом
    if (!["table", "show", "night"].includes(stage)) return;
    // Час від часу за вікном збивають шахед, і коти обіймаються. Лише поки чекаємо: не в останню хвилину й не під час показу
    if (stage !== "table" || last60 !== null || calm || !raids || truce) { alarm = 0; nextAlarm = now + 9000; }
    else if (!alarm && now > nextAlarm && !hand && !hint) { alarm = now + (gazing === "far" ? ASK : LEAD); alarmSide = Math.random() < 0.5 ? -1 : 1; }
    let at0 = alarm ? (now - alarm) / 1000 : -1;
    if (at0 > ALARM.end) { alarm = 0; at0 = -1; quiet = now; nextAlarm = now + 32000 + Math.random() * 22000; }
    const part = truce ? 1 : !alarm ? 0 : at0 < ALARM.hit ? 1 : 2; // 1: тривога (і весь час, поки збивають біля вікна), 2: збили
    if (part !== heard) { heard = part; siren = now; part ? part === 1 ? alarmSound("alarm", truce ? FIGHT : CALL) : alarmSound("puff") : quietScene(); }
    else if (part === 1 && now - siren > SIREN && at0 < 0.6) { siren = now; alarmSound("alarm", truce ? FIGHT : CALL); } // FIGHT: у бою сирена така ж тиха, як вибухи
    if (gazing === "far") { walkers(); return; } // стіл не видно, але тривога йде своїм часом
    const smooth = (a, b) => { const t = Math.min(1, Math.max(0, (at0 - a) / (b - a))); return t * t * (3 - 2 * t); };
    // Хто пішов до вашого котика: поки його немає, за столом порожнє місце
    for (const s of seats) { const t = s.trip ? (now - s.trip) / TRIP : 1; if (t >= 1) s.trip = null; s.away = t < 1 ? awayAt(t) : 0; }
    walkers();
    const hug = at0 < 0 ? 0 : smooth(1.9, 2.8) * (1 - smooth(ALARM.end - 1.2, ALARM.end - 0.1));
    if (hug || seats.some((s) => s.dir)) pairUp();
    const final = last60 !== null && stage === "table", sparks = [], left60 = final ? Math.min(1, Math.max(0, (last60 - Math.min(1, (now - since) / 1000)) / 60)) : 0;
    low += ((final ? 1 : 0) - low) * (calm ? 1 : 0.12);
    if (!final) lit = 0; else if (!lit) lit = now;
    for (const s of seats) s.t = s.t0 + (s.t1 - s.t0) * low;
    const jump = (i) => { const t = (now - pop[i]) / 520; return t < 1 ? Math.sin(t * Math.PI * 3) * (1 - t) ** 2 : 0; }; // річ, яку щойно змінили, підстрибує
    view.drawImage(room, 0, 0, W, H); drawLive(view, style[0], pane, calm ? 1.9 : now / 1000);
    const target = seats.find((s) => s.id === focus), sec = now / 1000;
    const c0 = clap ? (now - clap) / CLAP : 1, bravo = c0 < 1 && !hug && stage === "table" ? ramp(c0, 0, 0.14) * (1 - ramp(c0, 0.84, 1)) : 0;
    if (c0 >= 1) clap = 0;
    on(view, null, () => {
      drawSky(view, pane, calm ? 1.9 : sec, calm, at0, alarmSide);
      view.drawImage(front, 0, 0, W, H); drawFront(view, style[0], pane, calm ? 1.9 : sec, W); drawWatchers(sec);
      view.save(); view.translate(treeAt(W), 560); view.rotate(jump(2) * 0.16); view.translate(-treeAt(W), -560); view.drawImage(plant, 0, 0, W, H); view.restore();
      treeLights.forEach((b, i) => sparkle(b, calm ? 0.7 : 0.5 + 0.5 * Math.sin(sec * 2.3 + i * 1.7)));
    });
    const lim = maxPan();
    if (lim <= 0) { pan = panVel = 0; panTo = null; }
    else if (panTo !== null) { pan += (panTo - pan) * (calm ? 1 : 0.16); if (Math.abs(panTo - pan) < 1) { pan = panTo; panTo = null; } }
    else if (!hand || hand.mode !== "pan") { const dt = Math.min(0.05, (now - (panLast || now)) / 1000); pan += panVel * dt; panVel *= Math.pow(0.04, dt); if (Math.abs(panVel) < 4) panVel = 0; pan = Math.max(0, Math.min(lim, pan)); }
    panLast = now; const vp = viewPan(now); curPan = vp;
    const edgeFn = tableEdge(W), edgeAt = (x) => edgeFn(Math.max(0, Math.min(W, x)));
    const arms = (row) => on(view, null, () => { if (hug > 0.25) for (const s of seats) if (s.row === row && s.dir) { const sx = s.x - vp; if (sx < -95 || sx > W + 95) continue; view.save(); view.translate(sx + s.dir * hug * s.near, s.t - s.hop); view.scale(s.s, s.s); drawHug(s.look, s.dir, 66 + (s.gap / s.s - 2 * s.near * s.both / s.s - 106) * hug, s.dir > 0 ? 190 : 232); view.restore(); } });
    let row = null, naps = [], spoken = [];
    for (const [cid, c] of chats) if (now - c.born > c.life) chats.delete(cid);
    for (const s of [...seats].sort((a, b) => b.row - a.row || Math.abs((b.x - vp) - W / 2) - Math.abs((a.x - vp) - W / 2))) {
      if (row !== null && row !== s.row) arms(row);
      row = s.row;
      const sx = s.x - vp;
      if (s.away >= 1 || sx < -95 || sx > W + 95) continue; // пішов або за межами екрана: не малюємо
      if (now > s.next + 140) s.next = now + 2200 + Math.random() * 4500;
      const up = s.hop + (calm ? 0 : Math.sin(sec * 1.3 + s.phase) * 0.8), at = at0 >= 0 && at0 < ALARM.calm ? [W / 2, 195] : target && target !== s ? [target.x - vp, target.t] : final ? [W / 2, 90] : [W / 2, mine ? 760 : HAT], dx = at[0] - sx, dy = at[1] - s.t - s.s * 70, d = Math.hypot(dx, dy) || 1;
      const pet = s.pet && now < s.pet.until ? s.pet : null, m = s.meal && at0 < 0 ? mealAt((now - s.meal) / 1000) : null, sp = stage === "table" && !final && at0 < 0 ? chats.get(s.id) : null;
      const wAt = washing.get(s.id), wP = wAt ? (now - wAt) / 3600 : -1;
      if (wP >= 1) washing.delete(s.id);
      const giggling = now < giggleUntil && giggleWho && s.id !== giggleWho && !(s.nap > 0.4) && !s.away && at0 < 0;
      const mood = wP >= 0 && wP < 1 ? "purr" : giggling ? "laugh" : (now < giggleUntil && s.id === giggleWho) ? "wide" : pet ? pet.mood : sp ? sp.mood : m?.mood ? m.mood : at0 >= 0 ? (at0 < 0.7 ? null : at0 < ALARM.calm ? "wide" : at0 < ALARM.end - 0.6 ? "purr" : null) : last60 !== null && last60 <= 10 ? "wide" : bravo > 0.2 ? (s.phase % 3 === 0 ? "laugh" : "purr") : s.mood;
      if (sp) spoken.push([sx, s.t - up + 118 * s.s, sp]);
      if (!pet) s.pet = null;
      // Пише побажання: олівець ховається на час тривоги, оплесків, останньої хвилини й коли кіт кудись пішов
      const writes = stage === "table" && writers.includes(s.id) && !final && at0 < 0 && bravo < 0.05 && !s.trip && !s.away; if (writes && !s.pen) s.penAt = now;
      s.pen = calm ? Number(writes) : Math.min(1, Math.max(0, (s.pen ?? 0) + (writes ? 0.07 : -0.07))); if (s.pen) s.meal = null;
      const asleep = stage === "table" && sleepers.includes(s.id) && !final && at0 < 0 && bravo < 0.05 && !s.trip && !s.away && !s.pen && !(wP >= 0 && wP < 1);
      s.nap = calm ? Number(asleep) : Math.min(1, Math.max(0, (s.nap ?? 0) + (asleep ? 0.05 : -0.08))); if (s.nap > 0.2) s.meal = null;
      const napDrop = s.nap * (14 + (calm ? 0 : Math.sin(sec * 2.1 + s.phase) * 3.5));
      const napTilt = s.nap * (((s.phase % 2 ? 1 : -1) * 0.08) + (calm ? 0 : Math.sin(sec * 2.1 + s.phase) * 0.02));
      const penT = (now - (s.penAt ?? now)) / 1000, face = s.pen > 0.4 && !mood ? penFace(penT) : { look: [dx / d, dy / d] };
      s.puff = (s.puff ?? 0) + ((pet?.mood === "hiss" ? 1 : 0) - (s.puff ?? 0)) * 0.3;
      view.save(); view.translate(sx + (pet && !calm ? (pet.mood === "purr" ? Math.sin(sec * 70) * 0.7 : pet.mood === "hiss" || pet.mood === "grump" ? Math.sin(sec * 55) * 0.9 : 0) : 0) + (s.dir ?? 0) * hug * (s.near ?? 0), s.t - up + napDrop + s.away * (edgeAt(sx) - s.t + 140 * s.s));
      if (napTilt) { view.translate(0, 220 * s.s); view.rotate(napTilt); view.translate(0, -220 * s.s); }
      if (s.dir && hug) { view.translate(0, 300 * s.s); view.rotate(s.dir * hug * 0.07); view.translate(0, -300 * s.s); }
      if (s.puff > 0.02) { view.save(); view.scale(s.s, s.s); on(view, null, () => drawFluff(s.look, s.puff)); view.restore(); }
      view.drawImage(s.sprite, -CAT.half * s.s, -CAT.top * s.s, 2 * CAT.half * s.s, s.height + CAT.top * s.s);
      view.scale(s.s, s.s);
      on(view, null, () => drawFace(s.look, { mood: s.nap > 0.4 && !pet ? null : mood, blink: s.nap > 0.4 || (!calm && now > s.next), look: face.look }));
      const strokes = doodles.get(s.id);
      if (strokes?.length) drawDoodle(view, strokes, wP >= 0 && wP < 1 ? Math.max(0, 1 - wP) : 1);
      if (s.nap > 0.15 && !pet) on(view, null, () => drawSleepFace(view, sleepKind(s.id), sec, s.phase, calm, s.nap));
      if (giggling) {
        const b = calm ? 0 : Math.sin(sec * 18 + s.phase) * 5;
        S(view, `M90,220 Q60,150 18,${128 + b} Q-8,${118 + b} -2,${144 + b} Q14,${174 + b} 56,228 Z`, s.look.col, 8);
        O(view, 6, 136 + b, 26, 20, s.look.col, 8);
      }
      if (wP >= 0 && wP < 1) {
        const a = sec * 9.5, rx = calm ? 0 : Math.cos(a) * 24, ry = calm ? 0 : Math.sin(a) * 18;
        S(view, `M118,220 Q92,138 ${44 + rx},${96 + ry} Q10,${82 + ry} ${12 + rx},${114 + ry} Q28,160 80,226 Z`, s.look.col, 8);
        O(view, 26 + rx, 104 + ry, 30, 23, s.look.col, 8);
        // Мильні бульбашки й блискітки чистоти, що летять угору
        const b1 = (wP * 2.2) % 1, b2 = (wP * 2.2 + 0.45) % 1;
        O(view, 76 + rx * 0.5, 92 - b1 * 64, 13 * (1 - b1 * 0.4), 13 * (1 - b1 * 0.4), "rgba(185,240,255,0.88)", 4);
        O(view, -52 - rx * 0.4, 84 - b2 * 56, 10 * (1 - b2 * 0.4), 10 * (1 - b2 * 0.4), "rgba(185,240,255,0.88)", 3.5);
        S(view, `M${-64},${36 - b1 * 24} l5,-12 l5,12 l12,5 l-12,5 l-5,12 l-5,-12 l-12,-5Z`, "#fff8b8");
        S(view, `M${68},${28 - b2 * 20} l4,-10 l4,10 l10,4 l-10,4 l-4,10 l-4,-10 l-10,-4Z`, "#ffffff");
      }
      if (s.nap > 0.2) naps.push([s, sx, s.t - up + napDrop]);
      s.arm = 0; s.held = null;
      if (s.meal && now - s.meal > MEAL * 1000) s.meal = null;
      if (s.food !== null && s.meal && (stage === "table" || stage === "show") && !final && at0 < 0 && bravo < 0.05) {
        s.arm = sx < W / 2 - 8 ? -1 : 1; // назовні, бо середні сидять попереду й закрили б страву
        if (Math.abs(sx + s.arm * 172 * s.s - W / 2) > W / 2) s.arm *= -1; // не за край екрана
        const [a, b] = drawHeld(view, s.look, s.arm, s.food, m ?? IDLE); s.held = [sx + a * s.s, s.t - up + b * s.s];
      }
      if (s.pen) drawWriter(view, s.look, sx < W / 2 - 8 ? -1 : 1, penT, ease(s.pen), s.row > 0);
      if (final) {
        // Запалюють по черзі від середини. За повним столом лапка з вогником до середини, щоб не виходила за край
        const joy = last60 <= 10, side = sx < W / 2 - 8 ? -1 : 1, on60 = Math.min(1, Math.max(0, (now - lit - 700 - (Math.abs(sx - W / 2) / W) * 2600 - s.row * 420) / 500));
        s.arm = isFull(seats.length, W) ? -side : side;
        const [a, b] = drawWand(view, s.look, s.arm, left60, waveAt(sec, s.phase, last60, calm));
        sparks.push([sx + a * s.s, s.t - up + b * s.s, 88 * Math.max(s.s, 0.3) * (joy ? 1.3 : 1), on60, s.phase]);
      }
      if (bravo > 0.05) on(view, null, () => drawClap(s.look, calm ? 0.2 : 0.5 + 0.5 * Math.sin(sec * 27 + s.phase * 2), bravo));
      view.restore();
    }
    if (row !== null) arms(row);
    for (const [s, nx, ny] of naps) on(view, null, () => drawSleepAbove(view, sleepKind(s.id), nx, ny, s.s, sec, s.phase, calm, s.nap));
    const names = () => { for (const w of watchers) if (w.p > 0.9) label(w); for (const s of [...seats].sort((a, b) => b.row - a.row)) if (s.away < 0.1) label(s.dir && hug ? { ...s, x: s.x + s.dir * hug * s.near * 1.6 } : s, undefined, vp); };
    if (!final) names();
    view.drawImage(table, 0, jump(1) * 16 + (jump(1) ? 3 : 0), W, H);
    on(view, null, () => { for (const s of seats) if (s.row === 0) { const sx = s.x - vp; if (sx < -30 || sx > W + 30) continue; for (const q of [-1, 1]) if (s.arm !== q && !s.pen && !(hug > 0.25 && s.dir === q) && s.away < 0.1 && bravo < 0.05) drawPaw(s.look, ...pawAt(W, { ...s, x: sx }, q), s.s); } });
    if (stage !== "table" || final || alarm || calm) nextMeal = now + 4000;
    else if (now > nextMeal) { nextMeal = now + 9000 + Math.random() * 9000; const free = seats.filter((s) => s.food !== null && !s.away && !s.trip && !s.meal && !s.pet && !s.pen && !(s.nap > 0.2)); if (free.length) eat(any(free)); }
    { const [a, b] = radioAt(W), press = tuner ? pressAt((now - tuner.born) / TRIP) : 0; on(view, null, () => drawRadio(a, b + press * 2.5, radioOn() || !!tuner?.done, calm ? 0.4 : sec, 0.92)); }
    // Опівночі світло гасне, як у першому варіанті: лишаються шапка, гірлянда й конфеті. Зорі лише за вікном
    dark += ((stage === "night" ? 0.74 : final ? (last60 <= 10 ? 0.42 : 0.2) : 0) - dark) * 0.14;
    if (dark > 0.01) { view.fillStyle = `rgba(20,12,52,${dark})`; view.fillRect(0, 0, W, H); }
    if (party) { const t = sec - party; if (t > CONFETTI) party = stage === "night" ? sec : 0; else drawConfetti(view, W, t, calm); }
    if (final) { for (const [x, y, r, power, phase] of sparks) drawSparks(view, k, x, y, r, power, sec, phase, calm); names(); } // світло й імена поверх темряви
    drawHint(now);
    view.save(); view.translate(W / 2, HAT - Math.abs(jump(3)) * 26); view.rotate(jump(3) * 0.35); view.rotate(calm ? 0 : Math.sin(sec * 38) * 0.07 * shake); view.drawImage(hat, -85, -45 - Math.abs(Math.sin(sec * 19)) * 7 * shake, 170, 110); view.restore();
    drawTuner(now, sec);
    for (const [mx, my, sp] of spoken) {
      const age = now - sp.born, rem = sp.life - age;
      const alpha = Math.min(1, age / 180, rem / 500);
      const pop = calm || age >= 220 ? 1 : 0.74 + 0.26 * Math.sin((age / 220) * (Math.PI / 2));
      drawChatBubble(view, W, mx, my, sp.text, sp, { alpha, pop });
    }
    drawScrollCues(sec, now, vp);
    // Гірлянда: по черзі хвиля, перемикання через одну й повільне дихання. Світить і в темряві
    const show = Math.floor(sec / 7) % 3;
    on(view, null, () => lights.bulbs.forEach((b, i) => { const want = calm ? 0.75 : show === 0 ? 0.12 + 0.88 * Math.max(0, Math.sin(sec * 3.2 - i * 0.75)) : show === 1 ? ((i + Math.floor(sec * 1.4)) % 2 ? 1 : 0.1) : 0.55 + 0.4 * Math.sin(sec * 1.5); b.power = (b.power ?? want) + (want - (b.power ?? want)) * 0.22; glowOf(view, style[4], b, i, b.power); }));
    drawWords(now); // поверх гірлянди, щоб репліки читалися
    for (const f of flying) f(now);
  }
  const tween = (ms, step) => new Promise((done) => {
    if (calm) { step(1); return done(); }
    const start = performance.now();
    const f = (now) => { const t = Math.min(1, Math.max(0, (now - start) / ms)); step(t); if (t >= 1) { flying.delete(f); done(); } };
    flying.add(f);
    setTimeout(() => { if (flying.delete(f)) { step(1); done(); } }, ms + 600); // вкладка у фоні не має зупиняти гру
  });
  const fly = (from, to, ms, w0, w1) => tween(ms, (t) => {
    const e = ease(t), x = from[0] + (to[0] - from[0]) * e, y = from[1] + (to[1] - from[1]) * e - Math.sin(Math.PI * e) * 90;
    if (t < 1) on(view, null, () => drawSlip(x, y, w0 + (w1 - w0) * e, e * 7, 0.55 + 0.45 * Math.abs(Math.cos(e * 8))));
  });

  addEventListener("resize", () => { if (Math.abs(innerWidth - (W * innerHeight) / H) > 1 || Math.abs(canvas.height - H * k) > 1) resize(); });
  document.fonts?.load("700 18px Rubik", "Імя").catch(() => {});
  resize();
  requestAnimationFrame(frame);

  return {
    /** Вигляд столу: [кімната, стіл, дерево, шапка, гірлянда], номери з rooms.js. bounce: змінене підстрибує разом із котами. */
    dress(next, bounce) {
      const was = style; style = [...next];
      const wall = was[0] !== style[0];
      if (wall || was[4] !== style[4]) buildRoom();
      if (wall || was[1] !== style[1]) buildTable();
      if (wall || was[2] !== style[2]) buildTree();
      if (was[3] !== style[3]) setCount(count, true);
      if (!bounce || calm) return;
      pop = pop.map((v, i) => (was[i] !== style[i] ? performance.now() : v));
      seats.forEach((s, i) => setTimeout(() => tween(380, (t) => { s.hop = Math.sin(Math.PI * t) * 9; }), (i % 5) * 45));
    },
    setPeople, setCount: (n) => setCount(n),
    /** Який екран малюємо: home, make, table, night, show чи empty. low: панель невисока, тож лапи можна опустити. */
    stage(name, low = true) { if (name !== stage) { party = name === "night" ? performance.now() / 1000 : ["show", "empty"].includes(name) ? party : 0; if (!["table", "show", "night", "make"].includes(name)) stopRadio(); if (heard) { heard = 0; quietScene(); } hint = null; if (tuner && !tuner.done) tuner.turn(); tuner = null; for (const s of seats) { s.trip = null; s.away = 0; } alarm = 0; nextAlarm = performance.now() + 9000; } stage = name; if (name !== "make") star = null; const y = low ? 300 : 235; if (y !== PAWS) { PAWS = y; welcome = null; } },
    /** Показує великого котика, якого зараз збирають. */
    make(look, { edge, head, place, food = null }) {
      const was = star, changed = was && JSON.stringify(was.look) !== JSON.stringify(look);
      star = { id: "maker", hop: 0, mood: null, next: 0, ...was, look, edge, head, place, food };
      const me = star;
      if (changed) tween(260, (t) => { me.hop = Math.sin(Math.PI * t) * 9; });
    },
    /** Остання хвилина: скільки секунд лишилося, або null. Останні десять коти підстрибують на кожну. */
    countdown(n) {
      if (n === last60) return;
      last60 = n; since = performance.now(); if (n !== null) hint = null; // лапа-підказка не заважає вогникам
      if (n !== null && n <= 10) { tween(420, (t) => { shake = (1 - t) * 0.6; }); seats.forEach((s) => tween(380, (t) => { s.hop = Math.sin(Math.PI * t) * 8; })); }
    },
    /** Повний стіл: де над іменами вільне місце для відліку, [верх, розмір цифр] в умовних одиницях. Інакше null. */
    countPlace(n) {
      if (!isFull(seats.length, W)) return null;
      const size = Math.max(13, (13 * H) / innerHeight), top = n <= 10 ? 12 : 72, bottom = Math.min(250, ...seats.filter((s) => Math.abs((s.x - curPan) - W / 2) < 96).map((s) => s.t1 - (nameLift(s.look) - 6) * s.s - size * 1.6 - 10));
      const font = Math.min(n <= 10 ? 190 : 104, (bottom - top) / 0.8);
      return [(top + bottom) / 2 - font * 0.49, font];
    },
    /** Показати, що котів можна гладити. look: ваш котик, бо лапа ваша. */
    hint(look) { const s = seats.filter((x) => x.row === 0).sort((a, b) => Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2))[0]; if (!s || hint || s.trip || star || alarm || last60 !== null) return false; hint = { id: s.id, look, born: performance.now() }; say(s, "Погладь мене"); words[words.length - 1].life = 3800; return true; },
    onTouch(f) { onTouch = f; },
    onWindow(f) { onWindow = f; },
    /** Хто біля вікна: [{ id, name, look, mine }]. */
    watchers(all) { const list = [...all].sort((a, b) => (b.mine ? 1 : 0) - (a.mine ? 1 : 0)).slice(0, pane.wide ? 7 : 4); for (const w of watchers) w.stay = list.some((x) => x.id === w.id); for (const x of list) { const w = watchers.find((y) => y.id === x.id); if (w) Object.assign(w, x); else watchers.push({ ...x, stay: true, p: 0, x: 0, t: 999, s: 0.34, hop: 0 }); } },
    /** Ви самі біля вікна: true підходите, "far" стіл не видно, false за столом. Повертає середину вікна у частках екрана. */
    gaze(v) { if (v === "far") nextAlarm = Math.min(nextAlarm, Math.max(quiet + 25000, performance.now() + SOON)); gazing = v; if (v) { hint = null; hand = null; hush(); } return [(pane.x + pane.w / 2) / W, (pane.y + pane.h / 2) / H]; },
    alarmAt: () => { const t = alarm ? (performance.now() - alarm) / 1000 : -1; return [t, alarmSide, Boolean(alarm) && t < 0]; }, // третє: сирена вже є, шахеда ще немає
    /** Ви перемкнули приймач: номер мелодії або null, коли вимкнули. */
    onSong(f) { onSong = f; },
    /** Кіт друга йде до вашого: пірнає під стіл. radio: { text, turn } якщо він іде до приймача; turn спрацює, коли натисне. Повертає час початку або null, якщо зараз не може: ви саме гладите його або всі обіймаються. */
    leaveSeat(id, radio) {
      const s = seats.find((x) => x.id === id), now = performance.now();
      if (!s || s.away || alarm || hint || hand?.cat.id === id) return null;
      nextAlarm = Math.max(nextAlarm, now + TRIP + 4000); s.pet = null; s.trip = now; if (radio) tuner = { ...radio, look: s.look, born: now };
      for (let i = words.length - 1; i >= 0; i--) if (words[i].id === id) words.splice(i, 1);
      return now;
    },
    /** Котик у конструкторі нявкає обраним голосом. */
    sing() { if (star) star.sing = performance.now() + 520; },
    /** Показувати тривогу за вікном чи ні. */
    raids(yes) { raids = yes; if (!yes) alarm = 0; },
    /** Поки збивають шахедів біля вікна, звичайна тривога чекає, а сирена лунає. Збили: тиша й довша пауза. */
    truce(yes) { if (truce && !yes) { quiet = performance.now(); nextAlarm = quiet + 45000 + Math.random() * 20000; } truce = yes; if (yes) alarm = 0; },
    /** Коти плескають тому, хто кинув записку. Лише на його екрані. */
    applaud() {
      const here = seats.filter((s) => !s.trip);
      if (!here.length || stage !== "table" || last60 !== null || alarm) return; // під час тривоги лапки зайняті обіймами, тож тихо
      hint = null; clap = performance.now(); nextAlarm = Math.max(nextAlarm, clap + CLAP + 3000); applause();
      say(any(here.filter((s) => s.row === 0)) ?? here[0], any(BRAVO));
    },
    rattle: () => tween(1300, (t) => { shake = 1 - t; }),
    /** Хто з друзів зараз пише побажання: номери. */
    writers(ids) { writers = ids; },
    /** Хто з друзів зараз спить (відійшов): номери. */
    sleepers(ids) { sleepers = ids; },
    /** Малюнки фломастером на обличчях котиків: Map(id -> strokes). */
    doodles(map) { doodles = map; },
    /** Усі котики за столом хихочуть («хі-хі-хі» і лапка до рота). */
    giggle(who) {
      giggleWho = who; giggleUntil = performance.now() + 4200;
      const lines = ["Хі-хі-хі! 🤭", "Ха-ха! 😂", "Ой, не можу!"];
      seats.filter((s) => s.id !== who && !s.away && !(s.nap > 0.4)).slice(0, 3).forEach((s, i) => setTimeout(() => say(s, lines[i % lines.length]), i * 320));
    },
    /** Миле вмивання лапкою, яке бачать усі за столом. */
    wash(id) { const s = seats.find((x) => x.id === id); washing.set(id, performance.now()); if (s) say(s, "Вмивається…"); },
    /** Репліка котика в чаті: кольорова плашка біля рота на ~6 секунд. */
    sayChat(id, text) {
      const s = seats.find((x) => x.id === id);
      if (!s || s.away || stage !== "table" || last60 !== null) return;
      chats.set(id, { text, ...classifyChat(text), born: performance.now(), life: CHAT_LIFE });
      tween(360, (t) => { s.hop = Math.sin(Math.PI * t) * 9; });
    },
    /** Коли натиснули на сплячого котика. */
    onSleepTap(f) { onSleepTap = f; },
    /** Друг дописав: його записка летить у шапку. */
    async threw(id) { const s = seats.find((x) => x.id === id); if (!s || s.away || stage !== "table" || last60 !== null || gazing) return; await fly([s.x - curPan, s.t + 225 * s.s], [W / 2, HAT - 6], 1000, 48 * s.s, 11); s.pet = { mood: "purr", until: performance.now() + 1100 }; },
    throwIn: () => fly([W / 2, 720], [W / 2, HAT - 6], 800, 60, 11),
    calmDown() { turn++; last60 = null; star = null; focus = null; mine = false; for (const s of seats) s.mood = null; },
    /** Листочок летить до учасника, і його кіт широко відкриває очі. Ваш листочок (місця за столом немає) здивовано читають усі. */
    async deal(id) {
      turn++;
      for (const s of seats) s.mood = null;
      const s = seats.find((x) => x.id === id);
      focus = s ? id : null; mine = !s;
      let targetPan = curPan;
      if (s && canPan()) { panTouched = true; panVel = 0; targetPan = Math.max(0, Math.min(maxPan(), s.x - W / 2)); panTo = targetPan; }
      if (s) tween(420, (t) => { s.hop = Math.sin(Math.PI * t) * 12; });
      await fly([W / 2, HAT - 10], s ? [s.x - targetPan, s.t + s.s * 230] : [W / 2, 730], 850, 11, s ? 15 : 60);
      for (const x of s ? [s] : seats) x.mood = "wide";
    },
    /** Спершу реагує той, хто отримав, а за мить підхоплює весь стіл, кожен по-своєму. */
    react(id, seed) {
      const now = turn, s = seats.find((x) => x.id === id);
      if (s) s.mood = REACTIONS[hash(seed) % REACTIONS.length];
      seats.filter((x) => x !== s).forEach((x, i) => setTimeout(() => {
        if (now !== turn) return; // уже летить наступний листочок
        x.mood = TOGETHER[hash(seed + x.id) % TOGETHER.length];
        tween(360, (t) => { x.hop = Math.sin(Math.PI * t) * 9; });
      }, (s ? 700 : 0) + i * 110));
    },
  };
}
