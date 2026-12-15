// =============================================================================
// THE REEF: BEAUTY PASS 3 ("the place reacts to her and lives"). No mesh and no caster is added: one pooled Points (reef:react, one draw, hidden on the
// bare rung by the shared Points gate) and a few edits of the seabed's existing tuft instances.
//   * SAND PUFFS: a paw on the sand (or a low swim) lifts a pale puff that rises, grows and thins out;
//   * ANEMONES CLOSE when she brushes one (the real tuft instance squashes shut, a bubble or two rise) and open again a few seconds after she has gone;
//   * PIP, a small gold-and-coral fish that follows her a little: it drifts after her at a lag, bobs, hangs back when she sprints, and trails a short comet;
//   * the PEARL NOOK: a faint twinkle in the sand far from the path; come within arm's reach and it pops into a ring of sparkles and a soft two-note chime
//     (once, and again only after she has been away from it);
//   * the shoals NOTICE her (beauty pass 2's code, drawShoal): within nine metres the fish flash their sides and drift a little toward her before they scatter.
// Everything is tied to what she does. Draws no random number and reads no clock (hashes of slot and moment). Reduced motion: no puffs, no follower,
// no anemone squash, the nook only twinkles still and a brush gives a still ring of sparkles. Lite rung: fewer puffs. Nothing here is a rule.
// =============================================================================

import * as THREE from 'three';
import * as P from './reefplan.js';
import { makeGlow } from './reefbeauty2.js';
import { solidDisc } from './reefbeauty4.js';
import { scatterTufts } from './reefdecor.js';
import { hash01 } from './reefcritters.js';

const SALT = 0x72656633;
const H = (/** @type {number} */ i, /** @type {number} */ k) => hash01(i + k * 1013, SALT);

export const PUFF = Object.freeze({ pool: 20, life: 1.5, gap: 0.2, minSpeed: 0.7 });
export const SPARK = Object.freeze({ pool: 22, life: 1.7 });
export const BUBS = Object.freeze({ pool: 10, life: 1.8 });
export const PIP = Object.freeze({ tail: 4, lag: 3.2, away: 1.5, calm: 5, bob: 0.25 });
export const NOOK = Object.freeze({ x: -17, z: 30, lift: 0.55, reach: 1.6, rearm: 4.5, see: 14 });
export const BRUSH = Object.freeze({ reach: 0.95, shut: 0.65, closeRate: 5, openRate: 0.22, scan: 7 });

// where slot ranges start in the one pool
const A = PUFF.pool; const B = A + SPARK.pool; const C = B + BUBS.pool; // C: Pip's head, then its comet, then the nook's twinkle
const PH = C; const PT = C + 1; const NK = PT + PIP.tail; const N = NK + 1;

/** @param {{ scene: THREE.Scene, reducedMotion?: boolean, rung?: string, audio?: { getContext?: () => AudioContext | null, isMuted?: () => boolean, getMaster?: () => AudioNode | null } | null }} o */
export function createReefBeauty3({ scene, reducedMotion = false, rung = 'high', audio = /** @type {{ getContext?: () => AudioContext | null, isMuted?: () => boolean, getMaster?: () => AudioNode | null } | null} */ (null) }) {
  const lite = rung === 'lite';
  const pts = makeGlow(N, 0.3, 24);
  pts.name = 'reef:react';
  const pp = pts.geometry.attributes.position; const pc = pts.geometry.attributes.color; const ps = pts.geometry.attributes.aS;
  const age = new Float32Array(N).fill(99);
  const vel = new Float32Array(N * 3);
  const life = new Float32Array(N).fill(1);
  const kind = new Uint8Array(N); // 0 puff, 1 spark, 2 bubble
  scene.add(pts);
  // pass 5: the sand puffs and Pip are drawn with a normal blend (their own pool, a soft round disc and a real alpha): added to bright sand they washed toward white
  const NS = PUFF.pool + 1 + PIP.tail;
  const soft = makeGlow(NS, 0.3, 24); soft.name = 'reef:react:solid';
  soft.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NS * 4), 4));
  soft.material.blending = THREE.NormalBlending; soft.material.map = solidDisc();
  const qp = soft.geometry.attributes.position; const qc = soft.geometry.attributes.color; const qs = soft.geometry.attributes.aS;
  for (let i = 0; i < NS; i++) qs.setX(i, 0);
  scene.add(soft);

  const nook = { y: P.reefY(NOOK.x, NOOK.z) + NOOK.lift, armed: true, pops: 0, sparks: 0 };
  let nextPuff = 0; let nextSpark = 0; let nextBub = 0; let clock = 0; let puffClock = 0; let puffs = 0;
  const last = new THREE.Vector3(); let haveLast = false;
  let sparkTint = [1, 0.9, 0.6];

  const emit = (/** @type {number} */ slot, /** @type {number} */ k, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ vx, /** @type {number} */ vy, /** @type {number} */ vz, /** @type {number} */ l) => {
    age[slot] = 0; kind[slot] = k; life[slot] = l; pp.setXYZ(slot, x, y, z);
    vel[slot * 3] = vx; vel[slot * 3 + 1] = vy; vel[slot * 3 + 2] = vz;
  };

  // ---- anemones: the instances of reef:tufts that are anemones, with how shut each is
  const tufts = /** @type {THREE.InstancedMesh | undefined} */ (scene.getObjectByName('reef:tufts'));
  const list = scatterTufts();
  const anems = /** @type {{ i: number, t: ReturnType<typeof scatterTufts>[number], c: number, y: number, dirty: boolean }[]} */ ([]);
  list.forEach((t, i) => { if (t.anem && (!lite || !t.half)) anems.push({ i, t, c: 0, y: P.reefY(t.x, t.z) - 0.03, dirty: false }); });
  const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const eu = new THREE.Euler(); const pos = new THREE.Vector3(); const sc = new THREE.Vector3();
  let closes = 0; let shutNow = 0;
  const setAnem = (/** @type {(typeof anems)[number]} */ a) => {
    eu.set(0, a.t.yaw, 0); q.setFromEuler(eu);
    pos.set(a.t.x, a.y, a.t.z);
    const w = a.t.w * (1 - 0.35 * a.c); sc.set(w, a.t.h * (1 - BRUSH.shut * a.c), w);
    m4.compose(pos, q, sc);
    /** @type {THREE.InstancedMesh} */ (tufts).setMatrixAt(a.i, m4);
  };
  const stepAnemones = (/** @type {number} */ dt, /** @type {THREE.Vector3} */ cat) => {
    if (!tufts || reducedMotion) return;
    let touched = false; shutNow = 0;
    for (const a of anems) {
      const dx = a.t.x - cat.x; const dz = a.t.z - cat.z;
      const near = cat && Math.abs(dx) < BRUSH.scan && Math.abs(dz) < BRUSH.scan;
      const brushed = near && Math.hypot(dx, dz) < BRUSH.reach + a.t.w * 0.15 && cat.y < a.y + 1.0;
      if (!brushed && a.c <= 0) continue;
      const was = a.c;
      a.c = brushed ? Math.min(1, a.c + dt * BRUSH.closeRate) : Math.max(0, a.c - dt * BRUSH.openRate);
      if (was < 0.5 && a.c >= 0.5 && brushed) {
        closes++;
        for (let b = 0; b < 2; b++) { const s = nextBub; nextBub = (nextBub + 1) % BUBS.pool; emit(B + s, 2, a.t.x + (H(closes + b, 1) - 0.5) * 0.3, a.y + 0.3, a.t.z + (H(closes + b, 2) - 0.5) * 0.3, 0, 0.5 + 0.3 * H(closes + b, 3), 0, BUBS.life); }
      }
      if (a.c > 0.5) shutNow++;
      setAnem(a); touched = true;
    }
    if (touched) tufts.instanceMatrix.needsUpdate = true;
  };

  // ---- Pip, the follower: a head and a short comet of where it has been
  const pip = new THREE.Vector3(); let pipReady = false; const trailPos = /** @type {THREE.Vector3[]} */ ([]); let trailT = 0;
  for (let k = 0; k < PIP.tail; k++) trailPos.push(new THREE.Vector3());
  const stepPip = (/** @type {number} */ dt, /** @type {THREE.Vector3} */ cat, /** @type {number} */ speed) => {
    if (!pipReady) { pip.set(cat.x - 1.5, cat.y + 0.7, cat.z - 1.5); trailPos.forEach((v) => v.copy(pip)); pipReady = true; }
    const bob = Math.sin(clock * 2.1) * PIP.bob;
    const sx = Math.sin(clock * 0.45) * 1.1; const sz = Math.cos(clock * 0.45) * 1.1;
    const ground = P.reefY(cat.x, cat.z);
    const tx = cat.x + sx; const tz = cat.z + sz; const ty = Math.max(ground + 0.7, cat.y + 0.75) + bob;
    const sprint = speed > 4.5; // she bolts: the little fish hangs back (it will catch up)
    const rate = Math.min(1, dt * (sprint ? 0.7 : PIP.lag));
    pip.x += (tx - pip.x) * rate; pip.y += (ty - pip.y) * rate; pip.z += (tz - pip.z) * rate;
    pip.y = Math.max(pip.y, P.reefY(pip.x, pip.z) + 0.3);
    trailT += dt;
    if (trailT > 0.11) { trailT = 0; for (let k = PIP.tail - 1; k > 0; k--) trailPos[k].copy(trailPos[k - 1]); trailPos[0].copy(pip); }
    const sh = 0.75 + 0.25 * Math.sin(clock * 5);
    qp.setXYZ(PUFF.pool, pip.x, pip.y, pip.z); qc.setXYZW(PUFF.pool, 1.0, 0.45, 0.1, 0.85 * sh); qs.setX(PUFF.pool, 2.6);
  };
  const writePip = (/** @type {boolean} */ on) => {
    for (let k = 0; k < PIP.tail; k++) {
      const s = PT + k;
      const v = trailPos[k];
      const q = PUFF.pool + 1 + k;
      qp.setXYZ(q, v.x, v.y, v.z);
      const f = on ? (1 - k / PIP.tail) * 0.6 : 0;
      qc.setXYZW(q, 1.0, 0.5, 0.15, f); qs.setX(q, 1.8 - k * 0.35);
    }
    if (!on) qc.setW(PUFF.pool, 0);
  };

  const chime = () => {
    try {
      if (!audio || typeof audio.getContext !== 'function' || audio.isMuted?.()) return;
      const ac = audio.getContext(); if (!ac?.createOscillator || !ac.createGain) return;
      const dest = audio.getMaster?.() ?? ac.destination; const now = ac.currentTime;
      [[0, 784], [0.16, 1175]].forEach(([d, hz]) => {
        const o = ac.createOscillator(); const g = ac.createGain();
        o.type = 'sine'; o.frequency.value = hz;
        g.gain.setValueAtTime(0.0001, now + d); g.gain.exponentialRampToValueAtTime(0.05, now + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + d + 1.0);
        o.connect(g); g.connect(dest); o.start(now + d); o.stop(now + d + 1.1);
      });
    } catch { /* sound is never needed */ }
  };
  const pop = () => {
    nook.pops++; nook.armed = false;
    for (let s = 0; s < SPARK.pool; s++) {
      const a = (s / SPARK.pool) * 6.2832 + H(s, 4); const sp = 0.7 + 0.6 * H(s, 5);
      emit(A + s, 1, NOOK.x, nook.y, NOOK.z, reducedMotion ? 0 : Math.cos(a) * sp, reducedMotion ? 0 : 0.4 + 0.5 * H(s, 6), reducedMotion ? 0 : Math.sin(a) * sp, SPARK.life);
      if (reducedMotion) pp.setXYZ(A + s, NOOK.x + Math.cos(a) * 0.6, nook.y + 0.2 * Math.sin(a * 2), NOOK.z + Math.sin(a) * 0.6);
    }
    nook.sparks += SPARK.pool;
    chime();
  };

  const api = {
    points: pts, soft, counts: { slots: N, anemones: anems.length },
    get state() { return { pops: nook.pops, puffs, closes, shut: shutNow, armed: nook.armed }; },
    // pass 6: a pounce lands at (x, z): a ring of sand puffs, and every anemone within a metre and a half shuts at once (they open again as after a brush)
    pounceAt(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
      if (reducedMotion) return 0;
      const ground = P.reefY(x, z);
      for (let b = 0; b < (lite ? 4 : 7); b++) {
        const s = nextPuff; nextPuff = (nextPuff + 1) % PUFF.pool; puffs++; const a = (b / 7) * 6.2832 + H(puffs, 6);
        emit(s, 0, x + Math.cos(a) * 0.25, ground + 0.08, z + Math.sin(a) * 0.25, Math.cos(a) * 0.45, 0.25 + 0.15 * H(puffs, 4), Math.sin(a) * 0.45, PUFF.life);
      }
      let shut = 0;
      if (tufts) for (const a of anems) if (Math.hypot(a.t.x - x, a.t.z - z) < 1.5 && y < a.y + 1.2) { a.c = 1; shut++; closes++; setAnem(a); }
      if (shut) /** @type {THREE.InstancedMesh} */ (tufts).instanceMatrix.needsUpdate = true;
      return shut;
    },
    update(/** @type {number} */ dt, /** @type {THREE.Vector3 | null | undefined} */ cat, swimming = false, camera = null) {
      dt = Math.max(0, Math.min(dt, 0.5)) || 0;
      clock += dt;
      if (cat) {
        const speed = haveLast ? last.distanceTo(cat) / Math.max(dt, 1e-3) : 0;
        last.copy(cat); haveLast = true;
        const ground = P.reefY(cat.x, cat.z);
        // sand puffs (a paw on the sand, or a swim low over it)
        puffClock += dt;
        if (!reducedMotion && speed > PUFF.minSpeed && cat.y < ground + 0.9 && puffClock > PUFF.gap * (lite ? 1.8 : 1)) {
          puffClock = 0; puffs++;
          const s = nextPuff; nextPuff = (nextPuff + 1) % PUFF.pool;
          emit(s, 0, cat.x + (H(puffs, 1) - 0.5) * 0.4, ground + 0.08, cat.z + (H(puffs, 2) - 0.5) * 0.4, (H(puffs, 3) - 0.5) * 0.25, 0.22 + 0.15 * H(puffs, 4), (H(puffs, 5) - 0.5) * 0.25, PUFF.life);
        }
        stepAnemones(dt, cat);
        if (!reducedMotion) stepPip(dt, cat, speed);
        // the pearl nook
        const dn = Math.hypot(cat.x - NOOK.x, cat.z - NOOK.z);
        if (nook.armed && dn < NOOK.reach && Math.abs(cat.y - nook.y) < 2.2) pop();
        else if (!nook.armed && dn > NOOK.rearm) nook.armed = true;
        sparkTint = [1, 0.85 + 0.1 * Math.sin(clock), 0.7];
        const nearNook = dn < NOOK.see;
        const tw = nook.armed && nearNook ? (reducedMotion ? 0.45 : 0.25 + 0.3 * Math.max(0, Math.sin(clock * 1.7))) : 0;
        pp.setXYZ(NK, NOOK.x, nook.y, NOOK.z); pc.setXYZ(NK, tw, tw * 0.95, tw * 0.8); ps.setX(NK, 1.3);
      }
      writePip(!!cat && !reducedMotion && pipReady);
      // pool particles
      for (let s = 0; s < C; s++) {
        if (age[s] > life[s]) { pc.setXYZ(s, 0, 0, 0); if (s < PUFF.pool) qc.setW(s, 0); continue; }
        age[s] += dt;
        const u = Math.min(1, age[s] / life[s]);
        const o = s * 3;
        pp.setXYZ(s, pp.getX(s) + vel[o] * dt, pp.getY(s) + vel[o + 1] * dt, pp.getZ(s) + vel[o + 2] * dt);
        const fade = (1 - u) * Math.min(1, age[s] * 6);
        if (kind[s] === 0) { pc.setXYZ(s, 0, 0, 0); qp.setXYZ(s, pp.getX(s), pp.getY(s), pp.getZ(s)); qc.setXYZW(s, 0.93, 0.86, 0.66, 0.5 * fade); qs.setX(s, 2.5 + 4 * u); }
        else if (kind[s] === 1) { const tw = 0.6 + 0.4 * Math.sin(age[s] * 14 + s); pc.setXYZ(s, sparkTint[0] * fade * tw, sparkTint[1] * fade * tw, sparkTint[2] * fade * tw); ps.setX(s, 0.9 + 0.5 * H(s, 7)); }
        else { pc.setXYZ(s, 0.55 * fade, 0.8 * fade, 0.85 * fade); ps.setX(s, 0.8 + 0.6 * H(s, 8)); }
      }
      pp.needsUpdate = true; pc.needsUpdate = true; ps.needsUpdate = true; qp.needsUpdate = true; qc.needsUpdate = true; qs.needsUpdate = true;
    },
    dispose() {
      scene.remove(pts); pts.geometry.dispose(); pts.material.dispose(); scene.remove(soft); soft.geometry.dispose(); soft.material.dispose();
      if (tufts) { for (const a of anems) if (a.c > 0) { a.c = 0; setAnem(a); } tufts.instanceMatrix.needsUpdate = true; }
    },
  };
  return api;
}
