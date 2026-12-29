// Працює всередині гри в ескізі: відкриває потрібний екран, перемикає варіант, мовчить, поки схована.
import { mute } from "../sound.js";
import { screens } from "./ekrany.js";

const go = new URLSearchParams(location.search).get("go"), $ = (q) => document.querySelector(q), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let shown = null, ready = false;
const apply = () => { if (shown === null) return; mute(!shown); window.pause(!shown && ready); };
addEventListener("message", (e) => {
  if (e.origin !== location.origin || !e.data || !("show" in e.data)) return;
  document.body.dataset.variant = e.data.variant; dispatchEvent(new CustomEvent("variant", { detail: e.data.variant })); shown = e.data.show; apply();
});
/** Чекає, доки умова справдиться. */
const until = async (f, ms = 9000) => { for (const end = performance.now() + ms; performance.now() < end; await sleep(80)) { const x = f(); if (x) return x; } };
/** Натискає кнопку з таким написом. */
const click = async (text) => (await until(() => [...document.querySelectorAll("button")].find((b) => b.offsetParent && b.textContent.includes(text))))?.click();
/** Натискає елемент за селектором, щойно він з'явиться. */
const tap = async (q) => (await until(() => { const e = $(q); return e && !e.hidden && e; }))?.click();
/** Торкається сцени: частки ширини й висоти від 0 до 1. */
const touch = (x, y, q = "#scene") => $(q).dispatchEvent(new PointerEvent("pointerdown", { clientX: x * innerWidth, clientY: y * innerHeight, pointerId: 9, bubbles: true }));
await screens.find(([id]) => id === go)?.[2]?.({ $, sleep, until, click, tap, touch });
await sleep(2500); ready = true; apply();
