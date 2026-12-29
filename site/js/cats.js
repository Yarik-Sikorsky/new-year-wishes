// З чого складається котик. У базі це рядок із семи цифр (старі котики без голосу мають шість), по одній на кожну рису в порядку PARTS.
const COLORS = [["Рудий", "#ff8a3d", "#d9601a"], ["Сірий", "#b7c0cc", "#8791a1"], ["Чорний", "#443d52", "#28222f"], ["Білий", "#fffaf2", "#e0b88c"], ["Рожевий", "#ff9fb2", "#f0708b"], ["Синій", "#2b83e6", "#1a5cb0"], ["Бузковий", "#c3a8ff", "#9674ea"]];
// Порядок і номери не змінюй: за ними вже збережено котів. Нові варіанти додавай лише в кінець списку.
export const PARTS = {
  size: ["Худий", "Звичайний", "Пухкий"],
  color: COLORS.map((c) => c[0]),
  coat: ["Однотонний", "Манишка", "Смужки", "Плями"],
  eyes: ["Звичайні", "Сонні", "Хитрі", "З віями", "Різні", "В окулярах"],
  whisk: ["Звичайні", "Довгі", "Закручені", "Козацькі", "Пишні", "Борода"],
  hat: ["Без шапки", "Ковпак", "З помпоном", "Циліндр", "Віночок", "Корона"],
  voice: ["Ніжний", "Басок", "Писклявий", "Хрипкий", "Співак", "Питальний", "Дзвінкий", "Голодний", "Буркотливий", "Кошеня", "Розчулений", "Велетень"],
};
export const swatch = (i) => COLORS[i][1];
const KEYS = Object.keys(PARTS);
export const hash = (s) => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.codePointAt(0), 16777619); return a >>> 0; };

// Голосів більше за десять, а в рядку на голос одна цифра (так перевіряє база). Тому голос 10 і далі позначає перша цифра: до фігури додано FAR.
const FAR = 5;
export const toCode = (cat) => KEYS.map((k) => (k === "size" && cat.voice > 9 ? cat.size + FAR : cat[k] % 10)).join("");
/** Рядок із бази → риси. Зіпсований чи відсутній рядок дає null. */
export function fromCode(code) {
  if (typeof code !== "string") return null;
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
  return { ...cat, col, dark, bib: cat.coat === 1 ? (cat.color === 3 ? "#cfae8b" : "#fffaf2") : null, patch: cat.coat === 3 ? dark : null, hair: [0, 2, 5].includes(cat.color) ? "#fffaf0" : "#6b3f2a" };
}
/** Котик кожного учасника. Хто його не зібрав, отримує сталого за своїм номером. */
export function pickCats(people) {
  return new Map(people.map(({ id, cat }) => {
    let seed = hash(id);
    return [id, lookOf(fromCode(cat) ?? randomCat(() => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) >>> 0) / 4294967296)))];
  }));
}
