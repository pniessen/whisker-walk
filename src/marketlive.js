// =============================================================================
// The Market Square's life (step 2): the stallholders behind their counters,
// turning to the back shelf in their own rhythm, the "busy" bubble over each
// stall's roof (Task 11), and everything a cat does here (Task 12: the grab and the
// munch, the shoo and the hop, the coo, the refill); the walk (Task 13) makes
// one through the Market's loader (world/areas.js `life.createMarketLive`) and
// every other walk holds marketnone.js's NO_MARKET in its place.
//
// createMarketLive(scene, area, opts) → MarketLive
//   area   world/market.js's build record: `keepers` (where each stallholder
//          stands, its front yaw and its stall's roof top; every stall with a
//          stallholder must have one, and every guarded one a finite roof, or
//          this throws before adding anything), and `treatMeshes` (the
//          display treats: hidden when grabbed, shown again at the refill)
//   opts   { seed, now = () => Date.now() / 1000, reducedMotion = false, ground = FLAT_GROUND,
//            isFree = () => true, onEvent = () => {}, figure = marketFigure, people, lodNear }
//          isFree(x, z): may her cat stand there (the hop's check; the walk
//          passes isWalkableAt); onEvent(e): the events below; people: the
//          people kit's factory (the pack's createPeopleKit), handed to the
//          figure, and lodNear () → the people's near distance on the live
//          rung (the walk's lodNearFor(rung), from the same pack), handed to it too.
//
// MarketLive: { stalls, keepers, groups, treats, actionFor(s), act(action, s, ctx),
//               update(dt, t, { cat, player, session }), remotePick(remote, itemId),
//               restore(log), dispose() }
//   stalls   StallLive[]: the four guarded stalls (TREAT_STALLS order), then the
//            café. StallLive: { id, itemId, phase, watching, bubble, cooing, shooT,
//            treatOut, refillT, facing, look }:
//              look     the stall's own phase record, which stallPhase fills each
//                       frame (the rhythm, untouched by anything a cat does; its
//                       `cooing` flag is the live stall's, for stallSees); null
//                       for the café, which has no rhythm;
//              phase    the rhythm's phase;
//              watching noticing a sneaking cat now: the rhythm's watching,
//                       and never while cooing (M5) or turning back from a
//                       coo (COO_BACK_S);
//              bubble   the rhythm's bubble, down while cooing;
//              facing   how far the figure is turned off front this frame
//                       (0 front, 1 the back shelf), whatever turned it;
//              cooing   null | { who: 'me' | playerId, t } (one record, reused);
//              shooT    seconds of broom left (SHOO_S at a shoo);
//              treatOut this device's treat is out; refillT seconds until it is
//                       laid out again (REFILL_S after a grab).
//            The café: phase null, never watching, no bubble, no figure.
//   keepers  { [stallId]: { group, arm, bubble, broom } } for the six stalls with
//            a stallholder: the figure's group and arm, its bubble (a Sprite;
//            null for the two serve-only stalls) and the broom in its hand
//            (hidden until a shoo; null for the serve-only stalls).
//   groups   the six figures' groups, for the walk's contact shadows
//            (decals.follow, as fairshow.js's `groups`).
//   treats   the walk's tally of treats eaten (Task 12 counts, restore() sets it).
//   actionFor(s)  { kind: 'grab', stall, prompt } for the nearest treat out within
//            TREAT_REACH of her cat (s.cat), from the ground (not perched, not
//            swimming) with no treat in her mouth and none being munched; else
//            (2026-11-22) the butcher's string, which hangs, is offered only to a cat
//            perched on its own hook rail (a perch tagged `rail: 'butcher'`), and is
//            otherwise taken by the pounce's catching window (stepHopCatch, marketrules.js
//            inHopWindow), never flat-footed; else
//            null. One action object per stall, reused; `prompt` is
//            TREAT_WORDS[kind].prompt (a string).
//   act(action, s, { dropHeld })  the action button on a grab. Seen now (M4,
//            being cooed at included): the shoo and the hop, the treat stays
//            out, false. Otherwise whatever the mouth holds is set down
//            (dropHeld), the treat goes in (carry.js pick, `treat: true`), it is
//            no longer out, the refill starts, 'grab', true.
//   remotePick(remote, itemId)  a partner's 'carry-pick' of 'market-treat-<stall>'
//            (M7): false unless the id names a treat here and `remote` is on
//            the remotes list; then her munch shows on that cat, 'remote-eat',
//            and 'team' when that stall is cooing at her cat (or did, within
//            TEAM_GRACE_S). Never touches this device's treats or mouth.
//   restore(log)  a resumed walk: treats = how many 'market-treat-' keys the
//            walk's discovery log has paid (log.entries()).
//   update also writes (Task 7): session.lookAt, one reused { x, y, z } at the
//            face of the stallholder cooing at her cat (else null), with her
//            idle clock held where the coo found it (her pose holds); and the same on a partner's
//            entry (its lookAt) while a stall here coos at that cat.
//
// EVENTS (onEvent), for the walk (Task 13) to turn into lines and pay:
//   { type: 'grab', stall }
//   { type: 'eat', stall, kind, teamWith }   teamWith: the partner the stall was
//            cooing at when she grabbed it (or within TEAM_GRACE_S), else null
//   { type: 'shoo', stall, who, laugh, hopped }   laugh: that cat holds a treat
//            (she keeps it); hopped: her cat's hop began and she moved (a
//            hop refused at its first step is no hop: false, she stays put)
//   { type: 'coo', stall, who }
//   { type: 'remote-eat', stall, who }
//   { type: 'team', stall, partner }
//
// THE SNEAK (Task 12). The cats are her own (update's cat, player, session)
// and each entry of session.remotes.list, hers first: never a stray (U5).
// Each has a record of its own, reused (made when a partner first shows,
// dropped when she leaves the list): where she is, her speed, crouched or
// not, up high (HIGH_Y over the ground: an awning) or not, a treat in her
// mouth or not, how long she has been still, and her distance to each treat
// this frame and last (APPROACH). Each guarded stall, each frame:
//   * cooing: nobody else is noticed. The coo ends after COO_S, when she
//     leaves the zone (or hides, or goes up high), when she moves (over
//     STILL_SPEED) or when she leaves the walk; if she walked at the treat
//     (approaching, below), she is shooed as it ends (the rhythm's watching
//     or not). Any other end: the stallholder turns back and notices nobody
//     for COO_BACK_S (backT; controller's ruling on the final review), so a
//     partner creeping in as a coo ends is not shooed with no warning, and
//     the button then is a grab, not a shoo.
//   * waving the broom (shooT), or turning back from a coo (backT): nobody
//     else is noticed.
//   * otherwise, a cat the stall sees (marketrules.js stallSees): still for
//     STILL_S and not yet cooed at by it this stop (moving clears that) is
//     cooed at; one walking at the treat, once the last shoo's SHOO_REST_S
//     is over, is shooed. Walking at the treat (approaching): her distance
//     to it falls by more than APPROACH m/s AND she heads in toward the
//     counter (about 30 degrees or more), so a pass along the front never
//     counts.
// The shoo: the broom up and waving over the counter for SHOO_S (its tip held
// inside the stall's footprint, above the counters: BROOM_BOX), the
// stallholder turned to the front. Her cat with an empty mouth hops back
// HOP_DIST along the stall's face over HOP_S: one isFree-checked step a frame
// added to wherever her own walk took her (nothing of the player is
// touched, so the stick works throughout). A step refused straight back
// (her flank against the treat's stand) is tried turned up to HOP_TURNS
// off the face, still away from the counter; she stops when every way is
// refused. She rises and falls through it (session.hopLift, up to HOP_LIFT,
// which game/avatar.js adds to the y she is drawn at, as a fight's lift);
// session.landTime = 0.12 when it lands. A cat with a treat is laughed
// at and keeps it; a partner's cat gets the broom only. Nobody leaves the
// counter and nothing follows her.
// The figure turns at TURN_RATE: to the cooed cat (at most COO_TURN off
// front), to the front for a shoo, and afterwards back to wherever the
// rhythm has got to, then follows the rhythm exactly again. The bubble is
// down while cooing.
// The grab, per device: the treat in her mouth (marketparts.js's treat mesh at
// her head, carryables.js placeInMouth) for HOLD_S, standing (her idle clock,
// session.idleTime, held at 0 while she has it: no groom or sit with a treat
// in her mouth), then the munch
// (session.sniffTime = MUNCH_S, the treat shrinking away), and at
// HOLD_S + MUNCH_S it is eaten (carry.js eatHeld), treats + 1, 'eat'. The cream
// has no mouth mesh: it is lapped where it stands (M6), her head down
// (sniffTime) the whole HOLD_S + MUNCH_S, and its saucer goes when it is eaten.
// The display treat is laid out again REFILL_S after the grab, on this device.
// The café's crumbs have no stallholder and are never watched.
// A partner's munch (remotePick) is the same treat at her cat's mouth on a
// HOLD_S + MUNCH_S timer; it goes with her if she leaves.
// Two devices agree on the rhythm (the clock and the seed) and each starts a
// coo from the partner's cat as it sees her: no message, no Math.random. The
// mouth meshes are made on first use inside withLocalUuids.
//
// THE RHYTHM. Each guarded stall runs marketrules.js's stallPhase on the time
// of day (`now()`, seconds) plus its own offset from stallOffsets(seed), so two
// devices with one seed and one clock see every stallholder alike. The figure
// faces front (`area.keepers[id].yaw`) turned by facing * pi: 0 serving, pi
// turned to the back shelf, eased through the turn and the turn back.
//
// THE FIGURE (U7) is `opts.figure` (default marketkeeper.js's marketFigure, a
// person from the people kit), { group, arm, headY, hand?, detail?(d), dispose() },
// called with the spot, `opts.people` (the kit's factory, from the place's
// pack) and `opts.lodNear`. This file touches only the group's
// position and yaw, the arm's swing (rotation.z, from where it rests) and the
// broom it parents to the arm at `hand`; the bubble never sits below headY.
// Each frame it hands each figure her cat's distance (detail(d), the figure's
// own near/far switch: from the spawn all six are far).
// No stall logic reads inside the figure, so a new figure replaces one file.
//
// THE BUBBLE: one Sprite per guarded stall, one shared transparent material on
// marketparts.js's bubble texture (three dots, no letters: M12), 0.5 m wide.
// It floats BUBBLE_FORWARD (0.6 m) in front of the stallholder, toward the
// counter, so it reads as theirs, its middle 0.35 m above the top of the
// stall's roof and sign (`area.keepers[id].roof`, market.js's stallRoof), or
// above the stallholder's crown if that were higher. Under the awning (the
// first place it went) the awning, its valance and the sign hid it from every
// camera a cat has; up here a cat's camera looks past the sign's top edge to
// it. Over the counter's front line it was 1-1.5 m off the person and off
// screen from a cat 0.5 m out; 0.6 m forward keeps it in sight and on screen
// at the default zoom from every distance (test: the bubble's sightline). Drawn
// late (renderOrder) and still depth-tested. Shown exactly while the stall's
// `bubble` is up (busy, the turn, turned away: M3). It bobs a few cm; with
// reducedMotion it holds still (and the arms do not sway).
//
// THE ARMS sway while serving (the serve-only stallholders always), quicker
// and smaller while busy, and rest through the turns and while turned away.
// A guarded stallholder's sway grows in from rest over SWAY_RAMP at each
// phase's start and dies back to rest before its end, so no phase change
// makes an arm jump.
//
// WHAT IT ADDS (after the build, so the walk's static contact-shadow scan
// never sees them): six figures and four bubbles, top-level children; a broom
// of three meshes in each guarded stallholder's hand; and, only while a treat
// is in a mouth, that treat (a top-level child, taken out when it is eaten).
// Nothing casts. dispose()
// takes them all out and frees what this made (the figures, the brooms, the
// bubble's material and texture, the mouth treats; the Sprite's geometry is
// three's own, shared) and leaves the square's display treats shown, as it
// found them. Everything is made inside withLocalUuids: making the life
// draws nothing from Math.random, and update() reuses its records (an
// object is made only when a partner first shows, and the rules' stallSees
// is asked only about a cat already in a watching stall's zone).
// =============================================================================
import * as THREE from 'three';
import { stallOffsets } from './marketrules.js';
import { FLAT_GROUND } from './ground.js';
import { marketFigure } from './marketkeeper.js';
import { TREAT_ITEM_PREFIX } from './marketnone.js';
import { MARKET_LOOK, createShow } from './marketliveshow.js';
import { buildPeople } from './marketlivepeople.js';
import { createCats } from './marketlivecats.js';
import { createSneak } from './marketlivesneak.js';
import { createTreats } from './marketlivetreats.js';
import { endRemoteMunch, stepRemoteMunch, freeMeshes } from './marketlivemouth.js';

export { MARKET_LOOK };

/** @typedef {{ seed?: number, now?: () => number, reducedMotion?: boolean, ground?: typeof FLAT_GROUND, isFree?: () => boolean, onEvent?: (...a: unknown[]) => void, figure?: typeof marketFigure, people?: Parameters<typeof marketFigure>[0]['people'], lodNear?: Parameters<typeof marketFigure>[0]['lodNear'] }} MarketLiveOpts */
/** @param {THREE.Object3D} scene @param {unknown} area @param {MarketLiveOpts} [opts] */
export function createMarketLive(scene, area, opts = {}) {
  const {
    seed = 0, now = () => Date.now() / 1000, reducedMotion = false, ground = FLAT_GROUND,
    isFree = () => true, onEvent = () => {}, figure = marketFigure, people, lodNear,
  } = opts;
  /** @param {number} x @param {number} z */
  const gy = (x, z) => (ground.flat ? 0 : ground.y(x, z));
  // the walk's cat, player and session as the last update saw them
  const seen = { cat: /** @type {THREE.Object3D | null} */ (null), player: /** @type {import('./types/walkdeps.js').LivePlayer | null} */ (null), session: /** @type {import('./types/walkdeps.js').LiveSession | null} */ (null) };
  const E = { scene, area, gy, now, reducedMotion, isFree, onEvent, seen };

  const P = buildPeople(E, { seed, figure, people, lodNear });
  const { keepers, groups, owned, treatRows, stalls, stallLive, plans, rowById, freeAll } = P;
  const N = treatRows.length;
  const { show, rhythm } = createShow(E, P);
  const cats = createCats(E, treatRows, (/** @type {Parameters<typeof freeMeshes>[0]} */ rec) => dropRemote(rec));
  const { me, remoteRecs } = cats;
  const sneak = createSneak(E, treatRows, cats);
  const { endCoo } = sneak;
  const treats = createTreats(E, { stalls, plans, stallLive, rowById, cats, shoo: sneak.shoo, onEat: () => { live.treats += 1; } });
  const { munch, shownTreat } = treats;

  /** @param {Parameters<typeof freeMeshes>[0]} rec */
  function dropRemote(rec) {
    rec.present = false;
    for (let i = 0; i < N; i++) if (treatRows[i].cooRec === rec) endCoo(treatRows[i]);
    endRemoteMunch(rec);
    freeMeshes(rec);
  }

  // each figure near or far by her cat's distance (the figure's own switch)
  function detail() {
    const cat = seen.cat;
    if (!cat) return;
    const figs = owned.figures;
    for (let i = 0; i < figs.length; i++) {
      const p = figs[i].group.position;
      figs[i].detail?.(Math.hypot(cat.position.x - p.x, cat.position.z - p.z));
    }
  }

  /** @param {number} dt @param {number} clock */
  function frame(dt, clock) {
    rhythm(clock);
    cats.readCats(dt);
    detail();
    for (let i = 0; i < N; i++) sneak.think(treatRows[i], dt);
    for (let i = 0; i < N; i++) show(treatRows[i], dt, clock);
    sneak.lookUp(dt);
    sneak.stepHop(dt);
    treats.stepHopCatch();
    treats.stepSwing(clock);
    treats.stepMunch(dt);
    for (let k = 0; k < remoteRecs.length; k++) stepRemoteMunch(remoteRecs[k], dt);
    treats.stepRefill(dt);
    cats.keepLast(me);
    for (let k = 0; k < remoteRecs.length; k++) cats.keepLast(remoteRecs[k]);
  }

  {
    const clock = now();
    rhythm(clock);
    for (let i = 0; i < N; i++) show(treatRows[i], 0, clock);
  }

  let disposed = false;

  const live = {
    stalls,
    keepers,
    groups,
    treats: 0,
    /** @param {import('./types/walkdeps.js').LiveSession | null} s */
    actionFor(s) { return disposed ? null : treats.actionFor(s); },
    /** @param {{ kind?: string, stall?: unknown } | null} action @param {import('./types/walkdeps.js').LiveSession | null} s @param {{ dropHeld?: () => void }} [opts] */
    act(action, s, opts) { return disposed ? false : treats.act(action, s, opts); },
    /** @param {import('./types/walkdeps.js').LiveRemote} remote @param {string} itemId */
    remotePick(remote, itemId) { return disposed ? false : treats.remotePick(remote, itemId); },
    // a walk picked up again: the tally is the treats this walk already paid for
    /** @param {{ entries?: () => unknown } | null | undefined} log */
    restore(log) {
      let n = 0;
      const got = typeof log?.entries === 'function' ? log.entries() : null;
      const entries = Array.isArray(got) ? got : [];
      for (const e of entries) {
        if (Array.isArray(e) && typeof e[0] === 'string' && e[0].startsWith(TREAT_ITEM_PREFIX) && e[1] > 0) n++;
      }
      live.treats = n;
    },
    /** @param {number} dt @param {number} t @param {{ cat?: THREE.Object3D | null, player?: import('./types/walkdeps.js').LivePlayer | null, session?: import('./types/walkdeps.js').LiveSession | null } | null} [ctx] */
    update(dt, t, ctx) { // eslint-disable-line no-unused-vars
      if (disposed) return;
      seen.cat = ctx?.cat ?? null;
      seen.player = ctx?.player ?? null;
      seen.session = ctx?.session ?? null;
      frame(Number.isFinite(dt) && dt > 0 ? dt : 0, now());
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (let i = 0; i < N; i++) endCoo(treatRows[i]); // no look left behind (Task 7)
      if (munch.mesh) munch.mesh.removeFromParent();
      munch.active = false;
      if (sneak.hop.active) sneak.endHop();
      freeMeshes(me);
      for (const rec of remoteRecs) { endRemoteMunch(rec); freeMeshes(rec); }
      remoteRecs.length = 0;
      // the square's own display treats are the build's: left shown, as found
      for (const st of stalls) { const m = shownTreat(st.id); if (m) m.visible = true; }
      freeAll();
    },
  };
  return live;
}
