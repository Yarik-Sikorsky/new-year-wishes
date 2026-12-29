export const title = "Котошапка: зорі замість салютів";
const calmDown = async ({ $ }) => { $("#toast").textContent = ""; };
const room = (name) => async ({ click, tap, sleep, $ }) => { await tap("#paint"); await click(name); await sleep(300); await click("Готово"); await sleep(700); calmDown({ $ }); };
export const screens = [
  ["stil", "За столом"],
  ["vikno", "Біля вікна", async ({ touch, until, $, sleep }) => { await until(() => !$("#paint").hidden); await sleep(800); touch(innerWidth > 760 ? 0.42 : 0.28, 0.17); }],
  ["pivnich", "Опівночі", async ({ tap, sleep }) => { await tap("#test"); await sleep(400); await tap("#test"); }],
  ["pokaz", "Побажання", async ({ tap, sleep }) => { await tap("#test"); await sleep(400); await tap("#test"); }],
  ["potiah", "Укрзалізниця", room("Укрзалізниця")],
  ["blindazh", "Бліндаж", room("Бліндаж")],
  ["khata", "Хата", room("Хата")],
  ["zatyshok", "Затишок", room("Затишок")],
];
export const variants = ["Гори", "Озеро", "Село"];
export const variantsOn = ["stil", "vikno", "zatyshok"];
export const patches = [["js/scene.js", "nextAlarm = performance.now() + 9000", "nextAlarm = performance.now() + 60000"]];
export const wait = 6500;
