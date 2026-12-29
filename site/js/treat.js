// Котик-розробник на екрані результатів: визирає згори, дістається до банки (щоразу інакше, ways.js), просить пригостити.
// Тут і рух, і малювання цієї сцени. Гра про неї знає лише mountTreat(). Котик власний, у конструкторі його немає.
import { INK, drawCat, drawFace, drawPaw, on } from "./paint.js";
import { fromCode, lookOf } from "./cats.js";
import { MAX_GIFTS, WISHES } from "./gifts.js";
import { makeWays } from "./ways.js";

const JAR = "https://send.monobank.ua/jar/8hN4oJRtaH"; // банка власника гри
const TEXT = "Я котик, який розробив гру «Котошапка». Якщо вона потішила тебе і твоїх друзів, можеш мене пригостити.";
const LOOK = lookOf(fromCode("121500")), RED = "#b5352c", BOOT = "#7a5cff", BOOT_D = "#5638d6", SCARF = "#2fcf9a", CROWN = lookOf(fromCode("121505")), BASE = 262, RAD = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (t) => t * t * (3 - 2 * t), drop = (t) => t * t;
const TURN = "hat-exit"; // який вихід був останнім, пам'ятає браузер
let turn = 0;
try { turn = Number(localStorage.getItem(TURN)) || 0; } catch { /* без сховища починаємо з оленів */ }
let hinted = false, answered = false, glad = false, hugs = 0; // до закриття сторінки: підказка один раз, після відповіді котик не кличе

/* ---------- Малювання ---------- */
const S = (g, d, f, l, c = INK) => { const p = new Path2D(d); if (f) { g.fillStyle = f; g.fill(p); } if (l) { g.lineWidth = l; g.lineCap = g.lineJoin = "round"; g.strokeStyle = c; g.stroke(p); } };
const O = (g, x, y, a, b, f, l, c = INK) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); if (f) { g.fillStyle = f; g.fill(); } if (l) { g.lineWidth = l; g.strokeStyle = c; g.stroke(); } };
/** Гумовий чобіт. k: куди дивиться носок (-1 вліво, 1 вправо, 0 на нас). */
function boot(g, x, y, k, a = 0) {
  g.save(); g.translate(x, y); g.rotate(a); if (k > 0) g.scale(-1, 1);
  if (k) { S(g, "M-19,-44 H20 V4 Q20,14 12,14 H-34 Q-46,12 -42,0 Q-38,-10 -22,-13 Q-18,-18 -19,-44Z", BOOT, 5.5); S(g, "M-43,8 H20 V16 Q20,20 15,20 H-36 Q-44,18 -43,8Z", "#ffc93c", 5); S(g, "M-9,-28 V-10", null, 5, "#b7a6ff"); }
  else { S(g, "M-21,-44 H21 L24,2 Q26,15 14,15 H-14 Q-26,15 -24,2Z", BOOT, 5.5); S(g, "M-25,7 H25 V15 Q25,21 18,21 H-18 Q-25,21 -25,15Z", "#ffc93c", 5); S(g, "M-10,-28 V-10", null, 5, "#b7a6ff"); }
  S(g, k ? "M-23,-50 H24 V-37 H-23Z" : "M-25,-50 H25 V-37 H-25Z", BOOT_D, 5); g.restore();
}
const arm = (g, x1, y1, x2, y2, bend) => { const d = `M${x1},${y1} Q${(x1 + x2) / 2 + bend},${(y1 + y2) / 2 + 14} ${x2},${y2}`; S(g, d, null, 31); S(g, d, null, 20, LOOK.col); drawPaw(LOOK, x2, y2, 0.8); };
/** Сноуборд: одна широка дошка з двома кріпленнями. w: наскільки видно верх дошки. */
function plank(g, x, y, a, s = 1, w = 27) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  const d = `M-84,${-w} H84 C126,${-w} 126,${w} 84,${w} H-84 C-126,${w} -126,${-w} -84,${-w}Z`, p = new Path2D(d);
  S(g, d, "#ff6b57", 0); g.save(); g.clip(p); S(g, `M-30,${-w - 4} L-4,${w + 4} H26 L0,${-w - 4}Z`, "#ffc93c"); S(g, `M-120,${-w} L-96,${w} H-86 L-110,${-w}Z M88,${-w} L112,${w} H122 L98,${-w}Z`, "#fff"); g.restore();
  S(g, d, null, 6);
  if (w > 18) for (const k of [-1, 1]) { S(g, `M${k * 52 - 15},${-w * 0.62} H${k * 52 + 15} V${w * 0.62} H${k * 52 - 15}Z`, "#2b2829", 5); S(g, `M${k * 52 - 15},0 H${k * 52 + 15}`, null, 6, "#b7a6ff"); }
  g.restore();
}
/** Олень біжить уліво; (0, 0) це земля під ним. */
function drawDeer(g, p, tint) {
  const COL = tint ? "#a86f45" : "#c08552", leg2 = (x, ph, far) => { const a = Math.sin(p + ph) * 30, u = Math.max(0, Math.cos(p + ph)) * 15; S(g, `M${x},-66 Q${x + a * 0.2 + 6},-38 ${x + a},${-7 - u}`, null, 20); S(g, `M${x},-66 Q${x + a * 0.2 + 6},-38 ${x + a},${-7 - u}`, null, 10, far ? "#8a5a38" : COL); S(g, `M${x + a - 7},${-11 - u} h14 v9 h-16Z`, "#2b2829", 3); };
  leg2(-26, 0.7, true); leg2(56, 3.6, true); S(g, "M66,-104 q18,-8 16,8 q-6,10 -18,6Z", "#f3e2cc", 5);
  S(g, "M-86,-158 C-96,-190 -118,-190 -122,-212 M-104,-184 C-88,-196 -92,-210 -84,-220 M-74,-156 C-66,-186 -44,-186 -40,-210 M-58,-181 C-72,-194 -66,-208 -72,-216", null, 15); S(g, "M-86,-158 C-96,-190 -118,-190 -122,-212 M-104,-184 C-88,-196 -92,-210 -84,-220 M-74,-156 C-66,-186 -44,-186 -40,-210 M-58,-181 C-72,-194 -66,-208 -72,-216", null, 6.5, "#f0cf9b");
  S(g, "M-60,-150 L-32,-160 Q-34,-138 -58,-136Z", COL, 5);
  S(g, "M-46,-112 C-62,-128 -58,-146 -66,-154 C-76,-166 -98,-162 -104,-150 L-130,-136 C-140,-128 -136,-114 -122,-114 L-92,-116 C-88,-96 -80,-52 -36,-52 H46 C72,-52 78,-70 72,-94 C66,-114 40,-116 16,-114 Z", COL, 6);
  S(g, "M-86,-92 C-82,-66 -62,-55 -36,-55 H-6 C-40,-62 -58,-78 -62,-100Z", "#f3e2cc"); O(g, -94, -141, 5, 7, INK); O(g, -132, -126, 8, 7, "#2b2829", 3);
  S(g, "M-92,-106 Q-70,-94 -50,-112 L-46,-98 Q-70,-78 -90,-90Z", "#2fcf9a", 5); O(g, -70, -84, 7, 7, "#ffc93c", 4);
  leg2(-44, 0, false); leg2(40, 2.9, false);
}
/** Гладка крива через точки [x, y, розмір]. find(d) дає місце на відстані d від початку. */
function curve(pts, M = 400) {
  const n = pts.length - 1, P = [], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), pt = (k) => pts[clamp(k, 0, n)], marks = [];
  for (let i = 0; i <= M; i++) { const v = (i / M) * n, m = Math.min(n - 1, Math.floor(v)), t = v - m, p = [0, 1, 2].map((c) => cr(pt(m - 1)[c], pt(m)[c], pt(m + 1)[c], pt(m + 2)[c], t)); p[3] = i ? P[i - 1][3] + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0; P.push(p); }
  for (let k = 0; k <= n; k++) marks.push(P[Math.round((k / n) * M)][3]);
  const find = (d) => { let a = 0, b = M; while (b - a > 1) { const m = (a + b) >> 1; if (P[m][3] <= d) a = m; else b = m; } const f = clamp((d - P[a][3]) / (P[b][3] - P[a][3] || 1), 0, 1); return [0, 1, 2].map((c) => P[a][c] + (P[b][c] - P[a][c]) * f); };
  return { L: P[M][3], find, marks };
}
/** Ланцюжок точок: тяжіння, опір повітря, сталі відстані між сусідами. */
function chain(nodes, seg, dt, gravity, drag, steps) {
  const n = nodes.length, k = Math.max(0, 1 - drag * dt);
  for (let i = 1; i < n; i++) { const a = nodes[i], x = a.x, y = a.y; a.x += (x - a.ox) * k; a.y += (y - a.oy) * k + gravity * dt * dt; a.ox = x; a.oy = y; }
  for (let r = 0; r < steps; r++) for (let i = 1; i < n; i++) {
    const a = nodes[i - 1], b = nodes[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001, wa = i === 1 ? 0 : a.w ?? 1, wb = b.w ?? 1, f = (d - seg) / d / (wa + wb);
    a.x += dx * f * wa; a.y += dy * f * wa; b.x -= dx * f * wb; b.y -= dy * f * wb;
  }
}

/** Скляна банка. Малюнок сталий, тексту користувачів тут немає. */
const JAR_SVG = `<svg viewBox="0 0 128 168" aria-hidden="true"><path d="M18,48 Q14,32 30,28 H98 Q114,32 110,48 Q122,58 122,76 V146 Q122,164 104,164 H24 Q6,164 6,146 V76 Q6,58 18,48Z" fill="#dff3f7"/><g><g><ellipse cx="42" cy="150" rx="15" ry="7.5" fill="#f3b72f" stroke="#0f0e0f" stroke-width="3.4"/><path d="M36,148.5 h9" stroke="#fff3c4" stroke-width="2.6" stroke-linecap="round"/></g><g><ellipse cx="72" cy="152" rx="15" ry="7.5" fill="#f3b72f" stroke="#0f0e0f" stroke-width="3.4"/><path d="M66,150.5 h9" stroke="#fff3c4" stroke-width="2.6" stroke-linecap="round"/></g><g><ellipse cx="92" cy="146" rx="15" ry="7.5" fill="#f3b72f" stroke="#0f0e0f" stroke-width="3.4"/><path d="M86,144.5 h9" stroke="#fff3c4" stroke-width="2.6" stroke-linecap="round"/></g><g><ellipse cx="56" cy="142" rx="15" ry="7.5" fill="#f3b72f" stroke="#0f0e0f" stroke-width="3.4"/><path d="M50,140.5 h9" stroke="#fff3c4" stroke-width="2.6" stroke-linecap="round"/></g><g class="t-fall" style="transition-delay:0.05s"><ellipse cx="80" cy="138" rx="15" ry="7.5" fill="#f3b72f" stroke="#0f0e0f" stroke-width="3.4"/><path d="M74,136.5 h9" stroke="#fff3c4" stroke-width="2.6" stroke-linecap="round"/></g><g class="t-fall" style="transition-delay:0.18s"><ellipse cx="40" cy="136" rx="15" ry="7.5" fill="#f3b72f" stroke="#0f0e0f" stroke-width="3.4"/><path d="M34,134.5 h9" stroke="#fff3c4" stroke-width="2.6" stroke-linecap="round"/></g><g class="t-fall" style="transition-delay:0.3s"><ellipse cx="62" cy="130" rx="15" ry="7.5" fill="#f3b72f" stroke="#0f0e0f" stroke-width="3.4"/><path d="M56,128.5 h9" stroke="#fff3c4" stroke-width="2.6" stroke-linecap="round"/></g><g class="t-fall" style="transition-delay:0.42s"><ellipse cx="88" cy="128" rx="15" ry="7.5" fill="#f3b72f" stroke="#0f0e0f" stroke-width="3.4"/><path d="M82,126.5 h9" stroke="#fff3c4" stroke-width="2.6" stroke-linecap="round"/></g><g class="t-fall" style="transition-delay:0.55s"><ellipse cx="46" cy="122" rx="15" ry="7.5" fill="#f3b72f" stroke="#0f0e0f" stroke-width="3.4"/><path d="M40,120.5 h9" stroke="#fff3c4" stroke-width="2.6" stroke-linecap="round"/></g><g class="t-fall" style="transition-delay:.7s"><path d="M36,108 Q60,88 84,108 L98,97 L96,119 L84,108 Q60,128 36,108Z" fill="#5fb0c9" stroke="#0f0e0f" stroke-width="3.6" stroke-linejoin="round"/><circle cx="50" cy="105" r="2.6"/></g></g><path d="M18,48 Q14,32 30,28 H98 Q114,32 110,48 Q122,58 122,76 V146 Q122,164 104,164 H24 Q6,164 6,146 V76 Q6,58 18,48Z" fill="#bfe6ef55" stroke="#0f0e0f" stroke-width="4.6" stroke-linejoin="round"/><path d="M17,82 V126 M17,136 V142" stroke="#fff" stroke-width="5" stroke-linecap="round"/><g class="t-lid"><rect x="18" y="12" width="92" height="20" rx="7" fill="#ff6b57" stroke="#0f0e0f" stroke-width="4.6"/><path d="M50,21 H78" stroke="#0f0e0f" stroke-width="5" stroke-linecap="round"/></g><g transform="rotate(-3 64 78)"><rect x="24" y="58" width="80" height="37" rx="5" fill="#fff" stroke="#0f0e0f" stroke-width="3.4"/><text x="64" y="74" text-anchor="middle" font-family="Rubik" font-weight="900" font-size="11.5">Котику на</text><text x="64" y="88" text-anchor="middle" font-family="Rubik" font-weight="900" font-size="11.5">смаколики</text></g></svg>`;
const HEART = new Path2D("M0,9 C-15,-2 -8,-13 0,-5 C8,-13 15,-2 0,9Z"), FISH = new Path2D("M-14,0 Q-3,-10 9,0 L16,-6 L15,6 L9,0 Q-3,10 -14,0Z"), SLIP = new Path2D("M-7,-9 H7 V9 H-7Z"), PAPER = ["#ffc93c", "#2fcf9a", "#7a5cff", "#ff6b57"];

const el = (tag, className, text, onclick) => Object.assign(document.createElement(tag), { className, textContent: text ?? "", onclick: onclick ?? null }, tag === "button" ? { type: "button" } : {});
const link = (text, onclick) => Object.assign(el("a", "t-main", text, onclick), { href: JAR, target: "_blank", rel: "noopener" });

/** Котик визирає з-за картки з особливим побажанням, очі сердечками, лапки на її краю. Край картки на висоті 66. */
export function giftCat() {
  const c = el("canvas", "peeker"), g = c.getContext("2d"); c.width = 360; c.height = 252; g.scale(3, 3);
  on(g, 1, () => { g.save(); g.beginPath(); g.rect(0, 0, 120, 66); g.clip(); g.translate(60, 21); g.scale(0.4, 0.4); drawCat(LOOK); drawFace(LOOK, { mood: "love" }); g.restore(); for (const e of [-1, 1]) drawPaw(LOOK, 60 + e * 45, 68, 0.46); });
  return c;
}

/** Показує котика поверх host. onWish(номер) викликає, коли людина відкрила листочок; mine() дає номери побажань, які вона вже має; owe пам'ятає, що людина пригостила, але листочка ще не обрала. Повертає функцію, яка все прибирає. */
export function mountTreat(host, onWish, mine, owe) {
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const root = el("div"), stage = el("div", "t-stage"), dim = el("div", "t-dim"), fxEl = el("canvas", "t-fx"), say = el("p", "t-say"), tip = el("button", "t-tip", "А це котик, який створив цю гру", open), jar = el("button", "t-jar", "", () => stage.querySelector("a.t-main")?.click()), cat = el("button", "t-cat", "", open), skin = el("canvas"), card = el("div", "t-card"), x = el("button", "t-x", "×", close), ask = el("div", "t-ask");
  root.id = "treat"; tip.append(el("b", "", "Натисни на нього!")); jar.innerHTML = JAR_SVG; jar.ariaLabel = "Банка: пригостити котика"; cat.ariaLabel = "Котик, який створив гру"; x.innerHTML = document.getElementById("pclose").innerHTML; x.classList.add("round"); x.ariaLabel = "Закрити"; say.ariaHidden = "true";
  card.role = ask.role = "dialog"; card.ariaLabel = "Пригостити котика"; ask.ariaLabel = "Може, передумаєш?";
  ask.append(el("b", "", "Може, передумаєш?"), link("Гаразд, пригощу", treat), el("button", "", "Іншим разом", leave));
  skin.width = 960; skin.height = 740; cat.append(skin); stage.append(say, tip, jar, cat, ask, card, x); root.append(dim, fxEl, stage); host.append(root);
  const ctx = skin.getContext("2d"), fx = fxEl.getContext("2d");

  // Сцена намальована на ширину 390. E: скільки місця лишається з кожного боку на широкому екрані
  let k = 1, H = 844, E = 0, HX = 312, ground = 600;
  const HANG = () => ({ x: HX, y: -103, s: 0.76, r: 180 }), HALF = () => ({ x: 236, y: ground * 0.55, s: 0.6 }), SIT = () => ({ x: 122, y: ground + 5, s: 0.76, r: 0 }), HUG = () => ({ x: 190, y: ground + 5, s: 0.8, r: 0 });
  let at = { ...HANG(), y: -270 }, pose = "hang", mood = "calm", dir = -1, sweet = 0, peek = 0, look = LOOK, near = 0, res = 2, calling = false, board = false, tow = false, lean = 0, team = null, run = 0, timers = [], alive = true, frame = 0;
  let q = 0, qv = 0, facing = -1, lag = 0, lagv = 0, phase = 0, ox = at.x, oy = at.y, vx = 0, vy = 0, clock = 0, scarf = [], snow = [], bits = [], dirty = false;
  const isOpen = () => root.classList.contains("open"), later = (f, ms) => timers.push(setTimeout(f, ms)), stop = () => { run++; timers.forEach(clearTimeout); timers = []; }, pause = (ms) => new Promise((r) => later(r, ms));
  const place = () => { const z = pose === "hang" ? 0 : q; cat.style.transform = `translate(${at.x}px,${at.y + (pose === "hang" ? peek : 0)}px) rotate(${at.r}deg) scale(${at.s * (1 - z * 0.75)},${at.s * (1 + z)})`; };
  const kick = (v) => { if (!calm) qv += v; }; // поштовх: мінус стискає, плюс витягує
  const feel = (m) => { mood = m; if (calm) draw(); }, speak = (text) => { say.textContent = text; say.classList.toggle("on", Boolean(text)); }, hint = (on) => tip.classList.toggle("on", on);
  /** Точка на котику (у його одиницях) → місце на сцені, і навпаки. */
  const world = (lx, ly) => { const a = (lx - 150) * at.s, b = (ly - 330) * at.s, c = Math.cos(at.r * RAD), s = Math.sin(at.r * RAD); return [at.x + a * c - b * s, at.y + a * s + b * c]; };
  const local = (px, py) => { const a = px - at.x, b = py - at.y, c = Math.cos(at.r * RAD), s = Math.sin(at.r * RAD); return [150 + (a * c + b * s) / at.s, 330 + (-a * s + b * c) / at.s]; };

  function layout() {
    k = clamp(innerWidth, 300, 460) / 390; H = innerHeight / k; E = Math.max(0, (innerWidth / k - 390) / 2); HX = 312 + Math.min(E, 110);
    stage.style.transform = `translateX(${E * k}px) scale(${k})`; stage.style.height = `${H}px`; fxEl.width = Math.round(innerWidth * 2); fxEl.height = Math.round(innerHeight * 2);
    tip.style.left = `${HX - 172}px`; say.style.left = `${HX}px`; stand();
    if (pose === "hang") Object.assign(at, HANG()); else if (pose === "sit" && isOpen()) Object.assign(at, SIT()); else if (pose === "hug") Object.assign(at, HUG()); place();
  }
  /** Картка стоїть унизу, банка на її верхньому краю. */
  function stand() { if (card.offsetHeight) ground = H - 16 - card.offsetHeight; card.style.top = `${ground}px`; jar.style.top = `${ground - 164}px`; ask.style.top = `${HALF().y + 16}px`; }
  function fill(...parts) { card.replaceChildren(...parts); stand(); if (isOpen() && (pose === "sit" || pose === "wait")) move(SIT(), 260); if (pose === "hug") move(HUG(), 260); if (pose === "close") move(CLOSE(), 260); }

  /* ---------- Фізика: пружність тіла, шарф, сніг ---------- */
  function physics(dt, t) {
    const dx = at.x - ox, dy = at.y - oy, far = Math.hypot(dx, dy); ox = at.x; oy = at.y;
    if (far > 70) { vx = vy = 0; scarf = []; } else { vx += (dx / dt - vx) * 0.35; vy += (dy / dt - vy) * 0.35; }
    if (pose === "walk") phase += (Math.min(far, 20) * Math.PI) / (66 * at.s); // крок залежить від пройденого шляху, ноги не ковзають
    qv += (-330 * q - 15 * qv) * dt; q = clamp(q + qv * dt, -0.3, 0.24); facing += (dir - facing) * Math.min(1, dt * 11);
    lagv += ((-vx * 0.09 - lag) * 80 - lagv * 7) * dt; lag = clamp(lag + lagv * dt, -34, 34);
    if (pose === "hang") scarf = [];
    else {
      const side = pose === "fly" ? 1 : -facing, [ax, ay] = world(150 + side * 60, 204), seg = 17 * at.s, speed = Math.hypot(vx, vy);
      if (!scarf.length) scarf = Array.from({ length: 10 }, (_, i) => ({ x: ax + side * i, y: ay + i * seg, ox: ax + side * i, oy: ay + i * seg }));
      for (let s = 0; s < 3; s++) {
        scarf[0].x = ax; scarf[0].y = ay; scarf.forEach((p, i) => { if (i) { p.ox -= side * 0.02; p.oy += Math.sin(t * 17 - i * 0.9) * speed * 0.00014 * i; } }); // тріпоче від швидкості
        chain(scarf, seg, dt / 3, 1150 * at.s, 7.5, 12);
        for (let i = 2; i < scarf.length; i++) { const a = scarf[i - 2], b = scarf[i], ex = b.x - a.x, ey = b.y - a.y, d = Math.hypot(ex, ey) || 0.001, m = seg * 1.82; if (d < m) { const f = ((m - d) / d) * 0.5; b.x += ex * f; b.y += ey * f; if (i > 2) { a.x -= ex * f * 0.5; a.y -= ey * f * 0.5; } } } // тканина не складається гармошкою
      }
    }
    effects(dt);
  }
  /** Шар під котиком: олені, сніг, рибки й сердечка. */
  function effects(dt) {
    const busy = Boolean(team || snow.length || bits.length || ways.busy()); if (!busy && !dirty) return; dirty = busy;
    fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, fxEl.width, fxEl.height); fx.setTransform(2 * k, 0, 0, 2 * k, 2 * k * E, 0);
    ways.paint(fx, dt);
    if (team) for (const m of team.deer) if (m.s) { fx.save(); fx.translate(m.x, m.y); fx.rotate(m.a); fx.scale(m.s * (m.dir > 0 ? -1 : 1), m.s); drawDeer(fx, m.p, m.far); fx.restore(); }
    if (team?.rope) { const [hx, hy] = world(150 + dir * 122, 214); for (const m of team.deer) if (m.s) { const tx = m.x - m.dir * 44 * m.s, ty = m.y - 88 * m.s; for (const [w, c] of [[6.5, INK], [2.6, "#ffc93c"]]) { fx.strokeStyle = c; fx.lineWidth = w; fx.lineCap = "round"; fx.beginPath(); fx.moveTo(hx, hy); fx.quadraticCurveTo((hx + tx) / 2, Math.max(hy, ty) + 7, tx, ty); fx.stroke(); } } }
    const fall = (p, g, drag) => { p.life -= dt; p.vy += g * dt; const f = 1 - drag * dt; p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; return p.life > 0; };
    fx.fillStyle = "#fff"; snow = snow.filter((p) => { if (!fall(p, 820, p.drag)) return false; fx.globalAlpha = Math.min(1, p.life * 3.2); fx.beginPath(); fx.arc(p.x, p.y, p.r, 0, 7); fx.fill(); return true; });
    fx.strokeStyle = INK; fx.lineWidth = 2.4; fx.lineJoin = "round"; bits = bits.filter((p) => { if (!fall(p, 640, 1.5)) return false; p.a += p.w * dt; fx.globalAlpha = Math.min(1, p.life * 2.5); fx.save(); fx.translate(p.x, p.y); fx.rotate(p.a); fx.fillStyle = p.color; fx.fill(p.shape); fx.stroke(p.shape); fx.restore(); return true; }); fx.globalAlpha = 1;
  }
  /** Сніг летить віялом, сповільнюється в повітрі й падає. */
  function spray(px, py, n, side, power = 1) { if (!calm) for (let i = 0; i < n && snow.length < 300; i++) { const r = 1.2 + Math.random() ** 2 * 4.6, a = (12 + Math.random() * 58) * RAD, v = (90 + Math.random() * 300) * power; snow.push({ x: px + (Math.random() - 0.5) * 16, y: py, vx: side * Math.cos(a) * v, vy: -Math.sin(a) * v, r, drag: 3.4 - r * 0.4, life: 0.45 + Math.random() * 0.55 }); } }
  function boom(n) { if (!calm) for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 160 + Math.random() * 480; bits.push({ x: 195, y: ground - 190, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260, a, w: Math.random() * 10 - 5, life: 1.5 + Math.random() * 1.2, shape: [HEART, FISH, SLIP][i % 3], color: ["#d8392f", "#5fb0c9", PAPER[i % 4]][i % 3] }); } }
  /** Кроки фізики, доки f не поверне true. Обіцянка дає false, якщо рух перервали. */
  const sim = (f) => { const me = run; return new Promise((done) => { let was = performance.now(), sum = 0; requestAnimationFrame(function step(now) { if (me !== run) return done(false); const dt = clamp((now - was) / 1000, 0.001, 0.032); was = now; sum += dt; const end = f(dt, sum); place(); end ? done(true) : requestAnimationFrame(step); }); }); };
  function move(to, ms, ease = (t) => t, arc = 0) {
    const me = run, from = { ...at }; if (calm) { Object.assign(at, to); place(); draw(); return Promise.resolve(true); }
    return new Promise((done) => { const t0 = performance.now(); (function step(now) { if (me !== run) return done(false); const t = clamp((now - t0) / ms, 0, 1), e = ease(t); for (const c in to) at[c] = from[c] + (to[c] - from[c]) * e; at.y -= Math.sin(t * Math.PI) * arc; place(); if (t < 1) requestAnimationFrame(step); else done(true); })(t0); });
  }

  /* ---------- Котик ---------- */
  function face(g, t) {
    const blink = !calm && t % 3.7 < 0.13, m = mood === "joy" ? "laugh" : mood === "cry" ? (pose === "hang" ? "grump" : "cry") : mood === "love" || mood === "purr" ? mood : null;
    if (m || sweet < 0.04) return drawFace(look, { mood: m, blink: blink && !m, look: [pose === "walk" || pose === "ride" ? dir * 0.8 : Math.sin(t * 0.9) * 0.5, 0.2] });
    drawFace({ ...LOOK, eyes: 0 }, {}); // «милі очі»: виростають і блищать
    const w = sweet, sh = calm ? 0 : Math.sin(t * 7) * 1.3;
    for (const e of [-1, 1]) {
      const cx = 54 * e, r = 25 + 17 * w;
      if (blink) { O(g, cx, 71, r, r * 0.98, LOOK.col); S(g, `M${cx - 32},74 Q${cx},92 ${cx + 32},74`, null, 7); }
      else { O(g, cx, 71, r, r * 0.98, "#fdfdfb", 6); O(g, cx, 72 - w * 2, 13 + 18 * w, 14 + 18 * w, "#63aede", 3.5); O(g, cx, 72 - w * 3, 11 + 12 * w, 12 + 13 * w, INK); O(g, cx + 9 + sh, 60 - w * 3, 4 + 6 * w, 4 + 6 * w, "#fff"); O(g, cx - 9 + sh, 82, 5 * w, 5 * w, "#fff"); O(g, cx + sh * 0.6, 97, 15 * w, 4 * w, "rgba(214,242,255,.9)"); }
      O(g, cx, 71, 39 + 8 * w, 37 + 8 * w, null, 7, RED); S(g, `M${e * 26},${18 - 12 * w} Q${e * 52},${10 - 4 * w} ${e * 80},${16 + 8 * w}`, null, 7 * w + 0.01);
    }
    S(g, "M-9,66 Q0,57 9,66", null, 7, RED);
  }
  function scarfTail(g) {
    if (scarf.length < 3) return; const pts = scarf.map((p) => local(p.x, p.y)), d = "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join("L"), n = pts.length - 1, [ex, ey] = pts[n], [px, py] = pts[n - 1];
    const line = (w, c, dash) => { g.save(); g.lineJoin = "round"; g.lineCap = "butt"; if (dash) g.setLineDash(dash); g.lineWidth = w; g.strokeStyle = c; g.stroke(new Path2D(d)); g.restore(); };
    g.save(); g.translate(ex, ey); g.rotate(Math.atan2(ey - py, ex - px)); for (const y of [-9, 0, 9]) { S(g, `M-2,${y} H15`, null, 9); S(g, `M-2,${y} H14`, null, 4, "#fff"); } S(g, "M-3,-14 V14", null, 5); g.restore();
    line(33, INK); line(22, SCARF); line(22, "#ffc93c", [11, 27]);
  }
  const scarfLoop = (g) => { S(g, "M66,190 Q150,226 234,190 L238,212 Q150,250 62,212Z", SCARF, 5.5); S(g, "M104,207 L101,229 M150,215 V237 M196,207 L199,229", null, 8, "#ffc93c"); };
  const tail = (g, d) => { S(g, d, null, 27); S(g, d, null, 16, LOOK.col); };
  function body(g, t, turn = 0, low = 0) {
    g.save(); g.beginPath(); g.moveTo(0, -10); g.lineTo(300, -10); g.lineTo(300, BASE - 14); g.quadraticCurveTo(150, BASE + 18, 0, BASE - 14); g.clip(); g.translate(150, 88); g.scale(0.74, 0.74); drawCat(look); g.restore();
    S(g, `M50,${BASE - 8} Q150,${BASE + 13} 250,${BASE - 8}`, null, 5.6); g.save(); g.translate(150 + turn, 88 + low); g.scale(0.74, 0.74); face(g, t); g.restore();
  }
  const leg = (g, x1, x2, y2) => { S(g, `M${x1},${BASE - 4} L${x2},${y2}`, null, 34); S(g, `M${x1},${BASE - 4} L${x2},${y2}`, null, 23, LOOK.col); };
  const poses = {
    hang(g, t) { body(g, t); for (const e of [-1, 1]) drawPaw(LOOK, 150 + e * 112, 197 + peek * 1.3, 1.05); }, // видно голову й лапки, що тримаються за край
    ride(g, t) { // борд під ногами; за оленями тримається за повід
      const c = clamp(vy * 0.05, -16, 20) + Math.sin(t * 6) * 3, f = facing; scarfTail(g); plank(g, 150, 312, 0, 1.12, 15); tail(g, `M${150 - f * 70},236 Q${150 - f * 132},222 ${150 - f * 128},${168 + c} T${150 - f * 112},${124 + c}`);
      leg(g, 112, 96, 276); leg(g, 188, 204, 276); boot(g, 96, 296, dir); boot(g, 204, 296, dir); g.save(); g.translate(150, 300); g.rotate(lean); g.translate(-150, -288); body(g, t, f * 10); scarfLoop(g);
      if (tow) { arm(g, 150 - dir * 58, 208, 150 + dir * 116, 222, 0); arm(g, 150 + dir * 58, 206, 150 + dir * 126, 206, 0); } else { arm(g, 84, 206, 34, 168 + c, -8); arm(g, 216, 206, 266, 168 - c, 8); } g.restore();
    },
    walk(g, t) { // на двох ногах, у чоботях, борд під однією лапкою
      const sad = mood === "cry", p = calm ? 0.8 : phase, sway = Math.sin(p) * (sad ? 0.03 : 0.055) + dir * (sad ? 0.05 : 0.03), bob = Math.abs(Math.cos(p)) * (sad ? 3 : 7), foot = (a) => ({ dx: dir * Math.cos(p + a) * (sad ? 17 : 24), up: Math.max(0, Math.sin(p + a)) * (sad ? 7 : 20) }), A = foot(0), B = foot(Math.PI);
      const tilt = () => { g.save(); g.translate(150, 310); g.rotate(sway); g.translate(-150, -310 - bob); }, w = Math.sin(t * 5) * 9 - lag * dir * 0.6, b = 150 - dir * 74;
      tilt(); tail(g, sad ? `M${b},246 Q${150 - dir * 128},262 ${150 - dir * 122 + w * 0.3},306` : `M${b},240 Q${150 - dir * 136},236 ${150 - dir * 126 + w},182 T${150 - dir * 116 + w * 1.5},134`); g.restore();
      for (const [lx, f] of dir < 0 ? [[178, B], [122, A]] : [[122, B], [178, A]]) { const y = 300 - f.up; leg(g, lx, lx + f.dx, y - 30); boot(g, lx + f.dx, y, dir, dir * f.up * 0.014); }
      tilt(); const sw = Math.sin(p) * (sad ? 5 : 20); scarfTail(g); body(g, t, facing * 9, sad ? 9 : 0); scarfLoop(g);
      if (board) { plank(g, 150 - dir * 86, 208, -Math.PI / 2 + dir * 0.13, 0.92); arm(g, 150 - dir * 58, 210, 150 - dir * 100, 238, -dir * 26); } else arm(g, 150 - dir * 64, 208, 150 - dir * 88 + sw * dir, 248, -dir * 16);
      arm(g, 150 + dir * 66, 208, 150 + dir * 88 + sw * dir, 248, dir * 16); g.restore();
    },
    sit(g, t) { // стоїть біля банки: однією лапкою тримає борд, другою показує на банку
      const joy = mood === "joy", up = joy ? -46 : mood === "cry" ? 58 : 0, w = calm ? 0 : Math.sin(t * (joy ? 9 : 2.4)) * 9 + lag, tap = mood === "beg" && !calm ? Math.max(0, Math.sin(t * 5)) * 0.12 : 0;
      tail(g, `M216,240 Q276,${250 + up * 0.2} ${268 + w},${196 + up} T${262 + w * 1.6},${152 + up * 1.3}`); if (board) plank(g, 22, 204, -Math.PI / 2 + 0.05, 0.98);
      g.save(); g.translate(0, joy && !calm ? -Math.abs(Math.sin(t * 7)) * 16 : 0); leg(g, 116, 112, 272); leg(g, 184, 188, 272); boot(g, 108, 300, -1); boot(g, 192, 300, 1, tap); scarfTail(g); body(g, t); scarfLoop(g);
      arm(g, 86, 206, board ? 34 : 74, board ? 196 : 240, -10); arm(g, 214, 206, 270, 146 + (calm ? 0 : Math.sin(t * 4) * 6), 14); g.restore();
    },
    hug(g, t) { // притулився, лапки навколо банки
      const w = calm ? 0 : Math.sin(t * 2.4) * 9 + lag; tail(g, `M84,240 Q20,226 ${26 - w},170 T${40 - w * 1.6},112`); leg(g, 116, 112, 272); leg(g, 184, 188, 272); boot(g, 108, 300, 1); boot(g, 190, 300, 1);
      g.save(); g.translate(150, 300); g.rotate(0.1 + (calm ? 0 : Math.sin(t * 5) * 0.02)); g.translate(-150, -300); body(g, t, 8); scarfLoop(g); arm(g, 196, 198, 280, 150, 10); arm(g, 176, 222, 276, 214, -6); g.restore();
    },
    close(g, t) { // притулився до екрана: обіймає того, хто дивиться
      const w = calm ? 0 : Math.sin(t * 2.4) * 5; scarfTail(g); body(g, t); scarfLoop(g);
      for (const e of [-1, 1]) { arm(g, 150 + e * 62, 214, 150 + e * 116, 168 + w * e, e * 10); }
    },
  };
  poses.wait = poses.sit;
  const ways = makeWays({
    at, sim, kick, spray, SIT, chain, body, scarfTail, scarfLoop, leg, arm, boot, tail,
    set(o) { pose = o.pose ?? pose; }, lag: () => lag, ground: () => ground,
  }, ride);
  Object.assign(poses, ways.poses);
  function draw(now = 800) {
    const t = now / 1000, goal = mood === "beg" ? 1 : 0; sweet = calm ? goal : sweet + (goal - sweet) * 0.09;
    if (!calm) { const dt = clamp((now - clock) / 1000, 0.001, 0.034); clock = now; physics(dt, t); peek += ((pose !== "hang" || calling ? 0 : -10 + Math.sin(t * 1.3) * 3) - peek) * 0.09; place(); }
    ctx.setTransform(res, 0, 0, res, 90 * res, 40 * res); ctx.clearRect(-90, -40, 480, 370); on(ctx, 1, (g) => poses[pose](g, t));
  }
  const sharp = (n) => { if (n !== res) { res = n; skin.width = 480 * n; skin.height = 370 * n; draw(); } }; // великому котику потрібне чіткіше полотно
  let tick = 0; const loop = (now) => { if (!alive) return; frame = requestAnimationFrame(loop); if (pose !== "hang" || snow.length || bits.length || ++tick % 2 === 0) draw(now); }; // поки лише визирає, малюємо вдвічі рідше

  /* ---------- Сцена ---------- */
  const tidy = () => { team = null; tow = false; lean = 0; ways.clear(); ask.classList.remove("on"); hint(false); speak(""); calling = false; }, pace = (to, v) => (Math.hypot(to.x - at.x, to.y - at.y) / v) * 1000;
  /** Олені спускаються згори й тягнуть котика на борді. Біля банки він відпускає повід і гальмує, вони біжать далі. */
  async function ride() {
    const G = ground / 613, end = SIT(), c = curve([[372, -130, 0.36], [262, 74 * G, 0.39], [84, 196 * G, 0.45], [150, 318 * G, 0.53], [318, 446 * G, 0.62], [end.x, end.y, end.s], [-230 - E, end.y, end.s]], 600), stopAt = c.marks[5];
    const lead = (d, n) => d + (128 + n * 74) * c.find(Math.max(0, d))[2] * 1.5;
    let d = 0, v = 250, go = 0, acc = 0, free = false; tow = board = true; pose = "ride"; team = { rope: true, deer: [{ p: 0 }, { p: 1.3, far: true }] };
    const herd = (dt) => { go += (free ? 520 : v) * dt; team?.deer.forEach((m, n) => { const l = Math.min(c.L - 6, lead(go, n)), [px, py, s] = c.find(l), [p2, y2] = c.find(l + 5); if (Math.abs(p2 - px) > 0.7) m.dir = Math.sign(p2 - px); m.dir ||= -1; m.a = (m.a ?? 0) + (clamp(Math.atan2(y2 - py, Math.abs(p2 - px) + 2) * 0.4, -0.1, 0.5) * m.dir - (m.a ?? 0)) * Math.min(1, dt * 8); m.x = px; m.y = py - Math.abs(Math.sin(m.p * 0.5)) * 9 * s - (n ? 7 : 0); m.s = s * 1.06; m.p += dt * 13; }); };
    const ok = await sim((dt) => {
      v += (free ? 0 : (345 - v) * 1.8) * dt; const left = stopAt - d; if (!free && left < 105) { free = true; team.rope = tow = false; kick(-1.6); }
      if (free) v = Math.max(40, Math.min(v, Math.sqrt(1280 * Math.max(0, left)) + 20)); d += v * dt; herd(dt); if (!free) go = d;
      const [px, py, s] = c.find(d), [p2, y2] = c.find(d + 7); if (Math.abs(p2 - px) > 0.8) dir = Math.sign(p2 - px);
      const want = clamp((Math.atan2(y2 - py, Math.abs(p2 - px) + 2) / RAD) * 0.36, -4, 20) * dir - (free ? 11 : 7) * dir * (free ? 1 : -1); at.r += (want - at.r) * Math.min(1, dt * 8); lean += ((free ? 0.1 : -0.12) * dir - lean) * Math.min(1, dt * 7); Object.assign(at, { x: px, y: py, s });
      acc += dt * (free ? 120 : 46); while (acc > 1) { acc--; spray(px + dir * (free ? 40 : -62) * s, py - 8, 1, free ? dir : -dir, clamp(v / 330, 0.5, 1.2)); if (!free && Math.random() < 0.4) spray(team.deer[0].x, team.deer[0].y - 4, 1, -team.deer[0].dir, 0.55); } return left < 2;
    });
    if (!ok) return false; pose = "sit"; at.r = lean = 0; kick(-2.4); sim((dt) => { herd(dt); if (!team || team.deer.every((m) => m.x < -130 - E)) { team = null; return true; } }); return true;
  }
  async function open() {
    if (isOpen()) return; stop(); const from = pose; tidy(); feel("calm");
    if (owe.get()) { answered = glad = true; root.classList.add("open"); jar.classList.add("full"); pick(); at.r = 0; Object.assign(at, SIT()); return react(mine().length); } // уже пригостила, а листочка не обрала
    fill(el("p", "t-text", mine().length ? "Пригости мене ще раз, і відкриєш ще одне таємне побажання." : TEXT), link(mine().length ? "Пригостити ще раз" : "Пригостити котика", treat), el("p", "t-small", "Відкриється банка monobank. Це подяка автору гри, не благодійний збір.")); root.classList.add("open"); jar.classList.remove("full"); const way = turn % ways.count;
    if (from === "hang") { board = way === 0; turn = (way + 1) % ways.count; try { localStorage.setItem(TURN, turn); } catch { /* не страшно */ } }
    if (from !== "hang") { feel("joy"); pose = "walk"; dir = SIT().x < at.x ? -1 : 1; at.r = 0; if (!await move(SIT(), 1000, soft)) return; } // передумали: прямо до банки
    else { if (!await move({ y: -270 }, 260, drop)) return; at.r = 0; if (calm) Object.assign(at, SIT()); else if (!await ways.run(way)) return; }
    pose = "sit"; feel("beg"); place(); jar.classList.add("hit"); later(() => jar.classList.remove("hit"), 350);
  }
  async function close() {
    stop(); if (pose === "close") Object.assign(at, SIT()); settle(); const arrived = ["sit", "wait", "hug", "walk"].includes(pose); root.classList.remove("open"); cat.focus({ preventScroll: true }); tidy(); answered = true; feel(glad ? "joy" : "cry"); board &&= !glad; pose = "walk"; dir = 1; at.r = 0;
    if (arrived && at.y > HALF().y + 60) {
      if (!await move(HALF(), pace(HALF(), glad ? 330 : 105))) return; // помаленьку бреде назад
      if (!glad) { pose = "wait"; feel("beg"); ask.classList.add("on"); const me = run; await pause(10000); if (me !== run) return; } // озирнувся: рішення за людиною
    }
    leave(); // ще не доїхав: іде прямо звідти, де стоїть
  }
  async function leave() {
    stop(); ask.classList.remove("on"); feel(glad ? "joy" : "cry"); pose = "walk"; dir = 1; at.r = 0; const near = { x: HX, y: clamp(at.y, 150, 230), s: 0.46 };
    if (at.y > 0 && at.x < 390 + E && !await move(near, pace(near, glad ? 330 : 125))) return;
    board = false; pose = "sit"; if (!await move(HANG(), 480, soft, 26)) return; pose = "hang"; scarf = []; place(); if (calm) draw();
    if (glad) { feel("calm"); return invite(); } calling = true; speak("Ех…"); later(() => { speak(""); calling = false; }, 2600); later(() => feel("calm"), 6000);
  }
  /** Котик уже нагорі: каже, що є ще побажання, або нагадує про необране. */
  function invite() {
    const n = mine().length, text = owe.get() ? ["Твоє таємне побажання вже чекає!", "Натисни й обери!"] : n === 1 ? ["Хіба тобі не цікаво, які ще побажання залишив тобі розробник?", "Натисни на мене!"] : n === 2 ? ["Лишилося ще одне побажання. Цікаво, яке?", "Натисни на мене!"] : null;
    if (!text) return; tip.replaceChildren(text[0], el("b", "", text[1]));
    const call = () => { calling = true; hint(true); later(() => { calling = false; hint(false); }, 11000); }; later(call, 500); later(call, 45000);
  }
  /** Людина пішла за посиланням на банку. Чи був переказ, гра не знає: котик радіє, коли людина повернулася.
   *  Листочки кладемо, поки її немає: повернулася, а вони вже тут. */
  async function treat() {
    stop(); const me = run; tidy(); answered = true; owe.set(true); root.classList.add("open"); pose = "wait"; at.r = 0; feel("joy"); const dots = el("div", "t-dots"); dots.append(el("i"), el("i"), el("i")); fill(el("h2", "", "Біжу до банки!"), dots);
    await pause(600); if (me !== run) return;
    if (document.hidden) { pick(); await new Promise((r) => document.addEventListener("visibilitychange", function back() { if (!document.hidden) { document.removeEventListener("visibilitychange", back); setTimeout(r, 120); } })); if (me !== run) return; } else pick();
    glad = true; jar.classList.remove("full"); void jar.offsetWidth; jar.classList.add("full", "hit"); setTimeout(() => jar.classList.remove("hit"), 1300); react(mine().length);
  }
  const HELLO = ["Дуже-дуже дякую! Обери таємне побажання", "Танцюю для тебе! Обери одне з двох", "Іди сюди, обійму! І забирай останнє побажання"], CLOSER = ["Ближче, ще ближче!", "Ще-ще ближче!", "Обіймаю аж до хвостика!", "Ближче вже нікуди. Мур!"];
  /** Листочків щоразу менше: три, два, останній. */
  function pick() {
    const have = mine(); if (have.length >= MAX_GIFTS) { owe.set(false); return fill(el("h2", "", CLOSER[Math.min(hugs, CLOSER.length - 1)]), el("p", "t-text t-mid", "Усі побажання вже твої, тож тримай обійми."), el("button", "t-main", "Мур!", close)); }
    const row = el("div", "t-pick"); WISHES.map((_, i) => i).filter((i) => !have.includes(i)).sort(() => Math.random() - 0.5).slice(0, MAX_GIFTS - have.length).forEach((n, i) => { const b = el("button", "", "?", () => { owe.set(false); onWish(n); boom(24); const p = el("p", "t-wish", WISHES[n]); p.append(el("small", "", "Від: котика-розробника")); fill(p, el("button", "t-main", "Забираю!", close)); }); b.ariaLabel = `Листочок ${i + 1}`; row.append(b); });
    fill(el("h2", "t-hello", HELLO[have.length]), row);
  }
  /** Подяка, поки людина обирає: дощ зі смаколиків, танець у короні, обійми. Від четвертого разу котик щоразу ближче до екрана. */
  const rain = (dt, t) => { if (t < 4 && bits.length < 90 && Math.random() < 0.5) bits.push({ x: Math.random() * (390 + E * 2) - E, y: -30, vx: Math.random() * 40 - 20, vy: 60 + Math.random() * 120, a: Math.random() * 6, w: Math.random() * 6 - 3, life: 2.4, shape: [HEART, FISH][Math.floor(Math.random() * 2)], color: Math.random() < 0.6 ? "#d8392f" : "#5fb0c9" }); return t > 5; };
  const dance = (dt, t) => { const b = t * 5.2; at.x = 170 + Math.sin(b / 2) * 74; at.y = SIT().y - Math.abs(Math.sin(b)) * 26; at.r = Math.sin(b / 2) * 11; dir = Math.cos(b / 2) < 0 ? -1 : 1; if (Math.floor(t * 1.4) !== Math.floor((t - dt) * 1.4)) boom(9); return t > 6; };
  const CLOSE = () => { const s = Math.min(3.3, 1.45 + near * 0.46); return { x: 195, y: ground * 0.52 + 190 * s, s, r: 0 }; }; // очі лишаються посередині
  async function react(n) {
    const me = run; board = false; look = LOOK; at.r = 0;
    if (n < 2) { feel("joy"); pose = "sit"; look = n ? CROWN : LOOK; Object.assign(at, SIT()); boom(40); if (calm) return draw(); if (!await sim(n ? dance : rain)) return; }
    else { near = n === 2 ? 0 : ++hugs; if (n > 2) near = Math.min(near, 4); feel("love"); pose = "close"; sharp(4); jar.classList.add("shy"); boom(40); if (!await move(CLOSE(), 480, soft)) return; if (calm) return; await pause(5200 + near * 500); }
    if (me !== run) return; settle(); feel("love"); if (await move(HUG(), 480, soft)) pose = "hug";
  }
  const settle = () => { look = LOOK; sharp(2); jar.classList.remove("shy"); at.r = 0; dir = 1; if (pose === "close") pose = "sit"; };
  const onKey = (e) => { if (e.key === "Escape" && isOpen()) { e.stopImmediatePropagation(); close(); } }; dim.onclick = close;
  addEventListener("keydown", onKey, true); addEventListener("resize", layout); layout(); at.y = -270; place(); if (calm) draw(); else loop(performance.now());
  later(() => move(HANG(), 700, soft), 2500); // спершу людина читає свої побажання
  if (owe.get() || mine().length) later(invite, 3200);
  else if (!hinted && !answered) { later(function tell() { if (document.querySelector("#foto:not([hidden])")) return later(tell, 1500); hinted = calling = true; hint(true); later(() => { calling = false; hint(false); }, 8900); }, 4600); } // поки роблять спільне фото, підказка чекає
  return () => { alive = false; stop(); cancelAnimationFrame(frame); removeEventListener("keydown", onKey, true); removeEventListener("resize", layout); root.remove(); };
}
