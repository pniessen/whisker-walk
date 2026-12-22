// =============================================================================
// GRANITE VALLEY, SLICE 2: THE LIFE. Built once per walk by granitestagelife.js (areaData.life(ctx)); behind ?granite=1 like the place. It holds the cast (granitecast.js: Bramwell, Nib, Wick and Tuft, two deer, two jays,
// the marmot, the trout), the locker's latch gag, the four gadgets (the Latch Lifter, the Nap Puffer, the Pinecone Pitcher, the Pulley Pantry) and the little parcel drone, the meadow float (graniteraft.js), and the
// falls' mist and dusk glow (granitefalls.js). The action button lifts the latch, works a gadget, reads the locker's plate or hops on and off the raft; every gag is a short show with no fail and nothing saved.
// THE RULES (design 2026-12-10): the bear is always gentle (a stroll at most, never toward the cat inside KEEP metres); the cat never touches the spread (she lifts a latch; a pika carries the jar) and the spread
// and the trout are never in one scene (the trout rest for the whole gag); real wildlife is never fed (the locker's plate says so, aloud, when the gag ends and whenever she reads it). Reduced motion holds the glow,
// the mist and the drone still. No random number outside seeded streams, no clock (the caller's dt), nothing is fed to anyone.
// =============================================================================
import * as THREE from 'three';
import * as P from './graniteplan.js';
import * as L from './graniteliveplan.js';
import { createCast } from './granitecast.js';
import { createFirstView } from './granitefirstview.js';
import { drawLockerDoor, drawLifter, drawPuffer, drawPitcher, drawPulley, drawDrone } from './granitegadgets.js';
import { createFallsLife } from './granitefalls.js';
import { createRaftLive } from './graniteraft.js';
import { createGraniteLight } from './granitelight.js';
import { createGraniteWings } from './granitewings.js'; // the beauty pass: an eagle, a nutcracker, butterflies and a bee (the nature kit)
import { createGiantCrowns } from './granitegiantlife.js';

export const LINES = Object.freeze({ latch: 'Lift the latch', plate: 'Read the plate' });
export const PLATE = Object.freeze({ x: P.LOCKER.x + 0.9, z: P.LOCKER.z + 0.1, reach: 0.9 }); // the maker's plate on the locker's east side
const SAY_SECONDS = 5;
/** The gadget shows, in a fixed order; built once so the per-frame update allocates no key list. */
const SHOW_IDS = /** @type {const} */ (['lifter', 'puffer', 'pitcher', 'pulley']);

/** A soft line under the top row (plain text only; nothing from a child ever reaches it). A stand-in document (a test) makes none. */
function createSay(/** @type {Document | undefined} */ doc) {
  const root = doc?.getElementById?.('hud') ?? doc?.body;
  if (!root || !doc?.createElement) return { say() {}, tick() {}, dispose() {} };
  const wrap = doc.createElement('div');
  wrap.setAttribute('aria-live', 'polite');
  wrap.style.cssText = 'position:absolute;top:calc(max(16px, env(safe-area-inset-top)) + 48px);left:50%;transform:translateX(-50%);width:max-content;max-width:90vw;text-align:center;pointer-events:none;z-index:5;font:600 13px system-ui,sans-serif;color:#fff8ec;text-shadow:0 1px 2px rgba(40,20,0,.6);background:rgba(90,60,30,.6);padding:3px 12px;border-radius:10px;opacity:0;transition:opacity .4s';
  root.appendChild(wrap);
  let left = 0;
  return {
    say(/** @type {string} */ text) { wrap.textContent = text; wrap.style.opacity = '1'; left = SAY_SECONDS; },
    tick(/** @type {number} */ dt) { if (left > 0) { left -= dt; if (left <= 0) wrap.style.opacity = '0'; } },
    dispose() { wrap.remove(); },
  };
}

/** @typedef {{ scene: THREE.Scene, reducedMotion?: boolean, dusk?: unknown, tier?: { name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null, player?: Parameters<typeof createRaftLive>[0]['player'], doc?: Document }} LifeCtx */
/** @param {LifeCtx} ctx @param {{ ground: { y: (x: number, z: number) => number } }} area */
export function createGraniteLife(ctx, area) {
  const { scene } = ctx;
  const reduced = !!ctx.reducedMotion;
  const low = !!ctx.tier && (ctx.tier.name === 'low' || ctx.tier.shadows === false || (ctx.tier.rung ?? 0) >= 3);
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => area.ground.y(x, z);
  const group = new THREE.Group();
  group.name = 'granite:life';
  scene.add(group);
  const say = createSay(ctx.doc ?? globalThis.document);
  const falls = createFallsLife({ scene, reducedMotion: reduced, dusk: !!ctx.dusk, low, bare: !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7) });
  const cast = createCast({ group, gy, reduced });
  const wings = createGraniteWings({ scene, reducedMotion: reduced, tier: ctx.tier, ground: gy });  const light = createGraniteLight({ scene, reducedMotion: reduced, tier: ctx.tier, ground: gy });
  const crowns = createGiantCrowns({ tier: ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 5) ? 'lite' : low ? 'low' : 'high', reducedMotion: reduced }); // the grove giants' crowns (the nature kit's conifer)
  scene.add(crowns.object);
  const firstView = createFirstView({ tier: ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 5) ? 'lite' : low ? 'low' : 'high', gy }); // the first view's meadow plants and the slab's moss (granitefirstview.js)
  group.add(firstView.object);
  const locker = drawLockerDoor();
  const lifter = drawLifter(), puffer = drawPuffer(), pitcher = drawPitcher(), pulley = drawPulley(), drone = drawDrone();
  group.add(locker.root, lifter.root, puffer.root, pitcher.root, pulley.root, drone.root);
  group.add(locker.jar); // the jar rides in the world, not on the locker: Nib carries it
  const Lk = P.LOCKER;
  const raft = createRaftLive({ scene, ground: area.ground, player: ctx.player, reducedMotion: reduced });
  const dummy = new THREE.Object3D();

  /** @type {Record<string, number | null>} */ const shows = { lifter: null, puffer: null, pitcher: null, pulley: null };
  /** @type {Record<string, number>} */ const auto = { lifter: 14, puffer: 9 };
  const pufferScratch = { puff: 0, lift: 0 }; // reused every frame by update (no allocation)
  const castState = { gagT: /** @type {number | null} */ (null), puff: 0, lift: 0 }; // likewise the state handed to cast.update
  let gagT = /** @type {number | null} */ (null);
  let clock = 0;
  let want = /** @type {string | null} */ (null);
  let sayDone = false;

  const start = (/** @type {string} */ id) => { if (shows[id] === null) shows[id] = 0; };
  const near = (/** @type {{ x: number, z: number } | null} */ c, /** @type {{ x: number, z: number }} */ p) => (c ? Math.hypot(c.x - p.x, c.z - p.z) : Infinity);

  function applyGadgets(/** @type {number} */ t) {
    const lp = L.lifterPose(shows.lifter);
    lifter.arm.rotation.y = lp.yaw;
    lifter.fore.rotation.y = (1 - lp.reach) * 2.9;
    lifter.lid.rotation.x = -lp.lid * 1.3;
    lifter.pop.scale.y = Math.max(0.001, lp.pop);
    lifter.pop.position.y = 0.45 + 0.1 * lp.pop;
    const pp = L.pufferPose(shows.puffer, pufferScratch);
    puffer.pillow.scale.set(1 + 0.25 * pp.puff, 1 + 0.9 * pp.puff, 1 + 0.25 * pp.puff);
    puffer.bellows.scale.y = shows.puffer !== null && pp.puff > 0.02 && pp.puff < 0.98 ? 0.55 + 0.45 * Math.abs(Math.cos(t * 6)) : 1;
    const ps = L.pitcherShow(shows.pitcher);
    pitcher.swing.rotation.x = -ps.swing * 1.2;
    ps.cones.forEach(([x, y, z, shown], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, i, i * 0.7); dummy.scale.setScalar(shown ? 1 : 0.0001); dummy.updateMatrix(); pitcher.cones.setMatrixAt(i, dummy.matrix); });
    pitcher.cones.instanceMatrix.needsUpdate = true;
    const pu = L.pulleyPose(shows.pulley), f = pulley.foot, tp = pulley.top;
    pulley.basket.position.set(f.x + (tp.x - f.x) * pu.u + pu.shake, f.y + (tp.y - f.y) * pu.u - 0.05, f.z + (tp.z - f.z) * pu.u);
    pulley.hat.visible = pu.hat;
    const dp = L.dronePose(t, reduced);
    drone.root.position.set(dp.x, gy(dp.x, dp.z) + dp.y, dp.z);
    drone.root.rotation.y = dp.yaw;
    drone.rotors.rotation.y = dp.spin;
  }

  function applyLocker() {
    const lp = L.lockerPose(gagT);
    locker.hinge.rotation.y = -lp.door;
    locker.latch.rotation.z = lp.latch * 1.1;
    const shown = L.jarOut(gagT), g = gagT ?? 0;
    locker.jar.visible = shown;
    if (!shown) return;
    if (cast.nibCarry.on && g >= L.LATCH_GAG.out && g < L.LATCH_GAG.back) locker.jar.position.set(cast.nibCarry.x, cast.nibCarry.y, cast.nibCarry.z); // in Nib's arms
    else { const s = Math.sin(0.25), c = Math.cos(0.25), lx = 0, lz = 0.05; locker.jar.position.set(Lk.x + lx * c + lz * s, Lk.h * 0.12, Lk.z - lx * s + lz * c); } // back inside
  }

  /** Candidates for the action button: the nearest one in reach wins. */
  function pick(/** @type {{ x: number, z: number } | null} */ c) {
    /** @type {{ kind: string, line: string, d: number }[]} */ const out = [];
    const add = (/** @type {string} */ kind, /** @type {string} */ line, /** @type {{ x: number, z: number }} */ p, /** @type {number} */ reach) => { const d = near(c, p); if (d <= reach) out.push({ kind, line: `E — ${line}`, d: d / reach }); };
    if (gagT === null) add('latch', LINES.latch, L.LATCH, L.LATCH.reach);
    add('plate', LINES.plate, PLATE, PLATE.reach);
    for (const id of /** @type {const} */ (['lifter', 'puffer', 'pitcher', 'pulley'])) {
      const G = L.GADGETS[id];
      if (shows[id] === null) add(id, G.prompt, 'pump' in G ? G.pump : G, G.reach);
    }
    const r = raft.promptAt(c);
    if (r) out.push({ kind: 'raft', line: r, d: Math.min(1, near(c, raft.ride) / L.RAFT.reach) });
    out.sort((a, b) => a.d - b.d);
    return out[0] ?? null;
  }

  return {
    state: { shows, get gagT() { return gagT; }, bear: cast.bear.state },
    cast, raft, falls, parts: { locker, lifter, puffer, pitcher, pulley, drone },
    promptAt(/** @type {{ x: number, z: number } | null} */ catPos) {
      if (raft.riding) { want = 'raft'; return raft.promptAt(catPos); }
      const p = pick(catPos);
      want = p?.kind ?? null;
      return p?.line ?? null;
    },
    interact() {
      const k = want;
      want = null;
      if (!k) return null;
      if (k === 'raft') return raft.interact();
      if (k === 'latch') { if (gagT === null) { gagT = 0; sayDone = false; } } else if (k === 'plate') say.say(L.PLATE_LINE); else start(k);
      return k;
    },
    credit() { return null; },
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | null} */ catPos, /** @type {import('three').Camera | null} */ camera, /** @type {Parameters<typeof raft.update>[4]} */ session) {
      const d = dt > 0 ? Math.min(dt, 0.25) : 0;
      clock += d;
      if (gagT !== null) {
        const before = gagT;
        gagT += d;
        if (before < L.LATCH_GAG.out && gagT >= L.LATCH_GAG.out) cast.bear.cue('latch'); // Bramwell sighs, then laughs
        if (!sayDone && gagT >= L.LATCH_GAG.shut) { sayDone = true; say.say(L.PLATE_LINE); } // the lid is shut: the plate's rule, plainly
        if (gagT >= L.LATCH_GAG.done) gagT = null;
      }
      for (let i = 0; i < SHOW_IDS.length; i++) {
        const id = SHOW_IDS[i];
        const s = shows[id];
        if (s !== null) { shows[id] = s + d; if (/** @type {number} */ (shows[id]) > L.GADGETS[/** @type {'lifter'} */ (id)].dur) shows[id] = null; }
        else if (!reduced && id in auto && near(catPos, L.GADGETS[/** @type {'lifter'} */ (id)]) < 30) { auto[id] -= d; if (auto[id] <= 0) { shows[id] = 0; auto[id] = L.GADGETS[/** @type {'lifter'} */ (id)].auto; } }
      }
      const pp = L.pufferPose(shows.puffer, pufferScratch), sd = Math.hypot(cast.bear.state.x - L.BEAR_SPOTS.nap.x, cast.bear.state.z - L.BEAR_SPOTS.nap.z);
      const seat = 0.1 * Math.max(0, Math.min(1, 1 - (sd - 0.1) / 0.5)); // he sits on the pillow while he is on it
      castState.gagT = gagT; castState.puff = pp.puff; castState.lift = seat + pp.lift;
      cast.update(d, clock, catPos, castState);
      applyLocker();
      applyGadgets(clock);
      falls.update(clock);
      wings.update(clock, catPos);
      crowns.update(clock, catPos ?? undefined);
      say.tick(d);
      raft.update(d, clock, catPos, camera, session);
    },
    dispose() {
      raft.dispose();
      wings.dispose(); light.dispose();
      falls.dispose();
      scene.remove(crowns.object);
      crowns.dispose();
      firstView.dispose();
      say.dispose();
      cast.dispose();
      scene.remove(group);
      group.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); m.geometry?.dispose?.(); });
    },
  };
}
