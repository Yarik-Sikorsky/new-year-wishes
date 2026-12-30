// «Біля вікна»: вулиця на весь екран, унизу підвіконня, ваш котик стоїть спиною. Хто з друзів теж біля вікна, стоїть поруч. Не знає ні про гру, ні про базу.
import { ALARM, E, P, catSide, drawAlarm, drawCat, drawPaw, nameLift, on } from "./paint.js";
import { drawSky } from "./view.js";
import { comet, spark } from "./nebo.js";
import { cut } from "./fit.js";
import { ALL, drawFound, drawName, drawSamples, findSky, nameOf } from "./suzirya.js";
import { drawLive, drawView, raised } from "./rooms.js";
import { meow } from "./sound.js";
import { createZbyty } from "./zbyty.js";

const TOP = 26, H = 844, SILL = 726, INK = "#0f0e0f", REST = 3000, STAY = 12000, COLORS = ["#ffffff", "#ffe9a8", "#cfe0ff"];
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

/** alarmAt: () => [секунди тривоги або менше нуля, з якого боку летить, чи вже сирена, а шахеда ще немає]. onPlay: чи збивають зараз шахедів. */
export function createGaze(canvas, alarmAt, onPlay = () => {}) {
  let soon0 = false, part0 = 0; // яку частину тривоги вже бачили
  const g = canvas.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 400, k = 1, q = 2.4, o = null, back = null, room = 0, me = null, friends = [], on0 = false, lids = 1, lidTo = 0, still = false, last = 0, lit = [], tapped = 0, fell = 0, bubbles = [];
  const found = {}, seen = (b, now) => 1 - clamp((now - b.born - STAY) / 2000); let tapAt = 0, asked = true, held = null; // знайдені сузір'я, x від середини екрана
  function resize() {
    const u = innerHeight / H; W = innerWidth / u; k = u * Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(innerWidth * k / u); canvas.height = Math.round(innerHeight * k / u);
    if (me) build();
  }
  function build() {
    q = W > 760 ? 2.7 : 2.4; o = { x: 0, y: 0, w: W / q, h: SILL / q, bottom: SILL / q, cols: 1, wide: false, R: 40, lift: W > 760 ? 32 : 52 };
    back = document.createElement("canvas"); back.width = canvas.width; back.height = canvas.height;
    const b = back.getContext("2d"); b.scale(k * q, k * q); b.save(); b.beginPath(); b.rect(0, 0, o.w, o.h); b.clip(); const low = { ...o, y: TOP, h: o.h - TOP, house: W > 760 ? 0.2 : 0.3 }; on(b, 29, () => drawView(b, room, low)); b.restore(); b.setTransform(1, 0, 0, 1, 0, 0); const cut = Math.ceil((TOP + 1) * k * q); const dot = document.createElement("canvas"); dot.width = dot.height = 1; dot.getContext("2d").drawImage(back, 0, cut, back.width, 1, 0, 0, 1, 1); // верх під назвою: віддзеркалене небо, що переходить у рівний колір, без видимої межі
    b.save(); b.scale(1, -1); b.drawImage(back, 0, cut, back.width, cut, 0, -cut, back.width, cut); b.restore();
    const [cr, cg, cb] = dot.getContext("2d").getImageData(0, 0, 1, 1).data, fade = b.createLinearGradient(0, 0, 0, cut); fade.addColorStop(0, `rgb(${cr},${cg},${cb})`); fade.addColorStop(0.55, `rgb(${cr},${cg},${cb})`); fade.addColorStop(1, `rgba(${cr},${cg},${cb},0)`); b.fillStyle = fade; b.fillRect(0, 0, back.width, cut);
  }
  /** Де стоїть друг номер i: по боках від вас, наступні трохи далі. */
  function spot(i) {
    const side = i % 2 ? 1 : -1, n = Math.floor(i / 2);
    if (W > 760) return { x: W / 2 + side * (300 + n * 190), t: 500 + n * 14, s: 0.8 };
    return n ? { x: W / 2 + side * (W / 2 - 122), t: 498, s: 0.46 } : { x: W / 2 + side * (W / 2 - 54), t: 548, s: 0.64 };
  }
  const MAX = () => (W > 760 ? 6 : 4);
  function pill(text, x, y, size, fill = "#fff", max = W - 12 - size * 1.4) {
    g.font = `700 ${size}px Rubik, sans-serif`; g.textAlign = "center"; text = cut(g, text, max); const w = g.measureText(text).width + size * 1.4, h = size * 1.7; x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x));
    g.fillStyle = fill; g.beginPath(); g.arc(x - w / 2 + h / 2, y, h / 2, Math.PI / 2, Math.PI * 1.5); g.arc(x + w / 2 - h / 2, y, h / 2, -Math.PI / 2, Math.PI / 2); g.fill(); g.fillStyle = INK; g.fillText(text, x, y + size * 0.36);
  }
  const say = (id, text, life = 2600) => { bubbles = bubbles.filter((b) => b.id !== id); bubbles.push({ id, text, born: performance.now(), life }); };
  const zbyty = createZbyty(canvas, { size: () => W, team: () => friends.slice(0, MAX()).filter((f) => f.y !== undefined && f.p > 0.9), pill, onPlay: (yes) => { lit = []; fell = 0; bubbles = []; if (yes) friends.slice(0, 2).forEach((f, i) => say(f.id, i ? "І я!" : "Я світитиму!", 1800)); onPlay(yes); }, cheer: (text) => { const f = friends[Math.floor(Math.random() * Math.min(friends.length, MAX()))]; if (f) { f.hop = performance.now(); say(f.id, text, 1300); } } });
  /** Зорі, які ви запалили: з'єднуються по черзі. Перестали торкатися, і за три секунди вони швидко гаснуть одна за одною. */
  function drawLit(now) {
    if (lit.length && now - tapAt > REST) lit.forEach((s, i) => { s.out ??= now + i * 130; });
    lit = lit.filter((s) => !s.out || now < s.out + 500); const a = (s) => clamp((now - s.born) / 500) * (s.out ? 1 - clamp((now - s.out) / 500) : 1);
    g.lineCap = "round"; g.lineWidth = 2; g.strokeStyle = "#fff"; for (let i = 1; i < lit.length; i++) { const p = lit[i - 1], s = lit[i], t = ease(clamp((now - s.born) / 600)); g.globalAlpha = 0.5 * Math.min(a(p), a(s)); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + (s.x - p.x) * t, p.y + (s.y - p.y) * t); g.stroke(); }
    for (const s of lit) spark(g, s.x, s.y, 21 * ease(clamp((now - s.born) / 500)) * (calm ? 1 : 1 + 0.12 * Math.sin(now / 300 + s.x)), s.col, a(s));
    if (fell) comet(g, W * 0.92, 110, Math.min(W * 0.8, 620), (now - fell) / 1500, 4.5);
    if (lit.length && !asked && now - tapAt > 1100) { asked = true; look(now, true); }
  }
  /** Чи склалося сузір'я. Воно світиться дванадцять секунд і гасне, а в рахунку лишається. Сім зір видно одразу, п'ять і шість лише після паузи (rested): може, ви ще малюєте Ведмедицю. */
  function look(now, rested) {
    const on = lit.filter((s) => !s.out || s.out > now), more = held && now - held.at < 6000 && held.stars.length + on.length === 7, seven = more ? [...held.stars, ...on] : on, b = seven.length >= 7 ? findSky(seven.slice(-7)) : rested ? findSky(on) : null;
    if (!b) return;
    if (!b.ok) { if (rested && b.near) say("me", "Майже вийшло!", 2000); return; }
    if (more) { if (held.was) found[held.id] = held.was; else delete found[held.id]; } // малювали далі, і вийшла Ведмедиця
    held = b.from.length < 7 ? { id: b.id, stars: on, at: now, was: found[b.id] } : null;
    found[b.id] = { ...b, x: b.x - W / 2, from: b.from.map((p) => ({ x: p.x - W / 2, y: p.y })), born: now }; lit = []; fell = calm ? 0 : now + 900;
    say("me", Object.keys(found).length === ALL.length ? "Усі сузір'я ваші!" : "Загадайте бажання!", 4200); friends.slice(0, 2).forEach((f, i) => setTimeout(() => { f.hop = performance.now(); say(f.id, i ? "Ого!" : `${nameOf(b.id)}!`, 2200); }, 500 + i * 400));
  }
  function frame(now) {
    if (!on0) return;
    requestAnimationFrame(frame);
    if (now - last < (zbyty.on ? 12 : 30) || document.hidden) return; // у грі плавніше
    last = now; lids += Math.sign(lidTo - lids) * Math.min(Math.abs(lidTo - lids), 0.12);
    const sec = now / 1000; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    const [at0, side, soon] = alarmAt(), low = duckAt(at0);
    if (!still && !calm) zbyty.ask(soon);
    if (soon && !soon0) { bubbles = []; if (friends[0]) say(friends[0].id, "Ой, тривога!", 2200); } soon0 = soon;
    const part = at0 < 0 ? 0 : at0 < ALARM.hit ? 1 : at0 < ALARM.calm + 0.6 ? 2 : 3;
    if (part !== part0) { part0 = part; if (part === 1) { lit = []; fell = 0; bubbles = bubbles.filter((b) => b.id !== "me"); } if (part === 2) friends.slice(0, 2).forEach((f, i) => say(f.id, i ? "Ой!" : "Ховайся!", 1500)); if (part === 3) { const f = friends[0]; f ? say(f.id, "Фух… збили!", 2200) : say("me", "Фух… збили!", 2200); } }
    if (!still) {
      g.drawImage(back, 0, 0, W, H);
      g.save(); g.scale(q, q); drawLive(g, room, raised(room, o), calm ? 1.9 : sec); if (at0 < 0) on(g, null, () => drawSky(g, o, calm ? 1.9 : sec, calm, -1, 1)); g.restore();
      if (at0 >= 0) on(g, null, () => drawAlarm(W / 2, 30, at0, side, 2.04, true));
      if (!zbyty.busy) for (const b of Object.values(found)) { const a = seen(b, now) * (at0 < 0 ? 1 : 0.35); if (a > 0) { g.save(); g.translate(W / 2, 0); drawFound(g, b, now - b.born, now, calm, a); g.restore(); } } drawLit(now);
      zbyty.frame(g, now, me);
      if (!calm) { g.fillStyle = "#fff"; for (let i = 0; i < 26; i++) { const v = 34 + (i % 5) * 13, y = (i * 97 + sec * v) % SILL, x = (((i * 173 + Math.sin(sec * 0.6 + i) * 26) % W) + W) % W; g.globalAlpha = 0.85; g.beginPath(); g.arc(x, y, 2 + (i % 4), 0, 7); g.fill(); } g.globalAlpha = 1; }
      if (!zbyty.busy) for (const b of Object.values(found)) drawName(g, { ...b, x: b.x + W / 2 }, now - b.born, W, seen(b, now) * (at0 < 0 ? 1 : 0.35)); if (at0 < 0 && !zbyty.busy) drawSamples(g, found, now);
      // лише підвіконня: вид займає весь екран. 
      const wood = room ? ["#8a5630", "#a86c3c", "#6a3f22"] : ["#f3ead8", "#ffffff", "#d8ccb8"];
      on(g, null, () => { P(`M-10,${SILL} H${W + 10} V${H + 20} H-10Z`, wood[0], 5); P(`M0,${SILL + 9} H${W}`, null, 6, wood[1]); P(`M-10,${SILL + 44} H${W + 10} V${H + 20} H-10Z`, wood[2], 4); });
      const shown = friends.slice(0, MAX());
      for (const f of [...shown].reverse()) {
        const i = shown.indexOf(f), a = spot(i); f.p = clamp((f.p ?? 0) + (calm ? 1 : 0.06)); f.x = (f.x ?? a.x) + (a.x - (f.x ?? a.x)) * 0.15; f.s = (f.s ?? a.s) + (a.s - (f.s ?? a.s)) * 0.15; f.t = (f.t ?? a.t) + (a.t - (f.t ?? a.t)) * 0.15;
        const hop = f.hop ? Math.max(0, Math.sin(clamp((now - f.hop) / 400) * Math.PI)) * 16 : 0, y = f.t + (SILL + 62 - f.t) * low + (low > 0.5 && !calm ? Math.sin(sec * 40 + i) * 0.8 : 0) + (1 - ease(f.p)) * 330 - hop + (calm ? 0 : Math.sin(sec * 1.3 + i) * 1.6);
        hold(f.look, f.x, low * ease(f.p), 112 * f.s, f.s);
        g.save(); g.translate(f.x, y); g.scale(f.s, f.s); g.rotate(Math.sign(W / 2 - f.x) * 0.03); drawBackCat(g, f.look, calm ? 0 : Math.sin(sec * 1.8 + i * 2)); g.restore(); f.y = y;
      }
      for (const f of shown) { const top = f.y - (nameLift(f.look) - 4) * f.s - 12; pill(f.name, f.x, top, 15, "#fff", shown.length > 1 ? 112 : 220); const b = bubbles.find((x) => x.id === f.id && now - x.born < x.life && now > x.born); if (b) pill(b.text, f.x, top - 32, 17, "#ffd23f"); }
      if (friends.length > shown.length && !zbyty.busy) pill(`і ще ${friends.length - shown.length}`, W - 50, 182, 15);
      drawMe(sec, low); zbyty.over(g);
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
    hold(me, W / 2, low, 104, 1.05);
    g.save(); g.translate(W / 2 + shiver, 716 + 116 * low + breath); g.scale(1.22, 1.22); g.rotate(calm ? 0 : Math.sin(sec * 0.7) * 0.02); drawBackCat(g, me); g.restore();
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
  addEventListener("resize", resize);
  canvas.addEventListener("pointerdown", (e) => {
    if (zbyty.busy) return;
    const x = (e.clientX * W) / innerWidth, y = (e.clientY * H) / innerHeight, f = friends.slice(0, MAX()).find((f) => f.y !== undefined && Math.abs(x - f.x) < 110 * f.s && y > f.y - 50 * f.s);
    if (f) { f.hop = performance.now(); meow(f.look.voice); return say(f.id, ["Мур!", "Гарно ж як", "Дивись, зірка падає!", "Няв"][Math.floor(Math.random() * 4)], 1500); }
    if (y < SILL && alarmAt()[0] < 0) {
      const now = performance.now(); tapAt = now; asked = false; for (const s of lit) if (s.out > now) s.out = null; const on = lit.filter((s) => !s.out); if (on.length > 9) on[0].out = now;
      lit.push({ x, y: Math.max(80, Math.min(SILL - 230, y)), col: COLORS[tapped++ % 3], born: now }); bubbles = bubbles.filter((b) => b.id !== "me"); look(now, false);
    }
  });
  let run = 0;
  return {
    /** Котик кліпнув, і ви бачите вулицю. style: вигляд кімнати, look: ваш котик. */
    async open(style, look, dish) {
      const now = ++run; room = style[0]; me = look; lit = []; held = null; tapped = fell = 0; bubbles = []; friends.forEach((f) => { f.p = 1; }); resize(); canvas.hidden = false; still = true; lids = calm ? 1 : 0; lidTo = 1; if (!on0) { on0 = true; requestAnimationFrame(frame); }
      await wait(330); if (now !== run) return; still = false; lids = 1; await wait(120); if (now !== run) return; lidTo = 0; if (calm) lids = 0; zbyty.show(true, dish); if (calm) zbyty.ask(true); // без анімацій тривоги немає, тож питаємо одразу
      if (alarmAt()[0] < 0) say("me", Object.keys(found).length === ALL.length ? "Торкніться неба" : "Намалюйте сузір'я", 5200); friends.slice(0, 2).forEach((f, i) => setTimeout(() => say(f.id, i ? "Привіт!" : "О, і ти тут!"), 900 + i * 700));
    },
    async close(between) { const now = ++run; zbyty.show(false); lidTo = 1; await wait(330); if (now !== run) return; still = true; between(); await wait(120); if (now !== run) return; lidTo = 0; await wait(330); if (now !== run) return; on0 = false; canvas.hidden = true; },
    /** Одразу прибрати: опівночі або коли гравець пішов зі столу. */
    hide() { run++; on0 = false; canvas.hidden = true; zbyty.show(false); },
    /** Гра «Збивати шахеди»: stop() спиняє і каже, чи було що спиняти; allow: чи пропонувати. */
    stop: () => zbyty.stop(), allow: (yes) => zbyty.allow(yes),
    /** Хто з друзів біля вікна: [{ id, name, look }]. */
    friends(list) { const old = new Map(friends.map((f) => [f.id, f])); friends = list.map((f) => ({ ...old.get(f.id), ...f })); for (const f of friends) if (!old.has(f.id) && on0 && !still) setTimeout(() => say(f.id, ["Посуньтеся, я теж хочу", "Ого, як гарно!", "І я подивлюся"][f.id.length % 3]), 500); },
  };
}
