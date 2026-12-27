// Жива сцена: хто де сидить, куди дивиться, як летить листочок. Не знає правил гри і не чіпає базу.
import { on, ARM_TOP, ARM_WIDTH, ARMS, CAT, CATS, SCALE, drawArm, drawBoard, drawCat, drawFace, drawGarland, drawHat, drawHatTop, drawPaw, drawRoom, drawSlip, drawTable, garland, glow, tableEdge } from "./paint.js";

const H = 844; // висота сцени в умовних одиницях, ширина залежить від екрана
const HAT = 544;
const PAWS = 272, BIG = 1.22; // центр шапки на першій сторінці й розмір лап
const REACTIONS = ["laugh", "love", "laugh", "cool", "laugh", "cry", "grump"]; // радісних більше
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
/** Портрет кота для списків. big: кіт визирає з-за столу. */
export function portrait(look, big) {
  const c = document.createElement("canvas"), q = Math.min(devicePixelRatio || 1, 2), w = big ? 220 : 44, h = big ? 170 : 44;
  c.width = w * q; c.height = h * q; c.className = big ? "peek" : "face"; c.setAttribute("aria-hidden", "true");
  on(c.getContext("2d"), 1, (g) => {
    g.scale(q, q);
    if (!big) { g.fillStyle = "#b9d2cb"; g.fillRect(0, 0, 44, 44); }
    g.save(); g.translate(w / 2, big ? 32 : 13); g.scale(big ? 0.6 : 0.165, big ? 0.6 : 0.165); drawCat(big ? look : { ...look, scarf: null }); drawFace(look, { look: [0, big ? -1 : 0] }); g.restore();
    if (big) { g.fillStyle = "#946b4a"; g.fillRect(0, 152, w, 20); g.fillStyle = "#0f0e0f"; g.fillRect(0, 151, w, 2.8); for (const k of [-1, 1]) drawPaw(look, w / 2 + k * 44, 152, 0.56); }
  });
  return c;
}

export function createScene(canvas) {
  const view = canvas.getContext("2d");
  let W = 390, k = 1, room, lights, table, hat, count = 0, seats = [], people = [], key = "", focus = null, shake = 0, dark = 0, wantDark = 0;
  const flying = new Set();
  let looks = new Map(), mine = false, welcome = null, isWelcome = false; // перша сторінка з лапками, малюється лише коли потрібна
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
    key = ""; setPeople(people, looks); setCount(count, true);
  }
  function setPeople(list, cats) {
    people = list; looks = cats;
    const now = JSON.stringify([list, list.map((p) => CATS.indexOf(cats.get(p.id)))]);
    if (now === key) return;
    key = now;
    const old = new Map(seats.map((s) => [s.id, s])), edge = tableEdge(W);
    seats = seat(list.length, W).map((c, i) => {
      const p = list[i], look = cats.get(p.id), h = hash(p.id), height = Math.max(edge(c.x - 185 * c.s), edge(c.x + 185 * c.s)) + 8 - c.t; // аж за край столу
      return { ...c, id: p.id, name: p.name, look, height, mood: null, hop: 0, next: 1500 + (h % 4000), phase: h % 7, ...pick(old.get(p.id)),
        sprite: layer(2 * CAT.half * c.s, height + CAT.top * c.s, h, (g) => { g.scale(c.s, c.s); g.translate(CAT.half, CAT.top); drawCat(look); }) };
    });
    table = layer(W, H, 41, () => drawTable(W, H, seats.filter((s) => s.row === 0)));
  }
  const pick = (o) => (o ? { mood: o.mood, next: o.next } : {});
  function setCount(n, force) { if (n === count && !force) return; count = n; hat = layer(170, 110, 77, () => drawHat(85, 45, n)); }

  // Ім'я від руки зі світлою обводкою, щоб читалося на будь-якому коті
  function label(s) {
    const size = Math.max(52 * s.s, (17.5 * H) / innerHeight), max = 285 * s.s, on = s.id === focus;
    let text = s.name;
    view.font = `700 ${size}px Caveat, cursive`;
    if (view.measureText(text).width > max) { while (text.length > 2 && view.measureText(text + "…").width > max) text = text.slice(0, -1); text += "…"; }
    const y = s.t - 50 * s.s - s.hop;
    view.textAlign = "center"; view.lineJoin = "round"; view.strokeStyle = on ? "#ffd34d" : "#f6efdf"; view.lineWidth = on ? 8 : 4; view.strokeText(text, s.x, y); view.fillStyle = "#0f0e0f"; view.fillText(text, s.x, y);
  }
  // Лапи з усіх боків тягнуться до шапки, дехто вже тримає листочок
  function buildWelcome() {
    const length = Math.hypot(W / 2, H - PAWS) / BIG + 20;
    return { board: layer(W, H, 53, () => { drawBoard(W, H); drawHatTop(W / 2, PAWS, BIG); }), length, arms: ARMS.map((a, i) => layer(ARM_WIDTH * BIG, (length + ARM_TOP) * BIG, 300 + i, (g) => { g.scale(BIG, BIG); g.translate(ARM_WIDTH / 2, ARM_TOP); drawArm(a, length); })) };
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
      const up = s.hop + (calm ? 0 : Math.sin(sec * 1.3 + s.phase) * 0.8), at = target && target !== s ? [target.x, target.t] : [W / 2, mine ? 760 : HAT], dx = at[0] - s.x, dy = at[1] - s.t - s.s * 70, d = Math.hypot(dx, dy) || 1;
      view.save(); view.translate(s.x, s.t - up);
      view.drawImage(s.sprite, -CAT.half * s.s, -CAT.top * s.s, 2 * CAT.half * s.s, s.height + CAT.top * s.s);
      view.scale(s.s, s.s);
      on(view, null, () => drawFace(s.look, { mood: s.mood, blink: !calm && now > s.next, look: [dx / d, dy / d] }));
      view.restore();
    }
    for (const s of [...seats].sort((a, b) => b.row - a.row)) label(s);
    view.drawImage(table, 0, 0, W, H);
    view.save(); view.translate(W / 2, HAT); view.rotate(calm ? 0 : Math.sin(sec * 38) * 0.07 * shake); view.drawImage(hat, -85, -45 - Math.abs(Math.sin(sec * 19)) * 7 * shake, 170, 110); view.restore();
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
  document.fonts?.load("700 18px Caveat", "Імя").catch(() => {});
  resize();
  requestAnimationFrame(frame);

  return {
    setPeople, setCount: (n) => setCount(n),
    welcome: (yes) => { isWelcome = yes; },
    night: (yes) => { wantDark = yes ? 0.72 : 0; },
    rattle: () => tween(1300, (t) => { shake = 1 - t; }),
    throwIn: () => fly([W / 2, 720], [W / 2, HAT - 6], 800, 60, 11),
    calmDown() { focus = null; mine = false; for (const s of seats) s.mood = null; },
    /** Листочок летить до учасника, і його кіт широко відкриває очі. Ваш листочок (місця за столом немає) здивовано читають усі. */
    async deal(id) {
      for (const s of seats) s.mood = null;
      const s = seats.find((x) => x.id === id);
      focus = s ? id : null; mine = !s;
      if (s) tween(420, (t) => { s.hop = Math.sin(Math.PI * t) * 12; });
      await fly([W / 2, HAT - 10], s ? [s.x, s.t + s.s * 230] : [W / 2, 730], 850, 11, s ? 15 : 60);
      for (const x of s ? [s] : seats) x.mood = "wide";
    },
    react(id, seed) { const s = seats.find((x) => x.id === id); if (s) s.mood = REACTIONS[hash(seed) % REACTIONS.length]; },
  };
}
