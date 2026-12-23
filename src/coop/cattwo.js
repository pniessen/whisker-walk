// Cat two coming into the walk and going out of it: join, leave, a change of place, and the walk-end tally.
// Lifted out of start() (src/coop/index.js); `kit` is what the chunk's parts share, `kit.w` what they change.
import { coop } from '../coopseam.js';
import { createMarkers } from './markers.js';
import { load } from './lazyload.js';
import { handleFairEvent } from '../game/fairplay.js';
import { bus } from '../events.js';
import { pickSecond, profileOf, createMover, SECOND_ID } from './second.js';
import { phrase } from '../clanphrases.js';
import { makeNameTag } from '../nametag.js';
/** @typedef {import('../types/coop.js').CoopKit} CoopKit */

const SEAT_AREAS = new Set(['moon', 'reef', 'crystal', 'snowville', 'greenhouse', 'lighthouse', 'jungle', 'treehouse', 'skyreach']); // the places with a seat for cat two (src/coop/seats.js)
const TAG_SCALE = 0.75; // cat one's own name tag, as game/owntag.js
const FIND_TYPES = new Set(['collectible', 'legend', 'treasure', 'hunt']);
const isFind = (/** @type {{ type?: string, key?: string } | null | undefined} */ e) => FIND_TYPES.has(/** @type {string} */ (e?.type)) || (e?.type === 'perk' && e.key === 'catch');

export function createCatTwo(/** @type {CoopKit} */ kit, /** @type {{ release: () => void, spotBeside: ReturnType<typeof import('./moves.js').createMoves>['spotBeside'], pop: (slot: number, n: number) => void }} */ { release, spotBeside, pop }) {
  const { ctx, state, w, hub, heading, splitCtl, cards, hud, toasts, fights, groom, tagGame, rides, air, tally, own, prev, settings, nameOne, nameTwo } = kit;

  const fairCtx = (/** @type {import('../types/coop.js').CoopSession} */ s) => ({ hud: { toast: (/** @type {string} */ t) => ctx.toast?.(t) }, audio: {}, log: ctx.log, progression: ctx.progression, session: s, once: (/** @type {string} */ _k, /** @type {string} */ t) => ctx.toast?.(t) }); // cat two's ride gives, through the walk's own fair events

  function leave(/** @type {boolean} */ toast, keep = false) {
    if (!keep) w.carry = false;
    if (!state.joined) return;
    const s = w.cur;
    w.acts?.detach();
    release();
    if (w.finds && w.mover && s) w.finds.letGo(s, w.mover.body);
    if (w.mover) w.seat?.release(w.mover.body, w.mover.player); // a seal or Dot's seat given back, nothing left held
    w.seat = null; w.areaOffer = false; w.carried = false;
    rides.detach(s);
    fights.detach(); w.fightSaid = false;
    groom.cancel(); tagGame.reset(); air[0] = air[1] = false; own[0] = null;
    w.finds = null; w.offBus?.(); w.offBus = null; own[1] = null;
    if (w.mover) { w.mover.player.setTouchMove(null); w.mover.player.disable(); }
    w.mover = null;
    s?.remotes?.remove?.(SECOND_ID);
    ctx.couch?.(false, s);
    w.markers?.dispose();
    w.markers = null;
    if (w.tag) { w.tag.parent?.remove(w.tag); w.tag.material?.map?.dispose(); w.tag.material?.dispose(); if (s?.cat?.userData?.ownTag === w.tag) delete s.cat.userData.ownTag; w.tag = null; }
    hub.release(1);
    state.joined = false;
    splitCtl.reset();
    state.second = null;
    cards?.hideLost();
    if (toast && w.pick) toasts.push({ slot: 1, one: phrase('coop.left', nameTwo()), found: false });
    w.pick = null;
  }

  // The walk is over: who found what, once, plain. Never saved.
  function sayTally() {
    const n = tally[0] + tally[1];
    if (n > 0 && cards) { cards.showTally(phrase('coop.tally', n)); w.tallyLeft = 10; }
    tally[0] = 0; tally[1] = 0;
  }

  function switchSession(/** @type {typeof w.cur} */ next) {
    sayTally();
    coop.splitEnd?.(); // the split picture's own pieces go with the walk
    fights.detach(); w.fightSaid = false;
    groom.cancel(); tagGame.reset(); air[0] = air[1] = false; own[0] = null;
    if (state.joined) { // its scene is being thrown away: nothing of the old walk is touched
      w.acts?.detach();
      rides.detach(null);
      w.seat = null; w.areaOffer = false; w.carried = false;
      w.finds = null; w.offBus?.(); w.offBus = null; own[1] = null;
      w.mover?.player.disable();
      w.mover = null; w.markers = null; w.tag = null; w.pick = null;
      state.joined = false; state.second = null;
      w.heldOne = w.heldTwo = false;
    }
    if (!w.carry) hub.reset(); // a walk that goes on in the next place keeps the pads' seats
    cards?.hideJoin();
    cards?.hideLost();
    w.cur = next;
    w.menuOwner = 0;
    w.dismissed = false;
  }

  function join() {
    const s = /** @type {NonNullable<typeof w.cur>} */ (w.cur);
    const st = ctx.getState?.();
    w.pick = pickSecond(st, ctx.catalog, settings.outfit);
    const entry = s.remotes.upsert(profileOf(w.pick));
    ctx.couch?.(true, s); // a slow device draws the shadow-light rung while two cats are out
    entry.local = true; // drawn where it is, with no network's half-second of smoothing
    const yaw0 = ctx.player.viewYaw();
    heading.yaw = yaw0;
    heading.square(yaw0);
    const p = s.cat.position;
    const at = { ...spotBeside(s, p), yaw: s.cat.rotation.y };
    w.mover = createMover({ ground: s.ground, state: st, pick: w.pick, at, reducedMotion: !!s.reducedMotion, place: s.areaId });
    w.markers = createMarkers(s.scene);
    if (!s.cat.userData.ownTag) { // cat one's name, so both cats read
      const t = makeNameTag(nameOne(), { fit: true });
      if (t) {
        t.scale.multiplyScalar(TAG_SCALE);
        t.material.depthTest = false; t.material.depthWrite = false; t.renderOrder = 999; t.visible = true;
        s.cat.add(t);
        s.cat.userData.ownTag = t;
        w.tag = t;
      }
    }
    let here = true; // false once attach has returned: a late arrival checks she is still here
    if (ctx.progression && ctx.log) { // cat two's finds: a lazy chunk (finds.js), at hand a moment after she joins
      load('finds', () => import('./finds.js'), (m) => {
        if (w.finds || (!here && (w.cur !== s || !state.joined))) return; // she left, or the place changed, while it came
        w.finds = m.createFinds(/** @type {Parameters<typeof m.createFinds>[0]} */ ({
          ctx, tally, pick: () => w.pick,
          drawn: () => w.cur?.remotes?.list.find((e) => e.playerId === SECOND_ID)?.group,
          said: (/** @type {number} */ slot, /** @type {string} */ label, /** @type {number} */ points) => { hud?.chipShow([slot], [nameOne(), nameTwo()], 2500); if (points > 0) pop(slot, points); },
        }));
        // cat one's finds are the walk's own awards: counted here, so the summary says who found what
        w.offBus = bus.on('discovery', (/** @type {{ type?: string, key?: string }} */ e) => { if (w.finds && !w.finds.busy && isFind(e)) tally[0]++; });
      });
    }
    here = false;
    rides.attach(s, ctx.log && ctx.progression ? { // what a ride gives is the household's: the walk's own fair events, keyed by its log
      ride: (id) => handleFairEvent({ type: 'ride', ride: id }, fairCtx(s)),
      lap: () => handleFairEvent({ type: 'boat-lap' }, fairCtx(s)),
    } : null);
    const SEATED = SEAT_AREAS.has(s.areaId) || (!!s.areaLife && 'skate' in s.areaLife) ? s : null; // a place with a seat for cat two: fetched now, in no solo walk
    if (SEATED) import('./seats.js').then((m) => m.loadSeat(s.areaId, { life: s.areaLife, session: () => w.cur, log: ctx.log, progression: ctx.progression, say: (/** @type {string} */ t) => ctx.toast?.(t) })).then((x) => { if (x && w.cur === SEATED && state.joined) w.seat = x; else x?.release(null, null); }).catch(() => {});
    fights.attach(s, { drawn: () => w.cur?.remotes?.list.find((e) => e.playerId === SECOND_ID)?.group ?? null, key: () => w.pick?.key, joined: () => state.joined && !!w.mover, onBoard: () => !!w.seat?.onBoard });
    cards?.hideTally(); w.tallyLeft = 0;
    w.idle = 0; w.level = ctx.player.cameraZoomLevel ?? 1; w.pull = 1;
    prev.a.set(p.x, p.z); prev.b.set(at.x, at.z);
    state.joined = true;
    w.acts?.attach(s);
    w.carry = true;
    state.second = { key: w.pick.key, name: w.pick.name };
    toasts.push({ slot: 1, one: phrase('coop.joined', nameTwo()), found: false });
  }

  return { leave, switchSession, join };
}
