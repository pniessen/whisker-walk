// =============================================================================
// THE GREAT WALL, SLICE 2: THE LIFE. Built once a walk by greatwallstagelife.js (greatwall.js's life(ctx)); on for everyone like the place (src/greatwallflag.js; ?greatwall=0 turns it off). Told in one walk and saved NOWHERE.
//   * THREE BEACONS, one on each tower: E lights one (any order). Each answers with a flare and the lamps of the stretch toward the next tower, 0.9 s apart (relayAt, greatwallrelay.js); the sky
//     warms a step with each. The third starts the finale: the lamps of the whole wall, the six far towers one by one into the haze, a bell, once.
//   * THE SCROLL: E takes it from the stand at the Gate, E puts it on the first tower's shelf, E takes it on, E puts it on the third tower's shelf (greatwalljobs.js).
//   * THE NEEDS-TWO GATE (behind ?needstwo=1, two cats on one screen only): a portcullis across the third tower's stair stays down until one cat stands on the plate at the stair's foot and the other
//     on the mark beyond it (the jobs' own rule, src/jobs/needstwo.js); it lets go after 90 s, or when a friend leaves. A solo cat never sees it.
//   * THE MAGPIE (hops along the parapet away from a near cat), TWO HARES (hop away across the shoulder), THE WIND CHIMES at the Gate, PENNANTS that stream in the gusts.
// EVERY PRESS IS ANSWERED, and anything usable says what to press while she is near (reach is generous). Reduced motion holds still: the relay is its end state, nothing hops, sways or flickers.
// The lite rung draws half the lamps, no pennants and one hare. No score, no timer, no fail. No random number: its only clock is the walk's seconds.
// =============================================================================
import * as THREE from 'three';
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import { skyBackground } from '../render/sky.js';
import { needsTwoOn } from '../jobs/needstwoflag.js';
import { createTwoRule } from '../jobs/needstwo.js';
import * as P from './greatwallplan.js';
import * as L from './greatwalllifeplan.js';
import * as J from './greatwalljobs.js';
import { RELAY, RELAY_END, relayAt } from './greatwallrelay.js';
import { createWallSound } from './greatwallsound.js';
import * as K from './greatwalllifeparts.js';
import * as Lt from './greatwalllights.js';
import { setWall, clearWall } from './greatwalllink.js';
import './greatwallwords.js';
import { createGroundDetail } from './greatwallground.js';

export const SKY_LEVELS = 8;
export const SKY_GOLD = Object.freeze({ top: 0xf0a860, horizon: 0xf8c98a, mix: 0.8 });
const HOP = Object.freeze({ speed: 9, min: 0.7, max: 2.6, rest: 1.5 });

const near = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const say = (/** @type {string} */ label) => bus.emit('discovery', { type: 'greenhousenote', key: label, label, points: 0, repeat: false });
const gold = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

/** @typedef {{ cat?: { position: THREE.Vector3, rotation: { y: number } }, remotes?: { list?: unknown }, fx?: { burst: (pos: unknown, color: number, count: number, opts?: object) => void } }} SessionLike */
/** @typedef {{ scene: THREE.Scene, player?: unknown, reducedMotion?: boolean, tier?: { shadows?: boolean, name?: string } | null, audio?: Parameters<typeof createWallSound>[0], ground?: { y?: (x: number, z: number) => number } | null }} LiveCtx */
/** @typedef {{ x: number, y?: number, z: number }} Pt */

/** The friends drawn in this walk (couch play's cat two): their positions. @param {SessionLike | undefined} session */
function friendCats(session) {
  const list = session?.remotes?.list;
  return /** @type {Pt[]} */ ((Array.isArray(list) ? list : []).map((r) => (r?.group?.visible === false ? null : r?.group?.position)).filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.z)));
}

/** The sky at one of SKY_LEVELS steps of warmth: the day's own pair, warmed toward gold. */
export function skyColours(/** @type {number} */ level, /** @type {{ top: number, horizon: number }} */ day) {
  const w = (Math.max(0, Math.min(SKY_LEVELS, level)) / SKY_LEVELS) * SKY_GOLD.mix;
  return { top: gold(day.top, SKY_GOLD.top, w), horizon: gold(day.horizon, SKY_GOLD.horizon, w) };
}

/** The words of each prompt (every phrase id a literal, as test/clanphrases.test.js reads them). @param {ReturnType<typeof J.promptKind>} kind */
function promptWords(kind) {
  return kind === 'beacon' ? phrase('greatwall.beacon') : kind === 'scroll' ? phrase('greatwall.scroll') : kind === 'shelfPut' ? phrase('greatwall.shelf.put') : kind === 'shelfUp' ? phrase('greatwall.shelf.up') : kind === 'magpie' ? phrase('greatwall.magpie') : phrase('greatwall.chimes');
}

/** @param {LiveCtx} ctx @param {{ ground: { y: (x: number, z: number) => number } }} area */
export function createGreatwallLive(ctx, area) {
  const { scene } = ctx;
  const still = !!ctx.reducedMotion;
  const lite = ctx.tier?.shadows === false || ctx.tier?.name === 'low';
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => (ctx.ground?.y ?? area.ground.y)(x, z);
  const sound = createWallSound(ctx.audio);
  const groundTex = createGroundDetail(scene, ctx.tier); // the ground's stones, tussocks and drifts (greatwallground.js): none on the bare rung
  const glow = Lt.softDisc();
  const lamps = Lt.createLamps(scene, glow, lite);
  const flames = Lt.createFlames(scene, glow);
  const far = Lt.createFarGlows(scene);
  const props = K.createProps(scene);
  const magpie = K.createMagpie(scene);
  const hares = [K.createHare(scene, 0), K.createHare(scene, 1)];
  const chimes = K.createChimes(scene);
  const pennants = K.createPennants(scene);
  if (lite) { pennants.poles.visible = false; pennants.flags.visible = false; hares[1].group.visible = false; }
  const day = /** @type {{ top: number, horizon: number }} */ (scene.userData?.daySky ?? { top: P.LOOK.top, horizon: P.LOOK.horizon });
  const dayPair = { ...day };

  const jobs = J.createJobs();
  const litAt = /** @type {(number | null)[]} */ ([null, null, null]);
  const lastK = [-1, -1, -1];
  const rule = createTwoRule(L.GATE_MOMENT, gy);
  const gateState = { solved: false, openT: 0, shown: false };
  const mp = { perch: 1, hopT: -1, from: 0, to: 0, dur: 1, rest: 0, tilt: 0 };
  const hs = hares.map(() => ({ spot: 0, goal: 0, hopT: -1, from: { x: 0, z: 0 }, to: { x: 0, z: 0 }, dur: 1, rest: 0 }));
  /** @type {J.Offer | null} */ let offer = null;
  /** @type {J.Offer[]} */ const presses = [];
  let catAt = /** @type {Pt | null} */ (null);
  let clock = 0, skyLevel = 0, welcomed = false, swing = 0, gustPrev = 0, magpieSays = 0, chimeSays = 0, finaleSaid = false;

  const magpieAt = () => { const h = mp.hopT >= 0 ? hopPos(L.PERCHES[mp.from], L.PERCHES[mp.to], mp.hopT / mp.dur) : L.PERCHES[mp.perch]; return { x: h.x, z: h.z }; };
  const gateDown = () => gateState.shown && !gateState.solved;

  function hopPos(/** @type {Pt} */ a, /** @type {Pt} */ b, /** @type {number} */ u) {
    const k = Math.min(1, Math.max(0, u)), d = Math.hypot((b.x - a.x), (b.z - a.z));
    return { x: a.x + (b.x - a.x) * k, y: (a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * k + Math.sin(k * Math.PI) * (0.5 + 0.03 * d), z: a.z + (b.z - a.z) * k };
  }

  function lightSky(/** @type {number} */ warm) {
    const level = Math.round(Math.max(0, Math.min(1, warm)) * SKY_LEVELS);
    if (level === skyLevel) return;
    skyLevel = level;
    const c = skyColours(level, dayPair);
    scene.background = skyBackground(c.top, c.horizon);
    if (scene.fog) /** @type {THREE.Fog} */ (scene.fog).color.setHex(c.horizon);
    if (scene.userData) scene.userData.daySky = { top: c.top, horizon: c.horizon };
  }

  /** @param {J.Offer} what @param {SessionLike} [session] */
  function act(what, session) {
    const r = J.pressOffer(jobs, what, gateDown());
    if (r.code === 'lit') {
      litAt[r.i] = clock;
      sound.play('beacon');
      if (!still) { const b = L.beaconAt(r.i); session?.fx?.burst({ x: b.x, y: b.y + 1.2, z: b.z }, 0xffb04a, 14, { ttl: 1.6, gravity: -1 }); }
      say(phrase('greatwall.lit', r.n));
    } else if (r.code === 'gate') { sound.play('gate'); say(phrase('greatwall.gate.down')); }
    else if (r.code === 'took') { sound.play('scroll'); say(phrase('greatwall.scroll.took')); }
    else if (r.code === 'put') { sound.play('put'); say(phrase('greatwall.scroll.put')); }
    else if (r.code === 'took-on') { sound.play('scroll'); say(phrase('greatwall.scroll.on')); }
    else if (r.code === 'delivered') { sound.play('delivered'); say(phrase('greatwall.scroll.done')); }
    else if (r.code === 'magpie') { sound.play('hello'); mp.tilt = 1.4; say(magpieSays++ % 2 ? phrase('greatwall.magpie.1') : phrase('greatwall.magpie.0')); }
    else if (r.code === 'chimes') { sound.play('chimes'); swing = 1; say(chimeSays++ % 2 ? phrase('greatwall.chimes.1') : phrase('greatwall.chimes.0')); }
  }

  /** The relay's lamps, flames, far glows, sky and sounds this frame. */
  function animateRelay() {
    const glow = /** @type {number[]} */ (Array(RELAY.columns).fill(0));
    const farGlow = /** @type {number[]} */ (Array(RELAY.farTowers).fill(0));
    let warm = 0;
    for (let i = 0; i < 3; i++) {
      const t0 = litAt[i];
      if (t0 === null) { flames.set(i, 0, clock, still); continue; }
      const k = still ? RELAY_END : clock - t0;
      const r = relayAt(k, jobs.order.indexOf(i) + 1);
      flames.set(i, r.flare, clock, still);
      warm = Math.max(warm, r.warm);
      const first = L.LAMP_XS.indexOf(P.TOWER_XS[i]);
      r.stretch.forEach((g, s) => { const col = first + s; if (col < RELAY.columns && L.stretchOf(col)?.stretch === i) glow[col] = Math.max(glow[col], g); });
      r.wall.forEach((g, c) => { glow[c] = Math.max(glow[c], g); });
      r.far.forEach((g, c) => { farGlow[c] = Math.max(farGlow[c], g); });
      if (!still) {
        const prev = lastK[i];
        for (let s = 0; s < RELAY.lampsPerStretch; s++) { const at = RELAY.lampFirst + s * RELAY.lampGap; if (prev < at && k >= at) sound.play(/** @type {'lamp0' | 'lamp1' | 'lamp2'} */ (`lamp${s % 3}`)); }
        if (r.lit >= 3 && prev < RELAY.finaleAt && k >= RELAY.finaleAt) { sound.play('bell'); say(phrase('greatwall.finale')); finaleSaid = true; }
      } else if (r.lit >= 3 && !finaleSaid) { finaleSaid = true; say(phrase('greatwall.finale')); }
      lastK[i] = k;
    }
    lamps.set(glow);
    far.set(farGlow);
    lightSky(warm);
  }

  /** The magpie hops away from a near cat and flaps while she does. @param {number} dt */
  function animateMagpie(dt) {
    const g = magpie.group;
    if (mp.hopT >= 0) {
      mp.hopT += dt;
      if (mp.hopT >= mp.dur) { mp.perch = mp.to; mp.hopT = -1; mp.rest = HOP.rest; }
    } else if (!still && catAt) {
      mp.rest -= dt;
      const here = L.PERCHES[mp.perch];
      if (mp.rest <= 0 && near(catAt, here) < L.SHY.magpie) {
        const to = L.farthestSpot(L.PERCHES, catAt, mp.perch);
        mp.from = mp.perch; mp.to = to; mp.hopT = 0;
        mp.dur = Math.min(HOP.max, Math.max(HOP.min, Math.abs(L.PERCHES[to].x - here.x) / HOP.speed));
      }
    }
    const p = mp.hopT >= 0 ? hopPos(L.PERCHES[mp.from], L.PERCHES[mp.to], mp.hopT / mp.dur) : L.PERCHES[mp.perch];
    g.position.set(p.x, p.y ?? 0, p.z);
    if (mp.hopT >= 0) g.rotation.y = Math.atan2(L.PERCHES[mp.to].x - L.PERCHES[mp.from].x, L.PERCHES[mp.to].z - L.PERCHES[mp.from].z);
    else if (!still && catAt && near(catAt, p) < 14) g.rotation.y = Math.atan2(catAt.x - p.x, catAt.z - p.z);
    mp.tilt = Math.max(0, mp.tilt - dt);
    magpie.body.rotation.z = still ? 0 : Math.sin(clock * 2.3) * 0.04 + (mp.tilt > 0 ? Math.sin(mp.tilt * 9) * 0.25 : 0);
    magpie.wings.forEach((w, i) => { const flying = mp.hopT >= 0 && !still; w.rotation.z = flying ? (i ? -1 : 1) * Math.sin(clock * 32) * 0.9 : 0; w.scale.x = flying ? 1 : 0.35; }); // (folded at her sides at rest)
  }

  /** The hares sit, watch, and hop off to the farthest of their spots when the cat gets near. @param {number} dt */
  function animateHares(dt) {
    hares.forEach((h, i) => {
      const s = hs[i], spots = L.HARE_SPOTS[i];
      if (s.hopT >= 0) {
        s.hopT += dt;
        if (s.hopT >= s.dur) { s.spot = s.goal; s.hopT = -1; s.rest = HOP.rest; }
      } else if (!still && catAt) {
        s.rest -= dt;
        if (s.rest <= 0 && near(catAt, spots[s.spot]) < L.SHY.hare) {
          const to = L.farthestSpot(spots, catAt, s.spot);
          s.from = spots[s.spot]; s.to = spots[to]; s.goal = to; s.hopT = 0;
          s.dur = Math.min(HOP.max, Math.max(HOP.min, near(s.from, s.to) / (HOP.speed * 0.6)));
        }
      }
      const at = s.hopT >= 0 ? { x: s.from.x + (s.to.x - s.from.x) * (s.hopT / s.dur), z: s.from.z + (s.to.z - s.from.z) * (s.hopT / s.dur) } : spots[s.spot];
      const arc = s.hopT >= 0 ? Math.abs(Math.sin((s.hopT / s.dur) * Math.PI * 3)) * 0.45 : 0;
      h.group.position.set(at.x, gy(at.x, at.z) + arc, at.z);
      if (s.hopT >= 0) h.group.rotation.y = Math.atan2(s.to.x - s.from.x, s.to.z - s.from.z);
      else if (!still && catAt && near(catAt, at) < 12) h.group.rotation.y = Math.atan2(catAt.x - at.x, catAt.z - at.z);
    });
  }

  /** The wind: pennants stream, the chimes sway, and a rising gust rings them (once per gust). @param {number} dt */
  function animateWind(dt) {
    const gust = still ? 0 : L.gustAt(clock);
    if (!lite) pennants.set(gust, clock, still);
    swing = Math.max(0, swing - dt * 0.6);
    chimes.mesh.rotation.z = still ? 0 : Math.sin(clock * 2.2) * 0.1 * gust + Math.sin(clock * 9) * 0.12 * swing * swing;
    chimes.mesh.rotation.x = still ? 0 : Math.sin(clock * 1.7 + 1) * 0.08 * gust;
    if (!still && catAt && near(catAt, L.CHIMES) < 45) {
      if (gustPrev < 0.7 && gust >= 0.7) sound.play('wind');
      if (gustPrev < L.GUST_RING && gust >= L.GUST_RING) { sound.play('chimes'); swing = Math.max(swing, 0.6); }
    }
    gustPrev = gust;
  }

  /** The scroll goes where the job says: on its stand, in the cat's mouth, or on a shelf. */
  function placeScroll() {
    const sc = props.scroll;
    sc.visible = true;
    if (jobs.scroll === 'stand') sc.position.set(L.STAND.x, L.STAND.y + 1.04, L.STAND.z);
    else if (J.carrying(jobs) && catAt) {
      sc.position.set(catAt.x, (catAt.y ?? gy(catAt.x, catAt.z)) + 0.42, catAt.z);
    } else {
      const sh = L.shelfAt(L.SHELF_TOWERS[jobs.scroll === 'delivered' ? 1 : 0]);
      sc.position.set(sh.x, sh.y + 0.66, sh.z);
    }
  }

  /** The needs-two gate: only with ?needstwo=1 and a friend on the same screen. @param {number} dt @param {SessionLike | undefined} session */
  function animateGate(dt, session) {
    const friends = needsTwoOn() ? friendCats(session) : [];
    const on = friends.length > 0 && catAt !== null;
    if (on && !gateState.shown) { gateState.shown = true; props.gate.visible = true; }
    if (!on && gateState.shown && !gateState.solved) { gateState.shown = false; props.gate.visible = false; gateState.openT = 0; }
    if (gateState.shown && !gateState.solved && catAt) {
      const a = rule.step(dt, [{ x: catAt.x, y: catAt.y ?? gy(catAt.x, catAt.z), z: catAt.z }, ...friends.map((f) => ({ x: f.x, y: f.y ?? 0, z: f.z }))]);
      props.setGate(a.taken, 0);
      if (a.done || a.gaveUp) { gateState.solved = true; sound.play('gateup'); say(phrase('greatwall.gate.up')); }
    }
    if (gateState.solved) { gateState.openT = still ? 1 : Math.min(1, gateState.openT + dt / 1.1); props.setGate([true, true], gateState.openT); }
  }

  function animate(/** @type {number} */ dt, /** @type {SessionLike | undefined} */ session) {
    clock += dt;
    animateRelay();
    animateMagpie(dt);
    animateHares(dt);
    animateWind(dt);
    animateGate(dt, session);
    placeScroll();
  }

  const wall = { lit: () => jobs.order.length, litList: () => [...jobs.lit] }; // (the story chunk reads how the beacons stand: greatwalllink.js)
  setWall(wall);
  return {
    jobs,
    get gateDown() { return gateDown(); },
    promptAt(/** @type {Pt | null | undefined} */ catPos) {
      offer = catPos ? J.offerAt(catPos, jobs, magpieAt()) : null;
      return offer ? promptWords(J.promptKind(offer, jobs)) : null;
    },
    interact() {
      if (offer) presses.push(offer);
      offer = null;
      return null;
    },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {Pt} */ catPos, /** @type {unknown} */ camera, /** @type {SessionLike | undefined} */ session) {
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0;
      catAt = catPos ?? null;
      for (const press of presses.splice(0)) act(press, session);
      animate(d, session);
      if (!welcomed && clock > 1.2) { welcomed = true; say(phrase('greatwall.arrive')); }
    },
    dispose() {
      clearWall(wall);
      sound.dispose();
      groundTex?.dispose();
      glow.dispose();
      for (const o of [lamps.mesh, lamps.halo, ...flames.layers, flames.halo, far.mesh, props.fixed, props.scroll, props.gate, magpie.group, ...hares.map((h) => h.group), chimes.mesh, pennants.poles, pennants.flags]) {
        o.removeFromParent();
        o.traverse((n) => { const m = /** @type {THREE.Mesh} */ (n); m.geometry?.dispose?.(); /** @type {THREE.Material | undefined} */ (m.material)?.dispose?.(); });
      }
    },
  };
}
