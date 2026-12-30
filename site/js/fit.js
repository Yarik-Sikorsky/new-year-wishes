// Текст, який має вміститися: імена й підписи на полотні. g: полотно з уже заданим шрифтом, max: ширина в його одиницях.
const wide = (g, text) => g.measureText(text).width;
/** Одне ім'я чи підпис: завдовге закінчується трьома крапками. */
export function cut(g, text, max) {
  if (wide(g, text) <= max) return text;
  const signs = [...text]; // не розрізаємо емодзі навпіл
  while (signs.length > 1 && wide(g, signs.join("").trimEnd() + "…") > max) signs.pop();
  return signs.join("").trimEnd() + "…";
}
/** Кілька імен через кому. Не вміщуються всі: скільки влізе, далі кома й три крапки (прохання власника 30.12). */
export function list(g, names, max) {
  const all = names.join(", "); if (wide(g, all) <= max) return all;
  for (let n = names.length - 1; n > 0; n--) { const some = names.slice(0, n).join(", ") + ", …"; if (wide(g, some) <= max) return some; }
  return names.length > 1 ? cut(g, names[0], max - wide(g, ", …")) + ", …" : cut(g, names[0] ?? "", max);
}
