// Жива сцена: хто де сидить, куди дивиться, як летить листочок. Не знає правил гри і не чіпає базу.
import { on, ARM_TOP, ARM_WIDTH, ARMS, bigSlip, BODY_TOP, BODY_WIDTH, CATS, drawArm, drawBoard, drawCat, drawFace, drawGarland, drawHat, drawHatTop, drawRoom, drawSlip, drawTable, garland, glow, tableEdge } from "./paint.js";

const H = 844; // висота сцени в умовних одиницях, ширина залежить від екрана
const HAT = 546;
const PAWS = 272, BIG = 1.22; // центр шапки на першій сторінці й розмір лап
const REACTIONS = ["lol", "star", "heart", "cool", "lol", "cry", "grump"]; // радісних більше
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const hash = (s) => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.codePointAt(0), 16777619); return a >>> 0; };
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/** Кожному свій кіт: за номером учасника, без повторів, поки вистачає котів. */
export function pickCats(ids) {
  const taken = new Set(), out = new Map();
  for (const id of [...ids].sort()) {
    let k = hash(id) % CATS.length;
    while (taken.size < CATS.length && taken.has(k)) k = (k + 1) % CATS.length;
    taken.add(k);
    out.set(id, CATS[k]);
  }
  return out;
}
/** Розсадка рядами: задні вище, передні біля столу. u: розмір кота, t: висота маківки. */
export function seat(n, W) {
  if (!n) return [];
  const rows = Math.max(1, Math.ceil(n / Math.max(3, Math.floor(W / (n > 6 ? 97 : 122))))), per = Math.ceil(n / rows);
  const u = Math.min(rows > 3 ? 0.85 : rows > 2 ? 0.92 : W > 700 ? 1.6 : 1.2, W / per / 100), gap = Math.min(u * 116, W / per), y = tableEdge(W), out = [];
  const front = y(W / 2) - 88 * u, step = rows > 1 ? Math.min(120 * u + 10, (front - 152) / (rows - 1)) : 0;
  for (let left = n, r = 0; left > 0; r++) {
    const k = Math.min(per, left), aside = k === per && rows > 2 ? (r % 2 ? 1 : -1) * gap * 0.22 : 0; // повні ряди зсуваємо, щоб обличчя не ховалися
    for (let i = 0; i < k; i++) { const x = Math.max(44 * u, Math.min(W - 44 * u, W / 2 + aside + (i - (k - 1) / 2) * gap)); out.push({ x, u, row: r, t: front + (y(x) - y(W / 2)) * (r ? 0.3 : 0.85) - r * step }); }
    left -= k;
  }
  return out;
}

export function createScene(canvas) {
  const view = canvas.getContext("2d");
  let W = 390, k = 1, room, lights, table, hat, count = 0, seats = [], people = [], key = "", focus = null, shake = 0, dark = 0, wantDark = 0;
  const flying = new Set();
  let welcome = null, isWelcome = false; // перша сторінка з лапками, малюється лише коли потрібна
  const layer = (w, h, seed, draw) => { const c = document.createElement("canvas"); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const g = c.getContext("2d"); g.scale(k, k); on(g, seed, draw); return c; };

  function resize() {
    const scale = innerHeight / H;
    W = Math.max(340, innerWidth / scale);
    k = scale * Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
    document.documentElement.style.setProperty("--u", `${scale}px`);
    lights = garland(W, Math.max(62, 66 / scale));
    room = layer(W, H, 29, () => { drawRoom(W, H); drawGarland(lights); });
    welcome = null;
    key = ""; setPeople(people); setCount(count, true);
  }
  function setPeople(list) {
    people = list;
    const now = JSON.stringify(list);
    if (now === key) return;
    key = now;
    const cats = pickCats(list.map((p) => p.id)), old = new Map(seats.map((s) => [s.id, s]));
    seats = seat(list.length, W).map((c, i) => {
      const p = list[i], look = cats.get(p.id), h = hash(p.id), edge = tableEdge(W), height = Math.max(edge(c.x - 95 * c.u), edge(c.x + 95 * c.u)) + 12 - c.t; // аж за край столу
      return { ...c, id: p.id, name: p.name, look, height, tilt: ((h % 7) - 3) * 0.012, mood: null, hop: 0, next: 1500 + (h % 4000), phase: h % 7, ...pick(old.get(p.id)),
        sprite: layer(BODY_WIDTH * c.u, height + BODY_TOP * c.u, h, (g) => { g.scale(c.u, c.u); g.translate(BODY_WIDTH / 2, BODY_TOP); drawCat(look); }) };
    });
    table = layer(W, H, 41, () => drawTable(W, H, seats.filter((s) => s.row === 0)));
  }
  const pick = (o) => (o ? { mood: o.mood, next: o.next } : {});
  function setCount(n, force) { if (n === count && !force) return; count = n; hat = layer(170, 110, 77, () => drawHat(85, 52, 70, n)); }

  // Табличка з іменем: хвостик показує на свого кота
  function label(s) {
    const size = Math.max(15 * Math.min(1, s.u + 0.05), 12.5 * H / innerHeight), max = 104 * s.u, on = s.id === focus;
    let text = s.name;
    view.font = `700 ${size}px "Balsamiq Sans", sans-serif`;
    if (view.measureText(text).width > max) { while (text.length > 2 && view.measureText(text + "…").width > max) text = text.slice(0, -1); text += "…"; }
    const w = view.measureText(text).width + 18, h = size + 9, y = s.t - 13 * s.u - 9 - s.hop, x = Math.max(w / 2 + 3, Math.min(W - w / 2 - 3, s.x));
    view.beginPath(); view.moveTo(s.x - 6, y - 1); view.lineTo(s.x, y + 7); view.lineTo(s.x + 6, y - 1);
    view.strokeStyle = "#17110c"; view.fillStyle = on ? "#ffc21a" : "#ffffff"; view.lineWidth = 3.4; view.lineJoin = "round"; view.stroke();
    const a = x - w / 2, b = y - h, r = 9;
    const box = () => { view.beginPath(); view.moveTo(a + r, b); view.arcTo(a + w, b, a + w, y, r); view.arcTo(a + w, y, a, y, r); view.arcTo(a, y, a, b, r); view.arcTo(a, b, a + w, b, r); view.closePath(); };
    box(); view.stroke(); view.fill();
    view.beginPath(); view.moveTo(s.x - 6, y - 1); view.lineTo(s.x, y + 7); view.lineTo(s.x + 6, y - 1); view.fill();
    view.fillStyle = "#17110c"; view.textAlign = "center"; view.textBaseline = "middle"; view.fillText(text, x, y - h / 2 + 1); view.textBaseline = "alphabetic";
  }
  // Лапи з усіх боків тягнуться до шапки, дехто вже тримає листочок
  function buildWelcome() {
    const length = Math.hypot(W / 2, H - PAWS) / BIG + 20;
    return { board: layer(W, H, 53, () => { drawBoard(W, H); drawHatTop(W / 2, PAWS, 90 * BIG); }), length, arms: ARMS.map((a, i) => layer(ARM_WIDTH * BIG, (length + ARM_TOP) * BIG, 300 + i, (g) => { g.scale(BIG, BIG); g.translate(ARM_WIDTH / 2, ARM_TOP); drawArm(a, length); })) };
  }
  function drawWelcome(sec) {
    welcome ??= buildWelcome();
    view.drawImage(welcome.board, 0, 0, W, H);
    ARMS.forEach((a, i) => {
      const grab = Math.max(0, Math.sin(sec * 0.9 + i * 2.4)) ** 6 * 14, away = calm ? 0 : Math.sin(sec * 1.7 + i * 1.9) * 4 - grab;
      view.save(); view.translate(W / 2, PAWS); view.scale(BIG, BIG); view.rotate((a.angle * Math.PI) / 180 + Math.PI + (calm ? 0 : Math.sin(sec * 1.1 + i) * 0.02)); view.translate(0, a.reach + away);
      if (a.slip) on(view, null, () => bigSlip(6, 2, 19, 0.3 + i));
      view.drawImage(welcome.arms[i], -ARM_WIDTH / 2, -ARM_TOP, ARM_WIDTH, welcome.length + ARM_TOP);
      view.restore();
    });
  }
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < 30 || document.hidden) return; // близько 30 кадрів: плавно й не гріє телефон
    last = now;
    view.setTransform(k, 0, 0, k, 0, 0);
    if (isWelcome) return drawWelcome(now / 1000);
    view.drawImage(room, 0, 0, W, H);
    const target = seats.find((s) => s.id === focus), sec = now / 1000;
    for (const s of [...seats].sort((a, b) => b.row - a.row || Math.abs(b.x - W / 2) - Math.abs(a.x - W / 2))) {
      if (now > s.next + 140) s.next = now + 2200 + Math.random() * 4500;
      const up = s.hop + (calm ? 0 : Math.sin(sec * 1.3 + s.phase) * 0.8), at = target && target !== s ? [target.x, target.t] : [W / 2, HAT], dx = at[0] - s.x, dy = at[1] - s.t - s.u * 30, d = Math.hypot(dx, dy) || 1;
      view.save(); view.translate(s.x, s.t - up); view.rotate(s.tilt + (calm ? 0 : Math.sin(sec * 0.9 + s.phase * 2) * 0.012));
      view.drawImage(s.sprite, (-BODY_WIDTH / 2) * s.u, -BODY_TOP * s.u, BODY_WIDTH * s.u, s.height + BODY_TOP * s.u);
      view.scale(s.u, s.u);
      on(view, null, () => drawFace(s.mood ?? s.look.face, { blink: !calm && now > s.next, look: [dx / d, dy / d] }));
      view.restore();
    }
    for (const s of [...seats].sort((a, b) => b.row - a.row)) label(s);
    view.drawImage(table, 0, 0, W, H);
    view.save(); view.translate(W / 2, HAT); view.rotate(calm ? 0 : Math.sin(sec * 38) * 0.07 * shake); view.drawImage(hat, -85, -52 - Math.abs(Math.sin(sec * 19)) * 7 * shake, 170, 110); view.restore();
    dark += (wantDark - dark) * 0.14;
    if (dark > 0.01) { view.fillStyle = `rgba(14,16,34,${dark})`; view.fillRect(0, 0, W, H); }
    on(view, null, () => lights.bulbs.forEach((b, i) => glow(b, calm ? 0.5 : 0.45 + 0.4 * Math.sin(sec * 1.6 + i * 2.1)))); // гірлянда світить і в темряві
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
  document.fonts?.load("700 15px 'Balsamiq Sans'", "Імя").catch(() => {});
  resize();
  requestAnimationFrame(frame);

  return {
    setPeople, setCount: (n) => setCount(n),
    welcome: (yes) => { isWelcome = yes; },
    night: (yes) => { wantDark = yes ? 0.72 : 0; },
    rattle: () => tween(1300, (t) => { shake = 1 - t; }),
    throwIn: () => fly([W / 2, 720], [W / 2, HAT - 6], 800, 60, 11),
    calmDown() { focus = null; for (const s of seats) s.mood = null; },
    /** Листочок летить до учасника. Без місця за столом (це ви) летить до вас. */
    async deal(id) {
      for (const s of seats) s.mood = null;
      const s = seats.find((x) => x.id === id);
      focus = s ? id : null;
      if (s) tween(420, (t) => { s.hop = Math.sin(Math.PI * t) * 12; });
      await fly([W / 2, HAT - 10], s ? [s.x, s.t + s.u * 92] : [W / 2, 730], 850, 11, s ? 15 : 60);
      if (s) s.mood = "wow";
    },
    react(id, seed) { const s = seats.find((x) => x.id === id); if (s) s.mood = REACTIONS[hash(seed) % REACTIONS.length]; },
  };
}
