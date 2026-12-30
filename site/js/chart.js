// Графіки сторінки статистики: стовпчики й лінія. Дотик, миша або стрілки показують точне число; поруч є та сама таблиця.
const NS = "http://www.w3.org/2000/svg", W = 360, H = 196, L = 30, R = 8, T = 24, B = 24;
const s = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text !== undefined) e.textContent = text; return e; };
/** Кругла верхня межа: 1, 2, 4, 5, 10, 20, 40, 50… */
export function ceiling(max) { if (max <= 2) return 2; const p = 10 ** Math.floor(Math.log10(max)); return [1, 2, 4, 5, 10].map((k) => k * p).find((k) => k >= max); }

/** list: [{ name, tick, n, total }]; key: n або total; length: скільки місць на осі, якщо день ще не скінчився. */
export function chart({ h, title, list, key = "n", line = false, length = list.length }) {
  const top = ceiling(Math.max(0, ...list.map((d) => d[key]))), band = (W - L - R) / Math.max(1, length), y = (n) => T + (H - T - B) * (1 - n / top), x = (i) => L + band * (i + 0.5);
  const peak = line ? list.length - 1 : list.reduce((best, d, i) => (d[key] > (list[best]?.[key] ?? 0) ? i : best), -1);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", tabindex: 0, "aria-label": `${title}. ${list.length ? `Останнє: ${list.at(-1).name}, ${list.at(-1)[key]}` : "Немає даних"}` });
  for (const n of [0, top / 2, top]) svg.append(s("line", { x1: L, x2: W - R, y1: y(n), y2: y(n), class: "grid" }), s("text", { x: L - 6, y: y(n) + 4, class: "axis", "text-anchor": "end" }, String(n)));
  // Підписи внизу: стільки, скільки вміщується
  const ticks = list.map((d, i) => [d.tick, i]).filter(([t]) => t), every = Math.max(1, Math.ceil(ticks.length / 6));
  ticks.filter((_, i) => i % every === 0).forEach(([t, i]) => svg.append(s("text", { x: Math.min(W - R - 12, x(i)), y: H - 6, class: "axis", "text-anchor": "middle" }, t)));
  const cursor = s("rect", { x: 0, y: T, width: band, height: H - T - B, class: "cursor", visibility: "hidden" }); svg.append(cursor);
  if (line) {
    const pts = list.map((d, i) => `${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`);
    if (pts.length > 1) svg.append(s("path", { d: `M${x(0)},${y(0)}L${pts.join("L")}L${x(list.length - 1)},${y(0)}Z`, class: "wash" }), s("path", { d: `M${pts.join("L")}`, class: "line" }));
    if (list.length) svg.append(s("circle", { cx: x(list.length - 1), cy: y(list.at(-1)[key]), r: 5, class: "dot" }));
  } else list.forEach((d, i) => { if (!d[key]) return; const w = Math.min(24, Math.max(2, band - 2)), hgt = y(0) - y(d[key]), r = Math.min(4, w / 2, hgt); svg.append(s("path", { d: `M${x(i) - w / 2},${y(0)}v${-(hgt - r)}q0,${-r} ${r},${-r}h${w - 2 * r}q${r},0 ${r},${r}v${hgt - r}Z`, class: "column" })); });
  if (peak >= 0 && list[peak][key]) svg.append(s("text", { x: Math.max(L + 10, Math.min(W - R - 10, x(peak))), y: y(list[peak][key]) - (line ? 9 : 5), class: "value", "text-anchor": "middle" }, String(list[peak][key])));
  const say = h("p", { className: "say" }), rest = () => { cursor.setAttribute("visibility", "hidden"); say.replaceChildren(h("span", { textContent: list.length ? "Торкніться графіка, щоб побачити число" : "Ще немає даних" })); };
  let now = -1;
  const pick = (i) => { if (!list.length) return; now = Math.max(0, Math.min(list.length - 1, i)); cursor.setAttribute("x", x(now) - band / 2); cursor.setAttribute("visibility", "visible"); say.replaceChildren(h("b", { textContent: String(list[now][key]) }), h("span", { textContent: list[now].name })); };
  const at = (e) => { const box = svg.getBoundingClientRect(); pick(Math.floor((((e.clientX - box.left) / box.width) * W - L) / band)); };
  svg.addEventListener("pointermove", at); svg.addEventListener("pointerdown", at); svg.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") rest(); });
  svg.addEventListener("keydown", (e) => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (step) { e.preventDefault(); pick(now < 0 ? list.length - 1 : now + step); } });
  rest(); say.setAttribute("aria-live", "polite");
  return h("figure", {}, h("h3", { textContent: title }), say, svg);
}
/** Ті самі числа таблицею. */
export const chartTable = (h, list, heads, keys) => h("details", {}, h("summary", { textContent: "Показати таблицею" }), h("table", {}, h("thead", {}, h("tr", {}, heads.map((t) => h("th", { scope: "col", textContent: t })))), h("tbody", {}, list.map((d) => h("tr", {}, h("th", { scope: "row", textContent: d.name }), keys.map((k) => h("td", { textContent: String(d[k]) })))))));
