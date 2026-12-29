// Екран «Прикрасити кімнату»: угорі зменшена кімната, унизу сітка варіантів. Не знає ні про гру, ні про базу.
import { GARLANDS, HATS, KITS, ROOMS, TABLES, TREES, thumb } from "./rooms.js";

const TABS = ["Набори", "Гірлянда", "Стіл", "Дерево", "Шапка"], KINDS = ["kit", "garland", "table", "tree", "hat"], NAMES = [null, GARLANDS, TABLES, TREES, HATS], PLACE = [null, 4, 1, 2, 3]; // PLACE: яке число вигляду змінює вкладка
const same = (a, b) => String(a) === String(b);
/** root: порожній елемент на весь екран. onChange([кімната, стіл, дерево, шапка, гірлянда]) після кожного дотику. */
export function createDresser(root, h, onChange) {
  let set = [0, 0, 0, 0, 0], own = null, tab = 0, job = 0; // own: кімната, яку людина склала сама
  const pictures = new Map(), picture = (kind, s) => { const key = kind + s; if (!pictures.has(key)) pictures.set(key, thumb(kind, s)); return pictures.get(key); };
  const kits = () => (own ? [["Ваша", own], ...KITS] : KITS);
  const names = () => NAMES[tab] ?? kits().map((k) => k[0]);
  const styleAt = (i) => (tab ? set.map((v, k) => (k === PLACE[tab] ? i : v)) : kits()[i][1]);
  const chosen = () => (tab === 0 ? kits().findIndex((k) => same(k[1], set)) : set[PLACE[tab]]);
  const press = (list, i) => [...list].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
  const put = (next) => { set = [...next]; if (!KITS.some((k) => same(k[1], set))) own = set; onChange(set); };

  const grid = h("div", { className: "grid" }), tabs = TABS.map((name, i) => h("button", { type: "button", textContent: name, onclick: () => open(i) }));
  const dice = h("button", { type: "button", className: "cube", title: "Навмання", onclick: () => { put([ROOMS, TABLES, TREES, HATS, GARLANDS].map((l) => Math.floor(Math.random() * l.length))); open(tab); } }, ...Array.from({ length: 5 }, () => h("i")));
  dice.setAttribute("aria-label", "Навмання");
  const sheet = h("div", { className: "choices" }, h("div", { className: "seg", role: "group" }, tabs, dice), grid);
  function open(i) {
    clearInterval(job); tab = i; press(tabs, tab);
    grid.replaceChildren(...names().map((name, k) => h("button", { type: "button", className: "look", onclick: () => { put(styleAt(k)); press(grid.children, k); } }, h("span", { className: "shot" }), h("span", { textContent: name }))));
    const at = Math.max(0, chosen()); press(grid.children, chosen()); grid.scrollTop = 0; if (tab || String(set) !== "0,0,0,0,0") grid.children[at].scrollIntoView({ block: "nearest" }); // у звичайній кімнаті спершу показуємо українські
    // Картинок багато: малюємо порціями, спершу біля вибраної, щоб телефон не завмирав
    const todo = names().map((_, k) => k).sort((a, b) => (Math.abs(a - at) > 9) - (Math.abs(b - at) > 9) || a - b);
    const some = () => { for (let n = 0; n < 3; n++) { const k = todo.shift(); if (k === undefined) return clearInterval(job); const p = picture(KINDS[tab], styleAt(k)), c = h("canvas", { width: p.width, height: p.height }); c.getContext("2d").drawImage(p, 0, 0); grid.children[k].firstChild.replaceChildren(c); } };
    job = setInterval(some, 40); some(); some(); some();
  }
  return {
    open(style) { set = [...style]; own = KITS.some((k) => same(k[1], style)) ? null : set; document.body.dataset.mini = ""; root.replaceChildren(sheet); root.hidden = false; open(0); },
    close() { clearInterval(job); delete document.body.dataset.mini; root.hidden = true; root.replaceChildren(); },
  };
}
