// Гра біля вікна: збивати шахедів. Збоку список зброї, його гортають пальцем. Не знає ні про стіл, ні про базу.
import { drawLongArm, nameLift, on } from "./paint.js";
import { buzz, meow, puff, roar, shot } from "./sound.js";
import { BOOM, drawBoom, drawJet, drawShahed, makeBoom, puffAt } from "./shahed.js";
import { WEAPONS, drawLamp, drawRocket, drawWeapon, nameOf } from "./zbroya.js";

const H = 844, INK = "#0f0e0f", ROUND = 30, READY = 4, TAU = Math.PI * 2; // READY: секунди на вибір зброї, поки небо порожнє
const PRAISE = ["Влучно!", "Так його!", "Є!", "Ще один!"];
/** Усі шахеди однакові на вигляд, різниться лише політ. hp: міцність (куля знімає 1), v: швидкість, s: розмір, rare: наскільки часто. */
const KINDS = [{ hp: 5, v: 1, s: 1, rare: 1 }, { hp: 5, v: 1.4, s: 0.78, rare: 0.5 }, { hp: 10, v: 0.68, s: 1.28, rare: 0.35 }, { hp: 5, v: 1, s: 1, way: "zig", rare: 0.5 }];
// Реактивний: часом один, удвічі швидший, хитається, і цілитися треба точніше (aim: частка звичайної влучності)
const JET = { hp: 5, v: 2.1, s: 0.9, way: "jet", aim: 0.6 };
const SIZE = 0.66, BULLET = 1500, LIST = 300, STEP = 86; // LIST: висота середини списку зброї, STEP: крок між кружечками
const clamp = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t)), mix = (a, b, t) => a + (b - a) * t;

/** size(): ширина сцени. team(): друзі біля вікна [{ look, x, y, s }], вони світять прожекторами. pill: напис на плашці. cheer(текст): радіє друг. onPlay(чи грають). */
export function createZbyty(canvas, { size, team, pill, cheer, onPlay }) {
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const go = el("section", { id: "zbyty", hidden: true }, el("h2", { textContent: "Летять шахеди!" }), el("p", { textContent: "Зіб'ємо їх разом?" }), el("div", { className: "duo" }, el("button", { type: "button", textContent: "Ні", onclick: () => { asking = false; refused = true; buttons(); } }), el("button", { type: "button", className: "main", textContent: "Збиваємо!", onclick: () => start() })));
  go.setAttribute("role", "status");
  const title = el("h2", { tabIndex: -1 }), line = el("p"), shut = document.getElementById("pclose").cloneNode(true), card = el("section", { id: "zbyto", hidden: true }, shut, title, line);
  shut.id = ""; shut.classList.add("shut"); shut.onclick = () => stop(); canvas.after(go, card);
  let over0 = 0, timer = 0; // коли скінчився бій; за скільки підсумок сам зникає
  let asking = false, refused = false, playing = false, allowed = true, open = false; // asking: саме питаємо, refused: на цю тривогу вже сказали «ні»
  let left = 0, time = 0, next = 0, last = 0, hits = 0, all = 0, head = 600, me = null, food = 2;
  let drones = [], flying = [], bits = [], smoke = [], booms = [], hand = null, lamp = null, fired = -9, ready = [], lock = null, dron = null;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let chosen = 2, scroll = 2, touched = false, wide = 1, until = 0, pick = null, told = 0; // список зброї: обрана, де стоїть, наскільки розгорнутий, доки, палець на ньому, коли сказали підказку

  const buttons = () => { go.hidden = !open || !allowed || !asking || playing || !card.hidden; };
  function start() {
    clearTimeout(timer); hush(); jetAt = READY + 5 + Math.random() * 3;
    playing = true; asking = false; left = ROUND; time = 0; next = READY; last = 0; hits = all = 0; drones = []; flying = []; bits = []; smoke = []; booms = []; hand = pick = lock = dron = null; lamp = { x: size() / 2, y: 300 }; fired = -9; ready = WEAPONS.map(() => 0);
    scroll = chosen; touched = false; wide = 1; until = READY + 0.6; told = 0; card.hidden = true; buttons(); onPlay(true);
  }
  let jetAt = 0, roaring = () => {}, hum = null; // коли чекати реактивного; як спинити його рев; гудіння дрона
  const hush = () => { roaring(); hum?.stop(); hum = null; };
  function stop() { if (!playing && card.hidden) return false; hush(); clearTimeout(timer); playing = false; card.hidden = true; hand = pick = null; buttons(); onPlay(false); return true; }
  function finish() {
    hush();    playing = false; hand = pick = null; let best = 0;
    try { best = +localStorage.getItem("zbyto") || 0; if (hits > best) localStorage.setItem("zbyto", hits); } catch { /* без рекорду теж добре */ }
    title.textContent = hits ? `Збито ${hits} із ${all}` : "Цього разу втекли"; line.textContent = hits && hits === all ? "Небо чисте. Жоден не пролетів!" : hits > best && best ? "Це ваш новий рекорд!" : best > hits ? `Ваш рекорд: ${best}` : "Котики вами пишаються";
    card.hidden = false; buttons(); onPlay(false); over0 = performance.now(); timer = setTimeout(stop, 5000); meow(me?.voice); title.focus({ preventScroll: true });
  }
  const paw = () => ({ x: size() / 2, y: head - 54 });

  /* ---------- Шахеди ---------- */
  function spawn() {
    const W = size(), dir = Math.random() < 0.5 ? 1 : -1, t = time - READY, low = Math.min(430, head - 130); // не ховається за котиком
    let r = Math.random() * KINDS.reduce((sum, k) => sum + k.rare, 0), kind = KINDS[0]; const jet = time > jetAt; if (jet) { kind = JET; jetAt = time + 8 + Math.random() * 4; roaring(); roaring = roar(); } else if (all) for (kind of KINDS) if ((r -= kind.rare) <= 0) break;
    drones.push({ x: dir > 0 ? -50 : W + 50, y: 175 + Math.random() * (low - 175), dir, v: (82 + Math.min(t, ROUND) * 2 + Math.random() * 30) * Math.min(2.2, W / 390) * kind.v, tilt: (Math.random() - 0.5) * 0.3, wave: Math.random() * 6, s: kind.s, way: kind.way, aim: kind.aim ?? 1, hp: kind.hp, full: kind.hp, hurt: -9, born: time }); all++;
  }
  const where = (d, dt = 0) => ({ x: d.x + d.dir * d.v * dt, y: clamp(d.y + (d.way === "zig" ? Math.asin(Math.sin((time + dt) * 3 + d.wave)) * 40 : d.way === "jet" ? Math.sin((time + dt) * 4.2 + d.wave) * 26 : Math.sin((time + dt) * 1.7 + d.wave) * 14) + (time + dt - d.born) * d.tilt * 40, 150, Math.min(470, head - 90)) });
  function hit(d, force) {
    if (d.gone) return;
    d.hp -= force; d.hurt = time; if (d.hp > 0) return;
    const p = where(d); d.gone = true; hits++; puff(); if (d.way === "jet") roaring(); booms.push(makeBoom(p.x, p.y, 0.62 + d.s * 0.3, d.dir * d.v, time)); if (hits % 4 === 0) cheer(PRAISE[(hits / 4 - 1) % PRAISE.length]);
  }
  const near = (p, far) => drones.filter((d) => !d.gone).map((d) => { const q = where(d); return { d, far: Math.hypot(q.x - p.x, q.y - p.y) }; }).filter((a) => a.far < far * a.d.aim).sort((a, b) => a.far - b.far);
  const splash = (x, y, cols, n, v) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random() * 0.4, k = v * (0.4 + Math.random() * 0.8); bits.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k - 40, r: 3 + Math.random() * 5, col: cols[i % cols.length], born: time }); } };

  /* ---------- Постріли ---------- */
  function fire(i) {
    const w = WEAPONS[i], s = paw(), a = Math.atan2(lamp.y - s.y, lamp.x - s.x), c = Math.cos(a), q = Math.sin(a), tip = { x: s.x + c * 72, y: s.y + q * 72 };
    fired = time; ready[i] = time + w.wait;
    if (w.id === "avt") { const b = a + (Math.random() - 0.5) * 0.05; flying.push({ id: "avt", ...tip, vx: Math.cos(b) * BULLET, vy: Math.sin(b) * BULLET }); return shot(); }
    if (w.id === "pzrk") { flying.push({ id: "pzrk", ...tip, a, v: 260, aim: lock.d, born: time }); lock = null; return shot(1.3, 0.45); }
    // Кидок і РПГ летять у точку. Шахед поруч із прицілом: на випередження
    const from = w.id === "rpg" ? tip : { x: s.x, y: s.y - 20 }, fly = w.id === "rpg" ? Math.max(0.2, Math.hypot(lamp.x - tip.x, lamp.y - tip.y) / 950) : w.id === "bnk" ? 0.5 : 0.36, aim = near(lamp, 62)[0]?.d, to = aim && aim.way !== "jet" ? where(aim, fly) : { ...lamp };
    flying.push({ id: w.id, from, to, fly, born: time, a: Math.atan2(to.y - from.y, to.x - from.x), aim }); if (w.id === "rpg") shot(1.3, 0.45);
  }
  function land(b) {
    const { x, y } = b.to;
    if (b.id === "rpg") { booms.push(makeBoom(x, y, 1.05, 0, time)); puff(); for (const n of near(b.to, 120)) hit(n.d, 10); }
    else if (b.id === "bnk") { splash(x, y, ["#ff6b57", "#e8432e", "#ff6b57", "#dff3ff"], 22, 190); for (const n of near(b.to, 88)) hit(n.d, 5); }
    else { splash(x, y, ["#ffc93c", "#ff6b57", "#2fcf9a", "#fff"], 12, 120); const d = b.aim && !b.aim.gone ? b.aim : near(b.to, 46)[0]?.d; if (d) hit(d, 5); }
  }

  /* ---------- Пальці ---------- */
  const at = (e) => ({ x: (e.clientX * size()) / innerWidth, y: (e.clientY * H) / innerHeight });
  const aimAt = (e, p) => (e.pointerType === "touch" ? { x: p.x, y: p.y - 58 } : p); // цілимося трохи вище пальця, щоб він не закривав шахеда
  const onList = (p) => p.x > size() - (wide > 0.5 ? 100 : 76) && Math.abs(p.y - LIST) < 215;
  const choose = (i) => { i = clamp(i, 0, WEAPONS.length - 1); if (i !== chosen) { chosen = i; lock = dron = null; told = Math.max(time, READY - 1.5); } until = Math.max(until, time + 1.5); };
  canvas.addEventListener("pointerdown", (e) => {
    if (!playing) { if (!card.hidden && performance.now() - over0 > 1000) stop(); return; } // дотик до неба прибирає підсумок
    const p = at(e); try { canvas.setPointerCapture(e.pointerId); } catch { /* і без цього працює */ }
    if (onList(p) && !near(aimAt(e, p), wide > 0.5 ? 60 : 130).length) { // під пальцем шахед: це постріл, а не список
      if (!pick) pick = { id: e.pointerId, y0: p.y, from: scroll, moved: 0, slip: wide < 0.5 && !hand && time - fired < 0.8 }; touched = true; return; }
    if (!hand) { hand = { id: e.pointerId }; lamp = aimAt(e, p); }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!playing) return; const p = at(e);
    if (pick?.id === e.pointerId) { const d = p.y - pick.y0; pick.moved = Math.max(pick.moved, Math.abs(d)); if (pick.moved > 8) scroll = clamp(pick.from - d / STEP, -0.4, WEAPONS.length - 0.6); return; }
    if (hand ? hand.id === e.pointerId : e.pointerType === "mouse" && !onList(p)) lamp = aimAt(e, p);
  });
  const up = (e) => {
    if (pick?.id === e.pointerId) { if (pick.slip && pick.moved <= 8) { pick = null; return; } // щойно стріляли: це промах повз шахеда, а не вибір зброї
      const i = pick.moved > 8 ? Math.round(scroll) : Math.round(chosen + (at(e).y - LIST) / STEP); pick = null; choose(i); return; }
    if (hand?.id !== e.pointerId) return;
    hand = null; lock = null; if (playing && e.type === "pointerup" && !WEAPONS[chosen].hold && time >= ready[chosen] && lamp.y < head - 30) fire(chosen);
  };
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("wheel", (e) => { if (playing && !pick && Math.abs(e.deltaY) > 3 && time - (wheel ?? -9) > 0.12) { wheel = time; touched = true; choose(chosen + Math.sign(e.deltaY)); } }, { passive: true });
  let wheel = -9;

  function move(dt) {
    time += dt; if (time > READY) left -= dt; const W = size(), w = WEAPONS[chosen];
    const sway = !touched && !calm && time > 0.5 && time < 2.9 ? Math.sin((time - 0.5) * 2.62) * 0.42 : 0; // список сам хитається туди-сюди: видно, що його гортають
    if (!pick) scroll += (chosen + sway - scroll) * Math.min(1, dt * 14);
    wide += (((pick && !(pick.slip && pick.moved <= 8)) || time < until ? 1 : 0) - wide) * Math.min(1, dt * 9);
    if (time > next && left > 2.2) { spawn(); next = time + 1.2 - Math.min(time - READY, ROUND) * 0.018 + Math.random() * 0.3; }
    for (const d of drones) {
      d.x += d.dir * d.v * dt; if (d.way === "jet" && time - (d.trail ?? 0) > 0.05) { d.trail = time; const p = where(d); smoke.push({ x: p.x - d.dir * 72 * d.s, y: p.y - 6, r: 5, born: time - 0.5 }); }
      if (d.hp >= d.full || time - (d.puffed ?? 0) < 0.045) continue; // підбитий тягне дим
      d.puffed = time; const p = where(d); smoke.push({ x: p.x - d.dir * 34 * d.s, y: p.y, r: 9 + Math.random() * 6, born: time });
    }
    if (hand && w.id === "avt" && time >= ready[chosen] && lamp.y < head - 40) fire(chosen);
    if (w.id === "pzrk" && hand && time >= ready[chosen]) { // ракета спершу захоплює ціль
      const d = near(lamp, 78)[0]?.d; if (!d) lock = null; else if (lock?.d !== d) lock = { d, t: 0 }; else if ((lock.t += dt / 0.5) >= 1) fire(chosen);
    } else if (w.id === "pzrk") lock = null;
    if (w.id === "drn") {
      if (!dron && hand && time >= ready[chosen]) dron = { ...paw(), vx: 0 };
      if (dron) {
        const to = hand ? lamp : paw(), k = Math.min(1, dt * 7), x = dron.x + (to.x - dron.x) * k; dron.vx += ((x - dron.x) / Math.max(dt, 0.001) - dron.vx) * 0.2; dron.x = x; dron.y += (to.y - dron.y) * k;
        const n = near(dron, 50)[0]; if (n) { hit(n.d, 10); splash(dron.x, dron.y, ["#ffc93c", "#5c6b92"], 8, 150); dron = null; fired = time; ready[chosen] = time + w.wait; } else if (!hand && Math.hypot(to.x - dron.x, to.y - dron.y) < 8) dron = null;
      }
    }
    for (const b of flying) {
      if (b.id === "avt") { b.x += b.vx * dt; b.y += b.vy * dt; if (b.y < -20 || b.x < -20 || b.x > W + 20) b.gone = true; else for (const d of drones) { if (d.gone || b.gone) continue; const p = where(d); if (Math.hypot(p.x - b.x, p.y - b.y) < 40 * d.s * (0.4 + d.aim * 0.6)) { b.gone = true; bits.push({ x: b.x, y: b.y, spark: true, born: time }); hit(d, 1); } } continue; }
      if (b.id === "pzrk") {
        b.v = Math.min(760, b.v + 900 * dt); if (!b.aim.gone) { const p = where(b.aim); let turn = Math.atan2(p.y - b.y, p.x - b.x) - b.a; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); b.a += clamp(turn, -9 * dt, 9 * dt); if (Math.hypot(p.x - b.x, p.y - b.y) < 34) { b.gone = true; hit(b.aim, 10); } }
        b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt; if (time - b.born > 2.2 || b.y < -40 || b.x < -60 || b.x > W + 60 || b.y > H) b.gone = true;
        smoke.push({ x: b.x - Math.cos(b.a) * 26, y: b.y - Math.sin(b.a) * 26, r: 7, born: time - 0.5 }); continue;
      }
      if (b.id === "rpg") { const t = clamp((time - b.born) / b.fly); smoke.push({ x: mix(b.from.x, b.to.x, t), y: mix(b.from.y, b.to.y, t), r: 9, born: time - 0.4 }); }
      if (time - b.born >= b.fly) { b.gone = true; land(b); }
    }
    if (dron) (hum ??= buzz()).pitch(1 + Math.min(0.3, Math.abs(dron.vx) / 2500)); else if (hum) { hum.stop(); hum = null; }
    drones = drones.filter((d) => !d.gone && d.x > -80 && d.x < W + 80); flying = flying.filter((b) => !b.gone); bits = bits.filter((b) => time - b.born < 0.9); smoke = smoke.filter((p) => time - p.born < 1.5); booms = booms.filter((b) => time - b.born < BOOM);
    if (left <= 0 && !drones.length && !booms.length) finish(); else if (left < -12) finish();
  }

  /* ---------- Малювання ---------- */
  const outlined = (g, text, x, y, px, col) => { g.font = `900 ${px}px Rubik, sans-serif`; g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = INK; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); };
  const ring = (g, x, y, r, part, w, col) => { g.lineCap = "round"; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * part); g.stroke(); };
  function draw(g, sec) {
    const W = size(), mid = W / 2, w = WEAPONS[chosen];
    g.fillStyle = `rgba(8,9,40,${0.4 * clamp(time / 0.8)})`; g.fillRect(0, 0, W, 726);
    const cats = team(); [W * 0.1, W * 0.9].slice(Math.min(2, cats.length)).forEach((x) => beam(g, { x, y: 700 }, lamp, 6)); // немає друзів біля вікна: світять із міста
    cats.forEach((f, i) => { // перший світить туди, куди цілитеся, решта кожен свого шахеда
      const side = f.x < mid ? 1 : -1, top = f.y - (nameLift(f.look) - 6) * f.s, from = { x: f.x + side * 74 * f.s, y: top - 26 * f.s }, other = drones.filter((d) => !d.gone).sort((a, b) => a.born - b.born)[i - 1], to = i && other ? where(other) : i && !drones.length ? { x: mid + Math.sin(sec * 0.8 + i * 2) * W * 0.3, y: 250 + Math.cos(sec * 0.6 + i) * 60 } : lamp;
      const t = lights.get(f.id) ?? { ...to }; lights.set(f.id, t); t.x += (to.x - t.x) * 0.16; t.y += (to.y - t.y) * 0.16; const a = Math.atan2(t.y - from.y, t.x - from.x);
      beam(g, { x: from.x + Math.cos(a) * 26 * f.s, y: from.y + Math.sin(a) * 26 * f.s }, t, 20 * f.s); on(g, null, () => drawLongArm(f.look, [from.x, top + 110 * f.s], [from.x, top + 14 * f.s], -60 * f.s, 0.62 * f.s)); drawLamp(g, from.x, from.y, a, 0.78 * f.s);
    });
    outlined(g, String(hits), mid, 146, 64, "#ffd23f");
    for (const [th, col, part] of [[14, INK, 1], [8, "#ffffff55", 1], [8, "#fff", clamp(left / ROUND)]]) if (part > 0) { g.lineCap = "round"; g.strokeStyle = col; g.lineWidth = th; g.beginPath(); g.moveTo(mid - 70, 168); g.lineTo(mid - 70 + 140 * part, 168); g.stroke(); }
    for (const p of smoke) { const t = (time - p.born) / 1.5; puffAt(g, p.x, p.y - 12 * t, p.r * (1 + t * 1.6), "smoke", 0.85 * (1 - t)); }
    for (const d of drones) {
      const p = where(d), n = where(d, 0.1), shake = time - d.hurt < 0.12 ? Math.sin(time * 90) * 2 : 0; (d.way === "jet" ? drawJet : drawShahed)(g, p.x + shake, p.y, d.dir, 0.16 + Math.atan2(n.y - p.y, Math.abs(n.x - p.x)) * 0.6, d.s * SIZE, sec);
      if (d.hp < d.full) { const x = p.x - d.dir * 34 * d.s, hot = 1 - d.hp / d.full; puffAt(g, x, p.y, 26 * d.s, "glow", 0.9); puffAt(g, x, p.y, (8 + 9 * hot + Math.sin(sec * 17) * 1.5) * d.s, "org", 0.5 + hot * 0.5); puffAt(g, x, p.y, 7 * hot * d.s, "wht", hot); }
      if (lock?.d === d) { ring(g, p.x, p.y, 52 * d.s, 1, 9, INK); ring(g, p.x, p.y, 52 * d.s, clamp(lock.t), 5, "#ff6b57"); }
    }
    for (const b of booms) drawBoom(g, b, time);
    for (const b of bits) {
      if (b.spark) { const q = (time - b.born) / 0.12; if (q < 1) puffAt(g, b.x, b.y, 15, "yel", 1 - q); continue; }
      const u = time - b.born; g.globalAlpha = 1 - (u / 0.9) ** 2; g.fillStyle = b.col; g.beginPath(); g.arc(b.x + b.vx * u, b.y + b.vy * u + 160 * u * u, b.r, 0, TAU); g.fill(); g.globalAlpha = 1;
    }
    for (const b of flying) {
      if (b.id === "avt") { const x = (b.vx / BULLET) * 24, y = (b.vy / BULLET) * 24; g.lineCap = "round"; for (const [th, col] of [[10, "rgba(255,157,60,.35)"], [3.6, "#ffe9b0"]]) { g.strokeStyle = col; g.lineWidth = th; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - x, b.y - y); g.stroke(); } continue; }
      if (b.id === "pzrk") { puffAt(g, b.x - Math.cos(b.a) * 24, b.y - Math.sin(b.a) * 24, 17, "org", 1); drawRocket(g, b.x, b.y, b.a, 0.62); continue; }
      const t = clamp((time - b.born) / b.fly), x = mix(b.from.x, b.to.x, t), y = mix(b.from.y, b.to.y, t);
      if (b.id === "rpg") { puffAt(g, x, y, 20, "org", 1); drawRocket(g, x, y, b.a, 0.8); } else drawWeapon(g, WEAPONS.find((k) => k.id === b.id), food, x, y - Math.sin(t * Math.PI) * 46, mix(0.52, 0.3, t), t * 9 * Math.sign(b.to.x - b.from.x || 1));
    }
    held(g, w, sec);
    if (dron) drawWeapon(g, w, food, dron.x, dron.y + Math.sin(sec * 9) * 2, 0.5, clamp(dron.vx / 900, -0.4, 0.4));
    if (hand || time > READY - 0.5) for (const [th, col] of [[6, INK], [2.6, "#fff"]]) { g.strokeStyle = col; g.lineWidth = th; g.beginPath(); g.arc(lamp.x, lamp.y, 25, 0, TAU); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(lamp.x + x * 18, lamp.y + y * 18); g.lineTo(lamp.x + x * 33, lamp.y + y * 33); } g.stroke(); }
    if (time < 2.4) pill("Гортайте зброю збоку", mid - 40, 206, 17); else if (time - Math.max(told, 2.4) < 3) pill(w.hint, Math.min(mid, W - 200), 206, 16);
  }
  /** Промінь від лампи до цілі й трохи далі, там він тане. */
  function beam(g, s, to, half) {
    const l = Math.hypot(to.x - s.x, to.y - s.y) || 1, c = (to.x - s.x) / l, q = (to.y - s.y) / l, far = l * 1.35, w = 52 * 1.35, x = s.x + c * far, y = s.y + q * far, f = g.createLinearGradient(s.x, s.y, x, y);
    f.addColorStop(0, "rgba(255,246,205,.5)"); f.addColorStop(0.65, "rgba(255,246,205,.24)"); f.addColorStop(1, "rgba(255,246,205,0)"); g.fillStyle = f; g.beginPath(); g.moveTo(s.x - q * half, s.y + c * half); g.lineTo(x - q * w, y + c * w); g.lineTo(x + q * w, y - c * w); g.lineTo(s.x + q * half, s.y - c * half); g.fill();
  }
  const lights = new Map(); // куди зараз світить кожен друг
  /** Обране в лапці котика: ствол дивиться туди, куди цілитеся. */
  function held(g, w, sec) {
    const s = paw(), a = Math.atan2(lamp.y - s.y, lamp.x - s.x), t = clamp((time - fired) / (w.wait || 1)), gun = ["avt", "rpg", "pzrk"].includes(w.id), kick = clamp(1 - (time - fired) / 0.12) * (w.id === "avt" ? 5 : 14);
    on(g, null, () => drawLongArm(me, [s.x, head + 96], [s.x, head - 22], -64, 0.62));
    if (gun) { if (w.id === "avt" && kick > 1 && hand) puffAt(g, s.x + Math.cos(a) * 74, s.y + Math.sin(a) * 74, 18, "yel", 0.8); return drawWeapon(g, w, food, s.x - Math.cos(a) * kick, s.y - Math.sin(a) * kick, 0.76, a, Math.cos(a) < 0 ? -1 : 1); }
    if (w.id === "drn" ? !dron && time >= ready[chosen] : t > 0.45 || fired < 0) drawWeapon(g, w, food, s.x, s.y - 14, 0.5 * (fired < 0 || w.id === "drn" ? 1 : clamp((t - 0.45) / 0.4)), w.id === "drn" ? 0 : Math.sin(sec * 3) * 0.08);
  }
  /** Список зброї збоку, поверх котиків. Під час бою обрана лишається яскравою, решта прозора. */
  function over(g) {
    if (!playing) return;
    const W = size(), e = wide, items = WEAPONS.map((w, i) => ({ w, i, d: i - scroll })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    for (const { w, i, d } of items) {
      const f = Math.abs(d), main = clamp(1 - f), alpha = (f <= 1 ? 1 : f < 2 ? mix(1, 0.6, f - 1) : clamp(0.6 - (f - 2) * 1.4)) * mix(mix(0.3, 1, main), 1, e); if (alpha < 0.03) continue;
      const r = mix(mix(27, 33, clamp(2 - f)) * mix(0.82, 1, e), mix(36, 47, e), main), x = W - mix(mix(46, 50, clamp(2 - f)) - 10 * (1 - e), mix(46, 62, e), main), y = LIST + Math.sign(d) * (f <= 1 ? f * 92 : 92 + (f - 1) * 78);
      g.globalAlpha = alpha; g.fillStyle = main > 0.5 ? "#ffc93c" : "#ffffffe6"; g.beginPath(); g.arc(x, y, r, 0, TAU); if (main > 0.5) { g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); } g.fill();
      drawWeapon(g, w, food, x, y, r / 116, w.id === "strava" || w.id === "drn" || w.id === "bnk" ? 0 : -0.5);
      const wait = ready[i] - time; if (i === chosen && w.wait > 0.5 && wait > 0) { ring(g, x, y, r + 1, 1, 7, INK); ring(g, x, y, r + 1, clamp(1 - wait / w.wait), 5, "#2fcf9a"); } // перезаряджання
      if (main > 0.6 && e > 0.6) { g.globalAlpha = (main - 0.6) * 2.5 * e; g.font = "700 16px Rubik, sans-serif"; const name = nameOf(w, food); pill(name, x - r - 14 - g.measureText(name).width / 2 - 11, y, 16); }
      g.globalAlpha = 1;
    }
  }
  return {
    get on() { return playing; },
    get busy() { return playing || !card.hidden; },
    /** Кадр гри: під друзями й вашим котиком. now у мілісекундах, look: ваш котик. */
    frame(g, now, look) { if (!playing) return; me = look; head = 716 - (nameLift(look) - 6) * 1.22; const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; move(dt); if (playing) draw(g, now / 1000); },
    over,
    /** Котик біля вікна чи вже ні. dish: номер страви гравця. */
    show(yes, dish) { open = yes; if (yes) food = dish ?? 2; if (!yes) { asking = refused = false; stop(); } buttons(); },
    /** «Тривога за вікном» вимкнена: гру не пропонуємо. */
    allow(yes) { allowed = yes; buttons(); },
    /** Почалася тривога, шахед ще не з'явився: питаємо. false: він уже летить або тривоги немає. */
    ask(yes) { if (!yes) refused = false; const want = yes && !refused; if (want !== asking) { asking = want; buttons(); } },
    stop,
  };
}
