// Що показує ескіз. Кожна вітка міняє цей файл у своїй гілці під свою фічу; у main лишається цей зразок.
export const title = "Котошапка: збиваємо шахедів";

/** Екрани зверху: [номер латинкою, напис, як туди дійти]. Гра відкривається за столом із шістьма друзями. */
const saved = () => { try { return sessionStorage.getItem("shahedy") ?? ""; } catch { return ""; } };
const vikno = async ({ sleep, touch, until, $ }) => { document.body.dataset.kinds = saved(); await until(() => /Друзі/.test(document.body.innerText)); await sleep(1500); touch(innerWidth < 760 ? 0.3 : 0.42, 0.16); await until(() => !$("#gaze").hidden); };
const hra = async (x) => { await vikno(x); (await x.until(() => x.$("#zbyty:not([hidden]) .main"), 5000))?.click(); };
/** Картки всіх шахедів: торкаєшся, щоб прибрати або повернути. Лише для ескізу. */
async function shahedy(x) {
  let z; try { z = await import("../zbyty.js"); } catch { return; }
  if (!z.KINDS) return;
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const was = saved(), on = new Set(was ? was.split(",").map(Number) : z.KINDS.map((_, i) => i)), cards = [];
  const play = el("button", { textContent: "Грати з обраними", onclick: () => { box.remove(); hra(x); } });
  const mark = () => { cards.forEach((c, i) => { c.setAttribute("aria-pressed", on.has(i)); }); play.disabled = !on.size; try { sessionStorage.setItem("shahedy", [...on].sort().join(",")); } catch { /* лише до закриття сторінки */ } };
  const box = el("div", { id: "vsi" }, el("style", { textContent: "#vsi{position:fixed;inset:0;z-index:9;background:#7a5cff;overflow:auto;padding:16px 14px 0;color:#fff}#vsi h2{font-size:27px;text-align:center}#vsi>p{text-align:center;margin:6px 0 14px}#vsi .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;max-width:900px;margin:auto}#vsi .g button{padding:0 8px 12px;border-radius:22px;overflow:hidden;background:#fff;display:flex;flex-direction:column;justify-content:flex-start;font-weight:500;font-size:14px;line-height:1.2}#vsi canvas{display:block;width:calc(100% + 16px);margin:0 -8px 9px;background:#2b2f8f}#vsi canvas{align-self:center;flex:none}#vsi b{display:block;font-size:17px;font-weight:900}#vsi .g [aria-pressed=false]{opacity:.42}#vsi .e{position:sticky;bottom:0;margin-top:10px;padding:10px 0 14px;text-align:center;background:#7a5cff}#vsi .e button{background:#0f0e0f;color:#fff;min-height:56px;padding:6px 28px;border-radius:20px;font-size:17px}" }),
    el("h2", { textContent: "Хто летить?" }), el("p", { textContent: "Торкніться, щоб прибрати або повернути" }), el("div", { className: "g" }, ...z.KINDS.map((k, i) => { const c = el("button", { type: "button", onclick: () => { on.has(i) ? on.delete(i) : on.add(i); mark(); } }, el("canvas", { width: 340, height: 190 }), el("b", { textContent: `${i + 1}. ${k.name}` }), k.text); cards.push(c); return c; })), el("div", { className: "e" }, play));
  document.body.append(box); mark();
  const step = (now) => { if (!box.isConnected) return; requestAnimationFrame(step); cards.forEach((c, i) => { const g = c.firstChild.getContext("2d"), t = now / 1000; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 170, 95); const loop = z.KINDS[i].way === "loop", y = z.KINDS[i].way === "zig" ? Math.asin(Math.sin(t * 3)) * 9 : Math.sin(t * 2 + i) * 4; z.drawDrone(g, 88 + (loop ? Math.cos(t * 3) * 11 : 0), 48 + (loop ? Math.sin(t * 3) * 11 : y), 0, z.KINDS[i].s * 0.82, t, false, i); }); }; requestAnimationFrame(step);
}
export const screens = [["vikno", "Тривога", vikno], ["hra", "Одразу гра", hra], ["shahedy", "Шахеди", shahedy], ["stil", "Від столу"]];

/** Варіанти на вибір, можна жодного. У коді «Стане» номер лежить у document.body.dataset.variant ("1", "2"…), зміна: подія "variant" на window. */
export const variants = ["Сніжки", "Рогатка", "Ліхтарик", "Автомат"];
/** На яких екранах показувати кнопки варіантів. Порожньо: на всіх. */
// export const variantsOn = ["stil"];

/** Дрібні підміни лише для ескізу: [файл, було, стало, "old" або "new"; без останнього в обох]. Рядок має траплятися один раз. */
export const patches = [["js/scene.js", "SOON = 6000;", "SOON = /go=(hra|shahedy)/.test(location.search) ? 100 : 2500;", "new"]];

/** Скільки чекати перед знімком, мс. */
export const wait = 8200;
