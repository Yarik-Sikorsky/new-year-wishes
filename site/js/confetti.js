// Конфеті опівночі: паперові клаптики злітають з обох боків і тихо падають. Не вибухи й не салют (рішення власника 29.12).
import { hash } from "./brush.js";

const COLORS = ["#ffc93c", "#ff6b57", "#2fcf9a", "#ffffff", "#ff9fd0", "#b8a2ff", "#5ab4ff"];
export const CONFETTI = 7.5; // секунди
/** t: секунди від півночі. */
export function drawConfetti(g, W, t, calm) {
  if (t < 0 || t > CONFETTI) return;
  const n = W > 760 ? 260 : 130, D = 1.7, end = Math.min(1, (CONFETTI - t) / 1.2); if (calm) t = 1.6;
  for (let i = 0; i < n; i++) {
    const a = hash(i + 1), b = hash(i * 3 + 7), c = hash(i * 5 + 2), wave = i % 3, side = i % 2 ? 1 : -1, s = t - [0, 0.75, 0.3][wave] - a * 0.25; if (s <= 0) continue;
    const slow = (1 - Math.exp(-D * s)) / D, fall = (70 + b * 70) * (s - slow); let x, y;
    if (wave === 2) { x = W * c + Math.sin(s * 1.6 + i) * 22; y = -30 - b * 190 + s * (95 + a * 70); } // сиплеться згори
    else { x = (side > 0 ? -12 : W + 12) + side * (120 + c * Math.min(W, 1100) * 1.15) * slow * 1.35 + Math.sin(s * 2.2 + i) * 10; y = 590 - (470 + b * 720) * slow + fall * 1.25; } // злітає з боків
    if (y > 850 || y < -40) continue;
    const flip = Math.cos(s * (3 + a * 4) + i), w = 8 + b * 6, h = 11 + c * 7;
    g.save(); g.translate(x, y); g.rotate(i + s * (1 + c * 2) * side); g.globalAlpha = end; g.fillStyle = COLORS[i % 7];
    if (i % 9 === 4) { g.strokeStyle = COLORS[i % 7]; g.lineWidth = 3.6; g.lineCap = "round"; g.beginPath(); for (let k = 0; k <= 12; k++) g[k ? "lineTo" : "moveTo"](k * 3.4 - 20, Math.sin(k * 1.05 + s * 5) * 5.5); g.stroke(); } // стрічка
    else if (i % 5 === 2) { g.scale(1, Math.max(0.15, Math.abs(flip))); g.beginPath(); g.arc(0, 0, w * 0.55, 0, 7); g.fill(); }
    else { g.scale(1, flip); g.fillRect(-w / 2, -h / 2, w, h); }
    g.restore();
  }
  g.globalAlpha = 1;
}
