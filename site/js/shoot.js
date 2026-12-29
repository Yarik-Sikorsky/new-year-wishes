// Зйомка спільного фото: котики збігаються, «3, 2, 1», знімок. Далі вибір з трьох фото й надсилання. Бази не торкається.
import { H, LOOKS, W, drawPhoto, photo } from "./photo.js";
import { INSTA } from "./postcard.js";
import { applause, meow } from "./sound.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms)), ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/** h, button, toast: помічники з app.js. pick: { get, set } пам'ятає обране фото; names: { get, set } чи показувати імена. */
export function createShoot(box, { h, button, toast, pick, names, onSend = () => {} }) {
  let turn = 0, done = () => {}, back = null;
  const close = () => { turn++; box.hidden = true; box.replaceChildren(); back?.focus?.({ preventScroll: true }); back = null; done(); };
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) { e.stopImmediatePropagation(); close(); } }, true);

  /** people: [{ id, name, look, me }]. live: показати зйомку, інакше одразу готове фото. Закінчується, коли вікно закрили. */
  async function open(room, live = true) {
    const mine = ++turn, alive = () => mine === turn, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let kind = pick.get(), blob = null;
    const d = { ...room, names: names.get(), take: 0 };
    const canvas = h("canvas", { width: W * 0.75, height: H * 0.75 }), g = canvas.getContext("2d"), count = h("b", { className: "count", ariaHidden: "true" }), flash = h("i", { className: "flash" });
    canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", `Спільне фото: ${d.people.map((p) => p.name).join(", ")}`);
    const paint = (t) => { g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); drawPhoto(g, kind, d, t); };
    const card = h("div", { className: "snap" }, canvas, flash, count), title = h("h2", { textContent: "Спільне фото" });
    const small = LOOKS.map((name, i) => h("button", { type: "button", ariaLabel: name, onclick: () => { kind = i; pick.set(i); still(); } }, h("img", { alt: "" })));
    const check = h("input", { type: "checkbox", checked: d.names, onchange: () => { d.names = check.checked; names.set(d.names); still(); minis(); } });
    const again = button("Ще дубль", () => { d.take++; shoot(); });
    const send = button("Надіслати", () => share(), "main");
    const tools = h("div", { className: "tools" }, h("div", { className: "looks" }, ...small), h("label", { className: "who-in" }, check, "Підписати імена"), h("div", { className: "duo" }, again, send));
    const shut = document.getElementById("pclose").cloneNode(true); shut.id = ""; shut.classList.add("shut"); shut.onclick = close;
    box.replaceChildren(shut, h("div", { className: "sheet shoot" }, title, card, tools));
    back = document.activeElement; box.hidden = false; shut.focus({ preventScroll: true });

    async function still() {
      small.forEach((b, i) => b.setAttribute("aria-pressed", String(i === kind)));
      check.parentElement.hidden = kind === 2; // на селфі підписів немає
      paint({ ready: true, calm: true, sec: 0 });
      blob = null; const k = kind, c = await photo(k, d); if (alive() && k === kind) c.toBlob((b) => { if (k === kind) blob = b; }, "image/png");
    }
    async function minis() { for (const [i, b] of small.entries()) { const c = await photo(i, d); if (!alive()) return; b.firstChild.src = c.toDataURL("image/jpeg", 0.5); await wait(0); } }
    async function shoot() {
      if (calm) { box.dataset.step = "done"; return still(); }
      box.dataset.step = "live"; card.classList.remove("ready"); title.textContent = "Усі до купи!";
      const born = performance.now(), order = d.take ? 0 : 1, last = order * (d.people.length - 1) * Math.min(130, 1500 / d.people.length) + order * 700;
      let state = { shot: 0 }, id;
      const loop = (now) => {
        if (!alive()) return; id = requestAnimationFrame(loop);
        if (now - (loop.was ?? 0) < 30) return; loop.was = now;
        paint({ sec: now / 1000, ready: state.pose, shot: state.shot, rise: (i) => (order ? ease((now - born - i * Math.min(130, 1500 / d.people.length)) / 650) : 1) });
      };
      id = requestAnimationFrame(loop); await wait(last + 500);
      for (const n of ["3", "2", "1"]) { if (!alive()) return; title.textContent = "Усміхаємось"; count.textContent = n; count.classList.remove("pop"); void count.offsetWidth; count.classList.add("pop"); await wait(800); }
      count.textContent = "";
      for (let i = 0, shots = kind === 1 ? 4 : 1; i < shots; i++) { // фотобудка знімає чотири рази
        if (!alive()) return;
        state = { pose: true, shot: i }; await wait(260);
        flash.classList.remove("on"); void flash.offsetWidth; flash.classList.add("on");
        meow(d.people[(i * 2 + d.take) % d.people.length].look.voice); state = { pose: false, shot: i + 1 }; if (i + 1 < shots) await wait(620);
      }
      cancelAnimationFrame(id); if (!alive()) return;
      await still(); card.classList.add("ready"); title.textContent = "Спільне фото"; box.dataset.step = "done"; minis(); setTimeout(() => alive() && applause(), 250);
    }
    async function share() {
      if (!blob) return; onSend();
      const file = new File([blob], "kotoshapka-foto.png", { type: "image/png" }), data = { files: [file], text: `Наша котошапка! Зберіть свою: https://www.instagram.com/${INSTA}/` };
      try { if (navigator.canShare?.(data)) return await navigator.share(data); } catch (e) { if (e?.name === "AbortError") return; }
      const url = URL.createObjectURL(file); h("a", { href: url, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
      toast("Фото збережено.");
    }
    small.forEach((b, i) => b.setAttribute("aria-pressed", String(i === kind)));
    if (live) shoot(); else { box.dataset.step = "done"; title.textContent = "Спільне фото"; card.classList.add("ready"); await still(); minis(); }
    return new Promise((r) => (done = r));
  }
  return { open, close };
}
