// З чого складається котик. У базі це рядок із семи літер, по одній на кожну рису в порядку PARTS (у старих котиків цифри).
const COLORS = [["Рудий", "#d9763a", "#a9521f"], ["Сірий", "#9aa1a4", "#6b7276"], ["Чорний", "#4d4a4c", "#2b282a"], ["Білий", "#e9e5dd", "#b99d7f"], ["Рожевий", "#dd979e", "#b96d76"], ["Синій", "#28506a", "#173548"], ["Бузковий", "#a893c4", "#7d679c"], ["Шоколадний", "#84523a", "#57321f"], ["М'ятний", "#86cbb4", "#4f9a84"], ["Золотий", "#ecb94f", "#b98524"], ["Вишневий", "#a83a52", "#6f2033"], ["Блакитний", "#93c7e4", "#5b94b8"]];
// Порядок і номери не змінюй: за ними вже збережено котів. Нові варіанти додавай лише в кінець списку.
export const PARTS = {
  size: ["Худий", "Звичайний", "Пухкий", "Тоненький", "Груша", "Качок", "Кулька", "Вухань", "Капловухий", "Щокатий", "Рись", "Пухнастий"],
  color: COLORS.map((c) => c[0]),
  coat: ["Однотонний", "Манишка", "Смужки", "Плями", "Сіамський", "Шкарпетки", "Триколірний", "Леопард", "Сердечко", "Зірочки", "Светр", "Вишиванка"],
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
export const randomCat = (random = Math.random) => Object.fromEntries(KEYS.map((k) => [k, Math.floor(random() * PARTS[k].length)]));

/** Риси → кольори й форми, які розуміє paint.js. */
export function lookOf(cat) {
  const [, col, dark] = COLORS[cat.color];
  return { ...cat, col, dark, bib: cat.coat === 1 || cat.coat === 5 ? (cat.color === 3 ? "#cfae8b" : "#ebe6dd") : cat.coat === 4 ? dark : null, patch: cat.coat === 3 ? dark : cat.coat === 6 ? (cat.color === 0 ? "#4d4a4c" : "#d9763a") : null, lock: [0, 2, 5, 7, 10].includes(cat.color) ? "#c2b38c" : "#44271a", freckle: cat.color === 2 || cat.color === 5 ? "#e3a878" : "#8a4a2c", hair: [0, 2, 5, 7, 10].includes(cat.color) ? "#f3ecd9" : "#6b3f2a" };
}
/** Котик кожного учасника. Хто його не зібрав, отримує сталого за своїм номером. */
export function pickCats(people) {
  return new Map(people.map(({ id, cat }) => {
    let seed = hash(id);
    return [id, lookOf(fromCode(cat) ?? randomCat(() => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) >>> 0) / 4294967296)))];
  }));
}
