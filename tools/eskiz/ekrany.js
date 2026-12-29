// Ескіз «Котик пише записку» (вітка «Дизайн 2»). У main не переносити.
export const title = "Котошапка: котик пише записку";

const typing = async ({ until, sleep }) => {
  const t = await until(() => { const e = document.getElementById("text"); return e?.offsetParent && e; });
  await sleep(1500);
  // Пише сам, по літері, поки ви не торкнетеся листочка
  let mine = false; t.addEventListener("pointerdown", () => (mine = true)); t.addEventListener("keydown", () => (mine = true));
  const words = "У новому році ти нарешті виспишся, і всі твої посилки прийдуть вчасно"; let i = 0;
  setInterval(() => { if (mine || document.hidden) return; i = (i + 1) % (words.length + 30); if (i > 0 && i <= words.length) { t.value = words.slice(0, i); t.dispatchEvent(new Event("input")); } }, 230);
};
export const screens = [
  ["druzi", "Пишуть друзі"],
  ["vy", "Пишете ви", typing],
  ["povnyi", "Повний стіл"],
];
export const variants = ["Блокнот", "Великий олівець", "Хмаринка"];

/** Лише для ескізу: друзі пишуть частіше й по двоє, за повним столом 20 котиків, тривога не перебиває. */
const many = 'if (new URLSearchParams(location.search).get("go") === "povnyi") ["Андрій","Наталя","Богдан","Юля","Сашко","Марта","Влад","Катя","Роман","Леся","Ігор","Аня","Петро"].forEach((name, i) => (friends["g" + i * 37] = { name, cat: String((i * 3) % 6) + String((i * 5 + 2) % 6) + "0" + String(i % 6) + String((i * 2) % 4) + String((i * 7 + 1) % 6) + "0", food: i % 12 }));\nlet shift = 0;';
export const patches = [
  ["js/store-demo.js", "let shift = 0;", many],
  ["js/store-demo.js", "timers.push(setTimeout(next, 5000));\n", "timers.push(setTimeout(next, 900), setTimeout(next, 3400)); if (r.people.size > 8) timers.push(setTimeout(next, 1800));\n", "new"],
  ["js/store-demo.js", "setTimeout(next, 9000)", "setTimeout(next, 2200)", "new"],
  ["js/scene.js", "last60 !== null || calm || !raids)", "last60 !== null || calm || raids || !raids)"],
  ["js/store-demo.js", "setTimeout(r.gazer, 8000)", "setTimeout(r.gazer, 90000)"],
  ["js/store-demo.js", "later(16000);", "later(50000);"],
];
export const wait = 7500;
