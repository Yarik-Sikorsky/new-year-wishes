// Звуки гри: записи з папки sounds (звідки вони, у sounds/README.md). Вмикаються лише після дотику.
let ctx, purr, scene, muted = false;
const files = new Map(), ready = new Map();
const fetchOnce = (name) => { if (!files.has(name)) files.set(name, fetch(new URL(`../sounds/${name}.mp3`, import.meta.url)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).catch(() => { files.delete(name); return null; })); return files.get(name); };
/** Скільки голосів, стільки й файлів meow0…; назви в cats.js */
export const VOICES = 12;
/** Короткі звуки завантажуємо заздалегідь, щоб перший «няв» не запізнився. Музику лише тоді, коли ввімкнули приймач. */
export const preload = () => [...Array.from({ length: VOICES }, (_, i) => "meow" + i), "purr", "hiss", "applause", "alarm", "puff", "jet", "drone"].forEach(fetchOnce);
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
export const purrPitch = (v) => [1.05, 0.8, 1.3, 0.88, 1, 1.12, 1.18, 0.95, 0.85, 1.4, 1.02, 0.7][v] ?? 1;
export function hiss(pitch = 1) { if (!muted) play("hiss", { rate: pitch * near(0.08) }); }
/** Няв обраним голосом; grumpy: нижче й коротше, ніби свариться. */
export async function meow(voice = 0, grumpy = false) { if (muted) return; const m = await play("meow" + (voice < VOICES ? voice : 0), { rate: (grumpy ? 0.8 : 1) * near(0.07) }); if (grumpy) setTimeout(() => m?.stop(0.12), 380); }
let puffed = 0;
/** М'який «пух», коли збили шахеда у грі біля вікна. Музику не стишує. Кілька збитих одразу дають один «пух»: разом вони були б удвічі гучніші й лякали б. */
export function puff() { const now = performance.now(); if (muted || now - puffed < 220) return; puffed = now; play("puff", { rate: 0.85 * near(0.2), loud: 0.9 }); }
/** Реактивний шахед пролітає: рев наростає й стихає, не гучніший за «пух». Повертає, як його спинити. */
export function roar() { let on = null, over = false; if (!muted) play("jet", { rate: near(0.1), loud: 0.9, alive: () => !muted && !over }).then((p) => (on = p)); return () => { over = true; try { on?.stop(0.35); } catch { /* уже скінчився */ } }; }
/** Постріл у тій самій грі: тихий «пах», для ракет нижчий і гучніший. */
export function shot(rate = 3, loud = 0.194) { if (!muted) play("puff", { rate: rate * near(0.2), loud }); }
/** Дрон гуде, поки летить. pitch(k): швидше летить, вище гуде; stop(): долетів. */
export function buzz() { let on = null, over = false; if (!muted) play("drone", { loop: true, attack: 0.15, alive: () => !muted && !over }).then((p) => (on = p)); return { pitch(k) { on?.src.playbackRate.setTargetAtTime(k, ctx.currentTime, 0.08); }, stop() { over = true; try { on?.stop(0.2); } catch { /* уже замовк */ } } }; }
export function applause() { if (!muted) play("applause", { rate: near(0.1) }); }
/** Тривога за вікном: далека сирена, а потім глухий «пух». Сам контекст не вмикає: до першого дотику тихо. */
export function alarmSound(name, loud = name === "puff" ? 0.8 : 1) {
  if (muted || !ctx) return;
  const me = (scene ??= { all: [] }); duck(HUSH);
  play(name, { loud, alive: () => scene === me && !muted }).then((p) => p && (scene === me ? me.all.push(p) : p.stop(0.1)));
}
export function quietScene() { if (!scene) return; scene.all.forEach((p) => { try { p.stop(0.6); } catch { /* уже скінчився */ } }); scene = null; duck(1); }

/* ---------- Приймач ---------- */
// Порядок не змінюй: у базі лежить номер мелодії. Нові додавай у кінець
export const SONGS = [["jazz", "джаз"], ["jingle", "«Джингл белз»"], ["merry", "«Мері крісмес»"]];
let radio = null, song = 0; // radio: { on, heard } поки приймач увімкнено; heard: скільки мелодій уже перемкнули
const LOUD = 0.2; // тихо, як тло: розмова за столом важливіша
const HUSH = 0; // під час тривоги музика замовкає, щоб тривогу було чути чистою, як до появи спільного приймача (власник 28.12)
export const radioOn = () => !!radio;
const duck = (k) => { if (radio?.on) radio.on.out.gain.setTargetAtTime(LOUD * k, ctx.currentTime, 0.5); };
const hushSong = (p) => { if (p) { p.src.onended = null; p.stop(0.4); } };
/** Дотик до приймача: вмикає, далі перемикає мелодії, після останньої вимикає. Повертає номер мелодії або null. */
export function toggleRadio() {
  if (radio && radio.heard >= SONGS.length) { stopRadio(); song = (song + 1) % SONGS.length; return null; }
  tune(radio ? (song + 1) % SONGS.length : song, (radio?.heard ?? 0) + 1);
  return song;
}
/** Друг перемкнув мелодію: вона вмикається в усіх за столом. Хто вимкнув «Звуки котиків», тому сама не заграє. Без жодного дотику браузер мовчить: заграє після першого. */
export function friendSong(n) {
  if (!SONGS[n] || (radio && n === song)) return;
  if (radio || !muted) tune(n, radio?.heard ?? 1); else song = n;
}
/** Мелодія, яку ввімкнули ще до вас: лише запам'ятовуємо. */
export const rememberSong = (n) => { if (!radio && SONGS[n]) song = n; };
export function stopRadio() { const r = radio; radio = null; hushSong(r?.on); }
function tune(n, heard) { stopRadio(); song = n; radio = { heard }; next(radio, 0); }
async function next(me, failed) {
  const p = await play(SONGS[song][0], { loud: LOUD * (scene ? HUSH : 1), attack: 0.3, alive: () => radio === me });
  if (radio !== me) return p?.stop(0.1);
  if (!p && failed) return (radio = null); // немає інтернету: приймач сам вимикається
  if (p) { me.on = p; p.src.onended = () => { if (radio !== me) return; song = (song + 1) % SONGS.length; next(me, 0); }; }
  else { song = (song + 1) % SONGS.length; next(me, 1); }
}
// Згорнули гру: усе замовкає, повернулися: грає далі
globalThis.document?.addEventListener("visibilitychange", () => { if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}); });
