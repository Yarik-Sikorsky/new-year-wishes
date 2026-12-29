// Картинка, яку друг надсилає далі: котик, побажання, назва гри й сторінка в Instagram. Імен і посилання на стіл тут немає.
import { drawCat, drawFace, drawHat, drawLongArm, drawPaw, drawTable, drawTree, drawWindow, on, INK } from "./paint.js";
export const W = 1080, H = 1350, INSTA = "kotoshapka.ua";
const font = (n, w = 900) => `${w} ${n}px Rubik, Arial, sans-serif`;
/** Розкладає текст на рядки й добирає найбільший розмір, з яким він уміщується. */
function fit(g, text, w, h, max, min = 34) {
  const list = text.trim().replace(/\s+(\S{1,2})$/, "\u00a0$1").split(/[ \t\n\r]+/); // «:)» не відривається від слова
  const wrap = (w) => {
    const lines = [""];
    for (let word of list) {
      while (g.measureText(word).width > w) { let k = word.length; while (k > 1 && g.measureText(word.slice(0, k)).width > w) k--; lines.push(word.slice(0, k)); word = word.slice(k); } // дуже довге слово
      const next = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
      if (g.measureText(next).width > w) lines.push(word); else lines[lines.length - 1] = next;
    }
    return lines.filter(Boolean);
  };
  for (let n = max; ; n -= 4) {
    g.font = font(n); g.letterSpacing = `${-n * 0.025}px`;
    const step = n * 1.06, whole = list.every((x) => g.measureText(x).width <= w);
    let all = wrap(w);
    if ((whole && all.length * step <= h) || n <= min) {
      for (let v = w - 20; v > w * 0.5 && whole; v -= 20) { const l = wrap(v); if (l.length > all.length || list.some((x) => g.measureText(x).width > v)) break; all = l; } // рядки приблизно однакові
      return { n, step, lines: all.slice(0, Math.floor(h / step)) };
    }
  }
}
const paper = (g, w, h, fill, shadow = "#0f0e0f38") => { g.fillStyle = shadow; g.fillRect(-w / 2 + 16, -h / 2 + 18, w, h); g.fillStyle = fill; g.fillRect(-w / 2, -h / 2, w, h); g.strokeStyle = INK; g.lineWidth = 8; g.lineJoin = "round"; g.strokeRect(-w / 2, -h / 2, w, h); };
/** Напис і побажання посередині аркуша. */
function words(g, lead, text, w, h, max) {
  g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = "#5d5324"; g.font = font(37, 700); g.letterSpacing = "-0.5px"; g.fillText(lead, 0, -h / 2 + 76);
  const f = fit(g, text, w - 100, h - 170, max), top = 34 - (f.lines.length * f.step) / 2;
  g.fillStyle = INK; f.lines.forEach((l, i) => g.fillText(l, 0, top + f.step * (i + 0.79)));
}
/** Простий значок фотоапарата перед назвою сторінки. */
export function insta(g, x, y, col) { g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 15); for (const [a, b, c, d] of [[15, -15, 15, 0], [15, 15, 0, 15], [-15, 15, -15, 0], [-15, -15, 0, -15]]) g.arcTo(x + a, y + b, x + c, y + d, 9); g.closePath(); g.stroke(); g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke(); g.beginPath(); g.arc(x + 8, y - 8, 2.4, 0, 7); g.fill(); g.restore(); }
/** Шапка, назва гри й сторінка в Instagram. */
export function brand(g, x, y, col, small) {
  g.save(); g.translate(x, y); g.save(); g.scale(1.75, 1.75); drawHat(-118, -16, 9); g.restore();
  g.textAlign = "left"; g.fillStyle = col; g.font = font(78); g.letterSpacing = "-2.5px"; g.fillText("Котошапка", -90, 6);
  g.fillStyle = small; insta(g, -72, 37, small); g.font = font(37, 700); g.letterSpacing = "-0.5px"; g.fillText(INSTA, -44, 50); g.restore();
}
const cat = (g, look, x, y, s, face) => { g.save(); g.translate(x, y); g.scale(s, s); drawCat(look); drawFace(look, face); g.restore(); };
const STYLES = {
  // 1. Котик визирає з-за картки, як у грі
  1(g, look, lead, text) {
    g.fillStyle = "#ffc93c"; g.fillRect(0, 0, W, H);
    cat(g, look, 540, look.hat ? 235 : 150, 1.42, { mood: "wide", look: [0, 0.6] });
    g.save(); g.translate(540, 815); g.rotate(-0.02); paper(g, 940, 590, "#ffffff", INK); words(g, lead, text, 940, 590, 112);
    for (const k of [-1, 1]) drawPaw(look, k * 330, -293, 1.65); g.restore();
    g.fillStyle = INK; g.fillRect(0, 1190, W, 160); brand(g, 400, 1272, "#ffc93c", "#ffffff");
  },
  // 2. За столом: вікно, ялинка, шапка
  2(g, look, lead, text) {
    g.fillStyle = "#7a5cff"; g.fillRect(0, 0, W, H);
    const k = 2.35, w = W / k; g.save(); g.scale(k, k); g.translate(0, -74);
    drawWindow(82, 330); drawTree(w - 62, 235, 1);
    cat(g, look, w / 2, look.hat ? 338 : 300, 0.56, { mood: "love" }); drawTable(w, 760);
    for (const q of [-1, 1]) drawPaw(look, w / 2 + q * 38, 503, 0.62); g.restore();
    g.save(); g.translate(540, 252); g.rotate(0.015); paper(g, 960, 420, "#fff2ad"); words(g, lead, text, 960, 420, 96); g.restore();
    g.fillStyle = INK; g.fillRect(0, 1190, W, 160); brand(g, 400, 1272, "#ffc93c", "#ffffff");
  },
  // 3. Котик тримає плакат над головою
  3(g, look, lead, text) {
    g.fillStyle = "#ff6b57"; g.fillRect(0, 0, W, H); g.fillStyle = "#ff8a76";
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6 + 0.1; g.beginPath(); g.moveTo(540, 900); g.lineTo(540 + 1500 * Math.cos(a), 900 + 1500 * Math.sin(a)); g.lineTo(540 + 1500 * Math.cos(a + 0.24), 900 + 1500 * Math.sin(a + 0.24)); g.fill(); }
    const y = look.hat ? 865 : 800; cat(g, look, 540, y, 1.05, { mood: "laugh" });
    g.save(); g.translate(540, 355); g.rotate(-0.025); paper(g, 960, 590, "#ffffff", INK); words(g, lead, text, 960, 590, 112); g.restore();
    for (const q of [-1, 1]) drawLongArm(look, [540 + q * 74, y + 305], [540 + q * 395, 650 - q * 10], -170, 1.15);
    g.fillStyle = INK; g.fillRect(0, 1190, W, 160); brand(g, 400, 1272, "#ffc93c", "#ffffff");
  },
};
/** look: котик гравця, text: побажання, style: 1, 2 або 3. Повертає полотно 1080×1350. */
export async function postcard(look, text, style) {
  try { await Promise.all(["900 40px Rubik", "700 40px Rubik"].map((f) => Promise.all([document.fonts.load(f, "Кит"), document.fonts.load(f, "abc")]))); } catch { /* намалюємо звичайним шрифтом */ }
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  on(c.getContext("2d"), 7, (g) => STYLES[style](g, look, "Мені випало в котошапці:", text));
  return c;
}
