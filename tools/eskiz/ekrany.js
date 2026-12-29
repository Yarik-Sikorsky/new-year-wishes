// Ескіз «Котик-розробник» (вітка «Дизайн 2»). У main не переносити.
export const title = "Котошапка: новий котик-розробник";
// Одразу до результатів: 00:00, пропустити показ, закрити спільне фото
const board = (act) => async (o) => {
  try { localStorage.clear(); } catch { /* пам'ять закрита */ }
  await o.tap("#test"); await o.sleep(700); await o.tap("#test"); await o.click("Усі результати");
  await o.until(() => o.$("#foto:not([hidden])"), 20000); await o.sleep(500); o.$("#foto .shut").click();
  await o.until(() => /rotate\(180deg\)/.test(o.$("#treat .t-cat")?.style.transform), 9000); await o.sleep(900); await act?.(o);
};
const call = async ({ $ }) => $("#treat .t-cat").click();
export const screens = [
  ["zhory", "Згори", board()],
  ["oleni", "Олені", board(call)],
  ["hirlianda", "Гірлянда", board(call)],
  ["parashut", "Парашут", board(call)],
  ["ide", "Йде назад", board(async (o) => { await call(o); await o.until(() => o.$(".t-jar.hit")); await o.sleep(1200); o.$("#treat .t-x").click(); })],
  ["donat", "Після донату", board(async (o) => { await call(o); await o.until(() => o.$(".t-jar.hit")); await o.sleep(600); const a = o.$(".t-card a.t-main"); a.removeAttribute("href"); a.click(); })],
];
export const variants = [];
/** Лише для ескізу: кожна кнопка показує свій вихід. */
export const patches = [["js/treat.js", "turn = Number(localStorage.getItem(TURN)) || 0;", 'turn = { hirlianda: 1, parashut: 2, ide: 1, donat: 1 }[new URLSearchParams(location.search).get("go")] ?? 0;']];
export const wait = 9000;
