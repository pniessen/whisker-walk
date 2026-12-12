// The Market Square's life: the treats: the grab, the munch, the hanging string,
// the refill, and the walk's hooks (actionFor, act, remotePick). Split out of
// marketlive.js's createMarketLive (engineering review F); the behaviour is the same.
import * as THREE from 'three';
import { MARKET, stallSees, inHopWindow } from './marketrules.js';
import { MARKET_HIDES } from './world/marketplan.js';
import { treatStallOf } from './marketnone.js';
import { pick, eatHeld } from './carry.js';
import { TREAT_WORDS } from './marketwords.js';
import { meshFor, showInMouth, endRemoteMunch } from './marketlivemouth.js';

const HANG_LEN = 1.0; // m: from the string's middle link to the rail it hangs from (market.js's rail, y 2.05)
const _view = { x: 0, z: 0, stalking: false, high: false };

/** @typedef {{ id: string, itemId: string, treatOut: boolean, refillT: number, cooing: { who: string } | null, look: { cooing?: boolean } | null }} TreatStall */
/** @typedef {{ x: number, y: number, z: number, kind: string, hang?: boolean }} TreatSpot */
/** @typedef {{ at: { x: number, z: number }, face: { x: number, z: number }, w: number, d: number, treat: TreatSpot }} TreatPlan */
/** @typedef {{ st: TreatStall, backT: number, graceT: number, graceWho: string }} TreatRow */
/** @typedef {ReturnType<typeof import('./marketlivecats.js').createCats>} MarketCats */
/** @param {{ scene: THREE.Object3D, area: unknown, gy: (x: number, z: number) => number, seen: { cat: THREE.Object3D | null, player: import('./types/walkdeps.js').LivePlayer | null, session: import('./types/walkdeps.js').LiveSession | null }, reducedMotion: boolean, onEvent: (e: never) => void }} E @param {{ stalls: TreatStall[], plans: Record<string, TreatPlan>, stallLive: Record<string, TreatStall>, rowById: Record<string, TreatRow>, cats: MarketCats, shoo: ReturnType<typeof import('./marketlivesneak.js').createSneak>['shoo'], onEat: () => void }} parts */
export function createTreats(E, parts) {
  const { scene, gy, seen, reducedMotion } = E;
  const onEvent = /** @type {(e: object) => void} */ (E.onEvent);
  const area = /** @type {{ treatMeshes?: Record<string, THREE.Object3D>, jobFlags?: { quiet?: boolean } }} */ (E.area);
  const { stalls, plans, stallLive, rowById, cats, shoo, onEat } = parts;
  const { me, remoteRecs, catRecord } = cats;

  // ---- The munch: in her mouth for HOLD_S, then the munch (MUNCH_S), eaten. --
  const munch = { active: false, t: 0, st: /** @type {(typeof stalls)[number] | null} */ (null), kind: /** @type {string | null} */ (null), mesh: /** @type {THREE.Object3D | null} */ (null), teamWith: /** @type {string | null} */ (null), sniffed: false, session: /** @type {import('./types/walkdeps.js').LiveSession | null} */ (null) };

  function stepMunch(/** @type {number} */ dt) {
    if (!munch.active) return;
    munch.t += dt;
    const s = munch.session;
    if (s) s.idleTime = 0; // a treat in her mouth: she stands, no groom or sit
    if (!munch.sniffed && munch.t >= MARKET.HOLD_S) {
      munch.sniffed = true;
      if (munch.kind !== 'cream' && s) s.sniffTime = MARKET.MUNCH_S;
    }
    if (munch.t < MARKET.HOLD_S + MARKET.MUNCH_S) {
      showInMouth(munch.mesh, s?.cat ?? seen.cat, munch.t);
      return;
    }
    const st = /** @type {NonNullable<typeof munch.st>} */ (munch.st);
    munch.active = false;
    if (munch.mesh) { munch.mesh.removeFromParent(); munch.mesh = null; }
    if (munch.kind === 'cream') hideShown(st.id); // lapped up where it stood (M6)
    const eaten = s?.carry?.mouth ? eatHeld(s.carry.mouth) : null;
    if (eaten && eaten.id === st.itemId) {
      onEat();
      onEvent({ type: 'eat', stall: st.id, kind: munch.kind, teamWith: munch.teamWith });
    }
    munch.st = null;
    munch.session = null;
  }

  const shownTreat = (/** @type {string} */ id) => area.treatMeshes?.[id] ?? null;
  function hideShown(/** @type {string} */ id) { const m = shownTreat(id); if (m) m.visible = false; }

  // ---- The hanging string (the butcher's sausages): taken in a pounce's catching window, once a
  // pounce (the latch lets go when the pounce ends), by her paw button's own lunge (nothing new to press).
  // The window reads the pounce TIMER, never the drawn lift, so reduced motion (no lift) and the
  // baseline cat both reach it; a cat on the ground just under it, standing still, does not. If the
  // stallholder sees her the shoo (and the hop back) comes instead, once, and the string stays out. -----
  let hopLatch = false;
  function stepHopCatch() {
    const s = seen.session;
    if (!s || !(s.pounceTime > 0)) { hopLatch = false; return; }
    if (hopLatch || !inHopWindow(s.pounceTime)) return;
    const cat = herCat(s);
    if (!cat || s.perched) return;
    for (let j = 0; j < stalls.length; j++) {
      const st = stalls[j];
      const t = plans[st.id].treat;
      if (!t?.hang || !st.treatOut) continue;
      if (Math.hypot(cat.position.x - t.x, cat.position.z - t.z) > MARKET.TREAT_REACH) continue;
      // Her mouth is full: the button path puts the item down (the walk's own putDownCarried, which the
      // life cannot reach), the hop does not take the string and does not spend the pounce's one catch.
      if (s.carry?.mouth?.held || munch.active) continue;
      hopLatch = true;
      grab(st.id, s, null, true);
      return;
    }
  }
  // the string's tell: it swings a little when a cat is within reach of it (still under reduced motion)
  const SWAY_AT = MARKET.TREAT_REACH + 0.6;
  function stepSwing(/** @type {number} */ clock) {
    const cat = seen.cat;
    for (let j = 0; j < stalls.length; j++) {
      const st = stalls[j];
      const t = plans[st.id].treat;
      if (!t?.hang) continue;
      const m = shownTreat(st.id);
      if (!m || !m.visible) continue;
      const near = !reducedMotion && cat && Math.hypot(cat.position.x - t.x, cat.position.z - t.z) <= SWAY_AT;
      const th = near ? 0.1 * Math.sin(clock * 7) : 0;
      const H = HANG_LEN;
      const yaw = Math.atan2(plans[st.id].face.x, plans[st.id].face.z);
      const lx = H * Math.sin(th), ly = H * (1 - Math.cos(th)); // keeps the string's top still, on its rail
      m.rotation.z = th;
      m.position.set(t.x + lx * Math.cos(yaw), t.y + ly, t.z - lx * Math.sin(yaw));
    }
  }

  // ---- The refill, on this device only. ----------------------------------------
  function stepRefill(/** @type {number} */ dt) {
    for (let j = 0; j < stalls.length; j++) {
      const st = stalls[j];
      if (st.treatOut) continue;
      st.refillT = Math.max(0, st.refillT - dt);
      if (st.refillT === 0) {
        st.treatOut = true;
        const m = shownTreat(st.id);
        if (m) m.visible = true;
      }
    }
  }

  const actions = /** @type {Record<string, { kind: 'grab', stall: string, prompt: string }>} */ ({});
  for (const st of stalls) actions[st.id] = { kind: 'grab', stall: st.id, prompt: '' };

  function herCat(/** @type {import('./types/walkdeps.js').LiveSession | null | undefined} */ s) { return s?.cat ?? seen.cat; }

  // May her cat take this treat from where she is? From the ground: any treat but a hanging one. A
  // hanging string (the butcher's) is taken by the pounce's catching window (`viaHop`, from stepHopCatch)
  // or by the button from the stall's own hook rail (a perch tagged `rail`); a perched cat takes nothing else.
  function canGrabFrom(/** @type {import('./types/walkdeps.js').LiveSession} */ s, /** @type {string} */ stallId, /** @type {{ hang?: boolean }} */ t, viaHop = false) {
    const perch = s.perched;
    if (perch) return !!t.hang && /** @type {{ rail?: string }} */ (/** @type {unknown} */ (perch)).rail === stallId;
    return !t.hang || viaHop;
  }

  // a treat grab: from the button (act) or, for the hanging string, from the hop's catching window (stepHopCatch)
  function grab(/** @type {string} */ stallId, /** @type {import('./types/walkdeps.js').LiveSession} */ s, /** @type {(() => void) | null | undefined} */ dropHeld, /** @type {boolean} */ viaHop) {
    const st = stallLive[stallId];
    const plan = plans[stallId];
    const cat = herCat(s);
    const mouth = s.carry?.mouth;
    if (!st || !st.treatOut || !cat || !mouth) return false;
    if (!canGrabFrom(s, stallId, plan.treat, viaHop)) return false;
    if (mouth.held?.treat || mouth.held?.story || munch.active) return false;
    const t = plan.treat;
    if (Math.hypot(cat.position.x - t.x, cat.position.z - t.z) > MARKET.TREAT_REACH) return false;
    const row = rowById[st.id];
    if (row) {
      // seen now (M4), being cooed at included: a shoo and the hop, the treat stays out
      const p = seen.player;
      const perchUp = Number.isFinite(p?.perchY) ? /** @type {import('./types/walkdeps.js').LivePlayer} */ (p).perchY : 0;
      _view.x = cat.position.x;
      _view.z = cat.position.z;
      _view.stalking = p?.stalking === true;
      _view.high = Math.max(cat.position.y - gy(_view.x, _view.z), perchUp) >= MARKET.HIGH_Y;
      if (st.look) st.look.cooing = !!st.cooing;
      if (st.cooing?.who === 'me' || (!(row.backT > 0) && stallSees(plan, /** @type {{ cooing?: boolean }} */ (st.look), _view, MARKET_HIDES))) {
        if (!seen.cat) seen.cat = cat;
        if (!seen.session) seen.session = s;
        me.treat = false;
        shoo(row, me);
        return false;
      }
    }
    if (mouth.held) dropHeld?.();
    if (mouth.held) return false;
    if (!pick(mouth, { id: st.itemId, kind: t.kind, treat: true })) return false;
    st.treatOut = false;
    st.refillT = MARKET.REFILL_S;
    if (t.kind !== 'cream') hideShown(st.id);
    let teamWith = /** @type {string | null} */ (null);
    if (row) {
      if (st.cooing && st.cooing.who !== 'me') teamWith = st.cooing.who;
      else if (row.graceT > 0 && row.graceWho !== 'me') teamWith = row.graceWho;
    }
    munch.active = true;
    munch.t = 0;
    munch.st = st;
    munch.kind = t.kind;
    munch.teamWith = teamWith;
    munch.sniffed = false;
    munch.session = s;
    s.idleTime = 0;
    munch.mesh = t.kind === 'cream' ? null : meshFor(me, t.kind);
    if (munch.mesh) {
      scene.add(munch.mesh);
      showInMouth(munch.mesh, cat, 0);
    } else s.sniffTime = MARKET.HOLD_S + MARKET.MUNCH_S; // the cream: head down, lapping, the whole time
    onEvent(viaHop ? { type: 'grab', stall: st.id, hop: true } : { type: 'grab', stall: st.id });
    return true;
  }

  /** the treat in her reach, on the ground, with nothing being munched @param {import("./types/walkdeps.js").LiveSession | null | undefined} s */
  function actionFor(s) {
    if (!s || area.jobFlags?.quiet) return null; // (a job walk: no treats offered)
    const cat = herCat(s);
    const mouth = s.carry?.mouth;
    if (!cat || !mouth || s.swimming || seen.player?.swimming) return null;
    if (mouth.held?.treat || mouth.held?.story || munch.active) return null;
    let best = /** @type {(typeof stalls)[number] | null} */ (null);
    let bestD = /** @type {number} */ (MARKET.TREAT_REACH);
    for (let j = 0; j < stalls.length; j++) {
      const st = stalls[j];
      if (!st.treatOut) continue;
      const t = plans[st.id].treat;
      if (!canGrabFrom(s, st.id, t)) continue;
      const d = Math.hypot(cat.position.x - t.x, cat.position.z - t.z);
      if (d <= bestD) { bestD = d; best = st; }
    }
    if (!best) return null;
    const a = actions[best.id];
    a.prompt = TREAT_WORDS[/** @type {keyof typeof TREAT_WORDS} */ (plans[best.id].treat.kind)].prompt;
    return a;
  }
  function act(/** @type {{ kind?: string, stall?: unknown } | null} */ action, /** @type {import('./types/walkdeps.js').LiveSession | null} */ s, { dropHeld } = /** @type {{ dropHeld?: () => void }} */ ({})) {
    if (!action || action.kind !== 'grab' || !s) return false;
    return grab(/** @type {string} */ (action.stall), s, dropHeld, false);
  }
  function remotePick(/** @type {NonNullable<NonNullable<import('./types/walkdeps.js').LiveSession['remotes']>['list']>[number]} */ remote, /** @type {string} */ itemId) {
    const id = treatStallOf(itemId);
    if (!id || !stallLive[id]) return false;
    const list = seen.session?.remotes?.list;
    if (!remote || !list || !list.includes(remote)) return false;
    let rec = /** @type {ReturnType<typeof catRecord> | null} */ (null);
    for (let k = 0; k < remoteRecs.length; k++) if (remoteRecs[k].who === remote.playerId) { rec = remoteRecs[k]; break; }
    if (!rec) {
      rec = catRecord(remote.playerId);
      rec.frame = cats.clock.frameNo;
      remoteRecs.push(rec);
    }
    rec.entry = remote;
    const kind = plans[id].treat.kind;
    endRemoteMunch(rec);
    const m = rec.munch;
    m.active = true;
    m.t = 0;
    m.kind = kind;
    m.mesh = kind === 'cream' ? null : meshFor(rec, kind);
    if (m.mesh) {
      scene.add(m.mesh);
      showInMouth(m.mesh, remote.group, 0);
    }
    onEvent({ type: 'remote-eat', stall: id, who: remote.playerId });
    const row = rowById[id];
    if (row && (row.st.cooing?.who === 'me' || (row.graceT > 0 && row.graceWho === 'me'))) {
      onEvent({ type: 'team', stall: id, partner: remote.playerId });
    }
    return true;
  }
  return { munch, stepMunch, stepHopCatch, stepSwing, stepRefill, actionFor, act, remotePick, shownTreat };
}
