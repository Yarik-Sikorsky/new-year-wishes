// «Біля вікна»: вулиця на весь екран, унизу підвіконня, ваш котик стоїть спиною. Хто з друзів теж біля вікна, стоїть поруч. Не знає ні про гру, ні про базу.
import { ALARM, E, P, catSide, drawAlarm, drawCat, drawHeart, drawLongArm, drawPaw, nameLift, on } from "./paint.js";
import { drawSky } from "./view.js";
import { drawLive, drawView } from "./rooms.js";
import { meow, purrPitch, startPurr, stopPurr } from "./sound.js";

const TOP = 26, H = 844, SILL = 726, INK = "#0f0e0f", COLORS = ["#ffd23f", "#ff6b8a", "#7fd8ff", "#b8a2ff", "#8ff0b0", "#ffffff"];
const ease = (t) => t * t * (3 - 2 * t), clamp = (t) => Math.min(1, Math.max(0, t));
/** Наскільки котик присів: 1 у мить вибуху, потім обережно визирає. at0: секунди від початку тривоги або -1. */
export const duckAt = (at0) => (at0 < 0 ? 0 : ease(clamp((at0 - ALARM.hit + 0.12) / 0.24)) * (1 - ease(clamp((at0 - ALARM.calm + 0.3) / 1.1))));
/** Котик зі спини: без обличчя й білої грудки, хвіст ворушиться. */
export function drawBackCat(g, c, wag = 0) {
  on(g, null, () => {
    const e = catSide(c.size, 720); P(`M${-e},1060 V2300 H${e} V1060Z`, c.col, 8); drawCat({ ...c, back: true, coat: c.coat === 1 ? 0 : c.coat }); P(`M${-e + 4},1040 H${e - 4} V1130 H${-e + 4}Z`, c.col, 0.01);
    const side = catSide(c.size, 300) * 0.8, tail = `M-10,430 C${side * 0.6},430 ${side * 0.8 + wag * 14},360 ${side * 0.62 + wag * 24},285 C${side * 0.5 + wag * 30},235 ${side * 0.95 + wag * 34},205 ${side * 0.98 + wag * 40},250`;
    P(tail, null, 46); P(tail, null, 31, c.col); if (c.coat === 1) P(`M${side * 0.8 + wag * 34},222 Q${side * 0.95 + wag * 35},208 ${side * 0.98 + wag * 40},250`, null, 30, c.bib);
  });
}

/** alarmAt: () => [секунди тривоги або -1, з якого боку летить]. onHug: кого ви зараз обіймаєте (номери друзів). */
export function createGaze(canvas, alarmAt, onHug = () => {}) {
  const any = (a) => a[Math.floor(Math.random() * a.length)];
  let hugs = [], both = true, arms = new Map(), hearts = [], lean = 0, rise = 0, big = 1.22, purrOff; // hugs: кого обіймаєте ви; arms: наскільки піднята кожна лапа, 0–1
  let part0 = 0; // яку частину тривоги вже бачили
  const g = canvas.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 400, k = 1, q = 2.4, o = null, back = null, room = 0, me = null, friends = [], on0 = false, lids = 1, lidTo = 0, still = false, last = 0, shots = [], bubbles = [];
  function resize() {
    const u = innerHeight / H; W = innerWidth / u; k = u * Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(innerWidth * k / u); canvas.height = Math.round(innerHeight * k / u);
    if (me) build();
  }
  function build() {
    q = W > 760 ? 2.7 : 2.4; o = { x: 0, y: 0, w: W / q, h: SILL / q, bottom: SILL / q, cols: 1, wide: false, R: 40 };
    back = document.createElement("canvas"); back.width = canvas.width; back.height = canvas.height;
    const b = back.getContext("2d"); b.scale(k * q, k * q); b.save(); b.beginPath(); b.rect(0, 0, o.w, o.h); b.clip(); const low = { ...o, y: TOP, h: o.h - TOP }; on(b, 29, () => drawView(b, room, low)); b.restore(); b.setTransform(1, 0, 0, 1, 0, 0); const cut = Math.ceil((TOP + 1) * k * q); const dot = document.createElement("canvas"); dot.width = dot.height = 1; dot.getContext("2d").drawImage(back, 0, cut, back.width, 1, 0, 0, 1, 1); b.drawImage(dot, 0, 0, 1, 1, 0, 0, back.width, cut);
  }
  /** Де стоїть друг номер i: по боках від вас, наступні трохи далі. */
  function spot(i) {
    const side = i % 2 ? 1 : -1, n = Math.floor(i / 2);
    if (W > 760) return { x: W / 2 + side * (300 + n * 190), t: 500 + n * 14, s: 0.8 };
    return n ? { x: W / 2 + side * (W / 2 - 122), t: 498, s: 0.46 } : { x: W / 2 + side * (W / 2 - 54), t: 548, s: 0.64 };
  }
  /** Коли обіймаєтеся, друг підсувається до вас. */
  function place(f) { const a = spot(f.slot); return close(f) && f.slot < 2 ? { ...a, x: W / 2 + sideOf(f) * (W > 760 ? 214 : Math.min(W / 2 - 54, 122)), t: a.t + (W > 760 ? 40 : 6) } : W <= 760 && f.slot > 1 && friends.some((x) => x.slot === f.slot % 2 && close(x)) ? { ...a, x: W / 2 + sideOf(f) * (W / 2 - 20) } : a;
  }
  const MAX = () => (W > 760 ? 6 : 4), close = (f) => hugs.includes(f.id) || f.hug?.includes("me");
  const sideOf = (f) => (f.slot % 2 ? 1 : -1), visible = () => friends.filter((f) => f.slot < MAX()).sort((a, b) => a.slot - b.slot);
  /** Обійняти можна лише того, хто поруч: друг із другого ряду міняється місцями з тим, хто попереду. */
  function forward(f, side = f.slot % 2) { if (f.slot === side) return; const front = friends.find((x) => x.slot === side); if (front) front.slot = f.slot; f.slot = side; }
  function changed() { onHug([...hugs]); }
  function love(f) { for (let i = 0; i < 4; i++) hearts.push({ id: f.id, dx: (i - 1.5) * 24, born: performance.now() + 380 + i * 170 }); clearTimeout(purrOff); startPurr(purrPitch(f.look.voice)); purrOff = setTimeout(stopPurr, 2600); }
  /** Дотик до друга: обійняти, ще раз: відпустити. Одну лапу двом не даємо: з того самого боку обіймаємо по черзі. */
  function hugTap(f) {
    if (hugs.includes(f.id)) { hugs = hugs.filter((x) => x !== f.id); say(f.id, any(["Дякую!", "Ти найкращий друг", "Ще колись?"]), 1500); return changed(); }
    forward(f);
    const drop = friends.filter((x) => hugs.includes(x.id) && (!both || sideOf(x) === sideOf(f) || x.slot > 1)); hugs = [...hugs.filter((id) => !drop.some((x) => x.id === id)), f.id];
    bubbles = bubbles.filter((b) => b.id !== "me"); meow(f.look.voice); love(f); f.hop = performance.now(); say(f.id, f.hug?.includes("me") ? "Обіймашки!" : any(["Мур-р-р", "І я тебе!", "Ой, як тепло", "Обіймашки!"]), 1900);
    if (drop[0]) setTimeout(() => { if (!hugs.includes(drop[0].id)) say(drop[0].id, any(["А я?", "Я наступний!"]), 1500); }, 700);
    changed();
  }
  /** Підняти чи опустити лапу; повертає, наскільки вона піднята. */
  function armOf(key, yes, low) { const a = clamp((arms.get(key) ?? 0) + (calm ? (yes ? 1 : -1) : yes ? 0.075 : -0.09)); arms.set(key, a); return ease(a) * (1 - low); }
  function pill(text, x, y, size, fill = "#fff") {
    g.font = `700 ${size}px Rubik, sans-serif`; g.textAlign = "center"; const w = g.measureText(text).width + size * 1.4, h = size * 1.7; x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x));
    g.fillStyle = fill; g.beginPath(); g.arc(x - w / 2 + h / 2, y, h / 2, Math.PI / 2, Math.PI * 1.5); g.arc(x + w / 2 - h / 2, y, h / 2, -Math.PI / 2, Math.PI / 2); g.fill(); g.fillStyle = INK; g.fillText(text, x, y + size * 0.36);
  }
  const say = (id, text, life = 2600) => { bubbles = bubbles.filter((b) => b.id !== id); bubbles.push({ id, text, born: performance.now(), life }); };
  function drawShots(now) {
    shots = shots.filter((s) => now - s.born < 2100);
    for (const s of shots) {
      const t = (now - s.born) / 1000;
      if (t < 0.5) { const e = 1 - (1 - t / 0.5) ** 2, y = SILL - 60 + (s.y - SILL + 60) * e; g.strokeStyle = "#fff3cf"; g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.moveTo(s.x, y); g.lineTo(s.x, y + 26 * (1 - e) + 8); g.stroke(); continue; }
      const e = (t - 0.5) / 1.6, r = 118 * (1 - (1 - e) ** 3), fall = 34 * e * e; g.globalAlpha = Math.max(0, 1 - e * e);
      const h = g.createRadialGradient(s.x, s.y, 2, s.x, s.y, 130); h.addColorStop(0, s.col + "88"); h.addColorStop(1, s.col + "00"); g.fillStyle = h; g.fillRect(s.x - 130, s.y - 130, 260, 260);
      g.lineCap = "round"; g.lineWidth = 5 * (1 - e * 0.6);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r2 = i % 2 ? r : r * 0.68; g.strokeStyle = i % 2 ? s.col : "#fff"; g.beginPath(); g.moveTo(s.x + Math.cos(a) * r2 * 0.72, s.y + Math.sin(a) * r2 * 0.72 + fall); g.lineTo(s.x + Math.cos(a) * r2, s.y + Math.sin(a) * r2 + fall); g.stroke(); }
      g.globalAlpha = 1;
    }
  }
  function frame(now) {
    if (!on0) return;
    requestAnimationFrame(frame);
    if (now - last < 30 || document.hidden) return;
    last = now; lids += Math.sign(lidTo - lids) * Math.min(Math.abs(lidTo - lids), 0.12);
    const sec = now / 1000; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    const [at0, side] = alarmAt(), low = duckAt(at0);
    const part = at0 < 0 ? 0 : at0 < ALARM.hit ? 1 : at0 < ALARM.calm + 0.6 ? 2 : 3;
    if (part !== part0) { part0 = part; if (part === 1) { shots = []; bubbles = bubbles.filter((b) => b.id !== "me"); } if (part === 2) visible().slice(0, 2).forEach((f, i) => say(f.id, i ? "Ой!" : "Ховайся!", 1500)); if (part === 3) { const f = visible()[0]; f ? say(f.id, "Фух… збили!", 2200) : say("me", "Фух… збили!", 2200); } }
    if (!still) {
      g.drawImage(back, 0, 0, W, H);
      g.save(); g.scale(q, q); drawLive(g, room, o, calm ? 1.9 : sec); if (at0 < 0) on(g, null, () => drawSky(g, o, calm ? 1.9 : sec, calm, -1, 1)); g.restore();
      if (at0 >= 0) on(g, null, () => drawAlarm(W / 2, 30, at0, side, 2.04, true));
      drawShots(now);
      if (!calm) { g.fillStyle = "#fff"; for (let i = 0; i < 26; i++) { const v = 34 + (i % 5) * 13, y = (i * 97 + sec * v) % SILL, x = (((i * 173 + Math.sin(sec * 0.6 + i) * 26) % W) + W) % W; g.globalAlpha = 0.85; g.beginPath(); g.arc(x, y, 2 + (i % 4), 0, 7); g.fill(); } g.globalAlpha = 1; }
      // лише підвіконня: вид займає весь екран. 
      const wood = room ? ["#8a5630", "#a86c3c", "#6a3f22"] : ["#f3ead8", "#ffffff", "#d8ccb8"];
      on(g, null, () => { P(`M-10,${SILL} H${W + 10} V${H + 20} H-10Z`, wood[0], 5); P(`M0,${SILL + 9} H${W}`, null, 6, wood[1]); P(`M-10,${SILL + 44} H${W + 10} V${H + 20} H-10Z`, wood[2], 4); });
      const shown = visible();
      for (const f of [...shown].reverse()) {
        const i = f.slot, a = place(f); f.n = (f.n ?? 0) + ((close(f) && f.slot < 2 ? 1 : 0) - (f.n ?? 0)) * 0.14; f.p = clamp((f.p ?? 0) + (calm ? 1 : 0.06)); f.x = (f.x ?? a.x) + (a.x - (f.x ?? a.x)) * 0.15; f.s = (f.s ?? a.s) + (a.s - (f.s ?? a.s)) * 0.15; f.t = (f.t ?? a.t) + (a.t - (f.t ?? a.t)) * 0.15;
        const hop = f.hop ? Math.max(0, Math.sin(clamp((now - f.hop) / 400) * Math.PI)) * 16 : 0, y = f.t + (SILL + 62 - f.t) * low + (low > 0.5 && !calm ? Math.sin(sec * 40 + i) * 0.8 : 0) + (1 - ease(f.p)) * 330 - hop + (calm ? 0 : Math.sin(sec * 1.3 + i) * 1.6);
        hold(f.look, f.x, low * ease(f.p), 112 * f.s, f.s);
        g.save(); g.translate(f.x, y); g.scale(f.s, f.s); g.rotate(Math.sign(W / 2 - f.x) * (0.03 + 0.07 * f.n * (1 - low))); drawBackCat(g, f.look, calm ? 0 : Math.sin(sec * 1.8 + i * 2)); g.restore(); f.y = y;
      }
      // Ваші лапи лежать на спинах друзів, лапи друзів на вашій
      drawMe(sec, low);
      for (const f of shown) { const a = armOf("me>" + f.id, hugs.includes(f.id) && f.slot < 2, low), d = sideOf(f); if (a > 0.01) { const pat = calm ? 0 : Math.sin(sec * 9) * 5 * clamp(1 - (now - (f.hop ?? 0) - 700) / 1500), from = [W / 2 + d * 82 * big + lean * 10, 716 - rise + 128 * big], to = [f.x + d * 50 * f.s, f.y + (W > 760 ? 200 : 262) * f.s + pat]; on(g, null, () => drawLongArm(me, from, [from[0] + (to[0] - from[0]) * a, from[1] + (to[1] - from[1]) * a], (W > 760 ? 44 : 62) * a, 0.8)); } }
      for (const f of shown) { const a = armOf(f.id + ">me", !!f.hug?.includes("me") && f.slot < 2 && f.p > 0.9, low), d = sideOf(f); if (a > 0.01) { const pat = calm ? 0 : Math.sin(sec * 7 + f.slot) * 3, from = [f.x - d * (W > 760 ? 44 : 4), f.y + 236 * f.s], to = [W / 2 + d * 8, 716 - rise + 134 + pat]; on(g, null, () => { g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); drawLongArm(f.look, from, [from[0] + (to[0] - from[0]) * a, from[1] + (to[1] - from[1]) * a], 20 * a, f.s * 1.1); g.restore(); }); } }
      hearts = hearts.filter((h) => now - h.born < 1500); for (const h of hearts) { const f = shown.find((x) => x.id === h.id), t = (now - h.born) / 1500; if (f && t > 0) on(g, null, () => drawHeart((f.x + W / 2) / 2 + h.dx + (calm ? 0 : Math.sin(t * 7 + h.dx) * 7), 640 - 120 * t, 1.5, Math.min(1, 3 * (1 - t)))); }
      for (const f of shown) { const top = f.y - (nameLift(f.look) - 4) * f.s - 12; pill(f.name, f.x, top, 15); const b = bubbles.find((x) => x.id === f.id && now - x.born < x.life && now > x.born); if (b) pill(b.text, f.x, top - 32, 17, "#ffd23f"); }
      if (friends.length > shown.length) pill(`і ще ${friends.length - shown.length}`, W / 2, 104, 15);
      const b = bubbles.find((x) => x.id === "me" && now - x.born < x.life); if (b) pill(b.text, W / 2, 548 + 110 * low, 16, b.text[0] === "Ф" ? "#ffd23f" : "#fff");
    }
    // повіки: котик кліпає, і погляд змінюється
    if (lids > 0.01) { const e = ease(lids), y1 = -60 + (H / 2 + 70) * e, y2 = H + 60 - (H / 2 + 70) * e, bend = 150 * (1 - e) + 10; g.fillStyle = "#0b0912"; g.beginPath(); g.moveTo(-9, -99); g.lineTo(W + 9, -99); g.lineTo(W + 9, y1 + bend * 0.7); g.quadraticCurveTo(W / 2, y1 - bend, -9, y1 + bend * 0.7); g.fill(); g.beginPath(); g.moveTo(-9, H + 99); g.lineTo(W + 9, H + 99); g.lineTo(W + 9, y2 - bend * 0.7); g.quadraticCurveTo(W / 2, y2 + bend, -9, y2 - bend * 0.7); g.fill(); }
  }
  /** Лапки, що тримаються за підвіконня, поки котик сховався. Малювати перед котиком: голова їх трохи закриває. */
  function hold(look, x, low, gap, size) {
    if (low < 0.02) return;
    const y = SILL + 6 + (1 - ease(low)) * 150;
    for (const d of [-1, 1]) on(g, null, () => { const arm = `M${x + d * gap * 0.8},${H + 60} Q${x + d * gap * 1.12},${y + 50} ${x + d * gap},${y + 8}`; P(arm, null, 50 * size); P(arm, null, 38 * size, look.col); drawPaw(look, x + d * gap, y, size); });
  }
  /** Ви самі, зі спини. Присіли: лапки лишаються на підвіконні. */
  function drawMe(sec, low) {
    const shiver = low > 0.5 && !calm ? Math.sin(sec * 42) * 1.2 : 0, breath = calm ? 0 : Math.sin(sec * 1.3) * 2;
    // Обіймаєтеся: котик стає навшпиньки й хилиться до друга
    const near = visible().filter((f) => close(f) && f.slot < 2), to = near.reduce((n, f) => n + sideOf(f), 0); lean += (to - lean) * (calm ? 1 : 0.13); rise += ((near.length ? 40 : 0) - rise) * (calm ? 1 : 0.13); big = 1.22 - (W > 760 ? 0.04 : 0.17) * (rise / 40);
    hold(me, W / 2, low, 104, 1.05);
    g.save(); g.translate(W / 2 + shiver + lean * 10, 716 - rise * (1 - low) + 116 * low + breath); g.scale(big, big); g.rotate((calm ? 0 : Math.sin(sec * 0.7) * 0.02) + lean * 0.05 * (1 - low)); drawBackCat(g, me); g.restore();
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
  addEventListener("resize", resize);
  canvas.addEventListener("pointerdown", (e) => {
    const x = (e.clientX * W) / innerWidth, y = (e.clientY * H) / innerHeight, f = visible().find((f) => f.y !== undefined && Math.abs(x - f.x) < 122 * f.s && y > f.y - 50 * f.s);
    if (f) { if (alarmAt()[0] < 0 || duckAt(alarmAt()[0]) < 0.05) hugTap(f); return; }
    if (y < SILL && shots.length < 6 && alarmAt()[0] < 0) { shots.push({ x, y: Math.max(70, Math.min(SILL - 260, y)), col: COLORS[Math.floor(Math.random() * 6)], born: performance.now() }); bubbles = bubbles.filter((b) => b.id !== "me"); }
  });
  let run = 0;
  return {
    /** Котик кліпнув, і ви бачите вулицю. style: вигляд кімнати, look: ваш котик. Обійми щоразу починаються заново. */
    async open(style, look) {
      const now = ++run; room = style[0]; me = look; shots = []; bubbles = []; hugs = []; arms.clear(); hearts = []; lean = rise = 0; friends.forEach((f) => { f.p = 1; }); resize(); canvas.hidden = false; still = true; lids = calm ? 1 : 0; lidTo = 1; if (!on0) { on0 = true; requestAnimationFrame(frame); }
      await wait(330); if (now !== run) return; still = false; lids = 1; await wait(120); if (now !== run) return; lidTo = 0; if (calm) lids = 0;
      if (alarmAt()[0] < 0) say("me", "Торкніться неба", 5200); visible().slice(0, 2).forEach((f, i) => setTimeout(() => say(f.id, i ? "Привіт!" : "О, і ти тут!"), 900 + i * 700));
      setTimeout(() => { if (now === run && friends.length && !friends.some(close) && alarmAt()[0] < 0) say("me", "Торкніться друга, щоб обійняти", 5200); }, 5600);
    },
    async close(between) { const now = ++run; clearTimeout(purrOff); stopPurr(); hugs = []; lidTo = 1; await wait(330); if (now !== run) return; still = true; between(); await wait(120); if (now !== run) return; lidTo = 0; await wait(330); if (now !== run) return; on0 = false; canvas.hidden = true; },
    /** Одразу прибрати: опівночі або коли гравець пішов зі столу. */
    hide() { run++; hugs = []; on0 = false; canvas.hidden = true; },
    /** Обіймати двох одразу чи по одному (для ескізу). */
    pair(yes) { both = yes; if (!yes && hugs.length > 1) { hugs = hugs.slice(-1); changed(); } },
    /** Хто з друзів біля вікна: [{ id, name, look, hug }], hug: кого обіймає друг, вас позначено «me». */
    friends(list) { const old = new Map(friends.map((f) => [f.id, f])); friends = list.map((f) => ({ ...old.get(f.id), ...f }));
      // Кожен стоїть на своєму місці. Хтось пішов: на вільне переходить найдальший, але не той, з ким обіймаються
      const free = () => { for (let s = 0; ; s++) if (!friends.some((f) => f.slot === s)) return s; };
      for (const f of friends) if (f.slot === undefined) f.slot = free();
      for (let s = free(); s < friends.length; s = free()) { const last = friends.filter((f) => f.slot > s && !(close(f) && f.slot < 2)).sort((a, b) => b.slot - a.slot)[0]; if (!last) break; last.slot = s; }
      const gone = hugs.filter((id) => !friends.some((f) => f.id === id)); if (gone.length) { hugs = hugs.filter((id) => !gone.includes(id)); changed(); }
      for (const f of friends) if (f.hug?.includes("me") && !old.get(f.id)?.hug?.includes("me") && on0 && !still) {
        const front = friends.find((x) => x.slot === f.slot % 2); if (f.slot > 1) forward(f, front && hugs.includes(front.id) ? 1 - (f.slot % 2) : f.slot % 2);
        bubbles = bubbles.filter((b) => b.id !== "me"); love(f); say(f.id, hugs.includes(f.id) ? "Обіймашки!" : `${f.name} обіймає вас`, 2600);
      } for (const f of friends) if (!old.has(f.id) && on0 && !still) setTimeout(() => say(f.id, ["Посуньтеся, я теж хочу", "Ого, як гарно!", "І я подивлюся"][f.id.length % 3]), 500); },
  };
}
