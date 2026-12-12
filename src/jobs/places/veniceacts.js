// =============================================================================
// VENICE S2 JOBS: ACTORS, STEP EFFECTS AND FINISH SCENES (lazy jobs chunk only).
// registerVeniceActs() is called once from venice.js.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { createCatActor, createPersonActor } from '../actors.js';
import { geometry } from '../itemmeshes.js';
import { THREE, litMaterial } from '../tools.js';
import { DUCK_PATH, DUCKS_COAT, LAMP_HOOK, PIGEON_LANDS, PIGEON_FLOCK_SIZE, PIGEON_SCARE_RADIUS } from './venicedata.js';
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('../../types/jobs.js').XZ} XZ */

const gy = (/** @type {import('../../types/jobs.js').Grounded} */ k, /** @type {number} */ x, /** @type {number} */ z) => (k.groundY ? k.groundY(x, z) : 0);

// ---- ducks for the lamp job ----
// A pair of ducks that paddle along the quay, leading the cat to the lamp
function makeDucks(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const ducks = [];
  for (let i = 0; i < 2; i++) {
    const duck = createCatActor(actorCtx, {
      breed: 'tabby', coat: DUCKS_COAT, scale: 0.5,
      at: { x: DUCK_PATH[0].x + i * 0.6, y: opts.at?.y ?? 0, z: DUCK_PATH[0].z },
      yaw: Math.atan2(DUCK_PATH[1].x - DUCK_PATH[0].x, DUCK_PATH[1].z - DUCK_PATH[0].z) + Math.PI,
      name: 'duck',
    });
    ducks.push(duck);
  }
  let pathIdx = 0, t = 0;
  const update0 = ducks[0].update;
  ducks[0].update = (dt) => {
    t += dt;
    if (pathIdx < DUCK_PATH.length - 1 && Math.hypot(ducks[0].group.position.x - DUCK_PATH[pathIdx + 1].x, ducks[0].group.position.z - DUCK_PATH[pathIdx + 1].z) < 0.2) {
      pathIdx += 1;
      if (pathIdx < DUCK_PATH.length) ducks[0].walkTo(DUCK_PATH[pathIdx], 1.5);
    }
    update0(dt);
    for (let i = 1; i < ducks.length; i++) {
      ducks[i].group.position.copy(ducks[0].group.position).addScaledVector({ x: -0.6, y: 0, z: 0 }, 1);
      ducks[i].update(dt);
    }
  };
  if (DUCK_PATH.length > 0) ducks[0].walkTo(DUCK_PATH[1], 1.5);
  return ducks[0];
}

// ---- baker for the parcel job ----
function makeBaker(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  return createPersonActor(actorCtx, {
    kind: 'adult', scale: 1.6, at: opts.at ?? { x: 0, y: 0, z: 0 },
    yaw: 0, name: 'Baker',
  });
}

// ---- pigeons for the pigeon job ----
// A flock that flutters up and lands in a huddle; they scare away from the cat
function makePigeons(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const pigeons = [];
  for (let i = 0; i < PIGEON_FLOCK_SIZE; i++) {
    const pigeon = createCatActor(actorCtx, {
      breed: 'tabby', coat: { base: 0x6b5b4f, belly: 0xd4a574, accent: 0x4a3f36, scale: 0.4 },
      scale: 0.4,
      at: { x: (opts.at?.x ?? 0) + (Math.random() - 0.5) * 1, y: (opts.at?.y ?? 0), z: (opts.at?.z ?? 0) + (Math.random() - 0.5) * 1 },
      yaw: Math.random() * Math.PI * 2,
      name: 'pigeon',
    });
    pigeons.push(pigeon);
  }
  let currentLand = 0, scattered = false;
  const baseUpdates = pigeons.map(p => p.update);
  pigeons[0].update = (dt) => {
    const catPos = this.session?.cat?.position;
    if (catPos && !scattered) {
      const dist = Math.hypot(catPos.x - pigeons[0].group.position.x, catPos.z - pigeons[0].group.position.z);
      if (dist < PIGEON_SCARE_RADIUS) {
        scattered = true;
        pigeons.forEach((p, i) => {
          if (currentLand < PIGEON_LANDS.length) {
            const land = PIGEON_LANDS[currentLand];
            p.walkTo({ x: land.x + (Math.random() - 0.5) * 0.5, z: land.z + (Math.random() - 0.5) * 0.5 }, 1.0);
          }
        });
        currentLand += 1;
      }
    }
    baseUpdates[0].call(pigeons[0], dt);
    for (let i = 1; i < pigeons.length; i++) baseUpdates[i].call(pigeons[i], dt);
  };
  return pigeons[0];
}

// ---- step effects: clear zone and light pools ----
/** @type {import('../../types/jobs.js').StepFx<{ g: import('three').Object3D | undefined; was: boolean | null; }>>} */
const clearZone = {
  enter(/** @type {JobKit} */ k) {
    const g = k.session?.race?.group;
    const was = g ? g.visible : null;
    if (g) g.visible = false;
    return { g, was };
  },
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};

// ---- finish scenes ----
// Lamp: the hung lamp glows, lighting the quay
function lampEndingScene(/** @type {EndingCtx} */ ctx) {
  const { session, cues } = ctx;
  let t = 0, lit = false;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      if (!lit && t > 0.5) {
        lit = true;
        cues?.play('chime', LAMP_HOOK, { loop: false, volume: 0.8 });
      }
      return t >= 2;
    },
    dispose() {},
  };
}

// Parcel: the baker/recipient takes the parcel
function parcelEndingScene(/** @type {EndingCtx} */ ctx) {
  const { session, cues } = ctx;
  let t = 0, handed = false;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      if (!handed && t > 0.5) {
        handed = true;
        cues?.play('chime', session.cat.position, { loop: false, volume: 0.6 });
      }
      return t >= 2;
    },
    dispose() {},
  };
}

// Pigeons: the well and pigeons settle
function pigeonsEndingScene(/** @type {EndingCtx} */ ctx) {
  const { session, cues } = ctx;
  let t = 0, settled = false;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      if (!settled && t > 0.5) {
        settled = true;
        cues?.play('call', session.cat.position, { loop: false, volume: 0.5 });
      }
      return t >= 2;
    },
    dispose() {},
  };
}

export function registerVeniceActs() {
  registerActor('venice-duck', makeDucks);
  registerActor('venice-baker', makeBaker);
  registerActor('venice-pigeons', makePigeons);
  registerStepFx('clearzone', clearZone);
  registerEnding('venice-lamp', lampEndingScene);
  registerEnding('venice-parcel', parcelEndingScene);
  registerEnding('venice-pigeons', pigeonsEndingScene);
}
