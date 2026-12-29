// Вікно «Поділитися»: три готові картинки на вибір і надсилання через список застосунків телефона.
import { INSTA, postcard } from "./postcard.js";

/** h, button, toast: помічники з app.js. pick: { get, set } пам'ятає останню обрану картинку на цьому телефоні. */
export function createShare(box, { h, button, toast, pick, onSend = () => {} }) {
  let back = null, turn = 0, now = 1; // now: яку картинку обрано
  const close = () => { turn++; box.hidden = true; box.replaceChildren(); back?.focus(); back = null; };
  box.onclick = (e) => { if (e.target === box) close(); };
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) { e.stopImmediatePropagation(); close(); } }, true); // лише це вікно, результати лишаються
  async function open(look, text) {
    const mine = ++turn, big = h("img", { alt: `Картинка: ${text}` });
    let blob = null;
    const small = [1, 2, 3].map((n) => h("button", { type: "button", ariaLabel: `Картинка ${n}`, onclick: () => draw(n) }, h("img", { alt: "" })));
    const draw = async (n) => {
      now = n; pick.set(n); small.forEach((b, i) => b.setAttribute("aria-pressed", String(i + 1 === n)));
      const c = await postcard(look, text, n);
      if (mine !== turn || now !== n) return; // уже обрали іншу або закрили
      big.src = c.toDataURL("image/jpeg", 0.92); blob = null; c.toBlob((b) => { if (now === n) blob = b; }, "image/png");
    };
    const send = async () => {
      if (!blob) return;
      onSend();
      const file = new File([blob], "kotoshapka.png", { type: "image/png" }), data = { files: [file], text: `Мені випало в котошапці: «${text}». Котошапка в Instagram: https://www.instagram.com/${INSTA}/` };
      try { if (navigator.canShare?.(data)) return await navigator.share(data); } catch (e) { if (e?.name === "AbortError") return; }
      // Комп'ютер або вбудований браузер без списку застосунків: зберігаємо картинку
      const url = URL.createObjectURL(file); h("a", { href: url, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
      toast("Картинку збережено. Якщо не знайдете, натисніть на неї тут і утримуйте.");
    };
    const shut = document.getElementById("pclose").cloneNode(true); shut.id = ""; shut.classList.add("shut"); shut.onclick = close;
    box.replaceChildren(shut, h("div", { className: "sheet" }, big, h("p", { textContent: "Оберіть картинку. Імен друзів на ній немає" }), h("div", { className: "looks" }, ...small), button("Надіслати", send, "main")));
    back = document.activeElement; box.hidden = false; shut.focus({ preventScroll: true });
    await draw(pick.get());
    for (const [i, b] of small.entries()) { const c = await postcard(look, text, i + 1); if (mine !== turn) return; b.firstChild.src = c.toDataURL("image/jpeg", 0.5); }
  }
  return { open, close };
}
