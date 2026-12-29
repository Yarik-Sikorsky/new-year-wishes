// Зйомка спільного фото: селфі робить котик гравця, потім він іде до гурту, і всі кривляються на три кадри. Далі вибір: селфі чи фотосет. Бази не торкається.
import { H, LOOKS, W, drawScene, drawSlots, frameOf, photo, wallColor } from "./photo.js";
import { INSTA, brand } from "./postcard.js";
import { INK, on } from "./paint.js";
import { applause, meow } from "./sound.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms)), ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

const TONES = [["#7a5cff", "#fff"], ["#ff6b57", "#fff"], ["#12b5a0", "#fff"]]; // тло екрана: беремо те, що найменше схоже на стіни кімнати
const far = (hex, [r, g, b]) => Math.hypot(parseInt(hex.slice(1, 3), 16) - r, parseInt(hex.slice(3, 5), 16) - g, parseInt(hex.slice(5), 16) - b);
/** h, button, toast: помічники з app.js. pick: { get, set } що надсилати, 0 селфі або 1 фотосет; names: { get, set } чи показувати імена. */
export function createShoot(box, { h, button, toast, pick, names, onSend = () => {} }) {
  let turn = 0, done = () => {}, back = null;
  const close = () => { turn++; box.hidden = true; box.replaceChildren(); back?.focus?.({ preventScroll: true }); back = null; done(); };
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) { e.stopImmediatePropagation(); close(); } }, true);

  /** people: [{ id, name, look, me }]. live: показати зйомку, інакше одразу альбом. Закінчується, коли вікно закрили. */
  async function open(room, live = true) {
    const mine = ++turn, alive = () => mine === turn, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let kind = pick.get(), blob = null, shots = [], job = 0;
    const d = { ...room, names: names.get(), take: 0 }, mode = room.mode ?? "mine", full = mode === "full"; // old: знімає сама гра; mine: три кадри знімає гравець; full: те саме на весь екран
    d.tall = full; const wall = wallColor(d); box.style.background = d.place === "room" ? [...TONES].sort((a, b) => far(b[0], wall) - far(a[0], wall))[0][0] : TONES[0][0];
    const canvas = h("canvas", {}), g = canvas.getContext("2d"), count = h("b", { className: "count", ariaHidden: "true" }), flash = h("i", { className: "flash" });
    canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", `Спільне фото: ${d.people.map((p) => p.name).join(", ")}`);
    const size = (w, high) => { if (canvas.width !== w || canvas.height !== high) { canvas.width = w; canvas.height = high; } };
    const card = h("div", { className: "snap" }, canvas, flash, count), title = h("h2", { textContent: "Спільне фото" });
    const small = LOOKS.map((name, i) => h("button", { type: "button", onclick: () => { kind = i; pick.set(i); show(); } }, h("img", { alt: "" }), name));
    const check = h("input", { type: "checkbox", checked: d.names, onchange: () => { d.names = check.checked; names.set(d.names); develop(); } });
    const tools = h("div", { className: "tools" }, h("div", { className: "looks" }, ...small), h("label", { className: "who-in" }, check, "Імена над котиками"),
      h("div", { className: "duo" }, button("Ще дубль", () => { d.take++; shoot(); }), button("Надіслати", () => share(), "main")));
    const shut = document.getElementById("pclose").cloneNode(true); shut.id = ""; shut.classList.add("shut"); shut.onclick = close;
    const thumbs = [0, 1, 2].map(() => h("i")), button2 = h("button", { type: "button", className: "shutter", ariaLabel: "Сфотографувати" }), hint = h("p", { className: "hint", textContent: "Тисни, коли смішно!" });
    const camera = h("div", { className: "camera", hidden: true }, h("div", { className: "roll" }, ...thumbs), button2, hint), phone = h("div", { className: "phone", hidden: true }, h("span", { textContent: "Тримай телефон!" }), h("b", { textContent: "Тепер фоткаєш ти" }));
    card.append(h("div", { className: "finder" }, h("i"), h("i"), h("i"), h("i")), phone);
    box.classList.toggle("full", full); box.classList.toggle("mine", mode !== "old");
    box.replaceChildren(shut, h("div", { className: "sheet shoot" }, title, card, h("div", { className: "under" }, tools, camera)));
    back = document.activeElement; box.hidden = false; shut.focus({ preventScroll: true });

    function show() {
      small.forEach((b, i) => b.setAttribute("aria-pressed", String(i === kind)));
      const c = shots[kind], now = ++job; size(c.width, c.height); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0);
      title.textContent = LOOKS[kind]; blob = null; c.toBlob((b) => { if (now === job) blob = b; }, "image/png");
    }
    /** Проявити обидва фото. */
    async function develop() {
      const names = d.names, take = d.take, next = [];
      for (const i of LOOKS.keys()) { next.push(await photo(i, d)); await wait(0); if (!alive() || names !== d.names || take !== d.take) return; }
      shots = next; if (box.dataset.step === "done") show();
      small.forEach((b, i) => { const c = document.createElement("canvas"), k = 200 / shots[i].height; c.width = shots[i].width * k; c.height = 200; c.getContext("2d").drawImage(shots[i], 0, 0, c.width, 200); b.firstChild.src = c.toDataURL("image/jpeg", 0.8); });
    }
    async function shoot() {
      if (calm) { box.dataset.step = "done"; return develop(); }
      box.dataset.step = "live"; card.classList.remove("ready"); camera.hidden = true; thumbs.forEach((x) => (x.style.backgroundImage = "")); d.poses = [1, 2, 3];
      let view = [W, 1190], k0 = 0.75, room4 = {};
      const fit = () => { // на весь екран: сцена такої самої форми, як екран
        if (!full) return size(W * 0.75, H * 0.75);
        const r = card.getBoundingClientRect(), ar = r.height / r.width; view = ar > 1.1 ? [W, Math.round(W * ar)] : [Math.round(1190 / ar), 1190]; const dense = Math.min(1080, r.width * Math.min(2, devicePixelRatio || 1)); k0 = dense / view[0]; size(Math.round(view[0] * k0), Math.round(view[1] * k0));
        room4 = { low: (205 * view[1]) / r.height, high: ar > 1.1 ? (66 * view[1]) / r.height : 40 };
      };
      fit();
      const each = Math.min(120, 1400 / d.people.length), born = performance.now(), frames = [];
      let run = !d.take, set = null, gone = 0, id;
      const loop = (now) => {
        if (!alive()) return; id = requestAnimationFrame(loop);
        if (now - (loop.was ?? 0) < 30) return; loop.was = now; g.setTransform(k0, 0, 0, k0, 0, 0);
        const k = gone ? Math.min(1, (now - gone) / 1900) : 0, walk = k * k * (3 - 2 * k);
        on(g, 7, () => { drawScene(g, d, { sec: now / 1000, set, walk, rise: run ? (i) => ease((now - born - i * each) / 600) : null }, view, room4); if (full) return; if (gone && mode === "old") drawSlots(g, frames); else { g.fillStyle = INK; g.fillRect(0, 1190, W, 160); brand(g, 400, 1272, "#ffc93c", "#ffffff"); } });
      };
      id = requestAnimationFrame(loop);
      const say = async (word, ms) => { count.textContent = word; count.style.animationDuration = `${ms}ms`; count.classList.remove("pop"); void count.offsetWidth; count.classList.add("pop"); await wait(ms); count.textContent = ""; };
      const snap = async (face, voice) => { set = face; await wait(240); if (!alive()) return; flash.classList.remove("on"); void flash.offsetWidth; flash.classList.add("on"); meow(voice); };
      // 1. Селфі
      title.textContent = "Селфі!"; await wait(run ? each * (d.people.length - 1) + 900 : 300); run = false;
      for (const n of ["3", "2", "1"]) if (alive()) await say(n, 700);
      if (!alive()) return; await snap(0, (d.people.find((p) => p.me) ?? d.people[0]).look.voice); await wait(1000); if (!alive()) return;
      if (mode === "old") { // 2. Котик іде до своїх, і гра сама знімає три кадри
        set = null; title.textContent = "А тепер усі разом"; gone = performance.now(); await wait(2150);
        title.textContent = "Кривляємось!";
        for (let i = 0; i < 3; i++) { if (!alive()) return; await say(String(i + 1), 520); if (!alive()) return; await snap(i + 1, d.people[(i * 2 + d.take) % d.people.length].look.voice); await wait(300); frames.push(frameOf({ ...d, names: false }, i)); await wait(620); }
      } else { // 2. Котик віддає телефон гравцеві й іде до своїх; три кадри знімає гравець, коли сам захоче
        set = null; title.textContent = ""; phone.hidden = false; await wait(1500); if (!alive()) return;
        phone.classList.add("gone"); box.dataset.step = "camera"; gone = performance.now(); await wait(2000); if (!alive()) return; phone.hidden = true; phone.classList.remove("gone");
        const used = [], next = (n) => { do n++; while (used.some((u) => (n - u) % 8 === 0 || (n - u) % 5 === 0)); return n; }; // кожен кадр з іншими обличчями й позами
        set = next(d.take * 3); const change = setInterval(() => { if (!alive()) return clearInterval(change); set = next(set); }, 1500);
        title.textContent = "Кривляємось!"; camera.hidden = false; button2.focus({ preventScroll: true });
        await new Promise((ok) => {
          button2.onclick = () => {
            if (used.length >= 3 || !alive()) return;
            const i = used.length; used.push(set); d.poses = [0, 1, 2].map((n) => used[n] ?? used[0] + n);
            flash.classList.remove("on"); void flash.offsetWidth; flash.classList.add("on"); meow(d.people[(i * 2 + d.take) % d.people.length].look.voice);
            const f = frameOf({ ...d, names: false }, i), c = document.createElement("canvas"); c.width = 320; c.height = 160; c.getContext("2d").drawImage(f, 0, 0, 320, 160); thumbs[i].style.backgroundImage = `url(${c.toDataURL("image/jpeg", 0.8)})`;
            hint.textContent = ["", "Ще!", "І останнє!", "Є!"][used.length]; set = next(set); if (used.length === 3) ok();
          };
          addEventListener("hashchange", ok, { once: true });
        });
        clearInterval(change); await wait(900); camera.hidden = true; hint.textContent = "Тисни, коли смішно!";
      }
      await develop(); cancelAnimationFrame(id); if (!alive()) return;
      box.dataset.step = "done"; show(); card.classList.add("ready"); applause();
    }
    async function share() {
      if (!blob) return; onSend();
      const file = new File([blob], "kotoshapka-foto.png", { type: "image/png" }), data = { files: [file], text: `Наша котошапка! Зберіть свою: https://www.instagram.com/${INSTA}/` };
      try { if (navigator.canShare?.(data)) return await navigator.share(data); } catch (e) { if (e?.name === "AbortError") return; }
      const url = URL.createObjectURL(file); h("a", { href: url, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
      toast("Фото збережено.");
    }
    if (live) shoot(); else { box.dataset.step = "done"; develop(); }
    return new Promise((r) => (done = r));
  }
  return { open, close };
}
