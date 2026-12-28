// Жива сцена: хто де сидить, куди дивиться, як летить листочок. Не знає правил гри і не чіпає базу.
import { on, ALARM, ARM_TOP, ARM_WIDTH, ARMS, CAT, SCALE, catSide, drawAlarm, drawArm, drawBursts, drawCat, drawFace, drawFireworks, drawFluff, drawGarland, drawHeart, drawHat, drawHatTop, drawHug, drawPaw, drawSlip, drawTable, drawTree, drawWindow, garland, glow, nameLift, pawAt, sparkle, tableEdge, treeAt, windowsAt } from "./paint.js";
import { hash } from "./cats.js";
import { MAX_CATS } from "./fair.js";
import { hiss, meow, startPurr, stopPurr } from "./sound.js";

const H = 844; // висота сцени в умовних одиницях, ширина залежить від екрана
const HAT = 544;
const BIG = 1.22; // розмір лап на першій сторінці
const HELLO = ["Няв!", "Няв?", "Мур?", "Привіт!"], SCOLD = ["Шшш!", "Ей, не туди!", "Проти шерсті?!", "Фррр!"], ENOUGH = "Досить лоскотати!";
const TIGHT = ["Тіснувато…", "Дихаємо по черзі", "Фух…", "Чия це лапа?", "Зате тепло!", "Втягни пузо!"]; // за повним столом
const TOGETHER = ["laugh", "love", "laugh", "cool", "wink", "meow", "laugh"]; // як підхоплює стіл
const REACTIONS = ["laugh", "love", "laugh", "cool", "laugh", "cry", "grump"]; // радісних більше
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/** Розсадка рядами: задні вище, передні біля столу. s: розмір кота, t: висота маківки. */
export function seat(n, W) {
  if (!n) return [];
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
/** Ваш котик визирає з-за стікера. */
export const buddy = (look) => picture(116, 86, "", (g) => {
  g.save(); g.beginPath(); g.rect(0, 0, 116, 74); g.clip(); whole(g, look, 58, 37, 0.3, [-0.4, -0.6]); g.restore();
  for (const k of [-1, 1]) drawPaw(look, 58 + k * 25, 75, 0.33); // лапки лежать на краю стікера
});
/** Трійця котів для картки столу. */
export const trio = (list) => picture(300, 112, "", (g) => [[232, 0], [62, 1], [148, 2]].forEach(([x, i]) => whole(g, list[i], x, 46, 0.34)));
// Яку частину кота видно на картинці вибору: лівий край, верх, ширина, висота
const PART_VIEW = { size: [-250, -60, 500, 760], coat: [-150, -52, 300, 430], eyes: [-112, 0, 224, 150], whisk: [-190, 20, 380, 220], hat: [-125, -122, 250, 190] };
export const thumb = (look, part) => { const [x, y, w, h] = PART_VIEW[part], s = 100 / w; return picture(100, h * s, "", (g) => whole(g, look, -x * s, -y * s, s)); };

export function createScene(canvas) {
  const view = canvas.getContext("2d");
  let W = 390, k = 1, room, lights, table, hat, count = 0, seats = [], people = [], key = "", focus = null, shake = 0, dark = 0, last60 = null;
  let alarm = 0, nextAlarm = 0, alarmSide = 1; // тривога за вікном: коли почалася й коли наступна
  let turn = 0; // який листочок зараз показуємо
  const flying = new Set();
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
    lights = garland(W, Math.max(62, 66 / scale));
    room = layer(W, H, 29, () => { for (const x of windowsAt(W)) drawWindow(x, 113); drawGarland(lights); treeLights = drawTree(treeAt(W), W > 700 ? 150 : 128, W > 700 ? 1.5 : 1); });
    welcome = big = null;
    key = ""; setPeople(people, looks); setCount(count, true);
  }
  function setPeople(list, cats) {
    people = list; looks = cats;
    const now = JSON.stringify([list, list.map((p) => cats.get(p.id))]);
    if (now === key) return;
    key = now;
    const old = new Map(seats.map((s) => [s.id, s])), edge = tableEdge(W);
    seats = seat(list.length, W).map((c, i) => {
      const p = list[i], look = cats.get(p.id), h = hash(p.id), height = Math.max(edge(c.x - 235 * c.s), edge(c.x + 235 * c.s)) + 8 - c.t; // аж за край столу
      return { ...c, id: p.id, name: p.name, look, height, mood: null, hop: 0, next: 1500 + (h % 4000), phase: h % 7, ...pick(old.get(p.id)),
        sprite: layer(2 * CAT.half * c.s, height + CAT.top * c.s, h, (g) => { g.scale(c.s, c.s); g.translate(CAT.half, CAT.top); drawCat(look); }) };
    });
    table = layer(W, H, 41, () => drawTable(W, H));
  }
  /** Хто з ким обіймається: сусіди в ряду парами, непарний крайній горнеться до пари. dir: куди хилиться, near: наскільки. */
  function pairUp() {
    for (const r of new Set(seats.map((s) => s.row))) {
      const line = seats.filter((s) => s.row === r).sort((a, b) => a.x - b.x);
      line.forEach((s, i) => {
        const trio = line.length % 2 === 1 && i >= line.length - 3, j = trio ? i - (line.length - 3) : i % 2, friend = line.length < 2 ? null : trio ? (j === 1 ? null : line[line.length - 2]) : line[j ? i - 1 : i + 1];
        s.dir = friend ? Math.sign(friend.x - s.x) : 0; s.gap = friend ? Math.abs(friend.x - s.x) : 0; s.both = trio ? 0.5 : 1; s.near = Math.min(22 * s.s + Math.max(0, s.gap - 300 * s.s) * 0.4, s.gap * 0.3);
      });
    }
  }
  /* Повний стіл: котам тісно, але ніхто не штовхається. Вони втиснуті боками й дихають по черзі: один роздувся,
     сусідів сплюснуло. Інколи хтось витягується вгору ковтнути повітря. push: зсув, flat: сплюснуло, rise: витягнувся */
  let gulp = null, nextGulp = 0, tight = 0;
  function squeeze(now, on) {
    tight += ((on ? 1 : 0) - tight) * 0.06;
    if (!on) { gulp = null; nextGulp = now + 1500; }
    else if (!gulp && now > nextGulp) {
      const who = [any(seats), any(seats)].sort((a, b) => a.row - b.row)[0];
      gulp = { who, born: now };
      if (words.length < 3) say(who, any(TIGHT));
    }
    if (gulp && now - gulp.born > 2600) { gulp = null; nextGulp = now + 900 + Math.random() * 1800; }
    for (const s of seats) { s.push = s.flat = s.lean = s.rise = 0; s.crush = null; }
    if (tight < 0.01) return;
    for (const r of new Set(seats.map((s) => s.row))) {
      const line = seats.filter((s) => s.row === r).sort((a, b) => a.x - b.x), up = gulp && line.includes(gulp.who) ? line.indexOf(gulp.who) : -1;
      const pull = up < 0 ? 0 : Math.sin(Math.PI * Math.min(1, (now - gulp.born) / 2600)) ** 0.7;
      line.forEach((s, i) => {
        const breath = Math.sin(now / 760 + r * 1.3 + i * Math.PI); // сусіди дихають навпаки
        s.flat = -0.05 - 0.13 * breath; // менше нуля: роздувся й притис сусідів
        s.push = (W / 2 - s.x) * 0.1;
        s.lean = (i % 2 ? -1 : 1) * 0.045 + 0.012 * breath; // голова до голови
        if (i === up) { s.rise = 62 * pull; s.flat += (0.28 - s.flat) * pull; s.lean *= 1 - pull; s.crush = "meow"; }
        else if (up >= 0 && Math.abs(i - up) === 1) { s.push += (i - up) * -9 * s.s * pull; s.crush = "purr"; }
        s.push *= tight; s.flat *= tight; s.lean *= tight; s.rise *= tight * s.s;
      });
    }
  }
  const pick = (o) => (o ? { mood: o.mood, next: o.next, pet: o.pet, taps: o.taps } : {});
  function setCount(n, force) { if (n === count && !force) return; count = n; hat = layer(170, 110, 77, () => drawHat(85, 45, n)); }

  // Ім'я на білій плашці
  function label(s, size = Math.max(13, (13 * H) / innerHeight)) {
    const max = Math.max(60, 262 * s.s);
    let text = s.name;
    view.font = `700 ${size}px Rubik, sans-serif`;
    if (view.measureText(text).width > max) { while (text.length > 2 && view.measureText(text + "…").width > max) text = text.slice(0, -1); text += "…"; }
    const w = view.measureText(text).width + size * 1.4, h = size * 1.6, y = s.t - (nameLift(s.look) - 6) * s.s - s.hop - h;
    view.textAlign = "center"; view.fillStyle = focus !== null && s.id === focus ? "#ffc93c" : "#ffffff"; view.beginPath(); view.roundRect(s.x - w / 2, y, w, h, h / 2); view.fill(); view.fillStyle = "#0f0e0f"; view.fillText(text, s.x, y + size * 1.16);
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
    const pet = c.pet && now < c.pet.until ? c.pet : (c.pet = null), mood = pet ? pet.mood : c.mood;
    c.puff = (c.puff ?? 0) + ((pet?.mood === "hiss" ? 1 : 0) - (c.puff ?? 0)) * 0.3;
    view.save(); view.beginPath(); view.rect(0, 0, W, c.line + 40); view.clip(); // нижче панелі кота не видно
    view.translate(c.x + (pet && !calm && pet.mood !== "meow" ? Math.sin(sec * 60) * 0.9 : 0), c.t - c.hop);
    if (c.puff > 0.02) { view.save(); view.scale(goal, goal); on(view, null, () => drawFluff(c.look, c.puff)); view.restore(); }
    view.drawImage(big.sprite, -CAT.half * goal, -CAT.top * goal, 2 * CAT.half * goal, H);
    view.scale(goal, goal); on(view, null, () => drawFace(c.look, { mood, blink: !calm && now > c.next, look: calm ? [0, 0.3] : [Math.sin(sec * 0.6) * 0.5, 0.3] }));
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
      const half = view.measureText(w.text).width / 2 + 11, h = size + 13, x = Math.max(half + 4, Math.min(W - half - 4, w.x)), y = w.y - 7 * ease(Math.min(1, t * 5)), a = x - half, b = y - h, r = 11;
      view.beginPath(); view.moveTo(a + r, b); view.arcTo(a + 2 * half, b, a + 2 * half, y, r); view.arcTo(a + 2 * half, y, a, y, r); view.lineTo(w.x + 7, y); view.lineTo(w.x, y + 9); view.lineTo(w.x - 6, y); view.arcTo(a, y, a, b, r); view.arcTo(a, b, a + r, b, r); view.closePath();
      view.fillStyle = "#fffdf5"; view.strokeStyle = "#0f0e0f"; view.lineWidth = 2.6; view.lineJoin = "round"; view.stroke(); view.fill(); view.fillStyle = "#0f0e0f"; view.fillText(w.text, x, y - 11); view.restore();
    }
  }
  const say = (s, text) => { for (let i = words.length - 1; i >= 0; i--) if (words[i].id === s.id && words[i].text) words.splice(i, 1); words.push({ id: s.id, text, x: s.x, y: s.t - (nameLift(s.look) + 14) * s.s - 14, born: performance.now(), life: 1500 }); };

  /* Дотики до котів: торкнулися, погладили вниз за шерстю або вгору проти шерсті */
  let hand = null, purrUntil = 0; // муркотіння зупиняється саме, навіть якщо кіт пішов або вкладку сховали
  const hush = () => { purrUntil = 0; stopPurr(); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) hush(); });
  const pitch = (s) => 0.85 + (hash(s.id) % 40) / 100, any = (list) => list[Math.floor(Math.random() * list.length)];
  const place = (e) => [(e.clientX * W) / innerWidth, (e.clientY * H) / innerHeight];
  /** Який кіт під пальцем. Передні коти перші, стіл котів закриває. */
  function catAt([x, y]) {
    if (star) { const v = (y - star.t) / star.s; return v > (star.look.hat ? -100 : -45) && Math.abs(x - star.x) / star.s < catSide(star.look.size, v) ? star : null; }
    if ((stage !== "table" && stage !== "show") || y > tableEdge(W)(x)) return null;
    return [...seats].sort((a, b) => a.row - b.row).find((s) => { const v = (y - s.t) / s.s; return v > (s.look.hat ? -100 : -45) && Math.abs(x - s.x) / s.s < catSide(s.look.size, v); }) ?? null;
  }
  function stroke(s, down) {
    const now = performance.now(), was = s.pet?.mood;
    if (down) {
      s.pet = { mood: "purr", until: now + 1100 }; purrUntil = now + 1100; startPurr(pitch(s));
      if (was !== "purr") say(s, "Мурр…");
      if (words.filter((w) => w.heart).length < 9) words.push({ heart: 1, x: s.x + (Math.random() - 0.5) * 120 * s.s, y: s.t + 10, sway: Math.random() * 6, born: now, life: 1300 });
    } else {
      hush();
      s.pet = { mood: "hiss", until: now + 1300 };
      if (was !== "hiss" || now - (s.scolded ?? 0) > 1400) { const word = any(SCOLD); s.scolded = now; say(s, word); /[шф]/i.test(word[0]) ? hiss(pitch(s)) : meow(pitch(s), true); }
    }
  }
  function tap(s) {
    const now = performance.now(); s.taps = (s.taps ?? []).filter((t) => now - t < 3000); s.taps.push(now);
    hush();
    const tired = s.taps.length > 4;
    s.pet = { mood: tired ? "hiss" : any(["meow", "meow", "wink", "laugh"]), until: now + 1200 };
    say(s, tired ? ENOUGH : any(HELLO)); meow(pitch(s), tired);
    tween(380, (t) => { s.hop = Math.sin(Math.PI * t) * (tired ? 4 : 13); });
  }
  canvas.addEventListener("pointerdown", (e) => { const p = place(e), s = catAt(p); if (!s) return; hand = { cat: s, y: p[1], sum: 0, moved: false, id: e.pointerId }; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    const p = place(e);
    if (!hand || hand.id !== e.pointerId) { if (e.pointerType === "mouse") canvas.style.cursor = catAt(p) ? "grab" : ""; return; }
    const dy = p[1] - hand.y; hand.y = p[1];
    hand.sum = Math.sign(dy) === -Math.sign(hand.sum) ? dy : hand.sum + dy; // змінили напрямок: рахуємо спочатку
    if (Math.abs(hand.sum) > 14) { const s = hand.cat; hand.moved = true; if (s) stroke(s, hand.sum > 0); hand.sum = 0; }
  });
  const letGo = (e) => { if (!hand || hand.id !== e.pointerId) return; const s = hand.cat; if (s && !hand.moved && e.type === "pointerup") tap(s); hand = null; };
  canvas.addEventListener("pointerup", letGo); canvas.addEventListener("pointercancel", letGo);

  let last = 0;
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
    if (stage === "show") on(view, null, () => drawBursts(W, now / 1000, calm));
    // Час від часу за вікном збивають шахед, і коти обіймаються. Лише поки чекаємо: не в останню хвилину й не під час показу
    if (stage !== "table" || last60 !== null || calm) { alarm = 0; nextAlarm = now + 9000; }
    else if (!alarm && now > nextAlarm && !hand) { alarm = now; alarmSide = Math.random() < 0.5 ? -1 : 1; }
    let at0 = alarm ? (now - alarm) / 1000 : -1;
    if (at0 > ALARM.end) { alarm = 0; at0 = -1; nextAlarm = now + 32000 + Math.random() * 22000; }
    const smooth = (a, b) => { const t = Math.min(1, Math.max(0, (at0 - a) / (b - a))); return t * t * (3 - 2 * t); };
    const hug = at0 < 0 ? 0 : smooth(1.9, 2.8) * (1 - smooth(ALARM.end - 1.2, ALARM.end - 0.1));
    if (hug || seats.some((s) => s.dir)) pairUp();
    view.drawImage(room, 0, 0, W, H);
    const target = seats.find((s) => s.id === focus), sec = now / 1000;
    on(view, null, () => {
      for (const x of windowsAt(W)) at0 >= 0 ? drawAlarm(x, 113, at0, alarmSide) : drawFireworks(x, 113, calm ? 1.9 : sec + x);
      treeLights.forEach((b, i) => sparkle(b, calm ? 0.7 : 0.5 + 0.5 * Math.sin(sec * 2.3 + i * 1.7)));
    });
    squeeze(now, stage === "table" && seats.length >= MAX_CATS - 1 && last60 === null && at0 < 0 && !calm);
    const arms = (row) => on(view, null, () => { if (hug > 0.25) for (const s of seats) if (s.row === row && s.dir) { view.save(); view.translate(s.x + s.dir * hug * s.near, s.t - s.hop); view.scale(s.s, s.s); drawHug(s.look, s.dir, 66 + (s.gap / s.s - 2 * s.near * s.both / s.s - 106) * hug, s.dir > 0 ? 190 : 232); view.restore(); } });
    let row = null;
    for (const s of [...seats].sort((a, b) => b.row - a.row || Math.abs(b.x - W / 2) - Math.abs(a.x - W / 2))) {
      if (row !== null && row !== s.row) arms(row);
      row = s.row;
      if (now > s.next + 140) s.next = now + 2200 + Math.random() * 4500;
      const up = s.hop + (calm ? 0 : Math.sin(sec * 1.3 + s.phase) * 0.8), at = at0 >= 0 && at0 < ALARM.calm ? [W / 2, 195] : target && target !== s ? [target.x, target.t] : [W / 2, mine ? 760 : HAT], dx = at[0] - s.x, dy = at[1] - s.t - s.s * 70, d = Math.hypot(dx, dy) || 1;
      const pet = s.pet && now < s.pet.until ? s.pet : null, mood = pet ? pet.mood : at0 >= 0 ? (at0 < 0.7 ? null : at0 < ALARM.calm ? "wide" : at0 < ALARM.end - 0.6 ? "purr" : null) : last60 !== null && last60 <= 10 ? "wide" : s.crush ?? s.mood;
      if (!pet) s.pet = null;
      s.puff = (s.puff ?? 0) + ((pet?.mood === "hiss" ? 1 : 0) - (s.puff ?? 0)) * 0.3;
      view.save(); view.translate(s.x + (pet && !calm ? (pet.mood === "purr" ? Math.sin(sec * 70) * 0.7 : pet.mood === "hiss" ? Math.sin(sec * 55) * 0.9 : 0) : 0) + (s.dir ?? 0) * hug * (s.near ?? 0) + s.push, s.t - up - (s.rise ?? 0));
      if (s.flat) { view.translate(0, 300 * s.s); view.rotate(s.lean); view.scale(1 - s.flat, 1 + s.flat * 0.55); view.translate(0, -300 * s.s); } // сплюснуло з боків, тож витягся вгору
      if (s.dir && hug) { view.translate(0, 300 * s.s); view.rotate(s.dir * hug * 0.07); view.translate(0, -300 * s.s); }
      if (s.puff > 0.02) { view.save(); view.scale(s.s, s.s); on(view, null, () => drawFluff(s.look, s.puff)); view.restore(); }
      view.drawImage(s.sprite, -CAT.half * s.s, -CAT.top * s.s, 2 * CAT.half * s.s, s.height + CAT.top * s.s);
      view.scale(s.s, s.s);
      on(view, null, () => drawFace(s.look, { mood, blink: !calm && now > s.next, look: [dx / d, dy / d] }));
      view.restore();
    }
    if (row !== null) arms(row);
    for (const s of [...seats].sort((a, b) => b.row - a.row)) label(s.dir && hug ? { ...s, x: s.x + s.dir * hug * s.near * 1.6 } : s.push ? { ...s, x: s.x + s.push + s.lean * 330 * s.s, hop: s.hop + s.flat * 165 * s.s + s.rise } : s);
    view.drawImage(table, 0, 0, W, H);
    on(view, null, () => { for (const s of seats) if (s.row === 0) for (const q of [-1, 1]) if (!(hug > 0.25 && s.dir === q)) drawPaw(s.look, ...pawAt(W, s.push ? { ...s, x: s.x + s.push * 0.6 } : s, q), s.s); });
    // Опівночі світло гасне, як у першому варіанті: лишаються шапка, гірлянда й салют
    dark += ((stage === "night" ? 0.74 : last60 !== null && last60 <= 10 ? 0.3 : 0) - dark) * 0.14;
    if (dark > 0.01) { view.fillStyle = `rgba(20,12,52,${dark})`; view.fillRect(0, 0, W, H); }
    if (stage === "night") on(view, null, () => drawBursts(W, sec, calm, 2));
    drawWords(now);
    view.save(); view.translate(W / 2, HAT); view.rotate(calm ? 0 : Math.sin(sec * 38) * 0.07 * shake); view.drawImage(hat, -85, -45 - Math.abs(Math.sin(sec * 19)) * 7 * shake, 170, 110); view.restore();
    // Гірлянда: по черзі хвиля, перемикання через одну й повільне дихання. Світить і в темряві
    const show = Math.floor(sec / 7) % 3;
    on(view, null, () => lights.bulbs.forEach((b, i) => { const want = calm ? 0.75 : show === 0 ? 0.12 + 0.88 * Math.max(0, Math.sin(sec * 3.2 - i * 0.75)) : show === 1 ? ((i + Math.floor(sec * 1.4)) % 2 ? 1 : 0.1) : 0.55 + 0.4 * Math.sin(sec * 1.5); b.power = (b.power ?? want) + (want - (b.power ?? want)) * 0.22; glow(b, b.power); }));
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
    setPeople, setCount: (n) => setCount(n),
    /** Який екран малюємо: home, make, table, night, show чи empty. low: панель невисока, тож лапи можна опустити. */
    stage(name, low = true) { stage = name; if (name !== "make") star = null; const y = low ? 300 : 235; if (y !== PAWS) { PAWS = y; welcome = null; } },
    /** Показує великого котика, якого зараз збирають. */
    make(look, { edge, head, place }) {
      const was = star, changed = was && JSON.stringify(was.look) !== JSON.stringify(look);
      star = { id: "maker", hop: 0, mood: null, next: 0, ...was, look, edge, head, place };
      const me = star;
      if (changed) tween(260, (t) => { me.hop = Math.sin(Math.PI * t) * 9; });
    },
    /** Остання хвилина: скільки секунд лишилося, або null. Останні десять коти підстрибують на кожну. */
    countdown(n) {
      if (n === last60) return;
      last60 = n;
      if (n !== null && n <= 10) { tween(420, (t) => { shake = (1 - t) * 0.6; }); seats.forEach((s) => tween(380, (t) => { s.hop = Math.sin(Math.PI * t) * 8; })); }
    },
    rattle: () => tween(1300, (t) => { shake = 1 - t; }),
    throwIn: () => fly([W / 2, 720], [W / 2, HAT - 6], 800, 60, 11),
    calmDown() { turn++; last60 = null; star = null; focus = null; mine = false; for (const s of seats) s.mood = null; },
    /** Листочок летить до учасника, і його кіт широко відкриває очі. Ваш листочок (місця за столом немає) здивовано читають усі. */
    async deal(id) {
      turn++;
      for (const s of seats) s.mood = null;
      const s = seats.find((x) => x.id === id);
      focus = s ? id : null; mine = !s;
      if (s) tween(420, (t) => { s.hop = Math.sin(Math.PI * t) * 12; });
      await fly([W / 2, HAT - 10], s ? [s.x, s.t + s.s * 230] : [W / 2, 730], 850, 11, s ? 15 : 60);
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
