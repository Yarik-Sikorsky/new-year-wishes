// Сплячий котик (коли гравець відійшов): три стилі сну (рибка в хмарці, булька, Zzz) та бурчання крізь сон.
import { INK } from "./paint.js";
import { O, S } from "./brush.js";
import { hash } from "./cats.js";

export const GRUMBLE = [
  "Мрр… ще 5 хвилинок…",
  "Фрр… не буди…",
  "Ззз… я сплю…",
  "Ууу… дай поспати…",
  "Мрр… рибка сниться…",
];

const KINDS = ["fish", "bubble", "zzz"];
/** Кожному сплячому котику — свій стиль сну, щоб за столом було різноманітно. */
export const sleepKind = (id) => KINDS[hash(String(id)) % KINDS.length];

/** Деталі сну на мордочці (у системі координат кота). */
export function drawSleepFace(g, kind, sec, phase, calm, nap) {
  if (nap < 0.15) return;
  const breathe = calm ? 0.5 : Math.sin(sec * 2.1 + phase) * 0.5 + 0.5;
  g.save();
  g.globalAlpha = Math.min(1, nap * 1.4);
  if (kind === "bubble") {
    O(g, 0, 126, 13, 15, "#3a1d24", 7);
    const r = (24 + breathe * 24) * nap;
    const bx = 18 + r * 0.65, by = 116 - r * 0.2;
    O(g, bx, by, r, r * 0.92, "rgba(165, 232, 255, 0.8)", 6.5);
    S(g, `M${bx - r * 0.45},${by - r * 0.35} Q${bx - r * 0.1},${by - r * 0.6} ${bx + r * 0.25},${by - r * 0.4}`, null, 5.5, "#ffffff");
  } else if (kind === "fish") {
    S(g, "M-22,120 Q0,138 22,120", null, 6.5, INK);
  }
  g.restore();
}

/** Хмарка сну з рибкою або пливучі Zzz (в екранних координатах над котиком). */
export function drawSleepAbove(g, kind, x, y, s, sec, phase, calm, nap) {
  if (nap < 0.2) return;
  g.save();
  g.globalAlpha = Math.min(1, (nap - 0.15) * 1.4);
  const k = Math.max(0.75, Math.min(1.25, s / 0.36));

  if (kind === "fish") {
    const bob = calm ? 0 : Math.sin(sec * 2.2 + phase) * 3.5;
    const cx = x + 26 * k, cy = y - 28 * k + bob;
    O(g, x + 8 * k, y - 4 * k + bob * 0.3, 3.6 * k, 3.6 * k, "#ffffff", 2);
    O(g, x + 15 * k, y - 13 * k + bob * 0.6, 5.2 * k, 5.2 * k, "#ffffff", 2);
    g.save();
    g.translate(cx, cy);
    g.scale(k * 0.86, k * 0.86);
    for (const [w, col] of [[5.5, INK], [0, "#ffffff"]]) {
      for (const [px, py, rx, ry] of [[-16, 2, 14, 12], [0, -6, 17, 14], [17, 2, 14, 12], [1, 8, 19, 11]]) {
        O(g, px, py, rx + w / 2, ry + w / 2, col);
      }
    }
    const wag = calm ? 0 : Math.sin(sec * 5.2 + phase) * 2.8;
    g.translate(calm ? 0 : Math.sin(sec * 1.8 + phase) * 2.5, 2);
    S(g, `M-14,0 Q-2,-10 10,0 L18,${-6 + wag} V${6 + wag} L10,0 Q-2,10 -14,0 Z`, "#4bb4ff", 2.4);
    O(g, -6, -1, 1.8, 1.8, INK);
    g.restore();
  }

  if (kind === "zzz") {
    for (let i = 0; i < 3; i++) {
      const u = calm ? (i + 0.5) / 3 : ((sec * 0.4 + i / 3 + phase * 0.1) % 1);
      const zx = x + (14 + u * 22 + Math.sin(u * 6) * 4) * k;
      const zy = y - (6 + u * 50) * k;
      const size = (11 + u * 13) * k;
      const a = calm ? 0.9 : u < 0.18 ? u / 0.18 : u > 0.72 ? (1 - u) / 0.28 : 1;
      g.save();
      g.globalAlpha *= Math.max(0, a);
      g.translate(zx, zy);
      g.rotate(calm ? 0 : Math.sin(u * 5) * 0.18);
      g.font = `900 ${size}px Rubik,Arial`;
      g.textAlign = "center";
      g.lineWidth = 4; g.lineJoin = "round"; g.strokeStyle = INK;
      g.strokeText(u > 0.45 ? "Z" : "z", 0, 0);
      g.fillStyle = "#fff6b8";
      g.fillText(u > 0.45 ? "Z" : "z", 0, 0);
      g.restore();
    }
  }

  g.restore();
}
