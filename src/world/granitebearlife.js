// Granite Valley: how Bramwell carries himself, by the clock. Called each frame by granitecast.js with the bear's pose (nap, sit, tug, walk, sigh, laugh, hat) and the time `t`: it sets the rotations, scales and offsets of his
// parts, and never moves him anywhere. His weight shows in slow, eased changes (he heaves himself up from a nap or a sit, he does not snap), in the breath that lifts his chest and head, a damp nose that sniffs, now and then
// an itch (he rubs his back on the rock), a big yawn, a slow glance at the cat with a low brow and a small "hmph", and a curious tilt of the head when a pika hops close. He is always gentle: no roar, no teeth, no chase.
// Reduced motion: no sway, no sniff, no itch, no yawn, no easing: every pose is a still frame. Pure of random numbers: `t` is the only clock.
import { setSmile } from './granitebear.js';

const TAU = Math.PI * 2;
const bump = (/** @type {number} */ ph, /** @type {number} */ len) => (ph >= 0 && ph < len ? Math.sin((ph / len) * Math.PI) : 0); // 0..1..0 over the first `len` of a 0..1 cycle
const wrap = (/** @type {number} */ a) => ((a + Math.PI * 3) % TAU) - Math.PI;

/** @param {ReturnType<typeof import('./granitebear.js').drawBramwell>} B @param {boolean} reduced */
export function createBearPoser(B, reduced) {
  const calm = reduced ? 0 : 1;
  const cur = { rx: 0, hx: 0, hy: 0, hz: 0, ey: 1, br: 0 };
  const mem = { pose: '', last: -1, changed: -9, from: '', first: true };
  /** @param {{ pose: string, yaw: number, x: number, z: number }} s the bear's state @param {number} t seconds @param {{ kind: string, x: number, z: number } | null} look who he glances at (the cat or a pika), if anyone is near. Returns the extra lift (m). */
  return function pose(s, t, look) {
    const r = B.root, head = B.head, p = s.pose;
    if (p !== mem.pose) { mem.from = mem.pose; mem.pose = p; mem.changed = t; }
    const dt = mem.last < 0 ? 0 : Math.min(0.2, Math.max(0, t - mem.last));
    mem.last = t;
    const snap = reduced || mem.first || dt === 0;
    mem.first = false;
    // the breath: slower and deeper asleep
    const asleep = p === 'nap', rate = asleep ? 1.1 : 1.6, breath = Math.sin(t * rate) * calm;
    B.body.scale.y = 1 + (asleep ? 0.03 : 0.016) * breath;
    head.position.y = 1.08 + 0.012 * breath;
    let tx = 0, thx = 0, thy = 0, thz = 0, ey = 1, br = 0, lift = 0, smile = false;
    B.hat.visible = false; // the paw over his eyes: only for the gag
    B.eyes.visible = true;
    B.brow.visible = p !== 'hat'; // under the paw, his brows are hidden
    B.nose.scale.setScalar(1);
    r.rotation.z = 0;
    let mw = 1, mh = 1; // the mouth's width and height
    switch (p) {
      case 'nap': tx = -0.25; thx = 0.42; ey = 0.12; br = -0.02; break;
      case 'tug': r.rotation.z = Math.sin(t * 5) * 0.06 * calm; thx = 0.15; ey = 0.7; br = -0.02; break;
      case 'walk': r.rotation.z = Math.sin(t * 4) * 0.05 * calm; lift = Math.abs(Math.sin(t * 4)) * 0.025 * calm; break;
      case 'sigh': thx = 0.5; B.body.scale.y = 0.97 + 0.02 * breath; ey = 0.45; br = -0.035; break;
      case 'laugh': lift = Math.abs(Math.sin(t * 14)) * 0.04 * calm; thx = -0.3; ey = 0.12; br = 0.05 + 0.008 * Math.sin(t * 14) * calm; smile = true; break;
      case 'hat': B.hat.visible = true; B.eyes.visible = false; thx = 0.1; break; // a paw drawn over his eyes (the pose keeps its old name)
      default: { // sits: looks about, now and then a slow blink, a sniff, an itch, a yawn
        thy = 0.15 * Math.sin(t * 0.5) * calm;
        ey = reduced || (t * 0.37) % 1 < 0.94 ? 1 : 0.15;
        if (look && calm) {
          const want = Math.max(-0.8, Math.min(0.8, wrap(Math.atan2(look.x - s.x, look.z - s.z) - s.yaw)));
          thy = want * 0.85;
          if (look.kind === 'cat') { br = -0.022; ey = Math.min(ey, 0.72); const h = bump(((t * 0.08) % 1), 0.14); thx = 0.1 * h; B.body.scale.y += 0.03 * h; } // a side-eye, and now and then a small "hmph"
          else thz = want > 0 ? -0.12 : 0.12; // a pika: head tilted to look, nose busy
        }
        const sn = look && look.kind === 'pika' ? bump(((t * 0.6) % 1), 0.5) : bump(((t * 0.23 + 0.3) % 1), 0.14);
        const k = sn * calm;
        B.nose.scale.setScalar(1 + 0.15 * k * Math.sin(t * 38) ** 2);
        thx -= 0.1 * k;
        const itch = bump(((t * 0.05 + 0.6) % 1), 0.07) * calm;
        if (itch > 0) { r.rotation.z = Math.sin(t * 17) * 0.05 * itch; thz += Math.sin(t * 17 + 1) * 0.09 * itch; ey = Math.min(ey, 0.5); br = Math.min(br, -0.015); } // he rubs his back on the rock
        const yawn = bump(((t * 0.04 + 0.2) % 1), 0.06) * calm;
        if (yawn > 0) { thx -= 0.4 * yawn; ey = Math.min(ey, 1 - 0.9 * yawn); br = Math.max(br, 0.03 * yawn); mw = 1 + 0.6 * yawn; mh = 1 + 1.6 * yawn; smile = yawn > 0.3; } // a big slow yawn
        break;
      }
    }
    // heaving himself up from a nap or a sit: a slow lean forward and a small rise, then settled
    const u = (t - mem.changed) / 1.6;
    if (!reduced && u > 0 && u < 1 && (mem.from === 'nap' || mem.from === 'sit') && (p === 'walk' || p === 'tug')) { tx += 0.14 * Math.sin(u * Math.PI); lift += 0.035 * Math.sin(u * Math.PI); }
    const k = snap ? 1 : 1 - Math.exp(-dt * 3.2);
    cur.rx += (tx - cur.rx) * k; cur.hx += (thx - cur.hx) * k; cur.hy += (thy - cur.hy) * k; cur.hz += (thz - cur.hz) * k; cur.ey += (ey - cur.ey) * (snap ? 1 : 1 - Math.exp(-dt * 9)); cur.br += (br - cur.br) * (snap ? 1 : 1 - Math.exp(-dt * 7));
    r.rotation.x = cur.rx; head.rotation.set(cur.hx, cur.hy, cur.hz);
    B.eyes.scale.y = cur.ey; B.brow.position.y = cur.br;
    B.mouth.scale.set(mw, mh, 1);
    setSmile(B.mouth, smile);
    return lift;
  };
}
