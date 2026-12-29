// Кнопка «Встановити гру» в «Моїх столах». Видно, лише коли браузер сам готовий встановити (Chrome на Android і комп'ютері).
// На iPhone такої можливості браузер не дає, а встановлена там гра має окрему пам'ять, тож кнопки там немає.
export function createInstall(h) {
  let ask = null;
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24"); icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>';
  const b = h("button", { type: "button", className: "install", hidden: true, onclick: async () => {
    const now = ask;
    show(null); // одне запрошення браузера діє один раз; відмовилися, то браузер запропонує згодом
    await now?.prompt();
  } }, icon, "Встановити гру");
  const show = (e) => { ask = e; b.hidden = !e; };
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); show(e); });
  addEventListener("appinstalled", () => show(null));
  return b;
}
