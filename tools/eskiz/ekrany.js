// Що показує ескіз. Кожна вітка міняє цей файл у своїй гілці під свою фічу; у main лишається цей зразок.
export const title = "Котошапка: збиваємо шахедів";

/** Екрани зверху: [номер латинкою, напис, як туди дійти]. Гра відкривається за столом із шістьма друзями. */
const vikno = async ({ sleep, touch, until, $ }) => { await until(() => /Друзі/.test(document.body.innerText)); await sleep(1500); touch(innerWidth < 760 ? 0.3 : 0.42, 0.16); await until(() => !$("#gaze").hidden); };
export const screens = [
  ["vikno", "Біля вікна", vikno],
  ["hra", "Одразу гра", async (x) => { await vikno(x); await x.sleep(900); x.$("#zbyty")?.click(); }],
  ["stil", "Від столу"],
];

/** Варіанти на вибір, можна жодного. У коді «Стане» номер лежить у document.body.dataset.variant ("1", "2"…), зміна: подія "variant" на window. */
export const variants = ["Сніжки", "Рогатка", "Ліхтарик"];
/** На яких екранах показувати кнопки варіантів. Порожньо: на всіх. */
// export const variantsOn = ["stil"];

/** Дрібні підміни лише для ескізу: [файл, було, стало, "old" або "new"; без останнього в обох]. Рядок має траплятися один раз. */
export const patches = [];

/** Скільки чекати перед знімком, мс. */
export const wait = 9500;
