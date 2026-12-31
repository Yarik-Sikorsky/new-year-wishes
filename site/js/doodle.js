// Розмалювати сплячого котика: екран малювання (вертикальний барабан фломастерів як у шахедах + окрема гумка), дзеркало та відмальовка штрихів.
import { INK, catSide, drawCat, drawFace, on } from "./paint.js";
import { B, O, S, clip, path, put } from "./brush.js";
import { drawSleepAbove, drawSleepFace, sleepKind } from "./sleep.js";
import { hash } from "./cats.js";
import { meow } from "./sound.js";

export const PENS = [
  { name: "Фіолетовий", col: "#8b5cf6" },
  { name: "Блакитний", col: "#2ee6ff" },
  { name: "Зелений", col: "#4cd964" },
  { name: "Чорний", col: "#140c1c" }, // початковий вибір по центру
  { name: "Червоний", col: "#ff3b5c" },
  { name: "Жовтий", col: "#ffd740" },
  { name: "Рожевий", col: "#ff7ae0" },
];
const MID_PEN = 3;

/** Кумедний стартовий малюнок для демо, щоб гравець одразу бачив себе розмальованим. */
export const SAMPLE_DOODLE = [
  { c: "#2ee6ff", w: 9, p: [[-80, 70], [-74, 48], [-50, 38], [-22, 46], [-12, 70], [-24, 96], [-52, 102], [-76, 90], [-80, 70]] },
  { c: "#2ee6ff", w: 9, p: [[12, 70], [22, 46], [50, 38], [74, 48], [80, 70], [76, 90], [52, 102], [24, 96], [12, 70]] },
  { c: "#2ee6ff", w: 9, p: [[-10, 70], [10, 70]] },
  { c: "#ff3b5c", w: 11, p: [[-10, 128], [-46, 118], [-82, 130], [-104, 150], [-94, 164], [-80, 152]] },
  { c: "#ff3b5c", w: 11, p: [[10, 128], [46, 118], [82, 130], [104, 150], [94, 164], [80, 152]] },
  { c: "#ffd740", w: 10, p: [[0, 22], [-18, 4], [-10, -10], [0, 2], [10, -10], [18, 4], [0, 22]] },
];

const svg = (markup) => {
  const s = document.createElement("span");
  s.className = "d-ico";
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = markup;
  return s;
};

const ICON_BACK = '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_CLOSE = '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>';
const ICON_UNDO = '<svg viewBox="0 0 24 24"><path d="M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_CAM = '<svg viewBox="0 0 24 24"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h2l1.4-2h4.2l1.4 2h2A2.5 2.5 0 0 1 20 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5z" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.4" fill="none" stroke="currentColor" stroke-width="2.3"/></svg>';
export const ICON_MARKER = '<svg viewBox="0 0 24 24"><path d="M15.5 4.5l4 4L9 19l-5 1 1-5L15.5 4.5z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M13 7l4 4" stroke="currentColor" stroke-width="2.4"/></svg>';

const drawEraser = (g, x, y, s) => {
  put(g, x, y, s, () => {
    B(g, -13, -16, 26, 32, "#ff9fb8", 2.8, 6);
    S(g, "M-13,2 H13 V10 Q13,16 7,16 H-7 Q-13,16 -13,10 Z", "#68a8ff", 2.8);
    path(g, "M-7,-10 V-2", null, 2.4, "rgba(255,255,255,0.75)");
  }, -0.15);
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

function drawMarker(g, x, y, s, col, ang = -0.45) {
  put(g, x, y, s, () => {
    S(g, "M-7,-12 L0,-28 L7,-12 Z", col, 3.2);
    B(g, -11, -13, 22, 42, "#ffffff", 3.2, 5);
    B(g, -8.5, -3, 17, 22, col, 0, 2);
    path(g, "M-7,-8 H7", null, 2.4, INK);
  }, ang);
}

/** Компактний рядок для Firestore (лише hex-кольори та цілі координати — безпечно для правил бази). */
export function encodeDoodle(strokes) {
  if (!Array.isArray(strokes) || !strokes.length) return "";
  const out = [];
  let len = 0;
  for (const s of strokes.slice(-40)) {
    if (!s?.p?.length || !/^#[0-9a-f]{6}$/i.test(String(s.c))) continue;
    const pts = s.p.slice(0, 120).map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join(";");
    const chunk = `${s.c.toLowerCase()}:${pts}`;
    if (len + chunk.length + 1 > 11500) break;
    out.push(chunk);
    len += chunk.length + 1;
  }
  return out.join("|");
}

/** Розпаковує компактний рядок із Firestore назад у штрихи для drawDoodle. */
export function decodeDoodle(raw) {
  if (typeof raw !== "string" || !raw) return [];
  const res = [];
  for (const part of raw.split("|")) {
    const [col, pts] = part.split(":");
    if (!/^#[0-9a-f]{6}$/.test(col) || !pts) continue;
    const p = [];
    for (const pair of pts.split(";")) {
      const [xs, ys] = pair.split(",");
      const x = Number(xs), y = Number(ys);
      if (Number.isFinite(x) && Number.isFinite(y)) p.push([x, y]);
    }
    if (p.length) res.push({ c: col, w: 10, p });
  }
  return res;
}

/** Малює штрихи фломастера на обличчі кота (у локальних координатах кота). */
export function drawDoodle(g, strokes, alpha = 1) {
  if (!strokes?.length || alpha <= 0.01) return;
  g.save();
  g.globalAlpha = Math.max(0, Math.min(1, alpha));
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const s of strokes) {
    if (!s?.p?.length) continue;
    g.strokeStyle = s.c;
    g.lineWidth = s.w || 10;
    g.beginPath();
    g.moveTo(s.p[0][0], s.p[0][1]);
    if (s.p.length === 1) {
      g.lineTo(s.p[0][0] + 0.1, s.p[0][1] + 0.1);
    } else {
      for (let i = 1; i < s.p.length; i++) g.lineTo(s.p[i][0], s.p[i][1]);
    }
    g.stroke();
  }
  g.restore();
}

/** Малює живий кадр сплячого розмальованого котика (у віртуальних координатах 820×720 — і для видошукача, і для полароїда). */
function drawSleepShotFrame(g, x, y, w, h, cat, strokes, sec, calm) {
  const kind = sleepKind(cat.id);
  const phase = (hash(String(cat.id)) % 100) * 0.0628;
  const breathe = calm ? 0 : Math.sin(sec * 2.1 + phase) * 5;
  g.save();
  g.translate(x, y);
  g.scale(w / 820, h / 720);
  g.fillStyle = "#7a5cff";
  g.fillRect(0, 0, 820, 720);
  // Зірочки на фоні
  for (const [sx, sy, sr] of [[110, 110, 14], [710, 130, 16], [170, 290, 10], [670, 310, 11]]) {
    S(g, `M${sx},${sy - sr} l${sr * 0.3},${sr * 0.7} l${sr * 0.7},${sr * 0.3} l${-sr * 0.7},${sr * 0.3} l${-sr * 0.3},${sr * 0.7} l${-sr * 0.3},${-sr * 0.7} l${-sr * 0.7},${-sr * 0.3} l${sr * 0.7},${-sr * 0.3}Z`, "#fff6b8");
  }
  const half = Math.max(150, catSide(cat.look.size, 180), catSide(cat.look.size, 280), catSide(cat.look.size, 360));
  const sc = Math.min(2.05, 360 / (half + 14));
  on(g, 29, () => {
    g.save();
    g.translate(410, (cat.look.hat ? 250 : 210) + breathe);
    g.scale(sc, sc);
    drawCat(cat.look);
    drawFace(cat.look, { blink: true, look: [0, 0] });
    drawSleepFace(g, kind, sec, phase, calm, 1);
    drawDoodle(g, strokes, 1);
    g.restore();
  });
  // Хмарка з рибкою або Zzz — у масштабі 2.1, щоб відповідали пропорціям столу
  g.save();
  g.scale(2.1, 2.1);
  drawSleepAbove(g, kind, 252, 112 + breathe * 0.48, 0.38, sec, phase, calm, 1);
  g.restore();
  g.restore();
}

/** Генерує фото-листівку 1080×1350 із зафіксованим моментом сну котика й написом «А я все-таки художник :)» (без імен друзів). */
function renderArtPhoto(cat, strokes, snapSec = 1.2, calm = false) {
  const W = 1080, H = 1350;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");

  // Яскравий фірмовий фон
  g.fillStyle = "#2fcf9a";
  g.fillRect(0, 0, W, H);

  // Гірлянда вгорі
  S(g, "M0,56 Q270,136 540,74 Q810,136 1080,56", null, 8, INK);
  const gcols = ["#ff6b57", "#ffc93c", "#7fe0d4", "#ff9fd0", "#7a5cff"];
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9, gx = u * W, gy = 70 + Math.sin(u * Math.PI * 2) * 32 + 24;
    O(g, gx, gy + 18, 22, 26, gcols[i % gcols.length], 6, INK);
  }

  // Біла полароїдна картка по центру
  const px = 86, py = 160, pw = W - 172, ph = 1020;
  B(g, px + 14, py + 18, pw, ph, "rgba(15,14,15,0.22)", 0, 44);
  B(g, px, py, pw, ph, "#ffffff", 10, 44, INK);

  // Внутрішнє вікно фото — точний момент, який гравець зняв у видошукачі
  const ix = px + 44, iy = py + 44, iw = pw - 88, ih = 720;
  B(g, ix, iy, iw, ih, "#7a5cff", 8, 28, INK);
  const rx = ix + 4, ry = iy + 4, rw = iw - 8, rh = ih - 8, rr = 24;
  clip(g, () => {
    g.beginPath();
    g.moveTo(rx + rr, ry);
    g.arcTo(rx + rw, ry, rx + rw, ry + rh, rr);
    g.arcTo(rx + rw, ry + rh, rx, ry + rh, rr);
    g.arcTo(rx, ry + rh, rx, ry, rr);
    g.arcTo(rx, ry, rx + rw, ry, rr);
    g.closePath();
  }, () => {
    drawSleepShotFrame(g, ix, iy, iw, ih, cat, strokes, snapSec, calm);
  });

  // Підпис на полароїді
  g.fillStyle = INK; g.font = "900 58px Rubik,Arial"; g.textAlign = "center";
  g.fillText("А я все-таки художник :)", W / 2, py + 876);
  g.fillStyle = "#5c5c5c"; g.font = "700 34px Rubik,Arial";
  g.fillText("kotoshapka.ua", W / 2, py + 946);

  // Декоративний підпис знизу
  g.fillStyle = INK; g.font = "700 32px Rubik,Arial";
  g.fillText("Котошапка · Новий рік 2027", W / 2, H - 72);
  return c;
}

/** Створює повноекранні вікна «Розмалювати сплячого», «Фото-листівка» та «Дзеркало» у фірмовому стилі Котошапки. */
export function createDoodle(h, { onSave, onWash, toast = () => {} }) {
  const root = h("div", { className: "doodle-layer", hidden: true });
  document.body.appendChild(root);
  let raf = 0, snapTimer = 0;
  const ensureMounted = () => { if (!root.isConnected) document.body.appendChild(root); };
  const close = () => { cancelAnimationFrame(raf); raf = 0; clearTimeout(snapTimer); snapTimer = 0; root.hidden = true; root.replaceChildren(); };
  const onKey = (e) => { if (e.key === "Escape" && !root.hidden) { e.stopImmediatePropagation(); close(); } };
  addEventListener("keydown", onKey, true);

  function openPaint(cat, existing = []) {
    close();
    ensureMounted();
    let strokes = Array.isArray(existing) ? existing.filter((s) => s && Array.isArray(s.p) && s.p.length).map((s) => ({ c: s.c, w: s.w || 10, p: s.p.map(([x, y]) => [x, y]) })) : [];
    let chosen = MID_PEN, scroll = MID_PEN, erasing = false, cur = null, pick = null;

    const canvas = h("canvas", { className: "doodle-canvas-full" });
    const CW = 390, CH = 530;
    // Котик рівно посередині, масштаб автоматично під усі 12 фігур (зокрема пухких і кульок)
    const half = Math.max(150, catSide(cat.look.size, 180), catSide(cat.look.size, 280), catSide(cat.look.size, 360));
    const SC = Math.min(0.86, 170 / (half + 14));
    const CX = CW / 2, CY = cat.look.hat ? 136 : 114;
    const WHEEL_Y = CH - 52, STEP = 74;
    const ER_X = CW - 40, ER_Y = WHEEL_Y - 82, ER_R = 27; // завжди над правим краєм барабана, без накладання на будь-якому екрані
    canvas.width = CW * 2; canvas.height = CH * 2;
    const g = canvas.getContext("2d");

    const choose = (i) => {
      chosen = clamp(Math.round(i), 0, PENS.length - 1);
      erasing = false;
      syncTools();
    };

    const toScene = (e) => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * CW, ((e.clientY - r.top) / r.height) * CH];
    };
    const toCat = ([sx, sy]) => [Math.round((sx - CX) / SC), Math.round((sy - CY) / SC)];

    const eraseAt = (pt) => {
      const before = strokes.length;
      strokes = strokes.filter((s) => !s.p.some(([x, y]) => Math.hypot(x - pt[0], y - pt[1]) < 26));
      if (strokes.length !== before) syncTools();
    };

    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      canvas.setPointerCapture?.(e.pointerId);
      const sp = toScene(e);
      // Кругла кнопка стирачки в правому нижньому куті над барабаном
      if (Math.hypot(sp[0] - ER_X, sp[1] - ER_Y) <= ER_R + 8) {
        erasing = !erasing;
        syncTools();
        return;
      }
      // Нижня зона: горизонтальне прокручування барабана фломастерів (як у шахедах!)
      if (sp[1] > CH - 102) {
        pick = { id: e.pointerId, x0: sp[0], from: scroll, moved: 0 };
        return;
      }
      const pt = toCat(sp);
      if (erasing) { cur = "erase"; eraseAt(pt); return; }
      cur = { c: PENS[chosen].col, w: 10, p: [pt] };
      strokes.push(cur);
      syncTools();
    });

    canvas.addEventListener("pointermove", (e) => {
      const sp = toScene(e);
      if (pick?.id === e.pointerId) {
        e.preventDefault();
        const d = sp[0] - pick.x0;
        pick.moved = Math.max(pick.moved, Math.abs(d));
        if (pick.moved > 6) {
          scroll = clamp(pick.from - d / STEP, -0.35, PENS.length - 0.65);
          erasing = false;
          syncTools();
        }
        return;
      }
      if (!cur) return;
      e.preventDefault();
      const pt = toCat(sp);
      if (cur === "erase") return eraseAt(pt);
      const last = cur.p[cur.p.length - 1];
      if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) >= 4 && cur.p.length < 180) cur.p.push(pt);
    });

    const endPtr = (e) => {
      if (pick?.id === e.pointerId) {
        const sp = toScene(e);
        const i = pick.moved > 6 ? Math.round(scroll) : Math.round(chosen + (sp[0] - CW / 2) / STEP);
        pick = null;
        choose(i);
        return;
      }
      cur = null;
    };
    canvas.addEventListener("pointerup", endPtr);
    canvas.addEventListener("pointercancel", endPtr);
    canvas.addEventListener("wheel", (e) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(d) > 3) choose(chosen + Math.sign(d));
    }, { passive: true });

    const undoBtn = h("button", {
      type: "button",
      className: "d-undo",
      ariaLabel: "Крок назад",
      onclick: () => { strokes.pop(); syncTools(); }
    }, svg(ICON_UNDO), h("span", { textContent: "Крок" }));

    const doneBtn = h("button", {
      type: "button",
      className: "main",
      textContent: "Готово",
      onclick: (e) => { e?.stopPropagation?.(); onSave(cat.id, strokes); close(); }
    });

    const back = h("button", { type: "button", className: "d-circle d-left", ariaLabel: "Назад", onclick: (e) => { e?.stopPropagation?.(); close(); } }, svg(ICON_BACK));
    const camBtn = h("button", {
      type: "button",
      className: "d-cam-btn",
      ariaLabel: "Сфотографувати",
      onclick: (e) => { e?.stopPropagation?.(); openCamera(cat, strokes); }
    }, svg(ICON_CAM));

    const syncTools = () => {
      undoBtn.disabled = !strokes.length;
    };

    const drawFrame = () => {
      if (!pick) scroll += (chosen - scroll) * 0.22;
      g.setTransform(2, 0, 0, 2, 0, 0);
      g.clearRect(0, 0, CW, CH);
      on(g, 29, () => {
        g.save();
        g.translate(CX, CY);
        g.scale(SC, SC);
        drawCat(cat.look);
        drawFace(cat.look, { blink: true, look: [0, 0] });
        drawDoodle(g, strokes, 1);
        g.restore();
      });

      // Кругла стирачка в правому куті гарантовано вище барабана фломастерів
      O(g, ER_X, ER_Y + 3, ER_R, ER_R, "rgba(15,14,15,0.18)");
      O(g, ER_X, ER_Y, ER_R, ER_R, erasing ? "#ffc93c" : "#ffffff", erasing ? 5 : 3.5, INK);
      drawEraser(g, ER_X, ER_Y, erasing ? 0.92 : 0.84);

      // Горизонтальний барабан фломастерів знизу (без текстових підписів кольорів)
      const dimWheel = erasing ? 0.45 : 1;
      const items = PENS.map((p, i) => ({ p, i, d: i - scroll })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
      for (const { p, d } of items) {
        const f = Math.abs(d), main = clamp(1 - f);
        const alpha = (f <= 1 ? 1 : f < 2 ? 1 - (f - 1) * 0.42 : clamp(0.58 - (f - 2) * 0.55)) * dimWheel;
        if (alpha < 0.04) continue;
        const r = main > 0.5 ? 38 : f <= 1.2 ? 28 : 21;
        const x = CW / 2 + Math.sign(d) * (f <= 1 ? f * STEP : STEP + (f - 1) * 58);
        const y = WHEEL_Y;
        g.save();
        g.globalAlpha = alpha;
        const active = main > 0.5 && !erasing;
        O(g, x, y, r, r, active ? "#ffc93c" : "rgba(255,255,255,0.92)", active ? 5.5 : 0, INK);
        drawMarker(g, x, y, r / 33, p.col, -0.35);
        g.restore();
      }
      raf = requestAnimationFrame(drawFrame);
    };

    root.className = "doodle-layer doodle-paint";
    root.replaceChildren(
      h("div", { className: "d-top" },
        back,
        h("div", { className: "d-head" },
          h("h2", { textContent: `${cat.name} спить` }),
          h("p", { textContent: "Малюй пальцем · гортай кольори знизу" })
        )
      ),
      h("div", { className: "d-stage" }, canvas),
      h("div", { className: "d-card d-paint-bar" },
        h("div", { className: "d-trio" }, undoBtn, doneBtn, camBtn)
      )
    );
    root.hidden = false;
    syncTools();
    raf = requestAnimationFrame(drawFrame);
  }

  /** Живий видошукач (як у спільному фото): котик продовжує спати, гравець сам ловить момент і тисне затвор. */
  function openCamera(cat, strokes) {
    cancelAnimationFrame(raf); raf = 0; clearTimeout(snapTimer); snapTimer = 0;
    ensureMounted();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const VW = 410, VH = 360;
    const canvas = h("canvas", { className: "d-cam-canvas" });
    canvas.width = VW * 2; canvas.height = VH * 2;
    const g = canvas.getContext("2d");
    const flash = h("i", { className: "flash" });
    const finder = h("div", { className: "finder" }, h("i"), h("i"), h("i"), h("i"));
    const frame = h("div", { className: "d-cam-frame" }, canvas, finder, flash);

    let frozen = null;
    const backToPaint = (e) => { e?.stopPropagation?.(); clearTimeout(snapTimer); snapTimer = 0; openPaint(cat, strokes); };
    const back = h("button", { type: "button", className: "d-circle d-left", ariaLabel: "Назад до малювання", onclick: backToPaint }, svg(ICON_BACK));

    const shutter = h("button", {
      type: "button",
      className: "shutter",
      ariaLabel: "Зробити фото",
      onclick: () => {
        if (frozen !== null) return;
        frozen = performance.now() / 1000;
        shutter.disabled = true;
        flash.classList.remove("on");
        void flash.offsetWidth;
        flash.classList.add("on");
        meow(cat.look.voice);
        snapTimer = setTimeout(() => openShot(cat, strokes, frozen), 460);
      }
    });

    const loop = (now) => {
      const sec = frozen ?? now / 1000;
      g.setTransform(2, 0, 0, 2, 0, 0);
      drawSleepShotFrame(g, 0, 0, VW, VH, cat, strokes, sec, calm);
      if (frozen === null && !calm) raf = requestAnimationFrame(loop);
    };

    root.className = "doodle-layer doodle-cam";
    root.replaceChildren(
      h("div", { className: "d-top" },
        back,
        h("div", { className: "d-head" },
          h("h2", { textContent: "Зроби фото!" }),
          h("p", { textContent: "Тисни, поки котик спить" })
        )
      ),
      h("div", { className: "d-stage" }, frame),
      h("div", { className: "d-cam-bar" },
        shutter,
        h("p", { className: "d-cam-hint", textContent: "Злови кумедний момент" })
      )
    );
    root.hidden = false;
    raf = requestAnimationFrame(loop);
  }

  /** Прев'ю фото розмальованого котика з кнопкою «Надіслати» й текстом «А я все-таки художник :)». */
  function openShot(cat, strokes, snapSec = 1.2) {
    cancelAnimationFrame(raf); raf = 0; clearTimeout(snapTimer); snapTimer = 0;
    ensureMounted();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const photoCanvas = renderArtPhoto(cat, strokes, snapSec, calm);
    const img = h("img", { className: "d-shot-img", alt: "А я все-таки художник :)", src: photoCanvas.toDataURL("image/jpeg", 0.92) });
    let blob = null;
    photoCanvas.toBlob((b) => { blob = b; }, "image/png");

    const send = async () => {
      if (!blob) return;
      const file = new File([blob], "kotoshapka-hudozhnyk.png", { type: "image/png" });
      const data = { files: [file], text: "А я все-таки художник :) https://www.instagram.com/kotoshapka.ua/" };
      try { if (navigator.canShare?.(data)) return await navigator.share(data); } catch (e) { if (e?.name === "AbortError") return; }
      const url = URL.createObjectURL(file);
      h("a", { href: url, download: file.name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      toast("Фото збережено! Можна надіслати друзям.");
    };

    const backToPaint = () => openPaint(cat, strokes);
    const back = h("button", { type: "button", className: "d-circle d-left", ariaLabel: "Назад до малювання", onclick: backToPaint }, svg(ICON_BACK));
    const sendBtn = h("button", { type: "button", className: "main", textContent: "Надіслати", onclick: send });
    const retBtn = h("button", { type: "button", className: "link", textContent: "Перезняти", onclick: () => openCamera(cat, strokes) });

    root.className = "doodle-layer doodle-shot";
    root.replaceChildren(
      h("div", { className: "d-top" },
        back,
        h("div", { className: "d-head" }, h("h2", { textContent: "Фото готове!" }))
      ),
      h("div", { className: "d-stage" }, img),
      h("div", { className: "d-card d-mirror-card" },
        h("p", { className: "hint", textContent: "Надішлеться з текстом «А я все-таки художник :)»" }),
        sendBtn,
        retBtn
      )
    );
    root.hidden = false;
  }

  function openMirror(cat, strokes) {
    close();
    ensureMounted();
    const canvas = h("canvas", { className: "doodle-mirror-canvas" });
    const CW = 300, CH = 344, MX = CW / 2, MY = CH / 2, RX = 114, RY = 146;
    canvas.width = CW * 2; canvas.height = CH * 2;
    const g = canvas.getContext("2d");
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderMirror = (now) => {
      const t = now / 1000;
      const blink = !calm && Math.sin(t * 1.1) > 0.96;
      const glance = calm ? 0 : Math.sin(t * 1.4) * 0.35;
      g.setTransform(2, 0, 0, 2, 0, 0);
      g.clearRect(0, 0, CW, CH);
      O(g, MX, MY + 8, RX + 16, RY + 16, "rgba(15,14,15,0.18)");
      O(g, MX, MY, RX + 14, RY + 14, "#ffc93c", 6, INK);
      O(g, MX, MY, RX, RY, "#d9f2ff", 4, INK);
      clip(g, () => { g.beginPath(); g.ellipse(MX, MY, RX - 2, RY - 2, 0, 0, Math.PI * 2); }, () => {
        on(g, 29, () => {
          g.save();
          g.translate(MX, MY - 46 + (calm ? 0 : Math.sin(t * 2.2) * 2));
          g.scale(0.8, 0.8);
          drawCat(cat.look);
          drawFace(cat.look, { mood: "wide", blink, look: [glance, 0] });
          drawDoodle(g, strokes, 1);
          g.restore();
        });
        S(g, `M${MX - 85},${MY - 100} L${MX - 38},${MY - 140} L${MX - 10},${MY - 140} L${MX - 85},${MY - 68}Z`, "rgba(255,255,255,0.34)");
        S(g, `M${MX + 30},${MY + 120} L${MX + 92},${MY + 50} L${MX + 106},${MY + 68} L${MX + 48},${MY + 132}Z`, "rgba(255,255,255,0.26)");
      });
      const sp = calm ? 1 : 0.65 + 0.35 * Math.sin(t * 3.5);
      g.save(); g.globalAlpha = sp;
      S(g, "M42,88 l4,-10 l4,10 l10,4 l-10,4 l-4,10 l-4,-10 l-10,-4Z", "#fff");
      S(g, "M256,258 l3.5,-8 l3.5,8 l8,3.5 l-8,3.5 l-3.5,8 l-3.5,-8 l-8,-3.5Z", "#fff");
      g.restore();
      if (!calm) raf = requestAnimationFrame(renderMirror);
    };

    const xBtn = h("button", { type: "button", className: "d-circle d-right", ariaLabel: "Закрити", onclick: close }, svg(ICON_CLOSE));
    const wash = h("button", { type: "button", className: "main", textContent: "Вмитися", onclick: () => { close(); onWash(); } });
    const keep = h("button", { type: "button", className: "link", textContent: "Залишити на пам'ять", onclick: close });

    root.className = "doodle-layer doodle-mirror";
    root.replaceChildren(
      h("div", { className: "d-top" },
        h("div", { className: "d-head" }, h("h2", { textContent: "Поки ти спав…" })),
        xBtn
      ),
      h("div", { className: "d-stage" }, canvas),
      h("div", { className: "d-card d-mirror-card" },
        h("h3", { textContent: "Друзі тебе розмалювали!" }),
        h("p", { className: "hint", textContent: "Дочекайся, поки хтось засне, і розмалюй його у відповідь." }),
        wash,
        keep
      )
    );
    root.hidden = false;
    raf = requestAnimationFrame(renderMirror);
  }

  return { openPaint, openMirror, close, destroy() { close(); removeEventListener("keydown", onKey, true); root.remove(); } };
}
