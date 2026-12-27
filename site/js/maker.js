// Екран «Зберіть свого котика»: ім'я, вкладки з рисами й кубик. Не знає про стіл і базу.
import { PARTS, lookOf, randomCat, swatch } from "./cats.js";
import { pawPair, thumb } from "./scene.js";

const TABS = { size: "Фігура", color: "Колір", eyes: "Очі", whisk: "Вуса", hat: "Шапка" };

/** h: створює елемент. onChange(риси) викликається після кожної зміни. */
export function createMaker(h, onChange) {
  let cat = randomCat(), tab = "hat";
  const name = h("input", { id: "name", maxLength: 30, autocomplete: "given-name", placeholder: "Ваше ім'я", oninput: () => greet() });
  // Котик питає сам: хмаринка з полем висить над його головою
  const question = h("span", { ariaLive: "polite" }), ask = h("label", { id: "ask" }, question, name);
  const greet = () => { question.textContent = name.value.trim() ? "Дуже приємно!" : "Як тебе звати?"; ask.classList.remove("miss"); };
  const paws = h("div", { id: "paws" });
  let height = null, pawsKey = "";
  const go = h("button", { type: "submit", className: "main" });
  const tabs = h("div", { className: "tabs", role: "group", ariaLabel: "Що змінюємо" }), options = h("div", { className: "options" });
  const dice = h("button", { type: "button", id: "dice", ariaLabel: "Навмання", title: "Навмання", onclick: () => { cat = randomCat(); draw(); } }, ...Array.from({ length: 5 }, () => h("i")));
  const form = h("form", { className: "maker" }, ask, paws, dice, tabs, options, go);

  const choice = (key, i, className, ...inside) => {
    const b = h("button", { type: "button", className, ariaLabel: PARTS[key][i], ariaPressed: String(cat[key] === i), onclick: () => { cat = { ...cat, [key]: i }; draw(`.${className}[aria-label="${PARTS[key][i]}"]`); } }, ...inside);
    return b;
  };
  const pictures = (key) => h("div", { className: "pics " + key }, PARTS[key].map((_, i) => choice(key, i, "pic", thumb(lookOf({ ...cat, [key]: i }), key))));
  function draw(focus) {
    tabs.replaceChildren(...Object.entries(TABS).map(([key, title]) => h("button", { type: "button", className: "tab", textContent: title, ariaPressed: String(key === tab), onclick: () => { tab = key; draw(".tab[aria-pressed=true]"); } })));
    options.replaceChildren(...(tab === "color"
      ? [h("div", { className: "dots" }, PARTS.color.map((_, i) => { const dot = h("i"); dot.style.background = swatch(i); return choice("color", i, "dot", dot); })), pictures("coat")]
      : [pictures(tab)]));
    if (focus) form.querySelector(focus)?.focus({ preventScroll: true }); // кнопки щойно перемальовано, повертаємо місце для клавіатури
    greet();
    onChange(cat);
  }
  return {
    form, name, ask,
    /** up: на скільки пікселів над панеллю закінчується шапка кота; edge: де починається панель. */
    place(up, edge, look, s) {
      const key = [look.color, look.coat, s.toFixed(3)].join();
      if (key !== pawsKey) { pawsKey = key; paws.replaceChildren(pawPair(look, s)); }
      const want = Math.round(Math.min(up + 16, edge - ask.offsetHeight - 6)); // не вище за край екрана
      if (want !== height) ask.style.bottom = `calc(100% + ${(height = want)}px)`;
    },
    miss() { question.textContent = "Спершу напиши ім'я!"; ask.classList.remove("miss"); void ask.offsetWidth; ask.classList.add("miss"); name.focus(); },
    get cat() { return cat; },
    /** Показати котика, якого вже зібрали раніше, або нового. */
    open(person, button) { if (person) { name.value = person.name; cat = person.cat ?? cat; } go.textContent = button; draw(); },
  };
}
