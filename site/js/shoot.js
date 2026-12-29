// Зйомка спільного фото: котики збігаються, «3, 2, 1», і три знімки поспіль. Далі альбом: які фото взяти, з іменами чи без, надіслати. Бази не торкається.
import { H, LOOKS, SIZES, W, album, drawBooth, drawPhoto, photo } from "./photo.js";
import { INSTA } from "./postcard.js";
import { applause, meow } from "./sound.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms)), ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/** h, button, toast: помічники з app.js. pick: { get, set } які фото взяти, список номерів; names: { get, set } чи показувати імена. */
export function createShoot(box, { h, button, toast, pick, names, onSend = () => {} }) {
  let turn = 0, done = () => {}, back = null;
  const close = () => { turn++; box.hidden = true; box.replaceChildren(); back?.focus?.({ preventScroll: true }); back = null; done(); };
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) { e.stopImmediatePropagation(); close(); } }, true);

  /** people: [{ id, name, look, me }]. live: показати зйомку, інакше одразу альбом. Закінчується, коли вікно закрили. */
  async function open(room, live = true) {
    const mine = ++turn, alive = () => mine === turn, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let list = pick.get(), blob = null, shots = [], job = 0;
    const d = { ...room, names: names.get(), take: 0 };
    const canvas = h("canvas", {}), g = canvas.getContext("2d"), count = h("b", { className: "count", ariaHidden: "true" }), flash = h("i", { className: "flash" });
    canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", `Спільне фото: ${d.people.map((p) => p.name).join(", ")}`);
    const size = (w, high) => { if (canvas.width !== w || canvas.height !== high) { canvas.width = w; canvas.height = high; } };
    const card = h("div", { className: "snap" }, canvas, flash, count), title = h("h2", { textContent: "Спільне фото" });
    // Дотик додає фото до картинки або прибирає; одне завжди лишається
    const small = LOOKS.map((name, i) => h("button", { type: "button", ariaLabel: name, onclick: () => { const next = list.includes(i) ? list.filter((n) => n !== i) : [...list, i].sort(); if (!next.length) return toast("Хоч одне фото має лишитися"); list = next; pick.set(list); show(); } }, h("img", { alt: "" }), h("i", { className: "tick" })));
    const check = h("input", { type: "checkbox", checked: d.names, onchange: () => { d.names = check.checked; names.set(d.names); develop(); } });
    const tools = h("div", { className: "tools" }, h("p", { textContent: "Торкніться фото, щоб додати чи прибрати" }), h("div", { className: "looks" }, ...small), h("label", { className: "who-in" }, check, "Імена над котиками"),
      h("div", { className: "duo" }, button("Ще дубль", () => { d.take++; shoot(); }), button("Надіслати", () => share(), "main")));
    const shut = document.getElementById("pclose").cloneNode(true); shut.id = ""; shut.classList.add("shut"); shut.onclick = close;
    box.replaceChildren(shut, h("div", { className: "sheet shoot" }, title, card, tools));
    back = document.activeElement; box.hidden = false; shut.focus({ preventScroll: true });

    /** Картинка з обраних фото. */
    function show() {
      small.forEach((b, i) => b.setAttribute("aria-pressed", String(list.includes(i))));
      const c = album(list, shots), now = ++job; size(c.width, c.height); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(c, 0, 0);
      title.textContent = list.length === 1 ? LOOKS[list[0]] : "Спільне фото";
      blob = null; c.toBlob((b) => { if (now === job) blob = b; }, "image/png");
    }
    /** Проявити всі три фото. */
    async function develop() {
      const names = d.names, take = d.take, next = [];
      for (const i of LOOKS.keys()) { next.push(await photo(i, d)); await wait(0); if (!alive() || names !== d.names || take !== d.take) return; }
      shots = next; show();
      small.forEach((b, i) => { const c = document.createElement("canvas"), k = 200 / SIZES[i][1]; c.width = SIZES[i][0] * k; c.height = 200; c.getContext("2d").drawImage(shots[i], 0, 0, c.width, 200); b.firstChild.src = c.toDataURL("image/jpeg", 0.8); });
    }
    async function shoot() {
      if (calm) { box.dataset.step = "done"; return develop(); }
      box.dataset.step = "live"; card.classList.remove("ready"); size(W * 0.75, H * 0.75);
      const each = Math.min(130, 1500 / d.people.length);
      let kind = 0, born = performance.now(), run = !d.take, state = { shot: 0 }, id;
      const loop = (now) => {
        if (!alive()) return; id = requestAnimationFrame(loop);
        if (now - (loop.was ?? 0) < 30) return; loop.was = now; g.setTransform(0.75, 0, 0, 0.75, 0, 0);
        const t = { sec: now / 1000, ready: state.pose, rise: (i) => (run ? ease((now - born - i * each) / 600) : 1) };
        if (kind === 1) drawBooth(g, d, t, state.shot); else drawPhoto(g, kind, d, t);
      };
      id = requestAnimationFrame(loop);
      const say = async (word, ms) => { count.textContent = word; count.style.animationDuration = `${ms}ms`; count.classList.remove("pop"); void count.offsetWidth; count.classList.add("pop"); await wait(ms); count.textContent = ""; };
      const snap = async (voice) => { state = { ...state, pose: true }; await wait(240); if (!alive()) return; flash.classList.remove("on"); void flash.offsetWidth; flash.classList.add("on"); meow(d.people[(voice + d.take) % d.people.length].look.voice); };
      const count3 = async (ms) => { for (const n of ["3", "2", "1"]) if (alive()) await say(n, ms); };
      // 1. Кімната
      title.textContent = "Усі до купи!"; await wait(run ? each * (d.people.length - 1) + 1000 : 300); title.textContent = "Усміхаємось"; await count3(750); if (!alive()) return;
      await snap(0); await wait(900); if (!alive()) return;
      // 2. Фотобудка: чотири кадри швидко
      run = false; kind = 1; state = { shot: 0 }; title.textContent = "Кривляємось!"; await wait(800);
      for (let i = 0; i < 4; i++) { if (!alive()) return; await snap(i + 1); await wait(330); state = { shot: i + 1 }; if (i < 3) await wait(420); }
      await wait(500); if (!alive()) return;
      // 3. Селфі
      kind = 2; run = true; born = performance.now(); state = { shot: 0 }; title.textContent = "І селфі!"; await wait(each * (d.people.length - 1) + 700); await count3(550); if (!alive()) return;
      await snap(2); const ready = develop(); await wait(800);
      await ready; cancelAnimationFrame(id); if (!alive()) return;
      show(); card.classList.add("ready"); box.dataset.step = "done"; applause();
    }
    async function share() {
      if (!blob) return; onSend();
      const file = new File([blob], "kotoshapka-foto.png", { type: "image/png" }), data = { files: [file], text: `Наша котошапка! Зберіть свою: https://www.instagram.com/${INSTA}/` };
      try { if (navigator.canShare?.(data)) return await navigator.share(data); } catch (e) { if (e?.name === "AbortError") return; }
      const url = URL.createObjectURL(file); h("a", { href: url, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
      toast("Фото збережено.");
    }
    small.forEach((b, i) => b.setAttribute("aria-pressed", String(list.includes(i))));
    if (live) shoot(); else { box.dataset.step = "done"; develop(); }
    return new Promise((r) => (done = r));
  }
  return { open, close };
}
