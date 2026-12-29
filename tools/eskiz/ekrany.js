export const title = "Котошапка: зорі, Ведмедиці, конфеті";
const calmDown = async ({ $ }) => { $("#toast").textContent = ""; };
const room = (name) => async ({ click, tap, sleep, $ }) => { await tap("#paint"); await click(name); await sleep(300); await click("Готово"); await sleep(700); calmDown({ $ }); };
export const screens = [
  ["stil", "За столом"],
  ["vikno", "Біля вікна", async ({ touch, until, $, sleep }) => { await until(() => !$("#paint").hidden); await sleep(800); touch(innerWidth > 760 ? 0.42 : 0.28, 0.17); }],
  ["bear", "Ведмедиця", async ({ touch, until, $, sleep }) => { // гра сама намалює Велику Ведмедицю
    await until(() => !$("#paint").hidden); await sleep(800); touch(innerWidth > 760 ? 0.42 : 0.28, 0.17); await until(() => !$("#gaze").hidden); await sleep(2600);
    const u = innerHeight / 844, W = innerWidth / u, k = Math.min(W * 0.21, 120), off = [3, -5, 4, -3, 5, -4, 2]; if (!document.body.dataset.variant) return;
    const at = [[-1.581, 0.105], [-0.904, -0.207], [-0.441, -0.101], [0.138, -0.018], [0.378, 0.409], [1.218, 0.201], [1.192, -0.388]];
    for (let i = 0; i < 7; i++) { $("#gaze").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: (W * 0.42 + at[i][0] * k + off[i]) * u, clientY: (290 + at[i][1] * k - off[6 - i]) * u })); await sleep(420); }
  }],
  ["pivnich", "Опівночі", async ({ tap, sleep }) => { await tap("#test"); await sleep(400); await tap("#test"); }],
  ["pokaz", "Побажання", async ({ tap, sleep }) => { await tap("#test"); await sleep(400); await tap("#test"); }],
  ["potiah", "Укрзалізниця", room("Укрзалізниця")],
  ["blindazh", "Бліндаж", room("Бліндаж")],
  ["khata", "Хата", room("Хата")],
  ["zatyshok", "Затишок", room("Затишок")],
];
export const variants = ["Гори", "Озеро", "Село"];
export const variantsOn = ["stil", "vikno", "bear", "zatyshok"];
export const patches = [["js/scene.js", "nextAlarm = performance.now() + 9000", "nextAlarm = performance.now() + 60000"]];
export const wait = 6500;
