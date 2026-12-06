// The Market Square's life: the cats it reads (hers, and each partner's; never a
// stray), and the two questions asked of them: in a stall's watch zone, and
// walking at its treat. Split out of marketlive.js's createMarketLive
// (engineering review F); the behaviour is the same.
import * as THREE from 'three';
import { MARKET } from './marketrules.js';

const IN_SHARE = 0.5;    // her step in toward a counter, as a share of her whole step (sin 30°): walking at its treat
const MAX_STEP = 1;      // m: more than this toward a treat in one frame is a teleport, not a walk

export function createCats(E, treatRows, onDrop) {
  const { gy, seen } = E;
  const N = treatRows.length;
  // ---- The cats it reads: hers, and each partner's (never a stray). ----------
  // One record a cat, reused every frame; a partner's is made when she first
  // shows on the remotes list and dropped when she leaves it.
  function catRecord(who) {
    return {
      who, entry: /** @type {import('./types/walkdeps.js').LiveRemote | null} */ (null), present: false, frame: 0,
      x: 0, z: 0, speed: 0, stalking: false, high: false, treat: false,
      stillT: 0,
      cooed: new Uint8Array(N),          // cooed at by that stall this stop
      cur: new Float64Array(N).fill(NaN),  // distance to each guarded treat this frame
      last: new Float64Array(N).fill(NaN), // and last frame (APPROACH)
      curLz: new Float64Array(N).fill(NaN),  // how far out from each counter's front this frame
      lastLz: new Float64Array(N).fill(NaN), // and last frame (her heading in toward it)
      x0: NaN, z0: NaN,                  // where she was last frame
      view: { x: 0, z: 0, stalking: false, high: false }, // what stallSees reads
      munch: { active: false, t: 0, kind: /** @type {string | null} */ (null), mesh: /** @type {THREE.Object3D | null} */ (null) }, // a partner's munch (remotePick)
      look: { x: 0, y: 0, z: 0 },        // the face of the stallholder cooing at her (Task 7: session.lookAt, a remote's lookAt)
      meshes: /** @type {Record<string, THREE.Object3D>} */ ({}),                     // treat kind → the mouth mesh, made on first use
    };
  }
  const me = catRecord('me');
  const remoteRecs = /** @type {ReturnType<typeof catRecord>[]} */ ([]);
  const clock = { frameNo: 0 }; // the frame count, shared with remotePick

  function readCat(rec, x, z, y, speed, stalking, treat, dt) {
    rec.present = true;
    rec.x = x;
    rec.z = z;
    rec.speed = Number.isFinite(speed) ? speed : 0;
    rec.stalking = stalking === true;
    rec.high = y - gy(x, z) >= MARKET.HIGH_Y;
    rec.treat = treat;
    if (rec.speed > MARKET.STILL_SPEED) {
      rec.stillT = 0;
      rec.cooed.fill(0); // she moved: a new stop may be cooed at again
    } else rec.stillT += dt;
    const v = rec.view;
    v.x = x; v.z = z; v.stalking = rec.stalking; v.high = rec.high;
    for (let i = 0; i < N; i++) {
      const plan = treatRows[i].plan;
      const t = plan.treat;
      rec.cur[i] = Math.hypot(x - t.x, z - t.z);
      rec.curLz[i] = (x - plan.at.x) * plan.face.x + (z - plan.at.z) * plan.face.z - plan.d / 2;
    }
  }
  // end of the frame: this frame's numbers become last frame's
  function keepLast(rec) {
    rec.last.set(rec.cur);
    rec.lastLz.set(rec.curLz);
    rec.x0 = rec.x;
    rec.z0 = rec.z;
  }

  function readCats(dt) {
    const { cat, player, session } = seen;
    if (cat) {
      const perchUp = Number.isFinite(player?.perchY) ? /** @type {import('./types/walkdeps.js').LivePlayer} */ (player).perchY : 0;
      const y = Math.max(cat.position.y, gy(cat.position.x, cat.position.z) + perchUp);
      readCat(me, cat.position.x, cat.position.z, y, player?.speed, player?.stalking,
        session?.carry?.mouth?.held?.treat === true, dt);
    } else me.present = false;
    clock.frameNo++;
    const list = session?.remotes?.list;
    if (list) {
      for (let j = 0; j < list.length; j++) {
        const e = list[j];
        if (!e || !e.group) continue;
        let rec = /** @type {ReturnType<typeof catRecord> | null} */ (null);
        for (let k = 0; k < remoteRecs.length; k++) if (remoteRecs[k].who === e.playerId) { rec = remoteRecs[k]; break; }
        if (!rec) { rec = catRecord(e.playerId); remoteRecs.push(rec); }
        rec.entry = e;
        rec.frame = clock.frameNo;
        const g = e.group.position;
        readCat(rec, g.x, g.z, g.y, e.speed, e.pose === 'stalk', rec.munch.active, dt);
      }
    }
    // a partner who left: her coo ends, her munch goes with her
    let w = 0;
    for (let k = 0; k < remoteRecs.length; k++) {
      const rec = remoteRecs[k];
      if (rec.frame === clock.frameNo) { remoteRecs[w++] = rec; continue; }
      onDrop(rec);
    }
    remoteRecs.length = w;
  }

  // Walking at the treat (controller's ruling on the Task 12 review): her
  // distance to that stall's treat falls by more than APPROACH m/s AND she is
  // heading in toward the counter, her distance out from its front falling by
  // at least IN_SHARE of how fast she really moved (about 30 degrees in, or
  // more). A pass along the front, however close it comes to the treat's
  // corner, never counts. A jump of a metre or more in one frame is a
  // teleport, not a walk.
  function approaching(rec, i, dt) {
    if (!(dt > 0)) return false;
    const fall = rec.last[i] - rec.cur[i];
    if (!Number.isFinite(fall) || fall >= MAX_STEP || fall / dt <= MARKET.APPROACH) return false;
    const inward = rec.lastLz[i] - rec.curLz[i];
    const moved = Math.hypot(rec.x - rec.x0, rec.z - rec.z0);
    return Number.isFinite(inward) && moved > 0 && inward >= IN_SHARE * moved;
  }

  // The watch zone (marketrules.js inWatchZone's own sum) worked out here
  // without making an object, so a cat outside every zone, the usual case, never
  // costs one; the rules' stallSees still has the last word.
  function inZone(plan, x, z, stalking) {
    const dx = x - plan.at.x, dz = z - plan.at.z;
    const lx = dx * -plan.face.z + dz * plan.face.x;
    const lz = dx * plan.face.x + dz * plan.face.z;
    const depth = stalking === true ? MARKET.WATCH_DEPTH * MARKET.STALK_SHARE : MARKET.WATCH_DEPTH;
    return Math.abs(lx) <= plan.w / 2 + MARKET.WATCH_SIDE && lz >= plan.d / 2 && lz <= plan.d / 2 + depth;
  }

  return { me, remoteRecs, catRecord, clock, readCats, keepLast, approaching, inZone };
}
