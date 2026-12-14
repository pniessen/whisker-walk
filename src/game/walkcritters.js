// startWalk's secrets, critters, collectibles and quest, lifted out of walk.js's startWalk unchanged (engineering review F).

import { createSecrets, rollSecrets } from '../secrets.js';
import { createCritters, questMarkerY } from '../critters.js';
import '../crittermodels.js'; // (the rounded animals: lazy, with this chunk)
import { ownStream, CRITTER_MOTION_SALT } from './walkconsts.js';
import { propsFor } from '../propsets.js';
import { hideToastFor } from './labels.js';
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { createQuest } from '../quests.js';
import { QUEST_TRAIL_COLOR } from '../questscent.js';
import { buildCat } from '../cat/model.js';

// The secrets, the critters, the collectible gems and the quest giver with its quest object and beacon.
/** @typedef {import('../types/gamewalkparts.js').WalkArgs} W */
/** @param {W['areaData']} areaData @param {W['areaId']} areaId @param {W['camera']} camera @param {W['createPeopleKit']} createPeopleKit @param {W['duskActive']} duskActive @param {W['equipped']} equipped @param {W['ground']} ground @param {W['hud']} hud @param {W['indoor']} indoor @param {W['isDen']} isDen @param {W['lodNearFor']} lodNearFor @param {W['qualityAdapter']} qualityAdapter @param {W['reducedMotion']} reducedMotion @param {W['resume']} resume @param {W['roomSeed']} roomSeed @param {W['scene']} scene @param {W['soloSeed']} soloSeed @param {W['walkPois']} walkPois @param {W['walkRng']} walkRng @param {W['weather']} weather @returns {[W['critters'], W['collectibleMeshes'], W['quest'], W['questGiver'], W['questObject'], W['secrets']]} */
export function setupCritters(areaData, areaId, camera, createPeopleKit, duskActive, equipped, ground, hud, indoor, isDen, lodNearFor, qualityAdapter, reducedMotion, resume, roomSeed, scene, soloSeed, walkPois, walkRng, weather,) {
  // Secrets (unicorn/UFO) are outdoor-only sight gags — skip them indoors
  // rather than have one spawn inside the den's 16x16 room.
  const secrets = indoor || isDen // (a den-like place, the Secret Garden too, has no unicorn or UFO)
    ? { list: [], update() {} }
    : createSecrets(scene, areaData, rollSecrets(walkRng, { eveningLight: duskActive || weather.condition === 'sunset' }), walkRng);

  const critters = createCritters(scene, areaData.critterSpawns, {
    people: createPeopleKit,
    camera,
    reducedMotion,
    lodNear: () => lodNearFor(qualityAdapter.status?.rung), // the live rung's switch
    fleeScale: equipped.collar === 'bell' ? 0.5 : 1,        // bell: birds tolerate you closer
    spawnFireflies: duskActive && !indoor,                   // glow: dusk fireflies, never in a room
    trailButterflies: equipped.head === 'crown',              // crown: butterflies trail the cat
    // v18 Task 1.4: the dusk fireflies are PLACED, so they belong on the
    // shared determinism stream like secrets/strays/scent above — they
    // used a bare Math.random(), which put two co-walkers on the same
    // room seed in visibly different firefly fields.
    rng: walkRng,
    // Review S2: each critter's idle phase, from the critters' own stream
    // (never walkRng: see CRITTER_MOTION_SALT at the top of this file).
    motionRng: ownStream(/** @type {number} */ (roomSeed ?? soloSeed), CRITTER_MOTION_SALT),
    // v21 3b Task 13: a mouse, rat or squirrel that notices the cat bolts
    // for this cover and stays hidden for the walk (the den has none). Local
    // to this device like every critter position; nothing rides the wire.
    hides: areaData.hides ?? propsFor(areaId).hides,
    onHide: (/** @type {{ type: string }} */ c) => hud.toast(hideToastFor(c.type)),
    ground,
    // G7: the dusk fireflies' spots stand where a cat can (standSpot).
    area: areaData,
  });

  const collectibleMeshes = new Map();
  // A walk picked up again: what was already picked up stays picked up.
  // No mesh in the map is all "collected" means (interactions.js).
  const alreadyCollected = new Set(resume?.collected ?? []);
  for (const c of areaData.collectibles) {
    if (alreadyCollected.has(c.id)) continue;
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      litMaterial(0xf25c8a, { emissive: 0x5a1a30 })
    );
    m.position.set(c.x, ground.y(c.x, c.z) + (c.y ?? 0) + 0.2, c.z);
    scene.add(m);
    collectibleMeshes.set(c.id, m);
  }

  let questGiver = /** @type {NonNullable<typeof giver> | null} */ (null);
  let quest = /** @type {ReturnType<typeof createQuest> | null} */ (null);
  let questObject = /** @type {THREE.Object3D | null} */ (null);
  // No quest givers indoors — den critterSpawns is already empty so this
  // is naturally null, but isDen keeps it explicit against a future den
  // critter addition accidentally growing a quest chain in the den.
  const giver = isDen ? null : critters.list.find((c) => c.type === 'villager');
  if (giver) {
    questGiver = giver;
    // createQuest draws one target from the list, so a quest never takes
    // more than one island POI (group 'island'); it needs no group rule.
    quest = createQuest(walkRng, walkPois);
    const marker = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.4, 6),
      litMaterial(0xf2c14e, { emissive: 0x6a5010 })
    );
    marker.rotation.x = Math.PI;
    marker.position.y = questMarkerY(giver);
    (giver.figure ?? giver.group).add(marker);
    questGiver.marker = marker;
    // quest object at the target, revealed on accept
    const t = quest.target;
    if (quest.type === 'kitten') {
      questObject = buildCat(['tabby', 'calico', 'black'][Math.floor(walkRng() * 3)]);
      questObject.scale.multiplyScalar(0.5);
    } else if (quest.type === 'letter') {
      questObject = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.25, 0),
        litMaterial(0xf2e04e, { emissive: 0x8a7a20 })
      );
      questObject.position.y = 1;
    } else {
      questObject = new THREE.Group();
      for (const side of [-0.12, 0.12]) {
        const lens = new THREE.Mesh(
          new THREE.TorusGeometry(0.09, 0.02, 6, 12),
          litMaterial(0x4a4a52)
        );
        lens.position.x = side;
        questObject.add(lens);
      }
      questObject.position.y = 0.15;
    }
    questObject.position.x = t.x;
    questObject.position.z = t.z;
    // Gorge part 1: the y offsets above are metres above the ground at the
    // target. The beacon below is placed from that RELATIVE y, so the column
    // spans 1.6 m to 10 m over the target's own ground, never inside rock;
    // the ground is added to the object after it.
    // Objective beacon: a glowing column so the target reads from across the
    // area, not just once you are on top of it. The top is 10m world height —
    // the tallest props here (house gables, tree crowns) top out near 5.5m,
    // so the tip clears them from anywhere in the area. 0.35m radius and 0.75
    // opacity because a thinner, fainter column vanished against the pale
    // sky at 50m; fog:false because the day fog (40-130m) would otherwise
    // fade it toward sky colour at exactly the distances it exists for.
    // The BASE is lifted to 1.6m: every target sits inside the 0.35m radius,
    // and a column that reaches the ground draws near-solid colour over it,
    // so a kid at completion range (< 2m) saw a pillar, not the glasses or
    // kitten they were hunting. Lifted, the target stands in clear air under
    // the column (the tallest, the letter, tops out ~1.25m) and the column
    // still reads from afar.
    // It is a CHILD of questObject so accept/complete visibility
    // (interactions.js) covers it, which also means it inherits the parent's
    // scale and y offset (kitten 0.5x, letter at y=1, glasses at y=0.15).
    // Both are undone below so the column spans the same 1.6m-10m world
    // range for every quest type.
    // Translucent on purpose: the shadow-caster sweep below skips transparent
    // meshes, so the column does not throw a stripe across the lawn.
    // (The target object itself now casts a small shadow, because the beacon
    // makes its group tall enough for that sweep — accepted and intended.
    // The group's box still runs from the target mesh at the ground up to
    // 10m, so every quest type clears the sweep's 1.3m height gate.)
    const BEACON_BASE = 1.6;
    const BEACON_TOP = 10;
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, BEACON_TOP - BEACON_BASE, 8, 1, true),
      litMaterial(QUEST_TRAIL_COLOR, {
        emissive: QUEST_TRAIL_COLOR, transparent: true, opacity: 0.75, depthWrite: false, fog: false,
      })
    );
    const parentScale = questObject.scale.y;
    beacon.scale.setScalar(1 / parentScale);
    beacon.position.y = ((BEACON_BASE + BEACON_TOP) / 2 - questObject.position.y) / parentScale;
    questObject.add(beacon);
    questObject.userData.beacon = beacon;
    questObject.position.y += ground.y(t.x, t.z);
    questObject.visible = false;
    scene.add(questObject);
  }
  return [critters, collectibleMeshes, quest, questGiver, questObject, secrets];
}
