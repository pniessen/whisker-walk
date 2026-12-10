// =============================================================================
// The Fairground's games, finds and visitors in the walk: the simulations
// (src/fairgames.js, src/fairvisitors.js) drawn, and the cat's part in them.
//
// game/walk.js builds one for a Fairground walk and hands it to the rides
// (src/fairlive.js `attach`), which run it once a frame after the rides have
// moved her. game/interactions.js asks actionFor() for the prompt and calls
// act() on E; a meow goes to meow().
//
// WHAT IT ADDS TO THE SCENE (test/fairgames.test.js pins the totals): the
// visitors (one mesh a person), the juggler and his three balls, the runaway
// balloon, the wisp of candyfloss, and the picture in the crystal ball. None
// of them casts a shadow; the people get the same contact shadow a villager
// has (`groups`, followed by the walk's decals). The tins, the ducks and the
// bell's marker are the meshes world/fair.js built. update() allocates
// nothing.
//
// THE PEOPLE (the people kit, src/people/, in the fair's pack with this file;
// lifelike people, Task 14): each visitor is the person its look spot gives,
// one mesh a person, a pair's child a second person with a group of its own
// where the simulation has it (childX/childZ/childYaw). They walk by their
// own metres walked, say hello with a wave or a kneel on one knee (an older
// person bows), look at her only when stopped (watching or saying hello),
// never while walking; the juggler is costumed by hand at 1.76 m and each hand
// follows the nearest ball. Their soft bumps (each person's fixed circles,
// rulings R30/R32/R36) are one list updated in place, `bumps`, that the walk
// hands to player.update (test/fairshow.people.test.js).
// =============================================================================
import * as THREE from 'three';
import { createFairGames, GAME } from './fairgames.js';
import { createFairVisitors, visitorCount, VISITOR } from './fairvisitors.js';
import { createPeopleKit } from './people/index.js';
import { litMaterial } from './render/materials.js';
import { withLocalUuids } from './world/localuuids.js';
import { FLAT_GROUND } from './ground.js';
import { SHOW } from './fairshowconst.js';
import { createFolk } from './fairshowfolk.js';
import { createPieces } from './fairshowpieces.js';
import { JUGGLER_COSTUME } from './jugglercostume.js';

export { SHOW };

// The juggler with the people kit, dressed by hand at 1.76 m (spec,
// "Behaviour details"), in the juggler's costume (the job's juggler wears it too).
const JUGGLER = Object.freeze({ x: 311.5, z: 77.25, kind: 'adult', sex: 'm', height: 1.76, ...JUGGLER_COSTUME });
const JUGGLE_COLORS = Object.freeze([0xe2433a, 0x4eb86a, 0xf7c93b]);

// createFairShow(scene, area, opts) → the games, finds and visitors of one walk.
//   area               world/fair.js's record
//   opts.swept(x, z)   where a ride sweeps (src/fairsim.js): the visitors keep out
//   opts.strays        the quality tier's count knob (src/render/quality.js): how many visitors
//   opts.camera        the game's camera (the crystal ball's picture faces it)
//   opts.portrait()    → a picture of her own cat (a data URL, src/thumbnails.js), or null
//   opts.coat          her coat's colour, for the crystal ball when there is no picture
//   opts.onEvent(e)    every event of the games, the finds and the visitors
//   opts.seed          their own dice
//   opts.people        the people kit's factory (src/people/index.js createPeopleKit when not a function)
//   opts.lodNear()     the live rung's near/far switch distance (the kit's own 12 m without it)
export function createFairShow(/** @type {THREE.Object3D} */ scene, /** @type {Parameters<typeof createFairGames>[0] & { anchors: Record<string, { x: number, z: number }> }} */ area, {
  swept = () => false, strays = 22, camera = null, portrait = () => null, coat = 0xc8a070,
  reducedMotion = false, onEvent = () => {}, ground = FLAT_GROUND, seed, people: makeKit, lodNear,
} = /** @type {any} */ ({})) {
  const games = createFairGames(area, seed === undefined ? {} : { seed: `${seed}-games` });
  // (a visitor saying hello holds still: ruling R41, src/fairvisitors.js)
  const visitors = createFairVisitors(area, {
    count: visitorCount(strays), swept, ...(seed === undefined ? {} : { seed: `${seed}-visitors` }),
  });
  const A = area.anchors;
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => (ground.flat ? 0 : ground.y(x, z));
  const added = /** @type {THREE.Object3D[]} */ ([]);
  const groups = /** @type {THREE.Group[]} */ ([]);   // the people: for the walk's contact shadows
  const disposable = /** @type {{ dispose?(): void }[]} */ ([]);
  const noCast = /** @template {THREE.Object3D} T */ (/** @type {T} */ o) => { o.traverse((/** @type {THREE.Object3D & { isMesh?: boolean }} */ m) => { if (m.isMesh) { m.castShadow = false; m.userData.noCast = true; } }); return o; };
  const place = (/** @type {THREE.Object3D} */ o) => { scene.add(o); added.push(o); return o; };
  // the people kit: built inside the show's own uuid block, so its draws
  // come from that local stream and the real count is unchanged
  let kit = /** @type {ReturnType<typeof createPeopleKit>} */ (/** @type {unknown} */ (null));
  // the soft bumps: every person's circles, world x/z, updated in place
  const bumps = /** @type {{ x: number, z: number, r: number }[]} */ ([]);

  const built = withLocalUuids('fair-show', () => {
    kit = (typeof makeKit === 'function' ? makeKit : createPeopleKit)({ camera, reducedMotion, ...(typeof lodNear === 'function' ? { lodNear } : {}) });
    const mat = litMaterial(0xffffff, { vertexColors: true, flatShading: true });
    disposable.push(mat);
    const tinted = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex) => {
      const c = new THREE.Color(hex);
      const n = geo.getAttribute('position').count;
      const col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      disposable.push(geo);
      return geo;
    };

    // ---- the visitors ----
    // (each person in a group of its own, the figure at its middle, so a
    // pair's child stands where the simulation has it)
    const figures = /** @type {ReturnType<typeof figureOf>[]} */ ([]);
    const personGroup = (/** @type {string} */ name, /** @type {ReturnType<typeof kit.buildSpot>['people'][number]} */ person, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw) => {
      const group = new THREE.Group();
      group.name = name;
      group.add(person.figure);
      group.position.set(x, gy(x, z), z);
      group.rotation.y = yaw + Math.PI;
      noCast(group);
      place(group);
      groups.push(group);
      return group;
    };
    const figureOf = (/** @type {ReturnType<typeof kit.buildSpot>['people'][number]} */ person, /** @type {THREE.Group} */ group, /** @type {(typeof visitors.list)[number] | null} */ v, /** @type {boolean} */ child, /** @type {boolean} */ juggler) => {
      const f = { person, group, v, child, juggler, mode: 'stand', walked: 0, walkFor: 0, stopFor: 0, lastX: 0, lastZ: 0, sc: null,
        gaze: kit.createGaze(person.look), circles: kit.bumpCircles(person.look), at: bumps.length, upper: /** @type {number[] | null} */ (null) };
      for (const c of f.circles) bumps.push({ x: 0, z: 0, r: c.r });
      figures.push(f);
      return f;
    };
    for (const v of visitors.list) {
      const spot = kit.buildSpot({ x: v.look.x, z: v.look.z });
      figureOf(spot.people[0], personGroup(v.id, spot.people[0], v.x, v.z, v.yaw), v, false, false);
      if (spot.people[1]) {
        const kid = figureOf(spot.people[1], personGroup(`${v.id}-child`, spot.people[1], /** @type {number} */ (v.childX), /** @type {number} */ (v.childZ), /** @type {number} */ (v.childYaw)), v, true, false);
        kid.lastX = /** @type {number} */ (v.childX);
        kid.lastZ = /** @type {number} */ (v.childZ);
      }
    }

    // ---- the juggler, and his three balls ----
    // he faces where a cat would watch him from
    const jugYaw = Math.atan2(A.jugglerWatch.x - A.juggler.x, A.jugglerWatch.z - A.juggler.z);
    // dressed by hand, at 1.76 m
    const jugSpot = kit.buildSpot(JUGGLER);
    const juggler = personGroup('fair-juggler', jugSpot.people[0], A.juggler.x, A.juggler.z, jugYaw);
    const jug = figureOf(jugSpot.people[0], juggler, null, false, true);
    // where in the pose's rotations each upper arm's pitch is (the bones are in the pose's order)
    const order = jugSpot.people[0].skeleton.bones;
    jug.upper = [order.indexOf(jugSpot.people[0].bones.upperArmL) * 3, order.indexOf(jugSpot.people[0].bones.upperArmR) * 3];
    /** @type {typeof jug & { hands?: number[] }} */ (jug).hands = [0, 0]; // each hand's height, eased (m, from the ground)
    const balls = JUGGLE_COLORS.map((hex, i) => {
      const m = new THREE.Mesh(tinted(new THREE.IcosahedronGeometry(GAME.BALL_R, 1), hex), mat);
      m.name = `fair-juggle-ball-${i}`;
      return place(noCast(m));
    });

    // ---- the runaway balloon: one mesh, balloon, knot and string ----
    const bg = new THREE.SphereGeometry(0.3, 10, 8).scale(1, 1.18, 1).translate(0, 0.36, 0);
    const knot = new THREE.ConeGeometry(0.05, 0.08, 5).translate(0, -0.02, 0);
    const string = new THREE.CylinderGeometry(0.008, 0.008, 0.85, 4).translate(0, -0.48, 0);
    const paint = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex) => { const g = geo.toNonIndexed(); geo.dispose(); return tinted(g, hex); };
    const parts = [paint(bg, 0xe2433a), paint(knot, 0xb8322c), paint(string, 0xf4f0e8)];
    const merged = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'color']) {
      const size = name === 'uv' ? 2 : 3;
      const total = parts.reduce((n, g) => n + g.getAttribute(name).count, 0);
      const arr = new Float32Array(total * size);
      let o = 0;
      for (const g of parts) { arr.set(g.getAttribute(name).array, o); o += g.getAttribute(name).array.length; }
      merged.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
    disposable.push(merged);
    const balloon = new THREE.Mesh(merged, mat);
    balloon.name = 'fair-runaway-balloon';
    place(noCast(balloon));

    // ---- the wisp of candyfloss: a pink puff, hung on her head when it sticks ----
    const wisp = new THREE.Mesh(tinted(new THREE.IcosahedronGeometry(0.04, 1).scale(1.5, 0.8, 0.9), 0xf9a8cf), mat);
    wisp.name = 'fair-candyfloss-wisp';
    wisp.visible = false;
    noCast(wisp);

    // ---- the picture in the crystal ball: made the first time it is looked into ----
    const faceMat = new THREE.SpriteMaterial({ color: coat, transparent: true, opacity: 0, depthWrite: false });
    disposable.push(faceMat);
    const face = new THREE.Sprite(faceMat);
    face.name = 'fair-crystal-face';
    face.scale.setScalar(0.42);
    face.visible = false;
    place(face);

    return { figures, jugFig: jug, juggler, balls, balloon, wisp, face, faceMat };
  });

  const simCat = { x: 0, y: 0, z: 0, perched: false, perch: /** @type {{ y?: number } | null} */ (null), inWater: false, speed: 0, pouncing: false, fx: 0, fz: -1, mouthFull: false };
  const seeAll = !camera; // (no camera, in a test: everyone counts as in view)
  const folk = createFolk({ built, kit, games, A, gy, bumps, reducedMotion, camera });
  const pieces = createPieces({ area, games, built, simCat, A, gy, camera, portrait, reducedMotion, disposable });
  // the bumps are where everyone stands before the first frame (the walk's
  // first player.update comes before the show's first update)
  folk.placeBumps();

  function readCat(/** @type {THREE.Object3D} */ cat, /** @type {import('./types/nia15b').ShowPlayer} */ player, /** @type {import('./types/nia15b').ShowSession} */ session) {
    const perch = session.perched ?? null;
    simCat.x = cat.position.x;
    simCat.z = cat.position.z;
    simCat.y = perch ? perch.y ?? 0 : 0;
    simCat.perched = !!perch;
    simCat.perch = perch;
    simCat.inWater = !!player.inWater;
    simCat.speed = player.speed ?? 0;
    simCat.pouncing = (session.pounceTime ?? 0) > 0;
    simCat.fx = -Math.sin(cat.rotation.y);
    simCat.fz = -Math.cos(cat.rotation.y);
    simCat.mouthFull = !!session.carry?.mouth?.held;
    return simCat;
  }

  const api = {
    games,
    visitors,
    groups,
    get meshes() { return added; },
    // each person ({ person, group, v, child, juggler,
    // mode, walked, gaze }), and their soft bumps, one list of { x, z, r }
    // updated in place each frame (walk.js hands it to player.update)
    get people() { return built.figures; },
    bumps,

    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ cat: THREE.Object3D, player: import('./types/nia15b').ShowPlayer, session: import('./types/nia15b').ShowSession }} */ { cat, player, session }) {
      const c = readCat(cat, player, session);
      games.step(dt, c);
      visitors.step(dt, c);
      const ev = games.events;
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        if (e.type === 'tins-down' || e.type === 'tins-restack') pieces.tinsMoved();
        else if (e.type === 'balloon-caught') pieces.balloonCaught();
        onEvent(e);
      }
      ev.length = 0;
      const ve = visitors.events;
      for (let i = 0; i < ve.length; i++) onEvent(ve[i]);
      ve.length = 0;
      pieces.poseTins(dt);
      pieces.poseDucks(t, cat);
      pieces.poseMarker(dt);
      folk.placeFigures(dt);
      if (!seeAll) kit.update();
      folk.poseFigures(t, dt, cat);
      folk.placeBumps();
      folk.poseJuggler(t, dt);
      pieces.poseBalloon(t, dt);
      pieces.poseWisp(cat);
      pieces.poseFace(dt);
    },

    // What E would do for a game where the cat stands (fairgames.js actionFor), or null.
    actionFor() { return games.actionFor(simCat); },
    // E: does it. Returns whether anything happened.
    act(/** @type {Parameters<typeof games.act>[0]} */ action) {
      const did = games.act(action, simCat);
      const ev = games.events;
      for (let i = 0; i < ev.length; i++) {
        if (ev[i].type === 'tins-down' || ev[i].type === 'tins-restack') pieces.tinsMoved();
        onEvent(ev[i]);
      }
      ev.length = 0;
      return did;
    },
    // A meow: the visitors near her say hello. Returns how many.
    meow(/** @type {Parameters<typeof visitors.meow>[0]} */ pos) {
      const n = visitors.meow(pos);
      const ve = visitors.events;
      for (let i = 0; i < ve.length; i++) onEvent(ve[i]);
      ve.length = 0;
      return n;
    },

    dispose() {
      for (const o of added) scene.remove(o);
      built.wisp.parent?.remove(built.wisp);
      for (const d of disposable) d.dispose?.();
      kit.dispose(); // every person's geometries, skeletons and the shared material
      pieces.reset();
    },
  };
  return api;
}

export { VISITOR, visitorCount };
