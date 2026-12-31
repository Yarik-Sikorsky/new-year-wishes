// Спілкування за столом: кольорові емоційні плашки біля рота котика + кнопка-перемикач Ч3 ↔ П7 над вашим котиком.
import { B, O, path } from "./brush.js";

const INK = "#0f0e0f";
export const MAX_CHAT = 80;
export const CHAT_LIFE = 6200;
export const QUICK_PHRASES = [
  "З Новим роком! 🎄",
  "Усіх обіймаю! 🤗",
  "Мур-мяу! 🐾",
];

/** Колір плашки й емоція мордочки залежно від тексту репліки. */
export function classifyChat(text) {
  const s = String(text || "").toLowerCase();
  if (/❤️|♥|💕|🥰|😍|🤗|любл|обійм|цілу|мил|дяку|кращ/u.test(s)) return { bg: "#ffe8f0", border: "#c92a5d", mood: "love" };
  if (/🥂|🎉|🎄|✨|🍾|тост|нов|2027|ура|налив|шамп|свят|перемог/u.test(s)) return { bg: "#fff3c4", border: "#b87400", mood: "laugh" };
  if (/\?|хто|де |коли|чому|як |олів/u.test(s)) return { bg: "#eef6ff", border: "#2a5d9c", mood: "wink" };
  return { bg: "#fffdf5", border: INK, mood: "meow" };
}

function wrapLines(g, text, maxW) {
  g.font = "700 13px Rubik, Arial, sans-serif";
  const words = text.split(/\s+/), lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > maxW && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

/** Кольорова плашка прямо під ротиком котика (Варіант Б) із коротким трикутничком у рот. */
export function drawChatBubble(g, W, mouthX, mouthY, text, { bg, border }, { alpha = 1, pop = 1 } = {}) {
  g.save();
  g.globalAlpha = alpha;
  const lines = wrapLines(g, text, Math.min(176, W - 36));
  g.font = "700 13px Rubik, Arial, sans-serif";
  g.textAlign = "center";
  const tw = Math.max(...lines.map((l) => g.measureText(l).width));
  const w = Math.max(64, tw + 24), lh = 17, h = lines.length * lh + 15, r = 13;
  const bx = Math.max(10, Math.min(W - w - 10, mouthX - w / 2));
  const by = mouthY + 12;
  const ax = Math.max(bx + r + 4, Math.min(bx + w - r - 16, mouthX - 6));

  g.translate(mouthX, mouthY); g.scale(pop, pop); g.translate(-mouthX, -mouthY);
  g.fillStyle = bg; g.strokeStyle = border; g.lineWidth = 2.6; g.lineJoin = "round";
  g.beginPath();
  g.moveTo(bx + r, by);
  g.lineTo(ax, by);
  g.lineTo(mouthX, mouthY);
  g.lineTo(ax + 12, by);
  g.arcTo(bx + w, by, bx + w, by + h, r);
  g.arcTo(bx + w, by + h, bx, by + h, r);
  g.arcTo(bx, by + h, bx, by, r);
  g.arcTo(bx, by, bx + r, by, r);
  g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = INK;
  lines.forEach((l, i) => g.fillText(l, bx + w / 2, by + 19 + i * lh));
  g.restore();
}

/** Іконка перемикача над котиком: Ч3 (подвійні хмарки: м'ятна + жовта) ↔ П7 (жовтий стікер + олівець). */
export function drawChatIcon(canvas, toSticker) {
  const g = canvas.getContext("2d");
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, 56, 56);
  g.save();
  g.translate(28, 28);
  g.scale(0.84, 0.84);
  g.save(); g.shadowColor = "rgba(15,14,15,0.28)"; g.shadowBlur = 8; g.shadowOffsetY = 3;
  O(g, 0, 0, 29, 29, "#ffffff", 2.8, INK);
  g.restore();
  if (!toSticker) {
    // Ч3: Подвійні хмарки
    B(g, -4, -15, 21, 16, "#2fcf9a", 2.4, 8, INK);
    B(g, -17, -5, 23, 17, "#ffc93c", 2.4, 8, INK);
    path(g, "M-11,11 L-15,18 L-4,11", "#ffc93c", 2.2, INK);
    g.fillStyle = "#ffc93c"; g.fillRect(-11, 8, 8, 4);
    g.fillStyle = INK; g.fillRect(-11, 1, 11, 2.4); g.fillRect(-11, 6, 8, 2.4);
  } else {
    // П7: Жовтий стікер + олівець
    B(g, -15, -13, 24, 26, "#fff2ad", 2.4, 4, INK);
    g.fillStyle = INK; g.fillRect(-10, -5, 13, 2.2); g.fillRect(-10, 1, 10, 2.2);
    g.save(); g.translate(10, 4); g.rotate(0.6);
    B(g, -4, -14, 8, 22, "#ff6b57", 2.2, 2, INK);
    path(g, "M-4,8 L0,15 L4,8 Z", "#ffc93c", 2, INK);
    g.restore();
  }
  g.restore();
}

/** Інтерфейс чату: кнопка Ч3↔П7 над вашим котиком + компактна біла панель (ховає стікер) + ваша хмарка. */
export function createChatUI(h, { onSend }) {
  let open = false, visible = false, ownTimer = 0, lastSent = 0;

  const iconCanvas = h("canvas", { width: 112, height: 112, ariaHidden: "true" });
  const toggleBtn = h("button", { type: "button", id: "chat-toggle", hidden: true, ariaLabel: "Сказати вголос", title: "Сказати вголос" }, iconCanvas);
  const ownBubble = h("div", { id: "my-chat-bubble", hidden: true, role: "status" });

  const input = h("textarea", { className: "chat-input", rows: 2, maxLength: MAX_CHAT, placeholder: "Виголоси свої думки…", autocomplete: "off" });
  const counter = h("span", { className: "chat-cnt", textContent: `0/${MAX_CHAT}` });
  const sendBtn = h("button", { type: "submit", className: "chat-send", ariaLabel: "Сказати", textContent: "➤" });
  const chips = h("div", { className: "chat-chips" }, ...QUICK_PHRASES.map((t) =>
    h("button", {
      type: "button", textContent: t,
      onclick: () => { input.value = t; counter.textContent = `${input.value.length}/${MAX_CHAT}`; input.focus(); }
    })
  ));
  const panel = h("form", { id: "chat-panel", hidden: true },
    chips,
    h("div", { className: "chat-row" }, input, sendBtn),
    h("div", { className: "chat-foot" }, h("span", { textContent: "З'явиться плашкою біля ротика" }), counter)
  );

  input.oninput = () => { counter.textContent = `${input.value.length}/${MAX_CHAT}`; };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); panel.requestSubmit(); } });
  panel.onsubmit = (e) => {
    e.preventDefault();
    const text = input.value.trim().slice(0, MAX_CHAT);
    if (!text) { input.focus(); return; }
    const now = Date.now();
    if (now - lastSent < 3000) return; // антиспам 3 с (як у правилах бази)
    lastSent = now;
    input.value = "";
    counter.textContent = `0/${MAX_CHAT}`;
    onSend(text);
  };

  function sync() {
    toggleBtn.hidden = !visible;
    panel.hidden = !visible || !open;
    document.body.toggleAttribute("data-chat", visible && open);
    drawChatIcon(iconCanvas, open);
    const label = open ? "Повернутись до стікера побажань" : "Сказати вголос";
    toggleBtn.title = label;
    toggleBtn.setAttribute("aria-label", label);
  }

  toggleBtn.onclick = () => {
    open = !open;
    sync();
    if (open) setTimeout(() => input.focus(), 30);
  };

  document.body.append(toggleBtn, ownBubble, panel);
  drawChatIcon(iconCanvas, false);

  return {
    setVisible(yes) {
      visible = Boolean(yes);
      if (!visible) { open = false; ownBubble.hidden = true; }
      sync();
    },
    close() { if (open) { open = false; sync(); } },
    isOpen: () => open,
    /** Розміщує кнопку Ч3↔П7 прямо над вашим котиком (прив'язується до реального #mycat). */
    place(myCatEl) {
      if (!visible || !myCatEl?.isConnected) return;
      const r = myCatEl.getBoundingClientRect();
      if (!r.width) return;
      const noteEl = document.getElementById("note");
      if (noteEl) {
        const nh = Math.round(noteEl.getBoundingClientRect().height);
        if (nh > 100) panel.style.minHeight = `${nh}px`;
      }
      const cx = r.left + r.width * 0.5;
      toggleBtn.style.left = `${Math.round(cx - 28)}px`;
      toggleBtn.style.top = `${Math.round(r.top - 58)}px`;
      ownBubble.style.right = `${Math.max(16, Math.round(innerWidth - r.left + 8))}px`;
      ownBubble.style.top = `${Math.round(r.top + 8)}px`;
    },
    showOwn(text) {
      const style = classifyChat(text);
      ownBubble.textContent = text;
      ownBubble.style.background = style.bg;
      ownBubble.style.borderColor = style.border;
      ownBubble.hidden = false;
      ownBubble.classList.remove("pop");
      void ownBubble.offsetWidth;
      ownBubble.classList.add("pop");
      clearTimeout(ownTimer);
      ownTimer = setTimeout(() => { ownBubble.hidden = true; }, CHAT_LIFE);
    },
    destroy() {
      clearTimeout(ownTimer);
      document.body.removeAttribute("data-chat");
      toggleBtn.remove();
      ownBubble.remove();
      panel.remove();
    },
  };
}
