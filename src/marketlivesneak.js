// The Market Square's life: the stallholders noticing, the coo, the shoo (with
// the hop back) and her look up at the cooing stallholder. Split out of
// marketlive.js's createMarketLive (engineering review F); the behaviour is the same.
import { MARKET, isHidden, stallSees } from './marketrules.js';
import { MARKET_HIDES } from './world/marketplan.js';
import { createHop } from './marketlivehop.js';

const FACE_SHARE = 0.92; // the cooing stallholder's face, as a share of the way up to its posed head's top (headY): where she looks (Task 7)

export const carrying = (/** @type {import('./types/walkdeps.js').LiveSession | null} */ session) => session?.carry?.mouth?.held?.story === true; // a place story's thing in her mouth: no stallholder notices her, and no treat is offered

export function createSneak(E, treatRows, cats) {
  const { seen, onEvent } = E;
  const { me, remoteRecs, approaching, inZone } = cats;
  const N = treatRows.length;
  const { hop, startHop, endHop, stepHop } = createHop(E);

  // ---- Noticing, the coo and the shoo, per guarded stall per frame. ----------
  function think(row, dt) {
    const st = row.st;
    if (st.shooT > 0) {
      st.shooT = Math.max(0, st.shooT - dt);
      if (st.shooT === 0) row.restT = MARKET.SHOO_REST_S;
    } else if (row.restT > 0) row.restT = Math.max(0, row.restT - dt);
    if (row.graceT > 0) row.graceT = Math.max(0, row.graceT - dt);
    if (row.backT > 0) row.backT = Math.max(0, row.backT - dt);
    st.look.cooing = !!st.cooing;
    if (st.cooing) {
      // While cooing, the stall notices no other cat (M5).
      const rec = row.cooRec;
      st.cooing.t += dt;
      if (!rec || !rec.present || (rec === me && carrying(seen.session))) endCoo(row);
      else if (rec.speed > MARKET.STILL_SPEED) {
        endCoo(row);
        if (approaching(rec, row.i, dt)) shoo(row, rec);
      } else if (!inZone(row.plan, rec.x, rec.z, rec.stalking) || isHidden(MARKET_HIDES, rec.view)) endCoo(row);
      else if (st.cooing.t >= MARKET.COO_S) endCoo(row);
      return;
    }
    // waving the broom: no coo, no second shoo; turning back from a coo: nobody
    if (st.shooT > 0 || row.backT > 0) return;
    // her cat first, then each partner's
    if (consider(row, me, dt)) return;
    for (let k = 0; k < remoteRecs.length; k++) if (consider(row, remoteRecs[k], dt)) return;
  }

  function consider(row, rec, dt) {
    if (!rec.present || (rec === me && carrying(seen.session)) || !row.st.look.watching || !inZone(row.plan, rec.x, rec.z, rec.stalking)) return false;
    if (!stallSees(row.plan, row.st.look, rec.view, MARKET_HIDES)) return false;
    if (rec.stillT >= MARKET.STILL_S && !rec.cooed[row.i]) { startCoo(row, rec); return true; }
    if (rec.speed > MARKET.STILL_SPEED && row.restT <= 0 && approaching(rec, row.i, dt)) { shoo(row, rec); return true; }
    return false;
  }

  function startCoo(row, rec) {
    const st = row.st;
    row.coo.who = rec.who;
    row.coo.t = 0;
    st.cooing = row.coo;
    st.look.cooing = true;
    row.cooRec = rec;
    rec.cooed[row.i] = 1;
    onEvent({ type: 'coo', stall: st.id, who: rec.who });
  }

  // Every coo's end turns the stallholder back noticing nobody for COO_BACK_S;
  // a shoo straight after it (the cooed cat walked at the treat, or pressed the
  // button) takes that back (shoo zeroes backT).
  function endCoo(row) {
    const st = row.st;
    if (!st.cooing) return;
    unlook(row.cooRec);
    row.graceWho = st.cooing.who;
    row.graceT = MARKET.TEAM_GRACE_S;
    row.backT = MARKET.COO_BACK_S;
    st.cooing = null;
    st.look.cooing = false;
    row.cooRec = null;
  }

  // The broom goes up over the counter. Her cat with nothing in her mouth also
  // gets the short hop back; a cat with a treat is laughed at and keeps it; a
  // partner's cat gets the broom only.
  // A shoo already waving (the button pressed again) keeps its broom where it
  // is in its wave, and a hop already under way is not started again.
  function shoo(row, rec) {
    const st = row.st;
    if (st.cooing) endCoo(row);
    if (!(st.shooT > 0)) st.shooT = MARKET.SHOO_S;
    row.restT = 0;
    row.backT = 0;
    const laugh = rec.treat === true;
    const hopped = rec === me && !laugh ? startHop(row.plan) : false;
    onEvent({ type: 'shoo', stall: st.id, who: rec.who, laugh, hopped });
  }

  // ---- She looks up at the stallholder cooing at her (Task 7, ruling V10). -----
  // While a stall coos at her cat, session.lookAt is her record's `look` at
  // that stallholder's face (the keeper's spot, ground + headY · FACE_SHARE)
  // and her idle clock is held where it was when the coo began (idleHold), so
  // the pose she was in holds for the whole coo: standing she stays standing
  // (no groom or sit breaks into the look-up), sitting she stays sitting and
  // looks up from the sit, napping she naps on; nothing snaps (avatar.js's
  // aimHead turns her head to it). The walk's avatar adds the frame's dt after
  // the life, so the clock is set that much under the held value and lands on
  // it. After the coo it carries on from there. The same for a
  // partner's cat cooed at on this screen: that entry's lookAt (remotecats.js
  // aimHead). Each device works out its own coos: nothing is sent. Every coo's
  // end puts it back to null (endCoo, unlook).
  const idleHold = { on: false, at: 0 };
  function lookUp(dt) {
    const s = seen.session;
    const mine = cooingAt(me);
    if (mine && s) {
      s.lookAt = faceOf(mine, me.look);
      if (!idleHold.on) {
        idleHold.on = true;
        idleHold.at = Number.isFinite(s.idleTime) && s.idleTime > 0 ? s.idleTime : 0;
      }
      s.idleTime = Math.max(0, idleHold.at - dt);
    } else idleHold.on = false;
    for (let k = 0; k < remoteRecs.length; k++) {
      const rec = remoteRecs[k];
      const row = cooingAt(rec);
      if (row && rec.entry) rec.entry.lookAt = faceOf(row, rec.look);
    }
  }
  function cooingAt(rec) {
    for (let i = 0; i < N; i++) if (treatRows[i].st.cooing && treatRows[i].cooRec === rec) return treatRows[i];
    return null;
  }
  function faceOf(row, out) {
    const g = row.k.group.position;
    out.x = g.x;
    out.y = g.y + row.k.headY * FACE_SHARE;
    out.z = g.z;
    return out;
  }
  // only the target this life set is taken away
  function unlook(rec) {
    if (!rec) return;
    if (rec === me) { if (seen.session?.lookAt === me.look) seen.session.lookAt = null; }
    else if (rec.entry?.lookAt === rec.look) rec.entry.lookAt = null;
  }


  return { think, endCoo, shoo, lookUp, hop, endHop, stepHop };
}
