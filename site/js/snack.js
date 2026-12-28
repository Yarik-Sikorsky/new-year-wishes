// Що котик бере з собою: екран вибору й ваш котик зі стравою біля листочка. Не знає про стіл і базу.
import { FOODS, IDLE, MEAL, drawCrumbs, drawFood, mealAt } from "./food.js";
import { drawCat, drawFace, drawHeart, drawLongArm, drawPaw, nameLift, on } from "./paint.js";
import { startPurr, stopPurr } from "./sound.js";

/** h: створює елемент. onChange(номер) викликається після кожного вибору. */
export function createSnack(h, onChange) {
  let food = Math.floor(Math.random() * FOODS.length);
  const go = h("button", { type: "submit", className: "main" });
  const all = FOODS.map((f, i) => { const c = h("canvas", { width: 128, height: 128 }), g = c.getContext("2d"); g.scale(2, 2); drawFood(g, i, 0, 32, 33, 50); return h("button", { type: "button", onclick: () => { food = i; mark(); } }, c, h("span", { textContent: f.name })); });
  const mark = () => { all.forEach((b, i) => (b.ariaPressed = String(i === food))); onChange(food); };
  return {
    form: h("form", { className: "snack" }, h("div", { className: "foods", role: "group", ariaLabel: "Страви" }, all), go),
    get food() { return food; },
    open(was, button) { if (was !== null) food = was; go.textContent = button; mark(); },
  };
}

const W = 340, H = 220, EDGE = H - 11, CX = W - 72;
/** Ваш котик зі стравою за стікером: на дотик до страви відкушує. own: кнопка з котиком, state(): { look, food, busy }. Повертає, як прибрати. */
export function mountBite(h, own, guest, state, onBite) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, k = Math.min(devicePixelRatio || 1, 2);
  const canvas = h("canvas", { id: "snackcat", ariaHidden: "true" }), g = canvas.getContext("2d");
  const bite = h("button", { type: "button", id: "bite", ariaLabel: "Відкусити", hidden: true, onclick: () => { if (meal) return; onBite(); meal = performance.now(); startPurr(); purr = setTimeout(stopPurr, 2900); } });
  canvas.width = W * k; canvas.height = H * k; own.after(canvas, bite);
  let meal = null, purr, drawn = "", hiding = false, id = requestAnimationFrame(function step(now) {
    id = requestAnimationFrame(step);
    if (document.hidden) return;
    const { look, food, busy } = state(), away = guest.style.visibility === "visible"; // саме прийшов друг: котика малює visit()
    const show = Boolean(look) && food !== null && !busy && !away;
    if (!show) { if (busy) meal = null; if (hiding) { hiding = false; drawn = ""; canvas.style.visibility = "hidden"; bite.hidden = true; if (!away) own.style.opacity = ""; } return; }
    if (meal && now - meal > MEAL * 1000) meal = null;
    const t = meal ? Math.max(0, now - meal) / 1000 : -1, m = meal ? mealAt(t) : IDLE, key = meal ? "" : JSON.stringify(look) + food;
    if (!hiding || own.style.opacity !== "0") own.style.opacity = 0;
    if (!hiding) { hiding = true; canvas.style.visibility = "visible"; bite.hidden = false; }
    if (key && key === drawn) return; // нічого не змінилося: не малюємо, бережемо телефон
    drawn = key;
    const s = 0.3 + 0.04 * m.lift, cy = H - 55 - 32 * m.lift + (calm ? 0 : m.chew * 0.4), hand = [-(142 - 96 * m.lift), 138 + 66 * m.lift];
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    g.save(); g.beginPath(); g.rect(0, 0, W, EDGE); g.clip(); g.translate(CX, cy); g.scale(s, s); // нижче краю стікера котика не видно
    on(g, 3, () => { drawCat(look); drawFace(look, { mood: m.mood, look: meal ? [-0.5, 0.6] : [0, 0.2] }); });
    drawFood(g, food, m.bites, hand[0] - 2, hand[1] - 48, 150, -0.14 + 0.32 * m.lift);
    on(g, null, () => drawLongArm(look, [-124, 330], hand, -6, 0.95));
    drawCrumbs(g, -14, 128, m.crumbs, 1.2); g.restore();
    on(g, null, () => { drawPaw(look, CX + 25, EDGE + 1, 0.33); if (t > 2.5) for (let i = 0; i < 3; i++) { const p = Math.min(1, (t - 2.5 - i * 0.15) / 0.9); if (p > 0) drawHeart(CX + [-30, 6, 34][i], cy - 22 - p * 34, 0.95, Math.min(1, (1 - p) * 3)); } });
    if (t > 0.6 && t < 2.6) bubble("Ням-ням!", CX - 16, Math.max(2, cy - (look.hat ? nameLift(look) * s : 14) - 40));
  });
  function bubble(text, x, y) {
    g.font = "700 16px Rubik, sans-serif"; g.textAlign = "left";
    const w = g.measureText(text).width + 22, a = Math.min(x - w / 2, W - 4 - w), r = 11; // без roundRect: старий iPhone його не знає
    g.beginPath(); g.moveTo(a + r, y); g.arcTo(a + w, y, a + w, y + 30, r); g.arcTo(a + w, y + 30, a, y + 30, r); g.arcTo(a, y + 30, a, y, r); g.arcTo(a, y, a + w, y, r); g.closePath();
    g.fillStyle = "#fffdf5"; g.strokeStyle = "#0f0e0f"; g.lineWidth = 2.6; g.stroke(); g.fill(); g.fillStyle = "#0f0e0f"; g.fillText(text, a + 11, y + 21);
  }
  return () => { cancelAnimationFrame(id); clearTimeout(purr); if (meal) stopPurr(); own.style.opacity = ""; canvas.remove(); bite.remove(); };
}
