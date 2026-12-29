export const title = "Котошапка: місто за вікном";
const wood = (n) => dispatchEvent(new CustomEvent("variant", { detail: n }));
const near = async ({ touch, until, $, sleep }) => { await until(() => !$("#paint").hidden); await sleep(800); for (const x of innerWidth > 760 ? [0.42, 0.5, 0.56] : $("#gaze").dataset.wood ? [0.5, 0.62] : [0.3, 0.5, 0.62]) { touch(x, 0.17); for (let i = 0; i < 40 && $("#gaze").hidden; i++) await sleep(100); if (!$("#gaze").hidden) return; } };
const bunker = async (n, { click, tap, sleep }) => { document.getElementById("gaze").dataset.wood = n; wood(n); await tap("#paint"); await click("Бліндаж"); await sleep(300); await click("Готово"); await sleep(700); };
export const screens = [
  ["stil", "За столом"],
  ["vikno", "Біля вікна", near],
  ["sosny", "Бліндаж: сосни", (h) => bunker(5, h)],
  ["yalyny", "Бліндаж: ялини", (h) => bunker(6, h)],
  ["sosny2", "Сосни зблизька", async (h) => { await bunker(5, h); await near(h); }],
  ["yalyny2", "Ялини зблизька", async (h) => { await bunker(6, h); await near(h); }],
];
export const variants = ["Двір", "Вулиця", "Дахи", "Річка"];
export const variantsOn = ["stil", "vikno"];
export const patches = [["js/scene.js", "nextAlarm = performance.now() + 9000", "nextAlarm = performance.now() + 60000"]];
export const wait = 6500;
