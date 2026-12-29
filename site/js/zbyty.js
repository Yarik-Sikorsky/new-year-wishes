// Гра біля вікна: збивати шахедів. Способи на вибір: 1 сніжки, 2 рогатка, 3 ліхтарик, 4 автомат. Не знає ні про стіл, ні про базу.
import { drawLongArm, nameLift, on } from "./paint.js";
import { meow, puff, shot } from "./sound.js";

const H = 844, INK = "#0f0e0f", ROUND = 30, TAU = Math.PI * 2;
const HINT = { 1: "Торкайтеся шахедів", 2: "Тягніть униз і відпускайте", 3: "Ведіть світло за шахедом", 4: "Тримайте палець на цілі" };
const PRAISE = ["Влучно!", "Так його!", "Оце кидок!", "Ще один!"];
const PULL = 150, FORCE = 7, FALL = 900; // рогатка: найбільший натяг, сила, тяжіння
const GUN = 3, RATE = 0.09, BULLET = 1500; // автомат: скільки куль на одне влучання, пауза між ними, швидкість
const LIGHT = 62, HOLD = 0.65; // ліхтарик: радіус світла, скільки секунд світити
const clamp = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t));

/** Які бувають шахеди. hp: скільки влучань треба, v: швидкість, s: розмір, way: як летить, rare: наскільки рідкісний. Порядок не змінюй, нові в кінець. */
export const KINDS = [
  { name: "Сердитий", text: "Летить рівно", col: "#ff8a6b", hp: 1, v: 1, s: 1, rare: 1 },
  { name: "Малюк", text: "Дрібний і швидкий", col: "#7fd8ff", hp: 1, v: 1.4, s: 0.72, rare: 0.8 },
  { name: "Товстун", text: "Повільний, треба влучити двічі", col: "#ff9fd0", hp: 2, v: 0.62, s: 1.3, rare: 0.6 },
  { name: "Хитрун", text: "Кидається вгору і вниз", col: "#b8a2ff", hp: 1, v: 0.95, s: 1, way: "zig", rare: 0.7 },
  { name: "Крутій", text: "Крутить петлі", col: "#8ff0b0", hp: 1, v: 0.8, s: 0.95, way: "loop", rare: 0.6 },
  { name: "Золотий", text: "Рідкісний, дає +5 секунд", col: "#ffd23f", hp: 1, v: 1.45, s: 0.9, rare: 0.22 },
  { name: "Справжній", text: "Темний, як за вікном зараз", col: "#1a1c22", hp: 1, v: 1.1, s: 1, rare: 0.7 },
];
const BODY = ["M40,0 L-26,-36 L-20,-11 L-28,0 L-20,11 L-26,36Z", "M34,0 Q14,-14 -20,-34 L-18,-10 L-26,0 L-18,10 L-20,34 Q14,14 34,0Z", "M38,0 C36,-24 2,-34 -24,-38 L-22,-14 L-30,0 L-22,14 L-24,38 C2,34 36,24 38,0Z", "M48,0 L-8,-14 L-30,-32 L-22,-8 L-28,0 L-22,8 L-30,32 L-8,14Z", "M36,0 L10,-13 L-2,-36 L-14,-36 L-12,-13 L-28,-20 L-24,0 L-28,20 L-12,13 L-14,36 L-2,36 L10,13Z", "M40,0 L-26,-36 L-20,-11 L-28,0 L-20,11 L-26,36Z", "M40,0 L-26,-36 L-20,-11 L-28,0 L-20,11 L-26,36Z"];
const STAR = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, r = i % 2 ? 4 : 9; return `${i ? "L" : "M"}${(-13 + Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(" ") + "Z";
const shapes = new Map(), shape = (d) => { if (!shapes.has(d)) shapes.set(d, new Path2D(d)); return shapes.get(d); };
/** Шахед згори, носом праворуч. a: куди летить, dark: лише силует уночі, kind: номер у KINDS. */
export function drawDrone(g, x, y, a, s, sec, dark = false, kind = 0) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.lineJoin = g.lineCap = "round"; g.lineWidth = 5;
  const real = kind === 6, line = dark ? "#0b0d33" : real ? "#aab4c4" : INK, body = shape(BODY[kind]);
  const spin = Math.abs(Math.sin(sec * 23)) * 15 + 3; g.strokeStyle = dark ? "#0b0d33" : "#fff"; g.beginPath(); g.moveTo(-35, -spin); g.lineTo(-35, spin); g.stroke();
  g.strokeStyle = line; g.lineWidth = real ? 4 : 5; g.fillStyle = dark ? "#12154a" : KINDS[kind].col; g.stroke(body); g.fill(body);
  const eye = (k, r, px, py, pr) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(10, k * 8, r, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(px, k * py, pr, 0, TAU); g.fill(); };
  if (dark || real) { g.fillStyle = "#ff6b57"; g.globalAlpha = 0.55 + 0.45 * Math.sin(sec * 5); g.beginPath(); g.arc(-20, 0, 4.5, 0, TAU); g.fill(); }
  else for (const k of [-1, 1]) {
    g.strokeStyle = INK; g.lineWidth = 3.5;
    if (kind === 1) eye(k, 8, 13, 8, 4.2);
    else if (kind === 2) { eye(k, 7.5, 13, 8, 3.4); g.fillStyle = KINDS[2].col; g.beginPath(); g.arc(10, k * 8, 8.5, Math.PI * 0.5, Math.PI * 1.5); g.fill(); g.beginPath(); g.moveTo(10, k * 8 - 7); g.lineTo(10, k * 8 + 7); g.stroke(); } // сонні повіки
    else if (kind === 3) { g.fillStyle = INK; g.beginPath(); g.ellipse(11, k * 7, 7, 8, 0, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(13, k * 7, 2.4, 5, 0, 0, TAU); g.fill(); } // маска
    else if (kind === 4) { g.fillStyle = "#fff"; g.beginPath(); g.arc(8, k * 8, 7.5, 0, TAU); g.fill(); g.lineWidth = 2.2; g.beginPath(); for (let i = 0; i < 16; i++) { const q = i * 0.75 + sec * 6; g[i ? "lineTo" : "moveTo"](8 + Math.cos(q) * i * 0.4, k * 8 + Math.sin(q) * i * 0.4); } g.stroke(); } // запаморочені очі
    else { eye(k, 6.5, 12.5, 7, 3); if (!kind) { g.beginPath(); g.moveTo(17, k * 3); g.lineTo(9, k * 15); g.stroke(); } }
  }
  if (kind === 5 && !dark) { g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(shape(STAR)); g.fill(shape(STAR)); }
  g.restore();
}
function drawBall(g, x, y, r) { g.fillStyle = "#fff"; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.fill(); g.fillStyle = "#cfe0ff"; g.beginPath(); g.arc(x + r * 0.25, y + r * 0.3, r * 0.5, 0, TAU); g.fill(); }

/** size(): ширина сцени. pill: напис на плашці. cheer(текст): радіє друг. onPlay(чи грають). */
export function createZbyty(canvas, { size, pill, cheer, onPlay }) {
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const go = el("section", { id: "zbyty", hidden: true }, el("h2", { textContent: "Летять шахеди!" }), el("p", { textContent: "Зіб'ємо їх разом?" }), el("div", { className: "duo" }, el("button", { type: "button", textContent: "Ні", onclick: () => { asking = false; refused = true; buttons(); } }), el("button", { type: "button", className: "main", textContent: "Збиваємо!", onclick: () => start() })));
  go.setAttribute("role", "status");
  const title = el("h2", { tabIndex: -1 }), line = el("p"), card = el("section", { id: "zbyto", hidden: true }, title, line, el("button", { type: "button", className: "main", textContent: "Ще раз", onclick: () => start() }));
  canvas.after(go, card);
  const kind = () => ([1, 2, 3, 4].includes(+document.body.dataset.variant) ? +document.body.dataset.variant : 1);
  let asking = false, refused = false, fired = 0, gold = 0, bonus = 0; // asking: саме питаємо, refused: на цю тривогу вже сказали «ні»
  let playing = false, allowed = true, open = false, way = 1, left = 0, time = 0, next = 0, last = 0, hits = 0, all = 0, head = 600, me = null;
  let drones = [], balls = [], bits = [], words = [], shots = [], hand = null, lamp = null, throwAt = -9, side = 1;

  const buttons = () => { go.hidden = !open || !allowed || !asking || playing || !card.hidden; };
  function start() {
    way = kind(); playing = true; asking = false; fired = gold = bonus = 0; left = ROUND; time = 0; next = 0.9; last = 0; hits = all = 0; drones = []; balls = []; bits = []; words = []; shots = []; hand = null; lamp = { x: size() / 2, y: 300 }; throwAt = -9;
    card.hidden = true; buttons(); onPlay(true);
  }
  function stop() { if (!playing && card.hidden) return false; playing = false; card.hidden = true; hand = null; buttons(); onPlay(false); return true; }
  function finish() {
    playing = false; hand = null; let best = 0; const key = "zbyto-" + way;
    try { best = +localStorage.getItem(key) || 0; if (hits > best) localStorage.setItem(key, hits); } catch { /* без рекорду теж добре */ }
    title.textContent = hits ? `Збито ${hits} із ${all}` : "Цього разу втекли"; line.textContent = hits && hits === all ? "Небо чисте. Жоден не пролетів!" : hits > best && best ? "Це ваш новий рекорд!" : best > hits ? `Ваш рекорд: ${best}` : "Котики вами пишаються";
    card.hidden = false; buttons(); meow(me?.voice); title.focus({ preventScroll: true });
  }
  function spawn() {
    const W = size(), dir = Math.random() < 0.5 ? 1 : -1, wide = Math.min(2.2, W / 390), slow = { 1: 1, 2: 0.72, 3: 0.78, 4: 1.15 }[way];
    const pool = (document.body.dataset.kinds ?? "").split(",").filter((n) => n && KINDS[n]).map(Number), from = (pool.length ? pool : KINDS.map((_, i) => i)).filter((n, _, list) => n !== 5 || gold < 2 || list.length === 1); // спершу знайомі, далі всі
    let pick = Math.random() * from.reduce((sum, n) => sum + KINDS[n].rare, 0), n = from[0]; if (all) for (n of from) if ((pick -= KINDS[n].rare) <= 0) break;
    if (n === 5) gold++; const kind = KINDS[n], hp = kind.hp * (way === 4 ? GUN : 1);
    const low = Math.min(430, head - 130); // не ховається за котиком
    drones.push({ x: dir > 0 ? -50 : W + 50, y: 175 + Math.random() * (low - 175), dir, v: (78 + Math.min(time, ROUND) * 1.9 + Math.random() * 30) * slow * wide * kind.v, tilt: (Math.random() - 0.5) * 0.3, wave: Math.random() * 6, s: kind.s * (way === 2 ? 1.12 : 1), n, way: kind.way, hp, full: hp, hurt: -9, lit: 0, born: time }); all++;
  }
  const where = (d, dt = 0) => ({ x: d.x + d.dir * d.v * dt + (d.way === "loop" ? Math.cos((time + dt) * 3.4 + d.wave) * 42 : 0), y: clamp(d.y + (d.way === "loop" ? Math.sin((time + dt) * 3.4 + d.wave) * 42 : d.way === "zig" ? Math.asin(Math.sin((time + dt) * 3 + d.wave)) * 40 : Math.sin((time + dt) * 1.7 + d.wave) * 14) + (time + dt - d.born) * d.tilt * 40, 150, Math.min(470, head - 90)) });
  /** Влучили. Товстун після першого разу лише ображається. */
  function hit(d, ball) {
    const p = where(d); d.hp--; d.hurt = time; d.aimed = false;
    if (d.hp > 0) { if (way !== 4) { miss(p.x, p.y); puff(); words.push({ text: "Ще раз!", x: p.x, y: p.y - 44, born: time }); } return; }
    const more = d.n === 5 && bonus < 2; if (more) { left += 5; bonus++; } // раунд не довший за 40 секунд
    d.gone = true; hits++; puff();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + 0.2, v = 60 + (i % 4) * 38; bits.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, r: 3 + (i % 3) * 2, col: ["#fff", "#ffd23f", "#bfe3ff"][i % 3], born: time }); }
    bits.push({ x: p.x, y: p.y, cloud: true, born: time }); if (ball) ball.n = (ball.n ?? 0) + 1;
    words.push({ text: ball?.n > 1 ? "Два одразу!" : more ? "+5 секунд" : "+1", x: p.x, y: p.y - 34, born: time }); if (hits % 4 === 0) cheer(PRAISE[(hits / 4 - 1) % PRAISE.length]);
  }
  const miss = (x, y) => { for (let i = 0; i < 6; i++) bits.push({ x, y, vx: Math.cos(i) * 46, vy: Math.sin(i) * 46, r: 3, col: "#fff", born: time }); };
  const sling = () => ({ x: size() / 2, y: head - 62 });
  /** Натяг рогатки: куди відвели сніжку й куди вона полетить. */
  function pulled() { const dx = hand.x - hand.x0, dy = hand.y - hand.y0, l = Math.hypot(dx, dy), k = l > PULL ? PULL / l : 1; return { x: dx * k, y: dy * k, far: Math.min(l, PULL) }; }

  const at = (e) => ({ x: (e.clientX * size()) / innerWidth, y: (e.clientY * H) / innerHeight });
  canvas.addEventListener("pointerdown", (e) => {
    if (!playing || hand) return;
    const p = at(e); hand = { id: e.pointerId, x0: p.x, y0: p.y, ...p }; try { canvas.setPointerCapture(e.pointerId); } catch { /* і без цього працює */ }
    if (way > 2) lamp = p;
    if (way !== 1 || time - throwAt < 0.16 || p.y > head) return;
    // Торкнулися шахеда або зовсім поруч: котик сам кидає на випередження
    const fly = 0.32, aim = drones.filter((d) => !d.gone && !d.aimed).map((d) => { const q = where(d); return { d, far: Math.hypot(q.x - p.x, q.y - p.y) }; }).filter((a) => a.far < 54).sort((a, b) => a.far - b.far)[0]?.d;
    side = p.x < size() / 2 ? -1 : 1; throwAt = time; if (aim) aim.aimed = true;
    const to = aim ? where(aim, fly) : p; balls.push({ from: [size() / 2 + side * 62, head - 34], to: [to.x, to.y], born: time, fly, aim });
  });
  canvas.addEventListener("pointermove", (e) => { if (!playing) return; const p = at(e); if (hand?.id === e.pointerId) Object.assign(hand, p); if (way > 2 && (hand?.id === e.pointerId || (!hand && e.pointerType === "mouse"))) lamp = p; });
  canvas.addEventListener("pointerup", (e) => {
    if (hand?.id !== e.pointerId) return;
    if (playing && way === 2) { const p = pulled(), s = sling(); if (p.far > 28 && p.y > 0) { balls.push({ x: s.x + p.x, y: s.y + p.y, vx: -p.x * FORCE, vy: -p.y * FORCE, born: time }); throwAt = time; } else words.push({ text: "Тягніть униз", x: s.x, y: s.y - 60, born: time }); }
    hand = null;
  });
  canvas.addEventListener("pointercancel", () => (hand = null));
  addEventListener("variant", () => { if (kind() === way) return; if (playing) start(); else if (!card.hidden) { stop(); } });

  function move(dt) {
    time += dt; left -= dt; const W = size();
    if (time > next && left > 2.2) { spawn(); next = time + ({ 1: 1.15, 4: 1.05 }[way] ?? 1.5) - Math.min(time, ROUND) * 0.018 + Math.random() * 0.3; }
    for (const d of drones) d.x += d.dir * d.v * dt;
    for (const b of balls) {
      if (b.shot) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < -20 || b.x < -20 || b.x > W + 20) b.gone = true; else for (const d of drones) { if (d.gone || b.gone) continue; const p = where(d); if (Math.hypot(p.x - b.x, p.y - b.y) < 40 * d.s) { b.gone = true; hit(d); } } continue; }
      if (b.aim !== undefined || b.to) { if (time - b.born >= b.fly) { b.gone = true; b.aim && !b.aim.gone ? hit(b.aim) : miss(...b.to); } continue; }
      b.vy += FALL * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > H || b.x < -80 || b.x > W + 80) b.gone = true;
      for (const d of drones) if (!d.gone && !b.met?.has(d)) { const p = where(d); if (Math.hypot(p.x - b.x, p.y - b.y) < 42 * d.s) { (b.met ??= new Set()).add(d); hit(d, b); } }
    }
    if (way === 4 && hand && time - fired > RATE && lamp.y < head - 40) { // черга туди, де палець
      fired = time; const s = { x: W / 2, y: head - 52 }, a = Math.atan2(lamp.y - s.y, lamp.x - s.x) + (Math.random() - 0.5) * 0.05, c = Math.cos(a), q = Math.sin(a);
      balls.push({ shot: true, x: s.x + c * 74, y: s.y + q * 74, vx: c * BULLET, vy: q * BULLET, born: time }); shot();
    }
    if (way === 3) for (const d of drones) {
      const p = where(d), on1 = Math.hypot(p.x - lamp.x, p.y - lamp.y) < LIGHT; d.lit = clamp(d.lit + (on1 ? dt / HOLD / d.full : -dt * 0.8), 0, 1.4); d.seen = on1;
      if (d.lit >= 1 && !d.shot) { d.shot = time; const q = where(d, 0.28); shots.push({ to: [q.x, q.y], born: time }); }
      if (d.shot && time - d.shot > 0.28 && !d.gone) { d.hp = 1; hit(d); }
    }
    drones = drones.filter((d) => !d.gone && d.x > -80 && d.x < W + 80); balls = balls.filter((b) => !b.gone); bits = bits.filter((b) => time - b.born < 0.9); words = words.filter((w) => time - w.born < 1); shots = shots.filter((s) => time - s.born < 0.3);
    if (left <= 0 && !drones.length) finish(); else if (left < -9) finish();
  }

  /** Лапка вашого котика, що визирає з-за голови. to: куди тягнеться. */
  const arm = (g, x, to) => on(g, null, () => drawLongArm(me, [x, head + 96], to, -64, 0.62));
  const outlined = (g, text, x, y, px, col) => { g.font = `900 ${px}px Rubik, sans-serif`; g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = INK; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); };

  function draw(g, sec) {
    const W = size(), mid = W / 2;
    if (way === 3) { // ніч темнішає, світить лише ліхтарик
      const s = { x: mid, y: head - 44 }, a = Math.atan2(lamp.y - s.y, lamp.x - s.x), far = Math.hypot(lamp.x - s.x, lamp.y - s.y), b = Math.asin(clamp(LIGHT / Math.max(far, LIGHT + 1)));
      g.fillStyle = "rgba(8,9,40,.58)"; g.fillRect(0, 0, W, 726);
      const l = g.createLinearGradient(s.x, s.y, lamp.x, lamp.y); l.addColorStop(0, "rgba(255,240,170,.6)"); l.addColorStop(1, "rgba(255,240,170,.2)"); g.fillStyle = l;
      g.beginPath(); g.moveTo(s.x, s.y); const len = Math.sqrt(Math.max(0, far * far - LIGHT * LIGHT)); g.lineTo(s.x + Math.cos(a - b) * len, s.y + Math.sin(a - b) * len); g.lineTo(s.x + Math.cos(a + b) * len, s.y + Math.sin(a + b) * len); g.fill();
      g.fillStyle = "rgba(255,243,190,.42)"; g.beginPath(); g.arc(lamp.x, lamp.y, LIGHT, 0, TAU); g.fill();
    }
    // рахунок і скільки лишилося
    outlined(g, String(hits), mid, 146, 64, "#ffd23f");
    g.lineCap = "round"; for (const [w, col, part] of [[14, INK, 1], [8, "#ffffff55", 1], [8, "#fff", clamp(left / ROUND)]]) if (part > 0) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(mid - 70, 168); g.lineTo(mid - 70 + 140 * part, 168); g.stroke(); }

    for (const s of shots) { const t = (time - s.born) / 0.28; for (const k of [-1, 1]) { const x0 = mid + k * W * 0.42, y0 = 690; for (let i = 0; i < 3; i++) { const e = clamp(t * 1.25 - i * 0.12), f = clamp(e - 0.09); if (e <= 0 || e >= 1) continue; g.strokeStyle = "#ffd98a"; g.lineWidth = 5; g.beginPath(); g.moveTo(x0 + (s.to[0] - x0) * f, y0 + (s.to[1] - y0) * f); g.lineTo(x0 + (s.to[0] - x0) * e, y0 + (s.to[1] - y0) * e); g.stroke(); } } }
    for (const d of drones) {
      const p = where(d), n = where(d, 0.1), dark = way === 3 && !d.seen && !d.shot; drawDrone(g, p.x, p.y, Math.atan2(n.y - p.y, n.x - p.x), d.s * (1 + 0.16 * clamp(1 - (time - d.hurt) / 0.14)), sec, dark, d.n);
      if (way === 3 && d.lit > 0.03 && !d.shot) for (const [w, col, part] of [[11, INK, 1], [6, "#ffd23f", Math.min(1, d.lit)]]) {  g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(p.x, p.y, 50 * d.s, -Math.PI / 2, -Math.PI / 2 + TAU * part); g.stroke(); }
    }
    for (const b of bits) {
      const t = (time - b.born) / 0.9; g.globalAlpha = 1 - t * t;
      if (b.cloud) { g.fillStyle = "#ffffffcc"; const r = 20 + 26 * (1 - (1 - t) ** 3); g.globalAlpha = (1 - t) * 0.9; for (const [x, y, q] of [[-20, 4, 0.8], [18, -8, 1], [4, 16, 0.7], [-4, -18, 0.75]]) { g.beginPath(); g.arc(b.x + x * (1 + t * 0.6), b.y + y * (1 + t * 0.6), r * q, 0, TAU); g.fill(); } continue; }
      const u = t * 0.9; g.fillStyle = b.col; g.beginPath(); g.arc(b.x + b.vx * u, b.y + b.vy * u + 120 * u * u, b.r, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    for (const b of balls) {
      if (b.shot) { const l = Math.hypot(b.vx, b.vy), x = (b.vx / l) * 24, y = (b.vy / l) * 24; g.lineCap = "round"; for (const [w, col] of [[9, INK], [5, "#ffd98a"]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - x, b.y - y); g.stroke(); } continue; }
      if (!b.to) { drawBall(g, b.x, b.y, 14); continue; }
      const t = clamp((time - b.born) / b.fly); drawBall(g, b.from[0] + (b.to[0] - b.from[0]) * t, b.from[1] + (b.to[1] - b.from[1]) * t - Math.sin(t * Math.PI) * 30, 19 - 8 * t);
    }
    if (way === 1) { const t = time - throwAt; if (t < 0.36) { const up = Math.sin((t / 0.36) * Math.PI); arm(g, mid + side * 58, [mid + side * 62, head + 40 - 74 * up]); } }
    if (way === 2) drawSling(g);
    if (way === 3) {
      const a = Math.atan2(lamp.y - head + 44, lamp.x - mid); arm(g, mid, [mid, head - 18]);
      g.save(); g.translate(mid, head - 44); g.rotate(a); g.lineJoin = "round"; g.lineWidth = 5; g.strokeStyle = INK; const p = new Path2D("M-30,-8 H4 L18,-17 V17 L4,8 H-30Z"); g.stroke(p); g.fillStyle = "#ff6b57"; g.fill(p); g.fillStyle = "#fff3b0"; g.fillRect(14, -14, 5, 28); g.restore();
    }
    if (way === 4) drawGun(g);
    for (const w of words) { const t = time - w.born; g.globalAlpha = clamp((1 - t) * 3); outlined(g, w.text, clamp(w.x, 70, W - 70), w.y - t * 34, w.text.length > 3 ? 24 : 30, "#fff"); } g.globalAlpha = 1;
    if (time < 4) pill(HINT[way], mid, 206, 17);
  }
  /** Мальований автомат у лапці: ствол дивиться туди, де палець. */
  function drawGun(g) {
    const mid = size() / 2, y = head - 52, a = Math.atan2(lamp.y - y, lamp.x - mid), kick = clamp(1 - (time - fired) / 0.08) * (hand ? 1 : 0), left = Math.cos(a) < 0;
    arm(g, mid, [mid, head - 22]); g.save(); g.translate(mid, y); g.rotate(a); if (left) g.scale(1, -1); g.translate(-6 * kick, 0); g.lineJoin = g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 6;
    if (kick > 0.2) { g.fillStyle = "#ffe39a"; g.globalAlpha = 0.8 * kick; g.beginPath(); g.arc(80, -2, 11, 0, TAU); g.fill(); g.globalAlpha = 1; }
    for (const [d, col] of [["M30,-5 H72 V1 H30Z M62,-13 H67 V-4 H62Z", "#8f9bb8"], ["M6,8 Q8,30 24,40 L36,33 Q23,24 22,8Z", "#ff6b57"], ["M-16,8 L-22,28 H-11 L-4,8Z", "#c47a3d"], ["M-20,-8 L-54,-2 V16 L-46,17 L-20,8Z", "#c47a3d"], ["M-22,-10 H30 V9 H-22Z", "#8f9bb8"], ["M26,-9 H50 V6 H26Z", "#c47a3d"]]) { g.stroke(shape(d)); g.fillStyle = col; g.fill(shape(d)); }
    g.restore();
  }
  function drawSling(g) {
    const s = sling(), W = size(), pull = hand ? pulled() : null, x = s.x + (pull?.x ?? 0), y = s.y + (pull?.y ?? 0), ready = time - throwAt > 0.25;
    if (pull && pull.far > 28 && pull.y > 0) for (let i = 1; i < 13; i++) { const t = i * 0.05, a = x - pull.x * FORCE * t, b = y - pull.y * FORCE * t + (FALL * t * t) / 2; if (a < 0 || a > W) break; g.globalAlpha = 1 - i / 15; g.fillStyle = "#fff"; g.beginPath(); g.arc(a, b, 5.5 - i * 0.25, 0, TAU); g.fill(); } g.globalAlpha = 1;
    const band = (k) => { g.lineCap = "round"; for (const [w, col] of [[10, INK], [5, "#ff6b57"]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(s.x + k * 32, s.y - 10); g.lineTo(x, y); g.stroke(); } };
    band(-1);
    const fork = new Path2D(`M${s.x - 32},${s.y - 14} Q${s.x - 30},${s.y + 26} ${s.x},${s.y + 30} Q${s.x + 30},${s.y + 26} ${s.x + 32},${s.y - 14} M${s.x},${s.y + 30} V${s.y + 74}`); g.lineCap = g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 20; g.stroke(fork); g.strokeStyle = "#c47a3d"; g.lineWidth = 11; g.stroke(fork);
    arm(g, s.x, [s.x, s.y + 54]); if (!pull && ready) { band(1); drawBall(g, x, y, 15); }
  }
  /** Натягнута сніжка лежить поверх котика, тому малюється після нього. */
  function over(g) {
    if (!playing || way !== 2 || !hand) return;
    const p = pulled(), s = sling(), x = s.x + p.x, y = s.y + p.y; for (const k of [-1, 1]) for (const [w, col] of [[10, INK], [5, "#ff6b57"]]) { g.lineCap = "round"; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(s.x + k * 32, s.y - 10); g.lineTo(x, y); g.stroke(); } drawBall(g, x, y, 17);
  }
  return {
    get on() { return playing; },
    get busy() { return playing || !card.hidden; },
    /** Кадр гри: під друзями й вашим котиком. now у мілісекундах, look: ваш котик. */
    frame(g, now, look) { if (!playing) return; me = look; head = 716 - (nameLift(look) - 6) * 1.22; const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; move(dt); if (playing) draw(g, now / 1000); },
    over,
    /** Котик біля вікна чи вже ні. */
    show(yes) { open = yes; if (!yes) { asking = refused = false; stop(); } buttons(); },
    /** Почалася тривога, шахед ще не з'явився: питаємо. false: він уже летить або тривоги немає. */
    ask(yes) { if (!yes) refused = false; const want = yes && !refused; if (want !== asking) { asking = want; buttons(); } },
    /** «Тривога за вікном» вимкнена: гру не пропонуємо. */
    allow(yes) { allowed = yes; buttons(); },
    stop,
  };
}
