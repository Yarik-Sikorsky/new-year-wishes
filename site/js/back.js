// Кнопка «Назад» самого телефона робить те саме, що стрілка й хрестик: закриває вікно або веде на крок назад, а не викидає з гри.
// Поки є що закрити, в історії браузера лежить один зайвий запис: «Назад» знімає його, а ми закриваємо верхнє вікно.

/** top(): що закривати зараз (функція) або null. */
export function phoneBack(top) {
  let place = location.hash, waiting = false; // place: на якому столі лежить запис; waiting: самі знімаємо його
  const ours = () => Boolean(history.state?.step) && location.hash === place;
  function sync() {
    if (waiting) return;
    const need = Boolean(top());
    if (need && !ours()) { place = location.hash; history.pushState({ step: true }, ""); }
    if (!need && ours()) { waiting = true; history.back(); }
  }
  let had = ours();
  addEventListener("popstate", () => {
    if (waiting) waiting = false;
    else if (had && !history.state?.step && location.hash === place) top()?.();
    else place = location.hash; // перейшли на інший стіл
    had = ours(); sync(); had = ours();
  });
  new MutationObserver(() => { sync(); had = ours(); }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["hidden", "class", "data-tone"] });
}
