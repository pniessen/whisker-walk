// =============================================================================
// KETTLE QUAY (slice 2b: the people and the round of doors). The six shopkeepers at their doors, drawn with the EXISTING jointed people kit (the walk's `ctx.people`; no new people code), and the
// six plates of the round (kettlequayfolkdata.js: the confirmed names and lines; kettlequayround.js: the walk-scoped counter). Each one has a job and one habit (sweeps, counts, talks to the gulls,
// polishes, hums, ties a rope); none chases, scolds or sells; nobody wears anything on the head (C1). NEVER MORE THAN THREE ARE DRAWN AT ONCE: the three nearest the cat within SHOW_WITHIN metres.
// Press E at a lit plate: the cat eats (the walk's short eat pose: interact() answers 'eat'), the keeper's own line shows, the plate empties, the door's lamp goes on and the door's small reward plays.
// The fourth plate plays the short tune (an existing sound) and lights the deck lamp and the gangway. No timer, no fail, no paws (D6), nothing saved. Two cats: the plate shows two dishes while the
// second cat is in the walk (life.second), and either cat's plate counts on the one shared counter (promptAt/interact answer for ANY position, so the lent seat serves cat two).
// Reduced motion: everyone is posed once and holds still; the glow and the lamps stay on without pulsing; the rewards that need movement are skipped. No random number, no clock (one clock T).
// No writing in the world (C6): the only words are the keepers' own lines, shown as a toast beside the keeper's name.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';
import { bus } from '../events.js';
import { REST_PROMPTS } from '../rests.js';
import { FERRY, GANGWAY } from './istanbulcatsplan.js';
import { DECK_Y } from './kettlequayplan.js';
import { FOLK, PLATES, STAND, LOOK, FOOD_LOOK, REACH, SHOW_WITHIN, MAX_VISIBLE } from './kettlequayfolkdata.js';
import { createRound } from './kettlequayround.js';

/** The EXISTING sounds each reward and the end tune ring (a test holds this list to names the audio module has). */
export const FOLK_SOUNDS = Object.freeze({ cosy: 'purr', sneeze: 'trill', horn: 'trill', tune: 'collectArp' });
export const HEADS_SECONDS = 6;
export const GULL_SECONDS = 3.2;
const PUFF_SECONDS = 1.6;
const SOCK_SECONDS = 0.9;
const HYST = 2;

/** @typedef {{ x: number, z: number } | null | undefined} XZ */
/** @typedef {{ id: string, name: string, group: THREE.Group, person: import('../types/people.js').Person, x: number, z: number, yaw: number, seed: number, neck: THREE.Object3D, shown: boolean, prop: THREE.Object3D | null }} Keeper */
/** @typedef {{ id: string, group: THREE.Group, food: THREE.Mesh, food2: THREE.Mesh, ring: THREE.Mesh, bulb: THREE.Mesh, halo: THREE.Mesh, x: number, y: number, z: number }} Plate */

export const NO_FOLK = Object.freeze({ group: null, update() {}, promptAt: () => /** @type {string | null} */ (null), interact: () => /** @type {string | null} */ (null), second() {}, state: () => ({ shown: /** @type {string[]} */ ([]), taken: /** @type {string[]} */ ([]), count: 0, done: false, lit: /** @type {string[]} */ ([]), deckLit: false, two: false, people: 0 }), fx: Object.freeze({ gull: () => 0, heads: () => 0 }), plateAt: () => /** @type {{ x: number, z: number } | null} */ (null), dispose() {} });

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

export function createKettlequayFolk(/** @type {{ scene: THREE.Scene, people?: unknown, lodNear?: () => number, reducedMotion?: boolean, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, ground: { y: (x: number, z: number) => number } }} */ ctx) {
  const { scene, ground } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null, makeCrowd = typeof ctx.people === 'function' ? /** @type {typeof import('../people/index.js').createPeopleKit} */ (ctx.people) : null;
  const group = new THREE.Group();
  group.name = 'kettlequay:round';
  scene.add(group);
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  /** @type {THREE.Material[]} */ const mats = [];
  const round = createRound();
  let T = 0, S = 0, disposed = false, secondAt = -99, headsAt = -99, gullAt = -99, deckT = -99, target = '';
  /** @type {string[]} */ const lit = [];
  const geo = (/** @type {THREE.BufferGeometry} */ g) => { geos.push(g); return g; };
  const mat = (/** @type {THREE.Material} */ m) => { mats.push(m); return m; };
  const glowMat = (/** @type {number} */ hex, /** @type {number} */ opacity) => mat(new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const flat = (/** @type {THREE.BufferGeometry} */ g) => geo(g.rotateX(-Math.PI / 2));
  const put = (/** @type {THREE.Object3D} */ into, /** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { const o = mark(new THREE.Mesh(geo(g), m)); o.position.set(x, y, z); into.add(o); return /** @type {THREE.Mesh} */ (o); };

  // ---- the plates: a dish with its food, a second dish for the second cat, a soft glow ring, and the door's lamp (dark until its plate is taken) ----
  const brass = mat(litMaterial(0x4a3c30, { roughness: 0.8 })), warm = mat(new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false }));
  const dishG = flat(new THREE.CircleGeometry(0.2, 14)), ringG = flat(new THREE.RingGeometry(0.28, 0.44, 24)), haloG = geo(new THREE.SphereGeometry(0.3, 10, 8)), bulbG = new THREE.SphereGeometry(0.13, 8, 6);
  geos.push(bulbG);
  const haloM = glowMat(0xffb85a, 0.16), ringM = glowMat(0xffd890, 0.34), dark = mat(litMaterial(0x6a5a46, { roughness: 0.9 }));
  /** @type {Plate[]} */ const plates = PLATES.map((p, i) => {
    const f = FOLK[i], g = new THREE.Group(), y = ground.y(p.x, p.z) + 0.05;
    g.name = 'kettlequay:plate:' + p.id;
    const foodM = mat(litMaterial(FOOD_LOOK[/** @type {keyof typeof FOOD_LOOK} */ (f.food)], { roughness: 0.7 }));
    const food = put(g, dishG, foodM, p.x, y, p.z), food2 = put(g, dishG, foodM, p.x + 0.46, y, p.z + 0.1);
    food2.visible = false;
    const ring = put(g, ringG, ringM, p.x, y + 0.01, p.z);
    // the lamp: a thin post beside the plate and a lantern on it (dark brass until the plate is taken, then a warm bulb and a soft halo)
    const px = p.x + (p.side === 'east' || p.side === 'quay' ? -0.55 : 0.55), pz = p.z + (p.side === 'quay' ? 0 : 0.55), top = ground.y(px, pz) + 2.1;
    put(g, new THREE.CylinderGeometry(0.025, 0.03, 2.1, 5), brass, px, top - 1.05, pz);
    put(g, new THREE.SphereGeometry(0.13, 8, 6), dark, px, top, pz);
    const bulb = put(g, bulbG, warm, px, top, pz), halo = put(g, haloG, haloM, px, top, pz);
    bulb.visible = false; halo.visible = false;
    group.add(g);
    return { id: p.id, group: g, food, food2, ring, bulb, halo, x: p.x, y, z: p.z };
  });

  // ---- the deck lamp and the gangway's glow: dark until the round is made ----
  const deckLamp = new THREE.Group(), deckZ = FERRY.z - 3.4, deckX = FERRY.x + 3, deckTop = DECK_Y + 2.3;
  deckLamp.name = 'kettlequay:decklamp';
  put(deckLamp, new THREE.CylinderGeometry(0.03, 0.035, 2.3, 5), brass, deckX, DECK_Y + 1.15, deckZ);
  put(deckLamp, new THREE.SphereGeometry(0.15, 8, 6), dark, deckX, deckTop, deckZ);
  const deckBulb = put(deckLamp, new THREE.SphereGeometry(0.17, 8, 6), warm, deckX, deckTop, deckZ), deckHalo = put(deckLamp, new THREE.SphereGeometry(0.9, 10, 8), haloM, deckX, deckTop, deckZ);
  const gangLen = 4, gangMid = (-12.5 + -16.5) / 2, gangY = (ground.y(-12.5, GANGWAY.z) + ground.y(-16.5, GANGWAY.z)) / 2 + 0.06;
  const gangway = put(deckLamp, flat(new THREE.PlaneGeometry(gangLen, GANGWAY.w - 0.4)), glowMat(0xffd88a, 0.34), gangMid, gangY, GANGWAY.z);
  gangway.rotation.z = -Math.atan2(ground.y(-16.5, GANGWAY.z) - ground.y(-12.5, GANGWAY.z), gangLen); // the deck end is the high one (+x is the quay)
  deckLamp.visible = false;
  group.add(deckLamp);

  // the deckhand's rope: a coil on the deck by his feet
  put(group, flat(new THREE.TorusGeometry(0.24, 0.05, 6, 14)), mat(litMaterial(0xc9b48a, { roughness: 0.95 })), STAND[5].x - 1.3, ground.y(STAND[5].x - 1.3, STAND[5].z - 0.6) + 0.06, STAND[5].z - 0.6);

  // ---- the rewards' bits: a puff by the spice seller's plate, two socks that drop beside the plate of the one above the lane ----
  const puffM = glowMat(0xe8d8b8, 0.5), sockM = mat(litMaterial(0xe8e0d0, { roughness: 0.9 })), sockB = mat(litMaterial(0xc8604a, { roughness: 0.9 }));
  const puffs = Array.from({ length: 6 }, (_, i) => { const o = put(group, new THREE.SphereGeometry(0.1, 6, 5), puffM, 0, 0, 0); o.visible = false; o.userData.i = i; return o; });
  const socks = [0, 1].map((i) => { const s = new THREE.Group(); put(s, new THREE.BoxGeometry(0.1, 0.26, 0.09), i ? sockB : sockM, 0, 0, 0); put(s, new THREE.BoxGeometry(0.1, 0.09, 0.2), i ? sockB : sockM, 0, -0.12, 0.07); s.visible = false; group.add(s); return s; });
  /** @type {{ puff: { at: number, plate: Plate } | null, sock: { at: number, plate: Plate } | null }} */ const drop = { puff: null, sock: null };

  // ---- the people (only when the walk hands the people kit: the plain tests and the picture pages without it have the plates and no one) ----
  const crowd = makeCrowd ? withLocalUuids('kettlequay-folk-crowd', () => makeCrowd({ reducedMotion: still, lodNear: ctx.lodNear })) : null;
  /** @type {Keeper[]} */ const keepers = [];
  /** @type {THREE.Material | null} */ let propM = null;
  const joint = (/** @type {import('../types/people.js').Person} */ pr, /** @type {string} */ n) => pr.skeleton.bones.findIndex((b) => b.name === n) * 3;
  const arm = (/** @type {import('../types/people.js').Person} */ pr, /** @type {string} */ side, /** @type {number} */ fwd, /** @type {number} */ out, /** @type {number} */ elbow) => {
    const r = pr.target.rot, j = joint(pr, `upperArm${side}`), sd = side === 'L' ? -1 : 1;
    r[j] = fwd; r[j + 2] = sd * out; r[joint(pr, `forearm${side}`)] = elbow;
  };
  /** What each one does with their arms and head at clock t (their own phase s): the habit, drawn. Returns the neck's own nod (x) and tilt (z). */
  function habit(/** @type {Keeper} */ k, /** @type {number} */ t) {
    const pr = k.person, s = k.seed * 6.2832, r = pr.target.rot, chest = joint(pr, 'chest');
    let nod = 0, tilt = 0;
    if (k.id === 'd1') { // sweeps her step: the broom to and fro, a lean into it
      const w = Math.sin(t * 2.4 + s);
      arm(pr, 'R', 0.75 + 0.2 * w, 0.1, 0.55); arm(pr, 'L', 0.7 + 0.2 * w, 0.18, 0.7); r[chest] = -0.28 - 0.08 * w; nod = 0.25;
    } else if (k.id === 'd2') { // counts his jars: a pointing hand beat by beat, then a pause (he loses count) and starts again
      const run = (t / 11 + k.seed) % 1, on = run < 0.72, beat = on ? Math.max(0, Math.sin(t * 3.1)) : 0;
      arm(pr, 'R', 0.95 + 0.25 * beat, 0.12, 1.25 - 0.2 * beat); arm(pr, 'L', 0.35, 0.12, 1.15); nod = on ? 0.12 + 0.16 * beat : -0.12; tilt = on ? 0 : 0.14;
    } else if (k.id === 'd3') { // talks to the gulls: one hand out and easy, the other on his hip, his head turning to the water
      arm(pr, 'R', 1.5 + 0.25 * Math.sin(t * 1.4 + s), 0.3, 0.45); arm(pr, 'L', 0.2, 0.55, 1.65);
    } else if (k.id === 'd4') { // polishes the same glass: small circles, in both hands, held at the chest
      const c = t * 2.6 + s;
      arm(pr, 'R', 0.62 + 0.08 * Math.sin(c), 0.12, 1.4); arm(pr, 'L', 0.62 + 0.08 * Math.cos(c), 0.12, 1.4); nod = 0.28;
    } else if (k.id === 'd5') { // hangs the washing: one hand up to the line, the other holding the cloth at her chest, and a sway as she hums
      const w = Math.sin(t * 1.5 + s);
      arm(pr, 'R', 2.2 + 0.18 * w, 0.2, 0.3); arm(pr, 'L', 0.85, 0.15, 1.4); tilt = 0.08 * Math.sin(t * 1.1 + s); nod = -0.12;
    } else { // ties the rope, whistles: both hands working low in front, the head up
      const w = Math.sin(t * 2.5 + s);
      arm(pr, 'R', 0.7 + 0.12 * w, 0.12, 1.0); arm(pr, 'L', 0.7 - 0.12 * w, 0.12, 1.0); r[chest] = -0.18; nod = -0.18; tilt = 0.06 * Math.sin(t * 0.9);
    }
    return { nod, tilt };
  }
  /** The prop in a hand, by person: a broom, a glass (one small solid each). Held at the right hand's bone. */
  function propFor(/** @type {string} */ id) {
    const m = propM ?? (propM = mat(litMaterial(0xffffff, { roughness: 0.8, vertexColors: true })));
    /** @type {THREE.BufferGeometry[]} */ const parts = [];
    const tint = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex) => { const c = new THREE.Color(hex), n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    if (id === 'd1') { parts.push(tint(new THREE.CylinderGeometry(0.014, 0.014, 1.2, 5).translate(0, 0.1, 0), 0x8a6a42), tint(new THREE.BoxGeometry(0.2, 0.14, 0.05).translate(0, -0.6, 0), 0xc9a24a)); } else if (id === 'd4') { parts.push(tint(new THREE.CylinderGeometry(0.036, 0.026, 0.1, 8).translate(0, 0, 0), 0xd8e4ea)); } else return null;
    const o = mark(new THREE.Mesh(geo(mergeGeometries(parts, false)), m));
    for (const p of parts) p.dispose();
    return o;
  }
  if (crowd) {
    FOLK.forEach((f, i) => withLocalUuids(`kettlequay-folk:${f.id}`, () => {
      const at = STAND[i], spot = crowd.buildSpot({ ...LOOK[/** @type {keyof typeof LOOK} */ (f.id)], x: at.x, z: at.z });
      const person = spot.people[0];
      for (const p of spot.people) if (p !== person) { crowd.people.splice(crowd.people.indexOf(p), 1); p.dispose(); }
      const g = new THREE.Group();
      g.name = `kettlequay:keeper:${f.id}`;
      person.figure.rotation.y = Math.PI; // the kit's figure faces -z; the group's front is +z
      g.add(person.figure);
      g.position.set(at.x, ground.y(at.x, at.z), at.z);
      g.rotation.y = at.yaw;
      g.traverse((m) => { /** @type {THREE.Mesh} */ (m).castShadow = false; m.userData.noCast = true; });
      person.setDetail('far');
      person.look.seed = (i * 0.618034) % 1;
      g.visible = false;
      group.add(g);
      const prop = propFor(f.id);
      if (prop) { person.bones.handR.add(prop); prop.position.set(0, -0.04, 0.02); prop.rotation.set(0, 0, f.id === 'd1' ? 0.2 : 0); }
      const keeper = { id: f.id, name: f.name, group: g, person, x: at.x, z: at.z, yaw: at.yaw, seed: person.look.seed, neck: person.bones.neck, shown: false, prop };
      keepers.push(keeper);
      habit(keeper, 0); crowd.pose(person, { mode: 'stand', t: 0, reducedMotion: true }); habit(keeper, 0); crowd.applyPose(person, 0);
    }));
  }

  // ---- the round: what the press does ----
  const reward = {
    cosy: () => audio?.[FOLK_SOUNDS.cosy]?.(1.2),
    sneeze: (/** @type {Plate} */ p) => { audio?.[FOLK_SOUNDS.sneeze]?.(0.5, 1.7); drop.puff = { at: T, plate: p }; },
    gull: () => { gullAt = T; },
    heads: () => { headsAt = T; },
    socks: (/** @type {Plate} */ p) => { drop.sock = { at: T, plate: p }; },
    horn: () => audio?.[FOLK_SOUNDS.horn]?.(0.35, 0.45),
  };
  function near(/** @type {XZ} */ c) {
    if (!c) return null;
    let best = /** @type {Plate | null} */ (null), bd = REACH;
    for (const p of plates) { if (round.has(p.id)) continue; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  function promptAt(/** @type {XZ} */ pos) { const p = near(pos); target = p ? p.id : ''; return p ? REST_PROMPTS.eat : null; }
  function interact() {
    const id = target; target = '';
    const p = plates.find((q) => q.id === id), f = FOLK.find((q) => q.id === id);
    if (!p || !f) return null;
    const r = round.take(id);
    if (!r.ok) return null;
    p.food.visible = false; p.food2.visible = false; p.ring.visible = false; p.bulb.visible = true; p.halo.visible = true;
    lit.push(id);
    bus.emit('discovery', { type: 'kettlequaynote', key: 'kettlequay-plate-' + id, label: `${f.name}: ${f.line}`, points: 0, repeat: false });
    reward[/** @type {keyof typeof reward} */ (f.reward)](p);
    if (r.justDone) { deckLamp.visible = true; deckT = T; audio?.[FOLK_SOUNDS.tune]?.(); }
    return 'eat';
  }

  // ---- each frame ----
  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {XZ} */ catAt) {
    if (disposed) return;
    S += Math.min(dt, 0.1);
    if (!still) T += Math.min(dt, 0.1); // reduced motion: the animation clock stays still (S still runs: who is in the walk is not an animation)
    const two = S - secondAt < 1.5;
    const pulse = still ? 1 : 0.75 + 0.25 * Math.sin(T * 2.2);
    for (const p of plates) {
      p.food2.visible = two && !round.has(p.id);
      ringM.opacity = 0.34 * pulse;
      if (p.halo.visible) p.halo.scale.setScalar(still ? 1 : 1 + 0.04 * Math.sin(T * 3 + p.x));
    }
    if (deckLamp.visible) { const k = still ? 1 : smooth((T - deckT) / 1.2); deckHalo.scale.setScalar(0.6 + 0.4 * k); /** @type {THREE.MeshBasicMaterial} */ (gangway.material).opacity = 0.34 * k * pulse; deckBulb.visible = true; }
    // who is drawn: the three nearest the cat within SHOW_WITHIN (a drawn one stays until a step past it or until a fourth is nearer)
    if (keepers.length) {
      const dist = keepers.map((k) => ({ k, d: catAt ? Math.hypot(catAt.x - k.x, catAt.z - k.z) : Infinity })).sort((a, b) => a.d - b.d);
      dist.forEach(({ k, d }, rank) => { k.shown = rank < MAX_VISIBLE && d < SHOW_WITHIN + (k.shown ? HYST : 0); k.group.visible = k.shown; });
      const n = typeof ctx.lodNear === 'function' ? ctx.lodNear() : 12, lod = Number.isFinite(n) ? n : 12;
      for (const { k, d } of dist) {
        if (!k.shown) continue;
        const pr = k.person;
        if (d >= lod + 1) { if (pr.detail !== 'far') pr.setDetail('far'); } else if (d <= lod - 1) { if (pr.detail !== 'near') pr.setDetail('near'); }
        if (still) continue;
        crowd.pose(pr, { mode: 'stand', t: T, reducedMotion: false });
        const h = habit(k, T);
        crowd.applyPose(pr, dt);
        // the head: toward the cat when she is near (gently), toward the gulls for the fishmonger, else a slow glance about; the habit's own nod and tilt
        let yaw = 0.25 * Math.sin(T * 0.4 + k.seed * 6.2832);
        if (catAt && d < 6) { const rel = Math.atan2(catAt.x - k.x, catAt.z - k.z) - k.yaw; yaw = Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(rel), Math.cos(rel)))) * smooth((6 - d) / 3); } else if (k.id === 'd3') yaw = 0.6 * Math.sin(T * 0.5);
        k.neck.rotation.set(h.nod, yaw, h.tilt);
      }
    }
    // the rewards
    const pf = drop.puff, sd = drop.sock;
    if (pf) {
      const u = (T - pf.at) / PUFF_SECONDS;
      puffs.forEach((o, i) => { o.visible = !still && u >= 0 && u < 1; if (!o.visible) return; const a = i * 1.05 + 0.4; o.position.set(pf.plate.x + Math.cos(a) * 0.35 * u, pf.plate.y + 0.2 + 0.7 * u + i * 0.03, pf.plate.z + Math.sin(a) * 0.35 * u); o.scale.setScalar(0.6 + 1.6 * u); });
      puffM.opacity = 0.5 * (1 - smooth(u));
      if (u >= 1) drop.puff = null;
    }
    if (sd) {
      const u = still ? 1 : Math.min(1, (T - sd.at) / SOCK_SECONDS), fall = 1 - (1 - u) * (1 - u);
      socks.forEach((s, i) => { s.visible = true; s.position.set(sd.plate.x + (i ? -0.45 : 0.4), sd.plate.y + 0.07 + (1 - fall) * 2.2, sd.plate.z + (i ? 0.5 : 0.35)); s.rotation.set(0, i * 2.2 + u * 1.2, 0.2 - i * 0.4); });
    }
  }

  return {
    group, update, promptAt, interact,
    /** Cat two is in the walk: its dishes show for a moment (called each frame by the walk's second-cat hook). */
    second() { secondAt = S; },
    /** The gull's pull toward the fishmonger's plate (0..1, a there-and-back) and how hard the garden's strays look at her (0..1), for the life's own animals. */
    fx: {
      gull: () => { const u = (T - gullAt) / GULL_SECONDS; return still || u < 0 || u >= 1 ? 0 : Math.sin(Math.PI * smooth(u)); },
      heads: () => { const u = (T - headsAt) / HEADS_SECONDS; return u < 0 || u >= 1 ? 0 : 1 - smooth((u - 0.7) / 0.3); },
    },
    plateAt: (/** @type {string} */ id) => { const p = plates.find((q) => q.id === id); return p ? { x: p.x, z: p.z } : null; },
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ shown: keepers.filter((k) => k.shown).map((k) => k.id), taken: round.taken, count: round.count, done: round.done, lit: [...lit], deckLit: deckLamp.visible, two: plates.some((p) => p.food2.visible), people: keepers.length }),
    keepers,
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const k of keepers) k.person.bones.handR.remove(...(k.prop ? [k.prop] : []));
      for (const g of geos.splice(0)) g.dispose();
      for (const m of mats.splice(0)) m.dispose();
      keepers.length = 0;
      crowd?.dispose();
    },
  };
}
