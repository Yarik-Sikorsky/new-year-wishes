// Звуки гри: записи з папки sounds (звідки вони, у sounds/README.md). Вмикаються лише після дотику.
let ctx, purr, scene, muted = false;
const files = new Map(), ready = new Map();
const fetchOnce = (name) => { if (!files.has(name)) files.set(name, fetch(new URL(`../sounds/${name}.mp3`, import.meta.url)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).catch(() => { files.delete(name); return null; })); return files.get(name); };
/** Короткі звуки завантажуємо заздалегідь, щоб перший «няв» не запізнився. Музику лише тоді, коли ввімкнули приймач. */
export const preload = () => ["meow0", "meow1", "meow2", "meow3", "meow4", "meow5", "purr", "hiss", "applause", "alarm", "puff"].forEach(fetchOnce);
function start() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended" && !document.hidden) ctx.resume().catch(() => {});
  return ctx;
}
async function sample(name) {
  if (ready.has(name)) return ready.get(name);
  const bytes = await fetchOnce(name); if (!bytes) return null;
  const buffer = await new Promise((ok) => { ctx.decodeAudioData(bytes.slice(0), ok, () => ok(null))?.catch(() => {}); });
  if (buffer) ready.set(name, buffer);
  return buffer;
}
/** Грає запис; повертає те, чим його можна спинити. alive: чи ще треба, коли запис завантажився. */
async function play(name, { rate = 1, loud = 1, loop = false, attack = 0, alive = () => !muted } = {}) {
  try {
    start(); const buffer = await sample(name); if (!buffer || !alive()) return null;
    const src = ctx.createBufferSource(), out = ctx.createGain(), t = ctx.currentTime;
    src.buffer = buffer; src.playbackRate.value = rate; src.loop = loop; if (loop) { src.loopStart = 0.15; src.loopEnd = buffer.duration - 0.2; }
    out.gain.setValueAtTime(attack ? 0 : loud, t); if (attack) out.gain.linearRampToValueAtTime(loud, t + attack);
    src.connect(out); out.connect(ctx.destination); src.start();
    return { src, out, loud, stop(fade = 0.3) { const n = ctx.currentTime; out.gain.cancelScheduledValues(n); out.gain.setTargetAtTime(0, n, fade / 3); src.stop(n + fade); } };
  } catch { return null; /* без звуку теж добре */ }
}
const near = (by) => 1 + (Math.random() - 0.5) * by; // щоразу трохи інша висота, щоб не набридало
/** Вимкнути звуки котиків і тривоги. Приймач має власний вимикач. */
export const mute = (yes) => { muted = yes; if (yes) { stopPurr(); quietScene(); } };
/** Готує звук під час дотику: iPhone не дає ввімкнути його згодом. */
export function wake() { try { start(); } catch { /* без звуку теж добре */ } }
export function startPurr(pitch = 1) {
  if (purr || muted) return;
  const me = (purr = {}); play("purr", { rate: pitch, loop: true, attack: 0.25, alive: () => purr === me }).then((p) => { if (p) purr === me ? (me.on = p) : p.stop(); });
}
export function stopPurr() { purr?.on?.stop(0.45); purr = null; }
export const purrPitch = (v) => [1.05, 0.8, 1.3, 0.88, 1, 1.12][v] ?? 1;
export function hiss(pitch = 1) { if (!muted) play("hiss", { rate: pitch * near(0.08) }); }
/** Няв обраним голосом; grumpy: нижче й коротше, ніби свариться. */
export async function meow(voice = 0, grumpy = false) { if (muted) return; const m = await play("meow" + (voice in [0, 0, 0, 0, 0, 0] ? voice : 0), { rate: (grumpy ? 0.8 : 1) * near(0.07) }); if (grumpy) setTimeout(() => m?.stop(0.12), 380); }
export function applause() { if (!muted) play("applause", { rate: near(0.1) }); }
/** Тривога за вікном: далекий м'який звук, а потім глухий «пух». Сам контекст не вмикає: до першого дотику тихо. */
export function alarmSound(name) {
  if (muted || !ctx) return;
  const me = (scene ??= { all: [] }); duck(0.3);
  play(name, { loud: name === "puff" ? 0.8 : 1, alive: () => scene === me && !muted }).then((p) => p && (scene === me ? me.all.push(p) : p.stop(0.1)));
}
export function quietScene() { if (!scene) return; scene.all.forEach((p) => { try { p.stop(0.6); } catch { /* уже скінчився */ } }); scene = null; duck(1); }

/* ---------- Приймач ---------- */
const SONGS = ["song5", "song1", "song2", "song3", "song4"];
let radio = null, song = -1; // radio: { on } поки приймач увімкнено
const LOUD = 0.55;
export const radioOn = () => !!radio;
const duck = (k) => { if (radio?.on) radio.on.out.gain.setTargetAtTime(LOUD * k, ctx.currentTime, 0.5); };
/** Дотик до приймача: вмикає наступну мелодію або вимикає. Мелодії йдуть одна за одною. */
export function toggleRadio() { if (radio) return stopRadio(); radio = {}; next(radio, 0); }
export function stopRadio() { const r = radio; radio = null; if (r?.on) { r.on.src.onended = null; r.on.stop(0.5); } }
async function next(me, failed) {
  song = (song + 1) % SONGS.length;
  const p = await play(SONGS[song], { loud: LOUD * (scene ? 0.3 : 1), attack: 0.3, alive: () => radio === me });
  if (radio !== me) return p?.stop(0.1);
  if (!p) return failed < 2 ? next(me, failed + 1) : (radio = null); // немає інтернету: приймач сам вимикається
  me.on = p; p.src.onended = () => { if (radio === me) next(me, 0); };
}
// Згорнули гру: усе замовкає, повернулися: грає далі
globalThis.document?.addEventListener("visibilitychange", () => { if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });
