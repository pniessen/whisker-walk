// =============================================================================
// Appletree Farm's animals in the walk: the simulation (src/farmsim.js) drawn
// with the models (src/farmmodels.js), and the cat's ride on a cow.
//
// game/walk.js builds one for a Farm walk (session.farm; every other place has
// NO_FARM) and main.js calls update() once a frame, after the player has
// moved. Nothing here is sent to a co-walker: like critters.js's creatures,
// each device has its own animals.
//
// THE RIDE. Each cow's back is a perch record (climbing.js) that this module
// moves with her and adds to the area's perches, so the ordinary jump (Space,
// or the paw button on touch) lands the cat on it, the ordinary "press again
// or push the stick" gets her off, and the jump hint (hints.js) shows beside a
// cow as beside any perch. While session.perched is a cow's perch this module
// carries the cat; when it stops being one, it puts her down beside the cow
// (farmsim.js dismountSpot: free ground, inside the bounds). A cow has no
// collider at all: a cat walks round her and under her and is never shoved.
// =============================================================================
import * as THREE from 'three';
import { createFarmSim, dismountSpot, FARM_ANIMAL_TYPES, COW, GOAT } from './farmsim.js';
import { createFarmPoses, GOAT_SIZE, ease, wrap } from './farmpose.js';
import { createFarmJobs, FARM_HAT_ID, JOB } from './farmjobs.js';
import {
  buildCow, buildGoat, buildSheepdog, buildHen, chickGeometry, ducklingGeometry, farmAnimalMaterial, HEN_COLORS,
  strawHatGeometry, eggNestGeometry, buildOwl, buildBarnCat, kittenGeometry, saucerGeometry, appleGeometry, mouseGeometry,
} from './farmmodels.js';
import { withLocalUuids } from './world/localuuids.js';
import { FLAT_GROUND } from './ground.js';

export { FARM_ANIMAL_TYPES };
export { NO_FARM } from './farmnone.js';
export { COW_STRIDE, COW_SWING, COW_LOOK, COW_LOOK_BACK, GOAT_LOOK, DOG_LOOK } from './farmpose.js';

// How big each model is drawn (the game's cat is a big cat: a collie drawn at
// its modelled size would be no taller than she is).
export const SIZE = Object.freeze({ cow: COW.SIZE, farmgoat: GOAT_SIZE, sheepdog: 1.45 });
// The farmer's straw hat as it is carried (carryables.js draws the same hat):
// how big, against the scarecrow's (a brim 0.5 m across the radius).
export const HAT_CARRIED = 0.44;
// A grain-store mouse is drawn twice its modelled size: beside the game's big
// cat a true-sized mouse is a speck.
const MOUSE_SIZE = 2;
// The barn cat and her kittens, likewise: she is a little smaller than the
// player's cat, and a kitten is a third of her.
const LOFT_CAT_SIZE = 2.2;
const KITTEN_SIZE = 1.9;

// Step 3: what the jobs and the finds are drawn with, added to the scene. Every one is a mesh or two on the animals'
// material and casts nothing. `extras` and `shared` collect what dispose() must take away.
/** @param {{ scene: THREE.Scene, area: import('./types/nia15a').FarmArea, jobs: ReturnType<typeof createFarmJobs>, views: import('./types/nia15a').FarmView[], extras: THREE.Object3D[], shared: THREE.BufferGeometry[], material: THREE.Material, ground: typeof FLAT_GROUND }} deps */
function buildJobExtras({ scene, area, jobs, views, extras, shared, material, ground }) {
  const A = area.anchors;
  return withLocalUuids('farm-jobs', () => {
    const one = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, yaw = 0, scale = 1) => {
      const m = new THREE.Mesh(geo, material);
      m.userData.noCast = true;
      m.position.set(x, y, z);
      m.rotation.y = yaw;
      if (scale !== 1) m.scale.setScalar(scale);
      return m;
    };
    const place = (/** @type {THREE.Object3D} */ o) => { scene.add(o); extras.push(o); return o; };
    const gy = (/** @type {number} */ x, /** @type {number} */ z) => ground.y(x, z);
    const hatGeo = strawHatGeometry();
    const mouseGeo = mouseGeometry();
    const appleGeo = appleGeometry();
    const eggGeo = eggNestGeometry();
    const saucerGeo = saucerGeometry();
    const kittenGeos = [0xd98a4a, 0x8d8a86, 0xf1ece2].map((hex) => kittenGeometry(hex));
    shared.push(hatGeo, mouseGeo, appleGeo, eggGeo, saucerGeo, ...kittenGeos);
    // the farmer's hat, in the goat's mouth (the goat is drawn bigger: the hat
    // is the size of the one the cat will carry)
    const goatView = views.find((v) => v.a === jobs.hatGoat);
    const goatHat = one(hatGeo, 0, -0.02, 0.06, 0, HAT_CARRIED / SIZE.farmgoat);
    goatHat.rotation.x = 0.5;
    /** @type {NonNullable<typeof goatView>} */ (goatView).parts.mouth.add(goatHat);
    extras.push(goatHat);
    // the scarecrow's hat as the cat wears it (head-local; put on her head when she tries it on)
    const catHat = one(hatGeo, 0, 0.115, 0.015, 0.4, 0.58);
    catHat.rotation.z = 0.08;
    catHat.name = 'farm-scarecrow-hat';
    // not hers: a redress mid-walk (game/findcard.js) lifts it off and puts it back
    catHat.userData.borrowed = true;
    extras.push(catHat);
    // the saucer of milk
    const saucer = place(one(saucerGeo, jobs.saucer.x, gy(jobs.saucer.x, jobs.saucer.z), jobs.saucer.z, 0, 1.7)); // a big cat's saucer
    saucer.visible = false;
    // the grain-store mice
    const mice = jobs.mice.map((m) => { const o = place(one(mouseGeo, m.x, gy(m.x, m.z), m.z, m.yaw, MOUSE_SIZE)); o.visible = false; return o; });
    // the barn cat and her kittens, in the hay
    const nest = A.hayloftNest;
    const toVisitor = Math.atan2(A.hayloft.x - nest.x, A.hayloft.z - nest.z);
    const barnCat = buildBarnCat(material);
    barnCat.group.position.set(nest.x, nest.y, nest.z);
    barnCat.group.rotation.y = toVisitor - 0.5;
    barnCat.group.scale.setScalar(LOFT_CAT_SIZE);
    place(barnCat.group);
    const kittens = kittenGeos.map((geo, i) => {
      // in a row along her belly, on the visitor's side
      const a = toVisitor + 0.15 + i * 0.62;
      return place(one(geo, nest.x + Math.sin(a) * (0.72 + 0.07 * i), nest.y, nest.z + Math.cos(a) * (0.72 + 0.07 * i), toVisitor + (i - 1) * 0.6, KITTEN_SIZE));
    });
    // the eggs behind the tractor, and the owl on its beam
    place(one(eggGeo, A.tractorNest.x, gy(A.tractorNest.x, A.tractorNest.z), A.tractorNest.z, 0.4, 1.2));
    const owl = buildOwl(material);
    owl.group.position.set(A.rafters.x, A.rafters.y, A.rafters.z);
    owl.group.scale.setScalar(1.5);
    place(owl.group);
    // two windfall apples: the orchard never has more loose at once
    const apples = [0, 1].map(() => { const o = place(one(appleGeo, 0, 0, 0, 0, JOB.APPLE_R / 0.09)); o.visible = false; return o; });
    return { goatHat, catHat, saucer, mice, barnCat, kittens, owl, apples, scarecrowHat: scene.getObjectByName('scarecrowHat') ?? null };
  });
}

// createFarmAnimals(scene, area, opts) → the Farm's animals for one walk.
//   area            world/farm.js's record (anchors, colliders, bounds, waters, perches)
//   opts.reducedMotion   no idle movement: no breathing, blinking, swaying, ear or tail flicks,
//                        chewing or head-bob (legs still walk, heads still look)
//   opts.onEvent(e)      what happened this frame: { type: 'moo' | 'cluck' | 'peep' | 'goat-butt' |
//                        'goat-copy' | 'dog-hello' | 'chick-follow' | 'ducklings-follow' |
//                        'cow-arrived' | 'ride' | 'dismount', id? } (the caller plays the sounds),
//                        and every event of the jobs and finds (src/farmjobs.js)
//   opts.isFree(x, z)    whether the cat may stand there (for the goat's nudge)
//   opts.ducks()         the pond's ducks, [{ x, z }] (critters.js's), for the ducklings to follow
//   opts.seed            the animals' own dice
//   opts.ground          the walk's ground (src/ground.js); the Farm's is flat
export function createFarmAnimals(/** @type {THREE.Scene} */ scene, /** @type {import('./types/nia15a').FarmArea} */ area, { reducedMotion = false, onEvent = () => {}, isFree = () => true, ducks = () => [], seed, ground = FLAT_GROUND } = /** @type {any} */ ({})) {
  const sim = createFarmSim(area, seed === undefined ? {} : { seed });
  // Step 3: the four jobs and the six finds, on the same animals.
  const jobs = createFarmJobs(area, sim, seed === undefined ? {} : { seed: `${seed}-jobs` });
  const /** @type {import('./types/nia15a').FarmView[]} */ views = [];
  const /** @type {THREE.Object3D[]} */ extras = []; // the jobs' and finds' own small things: Object3Ds in the scene, none of them an animal
  const material = withLocalUuids('farm-animal-material', () => farmAnimalMaterial());
  const /** @type {THREE.BufferGeometry[]} */ shared = [];

  withLocalUuids('farm-animals', () => {
    const add = (/** @type {import('./types/nia15a').FarmAnimal} */ a, /** @type {{ group: THREE.Group, parts: object }} */ built) => {
      built.group.name = a.id;
      built.group.position.set(a.x, ground.y(a.x, a.z), a.z);
      built.group.rotation.y = a.yaw;
      const size = (a.scale ?? 1) * (SIZE[/** @type {keyof typeof SIZE} */ (a.type)] ?? 1);
      if (size !== 1) built.group.scale.setScalar(size);
      scene.add(built.group);
      views.push({ a, group: built.group, parts: /** @type {import('./types/nia15a').FarmParts} */ (built.parts), phase: views.length * 1.7, seed: views.length + 1, k: { mooAt: -100 } });
    };
    for (const cow of sim.cows) add(cow, buildCow(cow.look, material));
    for (const g of sim.goats) add(g, buildGoat(g.look, material));
    sim.hens.forEach((h, i) => add(h, buildHen(HEN_COLORS[i % HEN_COLORS.length], material)));
    add(sim.dog, buildSheepdog(material));
    const chickGeo = chickGeometry();
    const ducklingGeo = ducklingGeometry();
    shared.push(chickGeo, ducklingGeo);
    const small = (/** @type {import('./types/nia15a').FarmAnimal} */ a, /** @type {THREE.BufferGeometry} */ geo) => {
      const group = new THREE.Group();
      const m = new THREE.Mesh(geo, material);
      m.userData.noCast = true;
      group.add(m);
      add(a, { group, parts: { body: m } });
    };
    for (const c of sim.chicks) small(c, chickGeo);
    for (const d of sim.ducklings) small(d, ducklingGeo);
  });

  // ---- step 3: what the jobs and the finds are drawn with ---------------------------
  const fx = buildJobExtras({ scene, area, jobs, views, extras, shared, material, ground });
  let hatHead = /** @type {THREE.Object3D | null} */ (null); // the head the scarecrow's hat is on

  function poseJobs(/** @type {number} */ t, /** @type {number} */ dt, /** @type {THREE.Object3D} */ cat) {
    fx.goatHat.visible = jobs.hatGoat.carry === 'hat';
    fx.saucer.visible = jobs.state.cow === 'milk' || jobs.state.cow === 'done';
    jobs.mice.forEach((m, i) => {
      const o = fx.mice[i];
      o.visible = m.mode === 'idle' || m.mode === 'run';
      if (!o.visible) return;
      o.position.x = m.x; o.position.z = m.z;
      o.rotation.y = m.yaw;
      // nibbling: up on its haunches now and then; flat out when it runs
      o.rotation.x = m.mode === 'idle' && !reducedMotion ? -0.35 * Math.max(0, Math.sin(t * 2.3 + i * 1.9)) : 0;
    });
    // the barn cat lifts her head for a visitor; the kittens breathe, and look up
    const up = jobs.loft.visitor ? 1 : 0;
    fx.k = ease(fx.k ?? 0, up, dt * 3);
    fx.barnCat.parts.head.rotation.x = 0.55 * (1 - fx.k) - 0.15 * fx.k;
    const held = !!area.jobFlags?.nest; // a place-job walk: the job's own barn cat and orange kitten stand in for these two (world/farm.js)
    fx.barnCat.group.visible = !held;
    fx.kittens[0].visible = !held;
    fx.kittens.forEach((/** @type {THREE.Object3D} */ k, /** @type {number} */ i) => {
      k.scale.y = KITTEN_SIZE * (1 + (reducedMotion ? 0 : Math.sin(t * 2.2 + i * 2.1) * 0.035));
      k.rotation.x = -0.18 * fx.k;
    });
    fx.owl.parts.eye.visible = jobs.owl.peek > 0;
    fx.owl.group.scale.y = 1.5 * (1 + (reducedMotion ? 0 : Math.sin(t * 1.3) * 0.015)); // asleep, breathing
    fx.apples.forEach((/** @type {THREE.Object3D} */ o, /** @type {number} */ i) => {
      const a = jobs.apples[i];
      o.visible = !!a;
      if (!a) return;
      o.position.set(a.x, ground.y(a.x, a.z) + a.y, a.z);
      o.rotation.z = a.spin ?? 0;
    });
    // the scarecrow's hat: on him, or on her
    if (fx.scarecrowHat) fx.scarecrowHat.visible = !jobs.scarecrow.worn;
    const head = jobs.scarecrow.worn ? cat?.userData?.parts?.head ?? null : null;
    if (head !== hatHead) {
      if (hatHead) {
        hatHead.remove(fx.catHat);
        for (const c of hatHead.children) if (c.userData.farmHid) { c.visible = true; c.userData.farmHid = false; }
      }
      if (head) {
        // her own hat comes off for as long as she wears his
        for (const c of head.children) if (c.userData.hat && c.visible) { c.visible = false; c.userData.farmHid = true; }
        head.add(fx.catHat);
      }
      hatHead = head;
    }
  }

  const cowById = new Map(sim.cows.map((c) => [c.id, c]));
  const perches = sim.cows.map((c) => c.perch);
  const spottable = views.map((v) => ({ id: v.a.id, type: v.a.type, pos: v.group.position }));
  let /** @type {string | null} */ riding = null;      // the id of the cow the cat is on
  let rideYaw = 0;
  let /** @type {import('./types/nia15a').FarmPerch | null} */ wasPerched = null;
  let jumpT = 0;
  let clock = 0;          // the last frame's time, for a moo that starts between frames
  const simCat = { x: 0, z: 0, y: 0, speed: 0, running: false, inWater: false, perched: false, jumping: false, riding: null, fx: 0, fz: -1, hat: false };
  const two = { x: 0, z: 0, y: 0, speed: 0, running: false, inWater: false, perched: false, jumping: false, riding: null, fx: 0, fz: -1, hat: false };
  const twoCat = (/** @type {import('./types/coop').FarmCat} */ c) => Object.assign(two, c);


  const { poseCow, poseGoat, poseDog, poseHen, poseChick, poseDuckling } = createFarmPoses(reducedMotion, simCat);

  function pose(/** @type {import('./types/nia15a').FarmView} */ v, /** @type {number} */ t, /** @type {number} */ dt) {
    const { a, group, k } = v;
    group.visible = !a.hidden; // a chick inside the coop
    group.position.x = a.x;
    group.position.z = a.z;
    if (!ground.flat) group.position.y = ground.y(a.x, a.z);
    group.rotation.y = a.yaw;
    k.stride = ease(k.stride ?? 0, a.moving ? 1 : 0, dt * 6);
    if (a.type === 'cow') poseCow(v, t, dt);
    else if (a.type === 'farmgoat') poseGoat(v, t, dt);
    else if (a.type === 'sheepdog') poseDog(v, t, dt);
    else if (a.type === 'hen') poseHen(v, t, dt);
    else if (a.type === 'chick') poseChick(v, t);
    else if (a.type === 'duckling') poseDuckling(v, t);
  }

  const api = {
    sim,
    jobs,
    extras,
    perches,
    spottable,
    groups: views.map((v) => v.group),
    views,
    get riding() { return riding; }, get loft() { return { cat: fx.barnCat.group, kittens: fx.kittens }; }, // (loft: the hayloft's own cat and kittens, which placestory/mochi/hayloft.js moves for a moment)

    // update(dt, t, { cat, player, session }): once a frame, after player.update.
    //   cat      the cat's Object3D
    //   player   src/player.js's (speed, zooming, inWater)
    //   session  the walk session (perched, pounceTime)
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ cat: THREE.Object3D, player: import('./types/nia15a').FarmPlayer, session: import('./types/nia15a').FarmSession }} */ { cat, player, session }) {
      const p = cat.position;
      const perch = session.perched ?? null;
      const cow = perch && perch.ride ? cowById.get(perch.ride) ?? null : null;
      // She jumped: a pounce, or a hop up onto something.
      if (perch && perch !== wasPerched) jumpT = 0.3;
      if (jumpT > 0) jumpT -= dt;

      // ---- getting off --------------------------------------------------------
      if (riding && (!cow || cow.id !== riding)) {
        const from = /** @type {NonNullable<ReturnType<typeof cowById.get>>} */ (cowById.get(riding));
        riding = null;
        // Down beside her: only when the cat simply got off (not when she
        // hopped across to another perch, which has already placed her).
        if (!perch && Math.hypot(p.x - from.x, p.z - from.z) < 1.5) {
          const dx = p.x - from.x;
          const dz = p.z - from.z;
          const toward = Math.hypot(dx, dz) > 0.02 ? { x: dx, z: dz } : { x: -Math.sin(cat.rotation.y), z: -Math.cos(cat.rotation.y) };
          const spot = dismountSpot(from, toward, { colliders: area.colliders, bounds: area.bounds, waters: area.waters });
          p.x = spot.x;
          p.z = spot.z;
        }
        onEvent({ type: 'dismount', id: from.id });
      }

      simCat.x = p.x;
      simCat.z = p.z;
      simCat.speed = player.speed ?? 0;
      simCat.running = !!player.zooming || (session.pounceTime ?? 0) > 0;
      simCat.inWater = !!player.inWater;
      simCat.perched = !!perch;
      simCat.jumping = (session.pounceTime ?? 0) > 0 || jumpT > 0;
      simCat.riding = cow ? cow.id : null;
      simCat.fx = -Math.sin(cat.rotation.y);
      simCat.fz = -Math.cos(cat.rotation.y);
      simCat.y = perch ? perch.y ?? 0 : 0;
      simCat.hat = session.carry?.mouth?.held?.id === FARM_HAT_ID;
      sim.step(dt, simCat, { ducks: ducks() });
      jobs.see(session); jobs.step(dt, simCat);

      // ---- riding ------------------------------------------------------------
      if (cow) {
        if (riding !== cow.id) {
          riding = cow.id;
          rideYaw = cow.yaw;
          onEvent({ type: 'ride', id: cow.id });
        }
        // Carried: over her middle. Her height is the perch's own (player.js
        // and avatar.js stand the cat at perchY), and she turns as the cow turns.
        p.x = cow.perch.x;
        p.z = cow.perch.z;
        cat.rotation.y += wrap(cow.yaw - rideYaw);
        rideYaw = cow.yaw;
      }
      wasPerched = perch;

      // The goat's head-butt: a nudge, and only onto ground she may stand on.
      if (sim.nudge && !perch && !player.inWater) {
        const nx = p.x + /** @type {{ dx: number, dz: number }} */ (sim.nudge).dx;
        const nz = p.z + /** @type {{ dx: number, dz: number }} */ (sim.nudge).dz;
        if (isFree(nx, nz)) { p.x = nx; p.z = nz; }
      }
      for (const e of sim.events) {
        if (e.type === 'moo') { const view = views.find((v) => v.a.id === e.id); if (view) view.k.mooAt = t; }
        onEvent(e);
      }
      for (const e of jobs.takeEvents()) onEvent(e);
      clock = t;
      for (const v of views) pose(v, t, dt);
      poseJobs(t, dt, cat);
    },

    // What E would do for a job or a find where the cat stands (farmjobs.js
    // actionFor), or null; and doing it. Both read the cat as of the last frame.
    actionFor() { return jobs.actionFor(simCat); },
    act(/** @type {import('./types/coop').FarmAction} */ action) { return jobs.act(action, simCat); },

    // Couch play's cat two (src/coop/finds.js): `c` is { x, z, fx, fz, perched }, read the way simCat is. The animals and the jobs'
    // own steps stay cat one's (one sim, one trail); cat two offers and finishes a job, tries the hat and finds on the ground.
    secondStep(/** @type {number} */ dt, /** @type {import('./types/coop').FarmCat} */ c) { jobs.second(dt, twoCat(c)); },
    secondAction(/** @type {import('./types/coop').FarmCat} */ c) { return jobs.actionFor(twoCat(c)); },
    secondAct(/** @type {import('./types/coop').FarmAction} */ action, /** @type {import('./types/coop').FarmCat} */ c) { return jobs.act(action, twoCat(c)); },

    // A meow at `pos`: the cows look up and the nearest moos.
    reactToMeow(/** @type {THREE.Vector3} */ pos) {
      const cow = sim.meow(pos);
      if (cow) {
        onEvent({ type: 'moo', id: /** @type {{ id: string }} */ (cow).id });
        const view = views.find((v) => v.a === cow);
        if (view) view.k.mooAt = clock; // her mouth opens for it
      }
      // My own meow up in the hayloft: the owl opens one eye (its event comes
      // with the next frame's). A co-walker's meow is at her height, not known here.
      if (Math.hypot(pos.x - simCat.x, pos.z - simCat.z) < 0.5) jobs.meow(pos, simCat.y);
      return cow;
    },

    dispose() {
      for (const v of views) {
        scene.remove(v.group);
        v.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      }
      if (hatHead) hatHead.remove(fx.catHat);
      hatHead = null;
      for (const o of extras) {
        o.parent?.remove(o);
        o.traverse((m) => { if (m.geometry && !shared.includes(m.geometry)) m.geometry.dispose(); });
      }
      extras.length = 0;
      for (const g of shared) g.dispose();
      material.dispose();
      views.length = 0;
      riding = null;
    },
  };
  return api;
}
