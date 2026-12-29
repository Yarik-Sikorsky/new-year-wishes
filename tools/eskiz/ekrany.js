// Що показує ескіз. Кожна вітка міняє цей файл у своїй гілці під свою фічу; у main лишається цей зразок.
export const title = "Котошапка: збиваємо шахедів";

/** Екрани зверху: [номер латинкою, напис, як туди дійти]. Гра відкривається за столом із шістьма друзями. */
const vikno = async ({ sleep, touch, until, $ }) => { await until(() => /Друзі/.test(document.body.innerText)); await sleep(1500); touch(innerWidth < 760 ? 0.3 : 0.42, 0.16); await until(() => !$("#gaze").hidden); };
const hra = async (x) => { await vikno(x); (await x.until(() => x.$("#zbyty:not([hidden]) .main"), 5000))?.click(); };
export const screens = [["hra", "Одразу гра", hra], ["vikno", "Від тривоги", vikno], ["stil", "Від столу"]];

/** Варіанти на вибір, можна жодного. У коді «Стане» номер лежить у document.body.dataset.variant ("1", "2"…), зміна: подія "variant" на window. */
export const variants = ["Автомат", "Ліхтарик", "Рогатка", "Сніжки"];
/** На яких екранах показувати кнопки варіантів. Порожньо: на всіх. */
// export const variantsOn = ["stil"];

/** Дрібні підміни лише для ескізу: [файл, було, стало, "old" або "new"; без останнього в обох]. Рядок має траплятися один раз. */
export const patches = [["js/scene.js", "SOON = 6000;", "SOON = /go=hra/.test(location.search) ? 100 : 2500;", "new"],
  ["js/zbyty.js", "? +document.body.dataset.variant : 1);", "? 5 - document.body.dataset.variant : 4);", "new"]]; // в ескізі автомат перший

/** Скільки чекати перед знімком, мс. */
export const wait = 8200;
