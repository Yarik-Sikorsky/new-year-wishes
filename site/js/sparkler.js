// Бенгальські вогники в останню хвилину: лапка з паличкою та іскри. Запалюються самі, за хвилину догорають.
import { INK, drawLongArm, on } from "./paint.js";

const TAU = Math.PI * 2, clamp = (t) => Math.min(1, Math.max(0, t));
/** Іскри намальовано наперед: сім кадрів, далі лише копії. Так 21 вогник не гріє телефон. */
let frames = null, halo = null, made = 0;
function prepare(k) {
  made = k;
  const q = Math.min(3, Math.max(1, k)), size = 120;
  const make = (draw) => { const c = document.createElement("canvas"); c.width = c.height = Math.ceil(size * q); const g = c.getContext("2d"); g.scale(q, q); g.translate(size / 2, size / 2); draw(g); return c; };
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  frames = Array.from({ length: 7 }, () => make((g) => {
    g.lineCap = "round";
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + rnd() * 0.3, r = 22 + rnd() * 33, r0 = 7 + rnd() * 10, x = Math.cos(a), y = Math.sin(a);
      g.strokeStyle = ["#ffffff", "#ffe27a", "#ffc93c", "#ff9f45"][Math.floor(rnd() * 4)]; g.lineWidth = 1.5 + rnd() * 1.6;
      g.beginPath(); g.moveTo(x * r0, y * r0); g.lineTo(x * r, y * r + (r / 55) ** 2 * 5); g.stroke();
      if (i % 3 === 0) { g.lineWidth = 1.5; for (const t of [0, 1, 2]) { const b = a + (t * TAU) / 3 + rnd(); g.beginPath(); g.moveTo(x * r, y * r + 3); g.lineTo(x * r + Math.cos(b) * 5, y * r + 3 + Math.sin(b) * 5); g.stroke(); } }
    }
    const c = g.createRadialGradient(0, 0, 1, 0, 0, 15); c.addColorStop(0, "#fff"); c.addColorStop(0.45, "#fff3c4"); c.addColorStop(1, "#ffc93c00"); g.fillStyle = c; g.fillRect(-15, -15, 30, 30);
  }));
  halo = make((g) => { const c = g.createRadialGradient(0, 0, 2, 0, 0, 60); c.addColorStop(0, "rgba(255,214,110,.6)"); c.addColorStop(0.4, "rgba(255,170,60,.22)"); c.addColorStop(1, "rgba(255,150,40,0)"); g.fillStyle = c; g.fillRect(-60, -60, 120, 120); });
}
/** Іскри на кінчику: r радіус, power 0…1. */
export function drawSparks(g, k, x, y, r, power, sec, seed, still) {
  if (power <= 0.01) return;
  if (!frames || k > made * 1.2) prepare(k);
  const n = still ? 0 : Math.floor(sec * 15 + seed * 3), s = r * (0.35 + 0.65 * power) * (still ? 1 : 0.92 + 0.12 * Math.sin(n * 2.1));
  g.save(); g.translate(x, y); g.globalAlpha = Math.min(1, power * 1.4);
  g.drawImage(halo, -s * 1.9, -s * 1.9, s * 3.8, s * 3.8);
  g.rotate((n * 1.7) % TAU); g.drawImage(frames[n % 7], -s, -s, s * 2, s * 2); g.restore();
}
/** Лапка з вогником, в одиницях кота. dir: ліва чи права, left: скільки ще горіти, 1…0. arm: [плече, лапка]. Повертає, де горить. */
export function drawWand(ctx, look, dir, left, wave, [from, palm] = [[84, 318], [122, 212]]) {
  const hand = [dir * palm[0] + wave * 10, palm[1] - Math.abs(wave) * 6], a = dir * 0.13 + wave * 0.16, length = 205, tip = length * (0.34 + 0.66 * left);
  const to = (d) => [hand[0] + Math.sin(a) * d, hand[1] - Math.cos(a) * d];
  on(ctx, null, (g) => {
    const line = (from, till, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(...to(from)); g.lineTo(...to(till)); g.stroke(); };
    if (left < 0.97) line(tip, length, 4, "#2b2430"); // уже згоріло
    line(-26, tip, 13, INK); line(-26, tip, 6, "#b9b4c4");
    drawLongArm(look, [dir * from[0], from[1]], hand, -6, 0.92);
  });
  return to(tip);
}
/** Як махають: спокійно, а останні десять секунд радісно. */
export const waveAt = (sec, phase, n, calm) => (calm ? 0 : Math.sin(sec * (n <= 10 ? 9 : 2.2) + phase) * (n <= 10 ? 1 : 0.35));

/** Вогник у лапці вашого котика за стікером. host: кнопка з котиком, left(): скільки секунд до півночі. Повертає, як прибрати. */
export function holdWand(host, look, left, calm) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), k = Math.min(devicePixelRatio || 1, 2), W = 180, H = 210;
  c.width = W * k; c.height = H * k; c.className = "wand"; c.setAttribute("aria-hidden", "true"); host.append(c);
  let born = 0, last = 0, id = requestAnimationFrame(function draw(now) {
    id = requestAnimationFrame(draw);
    if (now - last < 30 || document.hidden) return;
    last = now; born ||= now;
    const n = clamp(left() / 60) * 60, x = 144, y = 108, s = 0.34;
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
    g.save(); g.beginPath(); g.rect(0, 0, W, 184); g.clip(); g.translate(x, y); g.scale(s, s); // 184: край стікера, рука піднімається з-за нього
    const [a, b] = drawWand(g, look, -1, n / 60, waveAt(now / 1000, 0, n, calm), [[128, 330], [140, 150]]); g.restore();
    drawSparks(g, k, x + a * s, y + b * s, n <= 10 ? 34 : 28, clamp((now - born - 500) / 500), now / 1000, 1, calm);
  });
  return () => { cancelAnimationFrame(id); c.remove(); };
}
