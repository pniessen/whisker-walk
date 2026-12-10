// =============================================================================
// THE REEF: ITS FRIENDLY SEA LIFE ON A WALK. The seals, the octopuses and the dolphin family (world/reefseals.js is their plans and poses, reefsealsparts.js
// their drawing): four draws (the three soups and the rocks). Everything is a pure function of the clock this life adds up from the walk's own dt and of two
// slow points that lag her; nothing here is a rule, none of it touches what she owns, and none of it ever comes at her. Under reduced motion it is drawn once
// at time zero and stays (an octopus alone still steps back when she comes close, as a still picture: it redraws only when that changes).
// The animals are also photo and journal subjects: `spottable` is the list the walk reads (src/game/photo.js, src/game/interactions.js).
// =============================================================================
import * as THREE from 'three';
import { phrase } from '../clanphrases.js';
import * as S from './reefseals.js';
import * as D from './reefsealsparts.js';
import { reefY, REEF_SPAWN } from './reefplan.js';
import './reeflifewords.js';

// createReefSealsLife({ scene, reducedMotion, tier }) -> { update(dt, t, catPos, camera), dispose(), spottable, counts }
/** @param {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { shadows?: boolean, name?: string, rung?: number } | null }} opts */
export function createReefSealsLife({ scene, reducedMotion = false, tier = null }) {
  const rung = S.lifeRung(tier);
  const cnt = S.LIFE_COUNT[rung];
  const swimmers = S.SEALS.filter((s) => s.kind === 'swim').slice(0, cnt.swimmers);
  const sleeper = cnt.sleeper ? S.SEALS.find((s) => s.kind === 'sleep') : null;
  const octos = S.OCTOPI.slice(0, cnt.octopuses);
  const dolphins = S.DOLPHINS.slice(0, cnt.dolphins);
  const spawn = /** @type {{ x: number, z: number }} */ ({ x: REEF_SPAWN.x, z: REEF_SPAWN.z });
  const anchor = { ...spawn }; // the point the seals circle: a slow lag behind her
  const anchor2 = { ...spawn }; // the dolphins' loop's middle: a slower one
  let cat = /** @type {{ x: number, z: number } | null} */ (null);
  let clock = 0;
  let started = false;
  let drawnOnce = false;
  const hides = octos.map(() => 0);
  const pose = /** @type {{ x: number, y: number, z: number, yaw: number }} */ ({}); const octoPose = { tone: [0, 0, 0] };
  const spottable = /** @type {{ type: string, label: string, pos: THREE.Vector3, range: number }[]} */ ([]);
  /** @param {string} type @param {string} label @param {number} range */
  const mk = (type, label, range) => { const e = { type, label, pos: new THREE.Vector3(), range }; spottable.push(e); return e; };
  const sealSpots = swimmers.map(() => mk('rfseal', phrase('reef.life.seal'), 6));
  const sleepSpot = sleeper ? mk('rfseal', phrase('reef.life.seal'), 6) : null;
  const octoSpots = octos.map(() => mk('rfoctopus', phrase('reef.life.octopus'), 6));
  const dolSpots = dolphins.map(() => mk('rfdolphin', phrase('reef.life.dolphin'), 12));

  const seals = new D.Soup(); const octo = new D.Soup(); const dol = new D.Soup(); const rocks = new D.Soup(20000);
  // The rides (world/reefsealride.js): who holds each swimmer ('me' or 'friend'), the point a ridden seal circles instead (her steering moves it; after the hop
  // off it eases back to the walk's own over a few seconds), and where each swimmer is as drawn this frame.
  const held = swimmers.map(() => /** @type {string | null} */ (null));
  const own = swimmers.map(() => ({ x: 0, z: 0, k: 0, x0: 0, z0: 0 }));
  const seen = swimmers.map(() => ({ x: 0, y: 0, z: 0, yaw: 0, size: 1 }));
  scene.userData.reefSeals = seen; // the poses as drawn this frame: the Winter Lights collars follow them (world/holidaydecor.js)
  const mixed = { x: 0, z: 0 };
  let lens = /** @type {{ x: number, y: number, z: number } | null} */ (null); // the camera: a free seal swims over the line from it to her (S.viewLift)
  const lifts = swimmers.map(() => /** @type {number | null} */ (null));
  const drawSeals = (d = 0) => {
    seals.begin();
    swimmers.forEach((s, i) => {
      const o = own[i];
      const a = o.k > 0 ? (mixed.x = anchor.x + (o.x - anchor.x) * o.k, mixed.z = anchor.z + (o.z - anchor.z) * o.k, mixed) : anchor;
      S.sealPose(s, clock, a, held[i] === 'me' ? null : cat, pose, held[i] === 'me');
      const up = held[i] ? 0 : S.viewLift(pose, cat, lens);
      lifts[i] = lifts[i] === null || held[i] === 'me' ? (lens ? up : null) : lifts[i] + (up - lifts[i]) * (1 - Math.exp(-d / 0.25)); // (the first is taken whole)
      pose.y += lifts[i] ?? 0;
      D.drawSeal(seals, s, pose); sealSpots[i].pos.set(pose.x, pose.y, pose.z);
      const v = seen[i]; v.x = pose.x; v.y = pose.y; v.z = pose.z; v.yaw = pose.yaw; v.size = s.size;
    });
    if (sleeper) { S.sleeperPose(sleeper, clock, pose); D.drawSeal(seals, sleeper, pose, true); /** @type {NonNullable<typeof sleepSpot>} */ (sleepSpot).pos.set(pose.x, pose.y, pose.z); }
  };
  const drawOctos = () => {
    octo.begin();
    octos.forEach((o, i) => {
      S.octopusPose(o, clock, hides[i], octoPose);
      D.drawOctopus(octo, o, octoPose, clock, reefY);
      const m = S.denMouth(o); octoSpots[i].pos.set(m.x, reefY(m.x, m.z) + 0.5, m.z);
    });
  };
  const drawDolphins = () => {
    dol.begin();
    dolphins.forEach((d, i) => { S.dolphinPose(d, clock, anchor2, pose); D.drawDolphin(dol, d, pose, d.role === 'calf'); dolSpots[i].pos.set(pose.x, pose.y, pose.z); });
  };
  drawSeals(); drawOctos(); drawDolphins();
  rocks.begin(); D.drawRocks(rocks, S.OCTOPI, S.SEAL_ROCK, reefY);
  const made = [seals, octo, dol, rocks].map((soup, i) => { soup.fit(); const sm = D.soupMesh(soup, ['reef:seals', 'reef:octopuses', 'reef:dolphins', 'reef:lifeRocks'][i]); scene.add(sm.mesh); return sm; });
  /** @param {number} i @param {InstanceType<typeof D.Soup>} soup */
  const commit = (i, soup) => { const m = made[i]; m.att.position.needsUpdate = true; m.att.normal.needsUpdate = true; m.att.color.needsUpdate = true; m.geo.setDrawRange(0, soup.k); };
  [seals, octo, dol, rocks].forEach((soup, i) => commit(i, soup));

  /** @param {{ id: number, x: number, z: number, yaw: number }} o */
  const hideTarget = (o) => {
    const jh = scene.userData.reefJob?.octo?.[o.id]?.hide; // a place job (reefstorylife.js) may hold an octopus in or out of its den; null: its own shyness
    if (jh !== null && jh !== undefined) return jh;
    if (!cat) return 0;
    const m = S.denMouth(o);
    return S.smooth((2.0 - Math.hypot(cat.x - m.x, cat.z - m.z)) / 0.7); // all the way back by 1.3 m, not at all past 2 m
  };
  const MAX_DRIFT = 9; // how far her steering may take a seal's circle from where the ride began
  const ride = {
    count: swimmers.length,
    /** @param {number} i */
    pose: (i) => seen[i],
    /** @param {number} i */
    holder: (i) => held[i],
    // the free seal nearest to her within `reach` (horizontal) and 3 m (up or down), or -1
    /** @param {{ x: number, y: number, z: number }} c @param {number} reach */
    near(c, reach) {
      let best = -1; let bd = reach;
      for (let i = 0; i < swimmers.length; i++) {
        if (held[i]) continue;
        const v = seen[i];
        if (Math.abs(c.y - v.y) > 3) continue;
        const d = Math.hypot(c.x - v.x, c.z - v.z);
        if (d <= bd) { best = i; bd = d; }
      }
      return best;
    },
    /** @param {number} i @param {string} who */
    hold(i, who) {
      if (i < 0 || i >= swimmers.length || held[i]) return false;
      held[i] = who;
      if (who === 'me') { const o = own[i]; o.x = o.x0 = anchor.x; o.z = o.z0 = anchor.z; o.k = 1; }
      return true;
    },
    /** @param {number} i @param {string} [who] */
    release(i, who) {
      if (i < 0 || i >= swimmers.length || !held[i] || (who && held[i] !== who)) return false;
      held[i] = null;
      return true;
    },
    /** @param {number} i @param {number} ix @param {number} iz @param {number} dt */
    steer(i, ix, iz, dt) {
      if (held[i] !== 'me') return;
      const o = own[i];
      o.x += ix * 2.2 * dt; o.z += iz * 2.2 * dt;
      const dx = o.x - o.x0; const dz = o.z - o.z0; const d = Math.hypot(dx, dz);
      if (d > MAX_DRIFT) { o.x = o.x0 + dx * MAX_DRIFT / d; o.z = o.z0 + dz * MAX_DRIFT / d; }
    },
    get busy() { return held.some((h) => h === 'me') || own.some((o) => o.k > 0); },
  };
  const counts = { rung, seals: swimmers.length + (sleeper ? 1 : 0), octopuses: octos.length, dolphins: dolphins.length, meshes: 4 };
  return {
    counts,
    ride,
    spottable,
    /** @param {number} [dt] @param {number} [t] @param {{ x: number, z: number } | null} [catPos] @param {{ x: number, y: number, z: number, position?: { x: number, y: number, z: number } } | null} [camera] */
    update(dt, t, catPos, camera) {
      const dtn = /** @type {number} */ (dt); const d = dtn > 0 ? Math.min(dtn, 1) : 0;
      if (catPos) cat = catPos;
      lens = camera?.position ?? camera ?? null;
      if (!started && cat) { started = true; anchor.x = anchor2.x = cat.x; anchor.z = anchor2.z = cat.z; }
      for (let i = 0; i < own.length; i++) {
        if (held[i] === 'me' || own[i].k <= 0) continue;
        own[i].k = Math.max(0, own[i].k - d / 3); // after the hop off its circle eases back to the walk's
      }
      if (reducedMotion && ride.busy) { clock += d; drawSeals(d); commit(0, seals); return; } // a ridden seal moves even then; the rest stay a picture
      if (reducedMotion) {
        // one picture: drawn once on the first frame she is known, then only the octopus's step back when she is near
        let changed = false;
        octos.forEach((o, i) => { const h = hideTarget(o) > 0.5 ? 1 : 0; if (h !== hides[i]) { hides[i] = h; changed = true; } });
        if (started && !drawnOnce) { drawnOnce = true; drawSeals(); drawDolphins(); drawOctos(); commit(0, seals); commit(2, dol); commit(1, octo); } else if (changed) { drawOctos(); commit(1, octo); }
        return;
      }
      clock += d;
      if (cat) {
        const k1 = 1 - Math.exp(-d / 5); const k2 = 1 - Math.exp(-d / 10);
        anchor.x += (cat.x - anchor.x) * k1; anchor.z += (cat.z - anchor.z) * k1;
        anchor2.x += (cat.x - anchor2.x) * k2; anchor2.z += (cat.z - anchor2.z) * k2;
      }
      const kh = 1 - Math.exp(-d / 0.35);
      octos.forEach((o, i) => { hides[i] += (hideTarget(o) - hides[i]) * kh; });
      drawSeals(d); drawOctos(); drawDolphins();
      commit(0, seals); commit(1, octo); commit(2, dol);
      void t;
    },
    dispose() {
      made.forEach((m) => { scene.remove(m.mesh); m.geo.dispose(); m.mat.dispose(); });
    },
  };
}
