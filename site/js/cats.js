// З чого складається котик. У базі це рядок із семи літер, по одній на кожну рису в порядку PARTS (у старих котиків цифри).
const COLORS = [["Рудий", "#ff8a3d", "#d9601a"], ["Сірий", "#b7c0cc", "#8791a1"], ["Чорний", "#443d52", "#28222f"], ["Білий", "#fffaf2", "#e0b88c"], ["Рожевий", "#ff9fb2", "#f0708b"], ["Синій", "#2b83e6", "#1a5cb0"], ["Бузковий", "#c3a8ff", "#9674ea"], ["Шоколадний", "#a05a36", "#6d3819"], ["М'ятний", "#6fe0bd", "#2fae88"], ["Золотий", "#ffc928", "#d99500"], ["Вишневий", "#d3305c", "#8f1a3c"], ["Блакитний", "#8ad4ff", "#429fd8"]];
// Порядок і номери не змінюй: за ними вже збережено котів. Нові варіанти додавай лише в кінець списку.
export const PARTS = {
  size: ["Худий", "Звичайний", "Пухкий", "Тоненький", "Груша", "Качок", "Кулька", "Вухань", "Капловухий", "Щокатий", "Рись", "Пухнастий"],
  color: COLORS.map((c) => c[0]),
  coat: ["Однотонний", "Манишка", "Смужки", "Плями"], // не вибирають (рішення власника 29.12), лишився для вже зібраних котиків
  eyes: ["Звичайні", "Сонні", "Хитрі", "З віями", "Різні", "В окулярах", "Стрілки", "Стрілки й тіні", "Сяйливі", "Котячі", "Серденька", "Темні окуляри"],
  whisk: ["Звичайні", "Довгі", "Закручені", "Козацькі", "Пишні", "Борода", "Помада", "Рум'янець", "Веснянки", "Борідка", "Після молока", "Мушка", "Потужна борода"],
  hat: ["Без шапки", "Ковпак", "З помпоном", "Циліндр", "Віночок", "Корона", "Бантик", "Діадема", "Берет", "Хустка", "Роги оленя", "Навушники", "Каска"],
  voice: ["Ніжний", "Басок", "Писклявий", "Хрипкий", "Співак", "Питальний", "Дзвінкий", "Голодний", "Буркотливий", "Кошеня", "Розчулений", "Велетень"],
};
export const swatch = (i) => COLORS[i][1];
const KEYS = Object.keys(PARTS);
export const hash = (s) => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.codePointAt(0), 16777619); return a >>> 0; };

// Варіантів по 12 (шапок і личок 13), тож новий рядок це сім літер від a до m. Старі рядки з цифр читаємо, як раніше.
const FAR = 5; // у цифровому рядку голос 10 і далі позначала перша цифра
export const toCode = (cat) => KEYS.map((k) => "abcdefghijklm"[cat[k]]).join("");
/** Найближчий котик цифрами: для бази, у якій ще старі правила. Нові риси замінює схожими старими. */
export const toOldCode = (cat) => {
  const { size, color, coat, eyes, whisk, hat, voice } = cat, near = { size: [0, 1, 2, 0, 1, 2, 2, 1, 1, 2, 1, 2][size], color: [0, 1, 2, 3, 4, 5, 6, 2, 1, 0, 4, 5][color], coat, eyes: [0, 1, 2, 3, 4, 5, 3, 3, 3, 4, 5, 5][eyes], whisk: whisk === 12 ? 5 : whisk < 6 ? whisk : 0, hat: hat < 6 ? hat : [4, 5, 2, 4, 0, 2, 0][hat - 6], voice };
  if (voice > 9) { near.size += FAR; near.voice -= 10; }
  return KEYS.map((k) => near[k]).join("");
};
/** Рядок із бази → риси. Зіпсований чи відсутній рядок дає null. */
export function fromCode(code) {
  if (typeof code !== "string") return null;
  if (/^[a-m]{7}$/.test(code)) { const cat = Object.fromEntries(KEYS.map((k, i) => [k, code.charCodeAt(i) - 97])); return KEYS.every((k) => PARTS[k][cat[k]] !== undefined) ? cat : null; }
  if (!/^[0-9]+$/.test(code)) return null;
  if (code.length === KEYS.length - 1) code += [...code].reduce((a, c) => a + Number(c), 0) % 6; // котик, зібраний ще без голосу: тоді їх було шість
  if (code.length !== KEYS.length) return null;
  const cat = Object.fromEntries(KEYS.map((k, i) => [k, Number(code[i])]));
  if (cat.size >= FAR) { cat.size -= FAR; cat.voice += 10; }
  return KEYS.every((k) => PARTS[k][cat[k]] !== undefined) ? cat : null;
}
export const randomCat = (random = Math.random) => Object.fromEntries(KEYS.map((k) => [k, k === "coat" ? 0 : Math.floor(random() * PARTS[k].length)]));

/** Риси → кольори й форми, які розуміє paint.js. */
export function lookOf(cat) {
  const [, col, dark] = COLORS[cat.color];
  return { ...cat, col, dark, bib: cat.coat === 1 ? (cat.color === 3 ? "#cfae8b" : "#fffaf2") : null, patch: cat.coat === 3 ? dark : null, lock: [0, 2, 5, 7, 10].includes(cat.color) ? "#c2b38c" : "#44271a", freckle: cat.color === 2 || cat.color === 5 ? "#e3a878" : "#8a4a2c", hair: [0, 2, 5, 7, 10].includes(cat.color) ? "#fffaf0" : "#6b3f2a" };
}
/** Котик кожного учасника. Хто його не зібрав, отримує сталого за своїм номером. */
export function pickCats(people) {
  return new Map(people.map(({ id, cat }) => {
    let seed = hash(id);
    return [id, lookOf(fromCode(cat) ?? randomCat(() => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) >>> 0) / 4294967296)))];
  }));
}
