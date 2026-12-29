// Екран «Зберіть свого котика»: ім'я, вкладки з рисами й кубик. Не знає про стіл і базу.
import { PARTS, lookOf, randomCat, swatch } from "./cats.js";
import { pawPair, thumb } from "./scene.js";
import { meow } from "./sound.js";

const TABS = { size: "Фігура", color: "Колір", eyes: "Очі", whisk: "Личко", hat: "Шапка", voice: "Голос" };
// Хвилька показує характер голосу
const WAVES = [[6, 12, 18, 13, 7], [20, 28, 32, 27, 18], [7, 21, 8, 18, 6], [26, 10, 29, 9, 22], [12, 24, 32, 28, 22, 16, 11], [6, 11, 17, 24, 32], [14, 30, 32, 30, 14], [30, 22, 26, 20, 24], [18, 26, 12], [5, 10, 14, 9], [32, 25, 18, 12, 7], [26, 32, 32, 32, 26]];

/** h: створює елемент. onChange(риси) викликається після кожної зміни. */
export function createMaker(h, onChange, onSing = () => {}) {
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
  const voices = () => h("div", { className: "pics voices" }, PARTS.voice.map((title, i) => {
    const b = choice("voice", i, "pic", h("span", { className: "wave" }, WAVES[i].map((v) => { const bar = h("i"); bar.style.height = `${v}px`; return bar; })), h("span", { textContent: title }));
    const pick = b.onclick; b.onclick = () => { pick(); meow(i); onSing(); };
    return b;
  }));
  function draw(focus) {
    const slid = options.firstChild?.scrollTop ?? 0, same = options.dataset.tab === tab;
    options.dataset.tab = tab; // по 12 варіантів, гортаються вниз: видно край третього ряду, тож зрозуміло, що там є ще
    tabs.replaceChildren(...Object.entries(TABS).map(([key, title]) => h("button", { type: "button", className: "tab", textContent: title, ariaPressed: String(key === tab), onclick: () => { tab = key; draw(".tab[aria-pressed=true]"); } })));
    options.replaceChildren(...(tab === "color"
      ? [h("div", { className: "roll" }, h("div", { className: "dots" }, PARTS.color.map((_, i) => { const dot = h("i"); dot.style.background = swatch(i); return choice("color", i, "dot", dot); })), pictures("coat"))]
      : tab === "voice" ? [voices()] : [pictures(tab)]));
    const list = options.firstChild, mine = [...list.querySelectorAll("[aria-pressed=true]")].at(-1);
    if (same) list.scrollTop = slid;
    if (mine && (tab !== "color" || !same)) { // лишаємо, де гортали, але обране завжди видно
      const l = list.getBoundingClientRect(), m = mine.getBoundingClientRect();
      if (m.top < l.top || m.bottom > l.bottom) list.scrollTop += m.top - l.top - (m.top < l.top ? 14 : l.height - m.height - 14);
    }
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
    open(person, button, at) { if (at) tab = at; if (person) { name.value = person.name; cat = person.cat ?? cat; } go.textContent = button; draw(); },
  };
}
