// Екран «Зберіть свого котика»: ім'я, вкладки з рисами й кубик. Не знає про стіл і базу.
import { PARTS, lookOf, randomCat, swatch } from "./cats.js";
import { thumb } from "./scene.js";

const TABS = { size: "Фігура", color: "Колір", eyes: "Очі", whisk: "Вуса", hat: "Шапка" };

/** h: створює елемент. onChange(ім'я, риси) викликається після кожної зміни. */
export function createMaker(h, onChange) {
  let cat = randomCat(), tab = "hat";
  const name = h("input", { id: "name", maxLength: 30, autocomplete: "given-name", placeholder: "Наприклад, Оля", oninput: () => onChange(name.value.trim(), cat) });
  const go = h("button", { type: "submit", className: "main" });
  const tabs = h("div", { className: "tabs", role: "group", ariaLabel: "Що змінюємо" }), options = h("div", { className: "options" });
  const dice = h("button", { type: "button", id: "dice", ariaLabel: "Навмання", title: "Навмання", onclick: () => { cat = randomCat(); draw(); } }, ...Array.from({ length: 5 }, () => h("i")));
  const form = h("form", { className: "maker" }, dice, h("label", {}, "Ваше ім'я", name), tabs, options, go);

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
    onChange(name.value.trim(), cat);
  }
  return {
    form, name,
    get cat() { return cat; },
    /** Показати котика, якого вже зібрали раніше, або нового. */
    open(person, button) { if (person) { name.value = person.name; cat = person.cat ?? cat; } go.textContent = button; draw(); },
  };
}
