// Котячі звуки, зроблені прямо в браузері, без файлів. Вмикаються лише після дотику.
let ctx, purr, noise, muted = false;
/** Вимкнути всі звуки гри. */
export const mute = (yes) => { muted = yes; if (yes) stopPurr(); };
function start() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  return ctx;
}
const node = (type, set) => { const n = ctx["create" + type](); for (const [k, v] of Object.entries(set)) n[k]?.setValueAtTime ? n[k].setValueAtTime(v, ctx.currentTime) : (n[k] = v); return n; };
const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0]; };
/** Муркотіння: шум, що тремтить 25 разів на секунду й «дихає». */
export function startPurr(pitch = 1) {
  if (purr || muted) return;
  try {
    start();
    const src = node("BufferSource", { buffer: noise, loop: true }), low = node("BiquadFilter", { type: "bandpass", frequency: 260 * pitch, Q: 0.7 }), tremble = node("Gain", { gain: 0.5 }), breath = node("Gain", { gain: 0.8 }), out = node("Gain", { gain: 0 });
    const t = node("Oscillator", { type: "sawtooth", frequency: 25 * pitch }), tg = node("Gain", { gain: 0.5 }), b = node("Oscillator", { type: "sine", frequency: 0.7 }), bg = node("Gain", { gain: 0.25 });
    chain(src, low, tremble, breath, out, ctx.destination); chain(t, tg, tremble.gain); chain(b, bg, breath.gain);
    out.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 0.25);
    for (const n of [src, t, b]) n.start();
    purr = { out, all: [src, t, b] };
  } catch { purr = null; }
}
export function stopPurr() {
  if (!purr) return;
  const { out, all } = purr, t = ctx.currentTime; purr = null;
  out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + 0.4);
  for (const n of all) n.stop(t + 0.45);
}
/** Готує звук під час дотику: iPhone не дає ввімкнути його згодом. */
export function wake() { if (!muted) try { start(); } catch { /* без звуку теж добре */ } }
/** Оплески м'якими лапками: багато коротких глухих ударів, густіше посередині. cats: скільки котів плеще. */
export function applause(cats = 3) {
  if (muted) return;
  try {
    start(); const t = ctx.currentTime + 0.05, out = node("Gain", { gain: 0.5 }), hands = Math.min(9, 2 + cats);
    out.connect(ctx.destination); out.gain.setValueAtTime(0.5, t + 1); out.gain.linearRampToValueAtTime(0.08, t + 1.75);
    for (let c = 0; c < hands; c++) {
      const beat = 0.17 + Math.random() * 0.06, tone = 750 + Math.random() * 900;
      for (let at = Math.random() * 0.2; at < 1.7; at += beat * (0.9 + Math.random() * 0.2)) {
        const src = node("BufferSource", { buffer: noise }), band = node("BiquadFilter", { type: "bandpass", frequency: tone, Q: 1.1 }), hit = node("Gain", { gain: 0 }), s = t + at;
        chain(src, band, hit, out);
        hit.gain.setValueAtTime(0, s); hit.gain.linearRampToValueAtTime(0.5 + Math.random() * 0.4, s + 0.004); hit.gain.exponentialRampToValueAtTime(0.001, s + 0.07);
        src.start(s, Math.random()); src.stop(s + 0.08);
      }
    }
  } catch { /* без звуку теж добре */ }
}
/** Шипіння: короткий різкий шум. */
export function hiss(pitch = 1) {
  if (muted) return;
  try {
    start(); const t = ctx.currentTime, src = node("BufferSource", { buffer: noise }), high = node("BiquadFilter", { type: "bandpass", frequency: 4200 * pitch, Q: 0.6 }), out = node("Gain", { gain: 0 });
    chain(src, high, out, ctx.destination);
    out.gain.linearRampToValueAtTime(0.32, t + 0.04); out.gain.linearRampToValueAtTime(0.16, t + 0.3); out.gain.linearRampToValueAtTime(0, t + 0.6);
    src.start(t, Math.random()); src.stop(t + 0.65);
  } catch { /* без звуку теж добре */ }
}
// f: висота, d: тривалість, up/down: як голос піднімається й спадає, rough: хрипота, wave: м'якість
const VOICES = [
  { f: 560, d: 0.5, up: 1.4, down: 0.9, wave: "triangle", loud: 1.7 }, { f: 215, d: 0.62, up: 1.25, down: 0.7, wave: "sawtooth" }, { f: 980, d: 0.26, up: 1.35, down: 1.1, wave: "square", loud: 0.6 },
  { f: 330, d: 0.55, up: 1.3, down: 0.7, wave: "sawtooth", rough: 38 }, { f: 470, d: 1.15, up: 1.6, down: 0.75, wave: "sawtooth", sing: 1 }, { f: 480, d: 0.42, up: 1.1, down: 1.75, wave: "sawtooth", trill: 1 },
];
export const purrPitch = (v) => [1.05, 0.75, 1.4, 0.85, 1, 1.15][v] ?? 1;
/** Няв обраним голосом; grumpy: коротше й нижче, ніби свариться. */
export function meow(voice = 0, grumpy = false) {
  if (muted) return;
  try {
    start(); const v = VOICES[voice] ?? VOICES[0], t = ctx.currentTime, d = grumpy ? Math.min(0.32, v.d * 0.7) : v.d, f = v.f * (grumpy ? 0.72 : 1), loud = 0.35 * (v.loud ?? 1);
    const osc = node("Oscillator", { type: v.wave, frequency: f }), mouth = node("BiquadFilter", { type: "bandpass", frequency: 700 + f * 0.6, Q: 1.8 }), body = node("Gain", { gain: 1 }), out = node("Gain", { gain: 0 });
    osc.frequency.linearRampToValueAtTime(f * (grumpy ? 0.95 : v.up), t + d * 0.38); osc.frequency.linearRampToValueAtTime(f * (grumpy ? 0.7 : v.down), t + d);
    mouth.frequency.linearRampToValueAtTime(1500 + f, t + d * 0.42); mouth.frequency.linearRampToValueAtTime(650 + f * 0.5, t + d);
    chain(osc, mouth, body, out, ctx.destination);
    const shake = (hz, depth, to) => { const l = node("Oscillator", { type: "sine", frequency: hz }), g = node("Gain", { gain: depth }); chain(l, g, to); l.start(t); l.stop(t + d + 0.05); };
    if (v.rough) shake(v.rough, 0.7, body.gain);
    if (v.sing) shake(6, f * 0.05, osc.frequency);
    if (v.trill && !grumpy) shake(24, 0.6, body.gain);
    out.gain.linearRampToValueAtTime(loud, t + 0.05); out.gain.setValueAtTime(loud, t + d * 0.6); out.gain.linearRampToValueAtTime(0, t + d);
    osc.start(t); osc.stop(t + d + 0.05);
  } catch { /* без звуку теж добре */ }
}
