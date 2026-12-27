// Котячі звуки, зроблені прямо в браузері, без файлів. Вмикаються лише після дотику.
let ctx, purr, noise;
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
  if (purr) return;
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
/** Шипіння: короткий різкий шум. */
export function hiss(pitch = 1) {
  try {
    start(); const t = ctx.currentTime, src = node("BufferSource", { buffer: noise }), high = node("BiquadFilter", { type: "bandpass", frequency: 4200 * pitch, Q: 0.6 }), out = node("Gain", { gain: 0 });
    chain(src, high, out, ctx.destination);
    out.gain.linearRampToValueAtTime(0.32, t + 0.04); out.gain.linearRampToValueAtTime(0.16, t + 0.3); out.gain.linearRampToValueAtTime(0, t + 0.6);
    src.start(t, Math.random()); src.stop(t + 0.65);
  } catch { /* без звуку теж добре */ }
}
/** Няв: голос, що підіймається й спадає; grumpy: коротше й нижче, ніби свариться. */
export function meow(pitch = 1, grumpy = false) {
  try {
    start(); const t = ctx.currentTime, d = grumpy ? 0.3 : 0.5, f = (grumpy ? 330 : 520) * pitch, voice = node("Oscillator", { type: "sawtooth", frequency: f }), mouth = node("BiquadFilter", { type: "bandpass", frequency: 900, Q: 2.2 }), out = node("Gain", { gain: 0 });
    voice.frequency.linearRampToValueAtTime(f * (grumpy ? 0.9 : 1.45), t + d * 0.35); voice.frequency.linearRampToValueAtTime(f * (grumpy ? 0.65 : 0.85), t + d);
    mouth.frequency.linearRampToValueAtTime(2100, t + d * 0.4); mouth.frequency.linearRampToValueAtTime(700, t + d);
    chain(voice, mouth, out, ctx.destination);
    out.gain.linearRampToValueAtTime(0.35, t + 0.06); out.gain.setValueAtTime(0.35, t + d * 0.55); out.gain.linearRampToValueAtTime(0, t + d);
    voice.start(t); voice.stop(t + d + 0.02);
  } catch { /* без звуку теж добре */ }
}
