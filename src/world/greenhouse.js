// =============================================================================
// THE GREENHOUSE (milestones 0 and 1). One glass house (the Palm House) with its real plants (greenhouseplants.js),
// mist, sun shafts, floor and dapple; a pond with lily pads, reeds and koi; the Park's fountain; a potting bench,
// a kitchen bed and the two gardener's jobs (greenhouselife.js). Reached by the Park's archway gate (G4; ?greenhouse=1 is a
// shortcut), with its own return arch at the court. Stage B (G6): the Orchid Room, the Cactus House and the Butterfly Room,
// greenhouserooms.js (data), greenhouseroomparts.js (things), greenhousebutterflies.js. The glass kit is greenhouseglass.js; the data is
// greenhouseplan.js. Builds in withLocalUuids; draws no random number and reads no clock.
// docs/superpowers/specs/2026-11-22-greenhouse-design.md; the plan next to it.
// =============================================================================

import { createGreenhouseFade } from './greenhousefade.js';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { seedFromCode } from '../rng.js';
import { createWater, PARK_POND_LOOK } from '../render/water.js';
import * as P from './greenhouseplan.js';
import * as G from './greenhouseglass.js';
import * as Plants from './greenhouseplants.js';
import * as Parts from './greenhouseparts.js';
import * as Rooms from './greenhouserooms.js';
import * as RoomParts from './greenhouseroomparts.js';
import { createButterflies } from './greenhousebutterflies.js';
import { createGreenhouseLife } from './greenhouselife.js';
import { createGreenhouseGuideLive } from './greenhouseguidelive.js';
import { phrase } from '../clanphrases.js';
import './greenhousewords.js';

export { GREENHOUSE_BOUNDS, GREENHOUSE_SPAWN } from './greenhouseplan.js';

const MOMENT_WORDS = { 'frog-plop': () => phrase('greenhouse.moment.frog'), 'sparrow-bath': () => phrase('greenhouse.moment.sparrow') };

const GRASS = 0x6fae5a;
const SKY = Object.freeze({ top: 0x8cc8ee, horizon: 0xe6f2e8 });
const SKY_DUSK = Object.freeze({ top: 0x35456a, horizon: 0xd8a688 });

export function build(scene, { water = {}, wind } = /** @type {any} */ ({})) {
  void wind;

  const area = P.greenhouseArea();
  return withLocalUuids('greenhouse-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const lawn = b.ground(120, GRASS, { surface: 'grass' });
    scene.add(lawn);
    scene.add(b.horizonBand({ kind: 'hills', inner: 56, outer: 116, height: 7, wavelength: 36, color: 0x86b874, salt: 71, nearColor: GRASS }));

    const quality = water.quality ?? 'high';
    const pond = createWater(P.POND, { y: 0.02, ...PARK_POND_LOOK, quality, reducedMotion: water.reducedMotion ?? false, foamStrength: 0.25 });
    scene.add(pond.mesh);
    const pads = [[-28, 16, 0.4], [-27.2, 19.4, 0.34], [-24, 15.6, 0.36], [-23.4, 20.2, 0.3], [-29.6, 20, 0.32]].map(([x, z, r]) => ({ x, z, r }));
    const lilies = b.lilyPads(pads, seedFromCode('greenhouse-lilies'));
    lilies.name = 'lilyPads';
    scene.add(lilies);

    const H = P.PALM_HOUSE;
    scene.add(G.floorQuad(H));
    const house = G.glassHouse(H, P.PALM_DOORS, { name: 'palmHouse', quality });
    scene.add(house.group);
    scene.add(G.dappleQuad(H));
    // the low tier drops the mist and the shafts and keeps the frame, the one glass layer and the dapple
    const mist = quality === 'low' ? null : G.mistSheets(G.MIST_SHEETS, 'glassMist', { rings: G.DRIP_RINGS, halos: G.LAMP_HALOS });
    const shafts = quality === 'low' ? null : G.sunShafts(H);
    if (mist) scene.add(mist);
    if (shafts) scene.add(shafts);

    // milestone G6: the three stage-B rooms (the Palm House's glass kit again: frame, glass, floor, dapple, and mist and shafts
    // that the low tier drops), their things, the butterflies
    const roomShafts = [];
    scene.add(G.mergedFloors(Rooms.ROOMS.map((r) => ({ h: r.house, hex: r.id === 'cactus' ? Rooms.CACTUS_SAND : undefined })))); // beauty pass 12: one mesh for the three rooms' floors
    for (const r of Rooms.ROOMS) {
      scene.add(G.glassHouse(r.house, r.doors, { name: `${r.id}House`, quality }).group);
      scene.add(G.dappleQuad(r.house, { name: `${r.id}Dapple` }));
      if (quality !== 'low') {
        const spots = { orchid: Rooms.ORCHID_SHAFT_SPOTS, cactus: Rooms.CACTUS_SHAFT_SPOTS, butterfly: Rooms.BUTTERFLY_SHAFT_SPOTS }[r.id];
        const sh = G.sunShafts(r.house, spots, `${r.id}Shafts`);
        roomShafts.push(sh);
        scene.add(sh);
      }
    }
    const roomMist = quality === 'low' ? null : G.mistSheets(Rooms.ROOM_MIST_SHEETS, 'roomMist');
    if (roomMist) scene.add(roomMist);
    const rp = RoomParts.roomMeshes();
    scene.add(rp.paths, rp.orchid, rp.cactus, rp.butterfly, Plants.orchids({ benches: Rooms.ORCHID_BENCHES2, name: 'ghRoomOrchids' }));
    const shyOrchid = RoomParts.shyOrchidMesh();
    const cactusFlower = RoomParts.cactusFlowerMesh();
    scene.add(shyOrchid, cactusFlower);
    const butterflies = createButterflies({ reducedMotion: water.reducedMotion ?? false, lite: quality === 'low' });
    butterflies.update(0, 0, null);
    scene.add(butterflies.mesh);

    // the plants, the koi, the fountain court, the potting bench, the kitchen bed and the eight garden pots
    const fade = createGreenhouseFade(); // the tall plants step out of the camera's way (viewfade.js)
    scene.add(Plants.palms(fade.mark), Plants.foliage(fade.mark), Plants.orchids());
    fade.attach();
    const koi = Plants.koiMesh();
    scene.add(koi);
    scene.add(Parts.fountainCourt({ reducedMotion: water.reducedMotion ?? false }));
    scene.add(Parts.pottingBench(), Parts.kitchenBed());
    const garden = Parts.gardenPots();
    scene.add(garden.pots, ...garden.leaves);

    // milestone G3: the court, paths, hedges, beds, benches, the shed and its kit, the trees, the box
    scene.add(Parts.groundDress(), Parts.streetKit(), Parts.shedKit(), Parts.trees(), Parts.returnArch());
    const boxes = area.boxes.map((bx) => ({ ...bx }));
    for (const bx of boxes) scene.add(b.cardboardBox(bx.x, bx.z));

    // PLACE JOBS (src/jobs/places/greenhouse.js): the job drives the world's one gardener (greenhousegardener.js); off, nothing changes.
    /** @type {{ gardener: { on: boolean, x: number, z: number, fx: number, fz: number, walking: boolean, hat: boolean, arm: number, ax: number, az: number, wave: boolean }, restore?: () => void }} */
    const jobFlags = { gardener: { on: false, x: 0, z: 0, fx: 0, fz: -1, walking: false, hat: false, arm: 0, ax: 0, az: -1, wave: false } };

    return {
      jobFlags,
      name: area.name,
      bounds: area.bounds,
      spawn: area.spawn,
      colliders: area.colliders,
      waters: area.waters,
      waterFx: [pond],
      perches: area.perches,
      pois: area.pois,
      collectibles: area.collectibles,
      scenics: area.scenics,
      tippables: area.tippables,
      boxes,
      critterSpawns: area.critterSpawns,
      moments: area.moments.map((m) => ({ ...m, label: MOMENT_WORDS[m.id]() })),
      puddles: [],
      groundBounce: 0xc9d8a8,
      skyDusk: { ...SKY_DUSK },
      // the mist, the shafts and the koi drift on the walk's clock (reduced motion freezes all three); the jobs and
      // their prompts are the life's (game/interactions.js asks it for promptAt and interact)
      life: (ctx = {}) => {
        const sc = ctx.scene ?? scene;
        jobFlags.gardener.on = false;
        const life = createGreenhouseLife({ jobFlags, quality: water.quality ?? 'high', ...ctx, scene: sc, mist, shafts, koi, rooms: true, roomMist, roomShafts, butterflies, shyOrchid, cactusFlower });
        // the written guide (greenhouseguidelive.js): the gold ring, the goal line and the edge arrow, read from this life's own state
        const guide = createGreenhouseGuideLive({ scene: sc, life, ground: ctx.ground, doc: ctx.doc ?? globalThis.document, win: ctx.win ?? globalThis.window, reducedMotion: ctx.reducedMotion ?? false });
        const update = life.update;
        const dispose = life.dispose;
        // no goal ring, line or arrow while a place job runs (a "do this next" pointer must never show beside a job): jobQuiet puts the guide away and brings it back.
        // A dealt job's walk has none until restoreErrand(), which also lets the gardener back to her day.
        let guideOn = !(ctx.jobActive && !ctx.jobSet);
        let live = /** @type {typeof guide | null} */ (guide);
        life.update = (...a) => { update(...a); if (guideOn) live?.update(a[0], a[1], a[2], a[3]); };
        life.dispose = () => { live?.dispose(); dispose(); };
        Object.defineProperty(life, 'guide', { enumerable: true, get: () => live });
        Object.assign(life, { jobQuiet: (/** @type {boolean} */ on) => { if (on) { live?.dispose(); live = null; } else live ??= createGreenhouseGuideLive({ scene: sc, life, ground: ctx.ground, doc: ctx.doc ?? globalThis.document, win: ctx.win ?? globalThis.window, reducedMotion: ctx.reducedMotion ?? false }); } });
        if (ctx.jobActive) { const back = life.restoreErrand; life.restoreErrand = () => { guideOn = true; jobFlags.gardener.on = false; back?.(); }; jobFlags.restore = () => /** @type {() => void} */ (life.restoreErrand)(); } // (the job's finish calls restore: the walk's own jobs are back once the hat is)
        return life;
      },
    };
  });
}
