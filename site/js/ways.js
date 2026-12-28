// Як котик-розробник дістається до банки. Щоразу інакше, по колу: олені, гірлянда, парашут. Рух і малювання виходів; сама сцена в treat.js.
import { INK } from "./paint.js";

const RAD = Math.PI / 180, BULBS = ["#ff6b57", "#ffc93c", "#2fcf9a", "#7a5cff"];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (t) => t * t * (3 - 2 * t);
const S = (g, d, f, l, c = INK) => { const p = new Path2D(d); if (f) { g.fillStyle = f; g.fill(p); } if (l) { g.lineWidth = l; g.lineCap = g.lineJoin = "round"; g.strokeStyle = c; g.stroke(p); } };
const O = (g, x, y, a, b, f, l, c = INK) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); if (f) { g.fillStyle = f; g.fill(); } if (l) { g.lineWidth = l; g.strokeStyle = c; g.stroke(); } };

/** Купол парашута над котиком, open 0…1. */
function drawDome(g, open) {
  g.save(); g.translate(150, 18); g.scale(1.05, open); S(g, "M-150,-34 L-90,104 M-52,-10 L-86,104 M52,-10 L86,104 M150,-34 L90,104", null, 3.5);
  const top = "M-160,-34 C-154,-190 154,-190 160,-34 Q132,-60 106,-34 Q80,-60 52,-34 Q0,-62 -52,-34 Q-80,-60 -106,-34 Q-132,-60 -160,-34Z"; S(g, top, "#ff6b57"); g.save(); g.clip(new Path2D(top));
  S(g, "M-106,-20 C-100,-150 -40,-170 0,-170 C-30,-150 -52,-100 -52,-20Z M106,-20 C100,-150 40,-170 0,-170 C30,-150 52,-100 52,-20Z", "#ffc93c", 4); g.restore(); S(g, top, null, 6); g.restore();
}

/** c: рух і малювання котика з treat.js. deer: вихід за оленями, він живе там. */
export function makeWays(c, deer) {
  const { at, sim, kick, spray, SIT, chain, set } = c;
  let dome = 0, cord = null, onRope = false;

  /** Парашут: вільне падіння, ривок, коли купол розкрився, далі маятник під вітром. */
  async function chute() {
    const E = SIT(); onRope = false; set({ pose: "fly" }); let cx = E.x + 96, a = -0.42, w = 0, y = -150, v = 260, vc = 0, dv = 0;
    if (!await sim((dt, t) => {
      if (t > 0.28) { dv += ((1 - dome) * 170 - dv * 11) * dt; dome = Math.max(0, dome + dv * dt); } // купол наповнюється з пружним перельотом
      v += (1500 - v * (1.2 + 9.4 * dome)) * dt; y += v * dt; const s = 0.5 + (E.s - 0.5) * clamp((y + 100) / (E.y + 100), 0, 1), near = clamp((E.y - y) / 260, 0, 1);
      const pull = (E.x - cx) * 2.6 - vc * 1.7 + Math.sin(t * 2.1) * 150 * near; vc += pull * dt; cx += vc * dt;
      const l = 390 * s; w += (-(1500 / l) * Math.sin(a) + (pull / l) * Math.cos(a) - w * (0.8 + 3.2 * (1 - near))) * dt; a += w * dt; // тіло відстає від купола
      Object.assign(at, { s, r: a / RAD, x: cx - l * Math.sin(a), y: Math.min(E.y, y - l * (1 - Math.cos(a))) }); return y >= E.y;
    })) return false;
    kick(-5); for (const q of [1, -1]) spray(at.x, E.y - 6, 14, q, 0.7); const r0 = at.r, x0 = at.x;
    if (!await sim((dt, t) => { const e = Math.min(1, t / 0.32); dome = Math.max(0, 1 - e * 1.05); at.r = r0 * (1 - soft(e)); at.x = x0 + (E.x - x0) * soft(e); return e >= 1; })) return false;
    dome = 0; return true;
  }
  /** Гірлянда розмотується, котик стрибає на неї збоку, розгойдується і з'їжджає. */
  async function rope() {
    const E = SIT(), px = E.x + 90 * E.s, N = 19, seg = (c.ground() - 6) / (N - 1); onRope = true; set({ pose: "fly" }); Object.assign(at, { x: px, y: -60, s: 0.5, r: 0 });
    cord = { seg, up: false, nodes: Array.from({ length: N }, (_, i) => ({ x: px + (i % 2 ? 9 : -9), y: -24 - (i % 3) * 5, ox: px, oy: -24, w: 1 })) }; cord.nodes[0].x = px;
    if (!await sim((dt, t) => t > 0.72)) return false;
    cord.nodes.forEach((p, i) => { p.ox += i * 0.045; }); let l = -120, v = 260, r = 0;
    if (!await sim((dt) => {
      const n = cord.nodes, s = 0.5 + (E.s - 0.5) * clamp((at.y + 40) / (E.y + 40), 0, 1), left = E.y - at.y;
      v += (left < 130 ? (170 - v) * 7 : 780 - v * 1.5) * dt; l += v * dt; const i = clamp(Math.floor(l / seg), 0, N - 2), f = clamp(l / seg - i, 0, 1), A = n[i], B = n[i + 1];
      n.forEach((p, k) => { p.w = l > 0 && (k === i || k === i + 1) ? 0.22 : 1; });
      const X = A.x + (B.x - A.x) * f, Y = l < 0 ? A.y + l : A.y + (B.y - A.y) * f; r += (clamp(-Math.atan2(B.x - A.x, Math.max(4, B.y - A.y)) / RAD, -26, 26) - r) * Math.min(1, dt * 12);
      const co = Math.cos(r * RAD), si = Math.sin(r * RAD), hx = 90 * s, hy = -173 * s; Object.assign(at, { s, r, x: X - (hx * co - hy * si), y: Y - (hx * si + hy * co) }); return at.y >= E.y || l > seg * (N - 1.2);
    })) return false;
    cord.nodes.forEach((p) => { p.w = 1; p.oy += 5; }); cord.up = true; set({ pose: "sit" }); const from = { ...at };
    if (!await sim((dt, t) => { const e = Math.min(1, t / 0.16); Object.assign(at, { r: from.r * (1 - e), x: from.x + (E.x - from.x) * e, y: from.y + (E.y - from.y) * e * e, s: from.s + (E.s - from.s) * e }); return e >= 1; })) return false;
    kick(-4.2); return true;
  }
  const go = { deer, rope, chute }; // черга, обрана власником
  return {
    count: Object.keys(go).length,
    /** Вихід за номером, далі по колу. */
    run: (n) => Object.values(go)[n](),
    clear() { cord = null; dome = 0; },
    busy: () => Boolean(cord || dome > 0.02),
    /** Шар під котиком. */
    paint(fx, dt) {
      if (cord) {
        for (let k = 0; k < 4; k++) { if (cord.up) cord.nodes[0].y -= 375 * dt; chain(cord.nodes, cord.seg, dt / 4, 2300, 0.55, 14); }
        const n = cord.nodes; fx.lineJoin = fx.lineCap = "round"; fx.strokeStyle = INK; fx.lineWidth = 4.5; fx.beginPath(); fx.moveTo(n[0].x, n[0].y);
        for (let i = 1; i < n.length - 1; i++) fx.quadraticCurveTo(n[i].x, n[i].y, (n[i].x + n[i + 1].x) / 2, (n[i].y + n[i + 1].y) / 2); fx.lineTo(n[n.length - 1].x, n[n.length - 1].y); fx.stroke();
        n.forEach((p, i) => { if (!i) return; const b = n[i - 1]; fx.save(); fx.translate(p.x, p.y); fx.rotate(Math.atan2(p.y - b.y, p.x - b.x) + ((i % 2 ? 1 : -1) * Math.PI) / 2); fx.fillStyle = INK; fx.fillRect(1, -4, 8, 8); O(fx, 15, 0, 9.5, 7, BULBS[i % 4], 3); fx.restore(); });
        if (cord.up && n[n.length - 1].y < -20) cord = null;
      }
      if (dome > 0.02) { fx.save(); fx.translate(at.x, at.y); fx.rotate(at.r * RAD); fx.scale(at.s, at.s); fx.translate(-150, -330); drawDome(fx, dome); fx.restore(); }
    },
    poses: {
      fly(g, t) { // висить на лапках: за стропи або за гірлянду
        const k = clamp(c.lag(), -22, 22), h = onRope ? [170, 216, 238, 196, 0, 242, 118] : [82, 204, 58, 120, -34, 242, 120]; c.tail(g, `M214,240 Q262,256 ${258 + k},300`);
        c.leg(g, 118, 112 + k, 280); c.leg(g, 182, 188 + k, 280); c.boot(g, 110 + k, 302, -1, 0.15); c.boot(g, 190 + k, 302, 1, -0.15); c.scarfTail(g); c.body(g, t); c.scarfLoop(g); c.arm(g, h[0], h[1], h[2], h[3], h[4]); c.arm(g, 218, 204, h[5], h[6], 34);
      },
    },
  };
}
