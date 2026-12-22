// Granite Valley slice 2: the cast at work. Bramwell (a slow bear who never moves toward the cat inside KEEP metres and never goes faster than a stroll: graniteliveplan.js createBear), the three pikas (hop between
// their own free spots, stand tall and say "eep!" when the cat comes close, then hop away), two mule deer (graze, lift their heads, walk calmly off), two jays (hop between perches, fly off at an alarm) and the marmot (lies
// on a warm rock, now and then sits up to whistle), and the trout (a leap and a ripple, resting while the jar is out). Poses and paths only: every animal is only ever calm, curious or shy. Reduced motion
// drops the sways, bobs, wing-beats, leaps and the bear's breathing, but poses hold. Seeded (mulberry32), no Math.random, no clock (the caller's dt and t).
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import * as L from './graniteliveplan.js';
import { drawPika, posePika } from './granitepika.js';
import { drawDeer, drawJay, drawMarmot, drawTrout } from './granitecritters.js';
import { drawBramwell, setSmile } from './granitebear.js';

const TAU = Math.PI * 2;
const NAP_SEAT = [1.21, 1.33, 1.03]; // how high each pika sits at the picnic nap: on the napping bear's top there (his big body is measured by a contract row), not inside him
const turn = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ max) => { let d = ((to - from + Math.PI * 3) % TAU) - Math.PI; if (d > max) d = max; if (d < -max) d = -max; return from + d; };

/** @param {{ group: THREE.Group, gy: (x: number, z: number) => number, reduced: boolean }} o */
export function createCast({ group, gy, reduced }) {
  const rnd = mulberry32(0x6b4a11);
  const bear = L.createBear();
  const B = drawBramwell();
  group.add(B.root);

  const pikas = L.PIKAS.map((def, i) => {
    const m = drawPika(def.id);
    m.body.scale.setScalar(1.6); // a little larger than life, so a child can see them (about 0.4 m)
    m.root.rotation.order = 'YXZ'; // turn to face, then lean
    group.add(m.root);
    return { def, i, m, at: 0, to: 0, x: def.spots[0].x, z: def.spots[0].z, fx: 0, fz: 0, yaw: rnd() * TAU, state: 'sit', left: 1 + rnd() * 3, u: 0, dur: 1, cool: 0, y: 0, land: 0, gagged: false };
  });
  const deer = L.DEER.map((def, i) => {
    const m = drawDeer(def.id);
    m.root.scale.setScalar(1.25);
    group.add(m.root);
    return { def, i, m, at: 0, to: 0, x: def.spots[0].x, z: def.spots[0].z, fx: 0, fz: 0, yaw: 1.2 + i, state: 'graze', left: 6 + i * 4, spd: L.DEER_GRAZE, neck: 0.9 };
  });
  const jays = L.JAYS.map((def, i) => {
    const m = drawJay(def.id);
    m.root.scale.setScalar(1.4);
    group.add(m.root);
    const p = L.JAY_PERCHES[def.order[0]];
    return { def, i, m, k: 0, x: p.x, z: p.z, y: p.y, fx: 0, fz: 0, fy: 0, tx: 0, tz: 0, ty: 0, yaw: i * 2, state: 'perch', left: 3 + i * 3, u: 0, dur: 1, flap: 0 };
  });
  const marmot = drawMarmot();
  marmot.root.scale.setScalar(1.3);
  marmot.root.position.set(L.MARMOT.x, gy(L.MARMOT.x, L.MARMOT.z) + L.MARMOT.y, L.MARMOT.z);
  group.add(marmot.root);
  const trout = [drawTrout(0), drawTrout(1)];
  trout.forEach((m) => m.scale.setScalar(2)); // a trout of about 0.6 m: a child can see the leap
  const ripples = trout.map(() => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0, depthWrite: false }));
    r.userData.noCast = true;
    r.castShadow = false;
    r.visible = false;
    return r;
  });
  group.add(...trout, ...ripples);
  trout.forEach((m) => { m.visible = false; });

  /** @type {({ x: number, z: number, y?: number, yaw: number } | undefined)[] | null} */ let pins = null; // the story's picnic (gather): where each pika is set down

  const catAt = (/** @type {{ x: number, z: number } | null} */ cat, /** @type {{ x: number, z: number }} */ p) => (cat ? Math.hypot(cat.x - p.x, cat.z - p.z) : Infinity);
  /** The jar's carrier: Nib's place during the gag (set by update, read by granitelive.js). */
  const nibCarry = { on: false, x: 0, y: 0, z: 0 };

  function poseBear(/** @type {number} */ t, /** @type {number} */ lift) {
    const s = bear.state, r = B.root, head = B.head;
    const sway = reduced ? 0 : 1;
    r.position.set(s.x, gy(s.x, s.z) + lift, s.z);
    r.rotation.set(0, s.yaw, 0);
    head.rotation.set(0, 0, 0);
    B.hat.visible = false; // the paw over his eyes: only for the gag
    B.brow.position.y = 0;
    setSmile(B.mouth, false);
    B.eyes.scale.y = 1;
    B.eyes.visible = true;
    B.body.scale.y = 1 + 0.015 * Math.sin(t * 1.6) * sway;
    switch (s.pose) {
      case 'nap': r.rotation.x = -0.25; head.rotation.x = 0.42; B.eyes.scale.y = 0.12; B.brow.position.y = -0.02; break;
      case 'tug': r.rotation.z = Math.sin(t * 5) * 0.06 * sway; head.rotation.x = 0.15; B.eyes.scale.y = 0.7; B.brow.position.y = -0.02; break;
      case 'walk': r.rotation.z = Math.sin(t * 4) * 0.05 * sway; r.position.y += Math.abs(Math.sin(t * 4)) * 0.025 * sway; break;
      case 'sigh': head.rotation.x = 0.5; B.body.scale.y = 0.97; B.eyes.scale.y = 0.45; B.brow.position.y = -0.035; break;
      case 'laugh': r.position.y += Math.abs(Math.sin(t * 14)) * 0.04 * sway; head.rotation.x = -0.3; B.eyes.scale.y = 0.12; B.brow.position.y = 0.05 + 0.008 * Math.sin(t * 14) * sway; setSmile(B.mouth, true); break;
      case 'hat': B.hat.visible = true; B.eyes.visible = false; head.rotation.x = 0.1; break; // a paw drawn over his eyes (the pose keeps its old name)
      default: head.rotation.y = 0.15 * Math.sin(t * 0.5) * sway; B.eyes.scale.y = reduced || (t * 0.37) % 1 < 0.94 ? 1 : 0.15; break; // sits, now and then a slow blink
    }
  }

  function hopTo(/** @type {(typeof pikas)[number]} */ p, /** @type {number} */ j, /** @type {number} */ speed) {
    const a = L.PIKAS[p.i].spots[j];
    p.fx = p.x; p.fz = p.z; p.to = j;
    const d = Math.hypot(a.x - p.x, a.z - p.z);
    p.dur = Math.max(0.3, d / speed);
    p.u = 0;
    p.state = 'hop';
    p.yaw = Math.atan2(a.x - p.x, a.z - p.z);
  }

  function updatePikas(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ cat, /** @type {{ gagT: number | null, puff: number }} */ st) {
    let alarm = false;
    for (const p of pikas) {
      const inGag = p.i === 0 && st.gagT !== null && st.gagT < L.LATCH_GAG.shut;
      p.cool = Math.max(0, p.cool - dt);
      const pin = pins?.[p.i];
      if (pin) { p.x = pin.x; p.z = pin.z; p.y = pin.y ?? 0; p.state = 'sit'; p.at = 0; p.left = 2; p.yaw = pin.yaw; p.m.root.visible = true; p.m.root.position.set(p.x, gy(p.x, p.z) + p.y, p.z); p.m.root.rotation.set(0, p.yaw, 0); posePika(p.m, 'sit', t, p.i, 0, 0, reduced); continue; } // the story's picnic: set down where it says
      if (inGag) { updateNib(p, st.gagT ?? 0, t); p.gagged = true; continue; }
      if (p.gagged) { p.gagged = false; p.m.root.visible = true; hopTo(p, 0, 1.4); } // the lid is shut: Nib hops home
      if (p.state === 'sit') {
        p.left -= dt;
        if (cat && p.cool <= 0 && catAt(cat, p) < L.PIKA_ALARM) { p.state = 'eep'; p.left = 1; p.cool = 7; alarm = true; p.yaw = Math.atan2(cat.x - p.x, cat.z - p.z); }
        else if (p.left <= 0) { const n = L.PIKAS[p.i].spots.length; hopTo(p, (p.at + 1 + Math.floor(rnd() * (n - 1))) % n, 1.2); }
      } else if (p.state === 'eep') {
        p.left -= dt;
        if (p.left <= 0) hopTo(p, cat ? L.pikaFlee(p.i, cat) : (p.at + 1) % L.PIKAS[p.i].spots.length, 2.2);
      } else if (p.state === 'hop') {
        p.u += dt / p.dur;
        const a = L.PIKAS[p.i].spots[p.to];
        const k = Math.min(1, p.u);
        p.x = p.fx + (a.x - p.fx) * k; p.z = p.fz + (a.z - p.fz) * k;
        p.y = reduced ? 0 : Math.abs(Math.sin(k * Math.PI * Math.max(1, Math.round(p.dur * 2.2)))) * 0.1;
        if (p.u >= 1) { p.state = 'sit'; p.at = p.to; p.x = a.x; p.z = a.z; p.y = 0; p.left = 2 + rnd() * 4; p.land = 1; }
      }
      p.land = Math.max(0, p.land - dt * 5);
      const bounce = !reduced && st.puff > 0.2 ? Math.abs(Math.sin(t * 9 + p.i * 2)) * 0.09 * st.puff : 0;
      p.m.root.position.set(p.x, gy(p.x, p.z) + p.y + bounce, p.z);
      p.m.root.rotation.y = p.yaw;
      posePika(p.m, p.state, t, p.i, p.y, p.land, reduced);
    }
    return alarm;
  }

  /** Nib in the latch gag: hidden inside the locker until the door is open, then out in the doorway with the jar, a lap of the camp, and back to the locker's front. */
  function updateNib(/** @type {(typeof pikas)[number]} */ p, /** @type {number} */ g, /** @type {number} */ t) {
    const G = L.LATCH_GAG, Lk = L.LOCKER_FRONT;
    p.m.root.visible = g >= G.open;
    let x = Lk.x, z = Lk.z, y = 0, yaw = 0;
    if (g < G.out) { y = 0.32 * Math.min(1, (g - G.open) / 0.5); } // in the doorway
    else if (g < G.lap) { const a = L.nibAlong((g - G.out) / (G.lap - G.out)); x = a.x; z = a.z; y = reduced ? 0 : a.hop; yaw = a.yaw; }
    else { const k = Math.min(1, (g - G.lap) / (G.back - G.lap)), a = L.nibAlong(0.9999); x = a.x + (Lk.x - a.x) * k; z = a.z + (Lk.z - a.z) * k; y = reduced ? 0 : Math.abs(Math.sin(k * 12)) * 0.1; yaw = Math.atan2(Lk.x - a.x, Lk.z - a.z); }
    p.x = x; p.z = z; p.y = y; p.yaw = yaw; p.state = 'sit'; p.u = 0; p.fx = x; p.fz = z; p.at = 0;
    p.m.root.position.set(x, gy(x, z) + y, z);
    p.m.root.rotation.set(0, yaw, 0);
    posePika(p.m, y > 0.01 ? 'hop' : 'sit', t, p.i, y, 0, reduced);
    nibCarry.on = g >= G.out && g < G.shut;
    nibCarry.x = x + Math.sin(yaw) * 0.13; nibCarry.z = z + Math.cos(yaw) * 0.13; nibCarry.y = gy(x, z) + y + 0.05;
  }

  function updateDeer(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ cat) {
    for (const d of deer) {
      const spots = d.def.spots, cd = catAt(cat, d);
      if (d.state === 'walk' || d.state === 'away') {
        const a = spots[d.to], dx = a.x - d.x, dz = a.z - d.z, dd = Math.hypot(dx, dz), step = d.spd * dt;
        if (dd <= step) { d.x = a.x; d.z = a.z; d.at = d.to; d.state = 'graze'; d.left = 8 + rnd() * 8; d.spd = L.DEER_GRAZE; } else { d.x += (dx / dd) * step; d.z += (dz / dd) * step; d.yaw = turn(d.yaw, Math.atan2(dx, dz), 2.5 * dt); }
      } else if (cd < L.DEER_SHY) { // a calm walk away, to the spot farthest from her
        let best = d.at, bd = -1;
        spots.forEach((s, k) => { const q = catAt(cat, s); if (q > bd) { bd = q; best = k; } });
        d.to = best; d.state = 'away'; d.spd = L.DEER_AWAY;
      } else {
        d.left -= dt;
        if (d.left <= 0 && cd > L.DEER_ALERT) { d.to = (d.at + 1 + Math.floor(rnd() * (spots.length - 1))) % spots.length; d.state = 'walk'; d.spd = L.DEER_GRAZE; }
        if (cd < L.DEER_ALERT && cat) d.yaw = turn(d.yaw, Math.atan2(cat.x - d.x, cat.z - d.z), 1.5 * dt); // she is looked at, kindly
      }
      const alert = d.state === 'graze' && cd < L.DEER_ALERT;
      const want = alert ? -0.12 : d.state === 'graze' ? 0.95 + (reduced ? 0 : 0.05 * Math.sin(t * 3 + d.i)) : 0.1;
      d.neck += (want - d.neck) * Math.min(1, dt * 3);
      d.m.neck.rotation.x = d.neck;
      d.m.root.position.set(d.x, gy(d.x, d.z) + (reduced || d.state === 'graze' ? 0 : Math.abs(Math.sin(t * 5)) * 0.015), d.z);
      d.m.root.rotation.y = d.yaw;
    }
  }

  function updateJays(/** @type {number} */ dt, /** @type {number} */ t, /** @type {boolean} */ alarm) {
    for (const j of jays) {
      const order = j.def.order;
      if (j.state === 'perch') {
        j.left -= dt;
        if (j.left <= 0 || (alarm && j.left < 5)) {
          const from = L.JAY_PERCHES[order[j.k % order.length]], to = L.JAY_PERCHES[order[(j.k + 1) % order.length]];
          j.fx = from.x; j.fz = from.z; j.fy = from.y; j.tx = to.x; j.tz = to.z; j.ty = to.y;
          j.dur = Math.max(0.6, Math.hypot(to.x - from.x, to.z - from.z) / 3.2);
          j.u = 0; j.state = 'fly';
          j.yaw = Math.atan2(to.x - from.x, to.z - from.z);
        }
      } else {
        j.u += dt / j.dur;
        const k = Math.min(1, j.u);
        j.x = j.fx + (j.tx - j.fx) * k; j.z = j.fz + (j.tz - j.fz) * k;
        j.y = j.fy + (j.ty - j.fy) * k + Math.sin(k * Math.PI) * 0.7;
        if (j.u >= 1) { j.state = 'perch'; j.k++; j.left = 5 + rnd() * 5; j.x = j.tx; j.z = j.tz; j.y = j.ty; j.yaw += rnd() * 2 - 1; }
      }
      const flying = j.state === 'fly';
      j.m.wings.scale.set(flying ? 1 : 0.4, flying ? (reduced ? 0.7 : 0.4 + 0.8 * Math.abs(Math.sin(t * 40 + j.i))) : 0.7, 1);
      j.m.root.position.set(j.x, gy(j.x, j.z) + j.y, j.z);
      j.m.root.rotation.set(flying ? -0.25 : 0, j.yaw, 0);
    }
  }

  function updateMarmot(/** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ cat) {
    const ph = t % L.MARMOT.whistleEvery, up = ph < 3.2 ? Math.sin(Math.min(1, ph / 0.6) * Math.PI / 2) * (1 - Math.max(0, (ph - 2.6) / 0.6)) : 0;
    const r = marmot.root;
    r.rotation.x = -0.85 * up;
    r.position.y = gy(L.MARMOT.x, L.MARMOT.z) + L.MARMOT.y + 0.06 * up;
    if (cat && catAt(cat, L.MARMOT) < 14) r.rotation.y = Math.atan2(cat.x - L.MARMOT.x, cat.z - L.MARMOT.z);
  }

  function updateTrout(/** @type {number} */ t, /** @type {boolean} */ rest) {
    const leaps = L.troutLeaps(t, rest || reduced);
    leaps.forEach((l, i) => {
      const m = trout[i], r = ripples[i];
      m.visible = l.phase >= 0;
      if (m.visible) { m.position.set(l.x, gy(l.x, l.z) + 0.05 + l.y, l.z); m.rotation.set(Math.cos(l.phase * Math.PI) * -0.8, i * 1.7, 0); }
      r.visible = l.ripple >= 0;
      if (r.visible) { r.position.set(l.x, gy(l.x, l.z) + 0.07, l.z); r.scale.setScalar(0.2 + l.ripple * 1.7); /** @type {THREE.MeshBasicMaterial} */ (r.material).opacity = 0.7 * (1 - l.ripple); }
    });
  }

  return {
    /** The story's picnic on the lookout: `picnic` sets them round the cloth, `nap` lies Bramwell down with the three pikas on and by him, null sends them back to their day. */
    gather(/** @type {'picnic' | 'nap' | null} */ mode) {
      if (!mode) { bear.pin(null); pins = null; return; }
      const spots = mode === 'nap' ? L.PICNIC.nap : L.PICNIC.pikas;
      bear.pin(L.PICNIC.bear, mode === 'nap' ? 'nap' : 'sit');
      pins = spots.map((p, i) => ({ x: p.x, z: p.z, y: mode === 'nap' ? NAP_SEAT[i] ?? 1.1 : 0, yaw: Math.atan2(L.PICNIC.bear.x - p.x, L.PICNIC.bear.z - p.z) + (mode === 'nap' ? 0.6 * i : 0) }));
    },
    bear, nibCarry, parts: { bear: B, pikas, deer, jays, marmot, trout, ripples },
    /** Is any trout in view right now (the contract: never while the jar is out)? */
    get troutShown() { return trout.some((m) => m.visible); },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ cat, /** @type {{ gagT: number | null, puff: number, lift: number }} */ st) {
      nibCarry.on = false;
      bear.update(dt, cat);
      poseBear(t, st.lift);
      const alarm = updatePikas(dt, t, cat, st);
      updateDeer(dt, t, cat);
      updateJays(dt, t, alarm);
      updateMarmot(t, cat);
      updateTrout(t, st.gagT !== null || pins !== null); // (the spread is out at the picnic: the trout rest then too)
    },
    dispose() {
      group.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); m.geometry?.dispose?.(); const mat = /** @type {THREE.Material | undefined} */ (m.material); if (mat && mat.type === 'MeshBasicMaterial') mat.dispose(); });
    },
  };
}
