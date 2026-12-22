// =============================================================================
// BONEBROOK VALLEY (slice 2: life). THE HERD AND DIGBY. Dottie and three more long-necks graze the meadows south of the brook (bonebrookherd.js says where, as a pure function of one clock T): the
// bodies are one InstancedMesh, the necks another (they bow to the grass as a dinosaur slows), flat shaded, a few hundred triangles each. Digby, the mole in goggles, stands at the dig tent:
// he blinks now and then and turns his head toward the cat when she is within 10 m. Nobody chases, nobody comes near her, nothing is solid. A grown one's quickest step now and then gives the
// game's soft landing thump when she is close (audio.landThump, the sound the game already has). Under reduced motion T stays at STILL_T, Digby does not blink and his head turns
// at once (no easing), and no thump plays. Slice 3 adds `story` (src/placestory/bonebrook/): where Dottie stands and how high her head is, the picture over Digby or Dottie, where Digby looks.
// Part of the lazy stage (bonebrookstageb.js); draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as H from './bonebrookherd.js';
import * as D from './bonebrookdino.js';
import { TENT } from './bonebrookplan.js';
import { makeBubble } from './bonebrookbubble.js';
import { createGroundStones } from './bonebrookstones.js';
import { createWallDetail } from './bonebrookwalls.js';

/** Where Digby stands: in front of the tent's mouth, just off the east path, looking west down it until the cat comes. */
export const DIGBY = Object.freeze({ x: TENT.x - 2.7, z: TENT.z + 1.6, yaw: -1.66, near: 10, turnMax: 1.2 });
const HEAD_Y = 0.92, FOOT_NEAR = 14;
const wrap = (/** @type {number} */ a) => Math.atan2(Math.sin(a), Math.cos(a));

/** @typedef {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null, audio?: { landThump?: () => void } | null, rock?: import('./bonebrookwalls.js').Rock, plants?: typeof import('./bonebrookgreen.js').createBigPlants }} Ctx */
export function createBonebrookLife(/** @type {Ctx} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion;
  const group = new THREE.Group();
  group.name = 'bonebrook:life';
  scene.add(group);
  const green = ctx.plants?.({ scene: group, tier: ctx.tier, reducedMotion: still }) ?? { update() {}, dispose() {} }; // the tree ferns' crowns and the edge conifers (stage b hands in bonebrookgreen.js: the story reads this file for Digby's spot and must not pull the nature kit in)
  const stones = createGroundStones({ scene: group, tier: ctx.tier }); // the loose stones and tufts on the ground (bonebrookstones.js; null on a LITE tier)
  const walls = createWallDetail({ scene, parent: group, tier: ctx.tier, rock: ctx.rock }); // the cliff's shelves and scree and the skeleton's matrix and extra bones (bonebrookwalls.js; null on a LITE tier)
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  /** @template {THREE.Mesh} M @param {M} m @param {string} name */
  const flag = (m, name) => { m.name = name; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; m.userData.noMerge = true; m.userData.noCast = true; m.userData.noContactShadow = true; return m; };

  // ---- the herd: two instanced meshes (the bodies, the necks) over the same poses -------------------------------------------------
  const bodyGeo = D.dinoBodyGeometry(), neckGeo = D.dinoNeckGeometry(), n = H.DINOS.length;
  const bodies = flag(new THREE.InstancedMesh(bodyGeo, mat, n), 'bonebrook:dino-bodies'), necks = flag(new THREE.InstancedMesh(neckGeo, mat, n), 'bonebrook:dino-necks');
  H.DINOS.forEach((d, i) => { const c = new THREE.Color(d.tint[0], d.tint[1], d.tint[2]); bodies.setColorAt(i, c); necks.setColorAt(i, c); });
  bodies.castShadow = necks.castShadow = true; // a soft shadow on the grass keeps them standing on it
  group.add(bodies, necks);

  // ---- Digby ---------------------------------------------------------------------------------------------------------------------------
  const digby = new THREE.Group();
  digby.name = 'bonebrook:digby';
  digby.position.set(DIGBY.x, 0, DIGBY.z);
  digby.rotation.y = DIGBY.yaw;
  const digbyBodyGeo = D.digbyBodyGeometry(), digbyHeadGeo = D.digbyHeadGeometry(), digbyEyesGeo = D.digbyEyesGeometry();
  const head = new THREE.Group();
  head.position.set(0, HEAD_Y, 0.05);
  const eyes = flag(new THREE.Mesh(digbyEyesGeo, mat), 'bonebrook:digby-eyes');
  eyes.position.set(0, 0.24, 0.27); // (the eyes are drawn round their own middle, so a blink squeezes them in place)
  head.add(flag(new THREE.Mesh(digbyHeadGeo, mat), 'bonebrook:digby-head'), eyes);
  digby.add(flag(new THREE.Mesh(digbyBodyGeo, mat), 'bonebrook:digby-body'), head);
  group.add(digby);

  // ---- per frame -----------------------------------------------------------------------------------------------------------------------
  const pose = { x: 0, z: 0, yaw: 0, graze: 0, stride: 0 }, body = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const pos = new THREE.Vector3(), one = new THREE.Vector3(), neck = new THREE.Matrix4(), bow = new THREE.Matrix4(), hang = new THREE.Matrix4();
  hang.makeTranslation(D.NECK_PIVOT.x, D.NECK_PIVOT.y, D.NECK_PIVOT.z);
  /** @type {number[]} */ const stepped = H.DINOS.map(() => NaN);
  const near = { digby: false, thumps: 0 };
  // what the story asks of the life (all empty when there is no story): Dottie's own pose, the pictures over Digby and Dottie, the spot Digby looks at
  let led = /** @type {{ x: number, z: number, yaw: number, graze: number, stride: number } | null} */ (null), looks = /** @type {{ x: number, z: number } | null} */ (null);
  const icons = { digby: /** @type {import('./bonebrookbubble.js').Icon | null} */ (null), dottie: /** @type {import('./bonebrookbubble.js').Icon | null} */ (null) };
  const bubbles = { digby: makeBubble('digby'), dottie: makeBubble('dottie') };
  group.add(bubbles.digby.sprite, bubbles.dottie.sprite);
  /** @type {{ digby: number, dottie: number }} */ const fade = { digby: 0, dottie: 0 };
  let T = H.STILL_T, clock = 0, turn = 0, lastCat = { x: DIGBY.x, z: DIGBY.z };

  function drawHerd(/** @type {number} */ catX, /** @type {number} */ catZ) {
    for (let i = 0; i < n; i++) {
      const d = H.DINOS[i];
      if (i === H.DOTTIE && led) Object.assign(pose, led); else H.poseAt(i, T, pose);
      const sway = still ? 0 : Math.sin(T * 1.1 + d.phase) * 0.012 * pose.stride;
      pos.set(pose.x, Math.abs(Math.sin(T * 0.9 + d.phase)) * 0.05 * pose.stride, pose.z);
      e.set(0, pose.yaw, sway); q.setFromEuler(e);
      body.compose(pos, q, one.setScalar(d.size));
      bodies.setMatrixAt(i, body);
      bow.makeRotationX(pose.graze * 1.3 + (still ? 0 : Math.sin(T * 0.7 + d.phase) * 0.03));
      neck.copy(body).multiply(hang).multiply(bow);
      necks.setMatrixAt(i, neck);
      // the quickest step of a beat: one soft thump if she is close enough to feel it
      const beat = Math.floor((T + d.phase * 3 - H.BEAT / 2) / H.BEAT);
      if (!still && !(i === H.DOTTIE && led) && !Number.isNaN(stepped[i]) && beat !== stepped[i] && Math.hypot(pose.x - catX, pose.z - catZ) < FOOT_NEAR) { ctx.audio?.landThump?.(); near.thumps++; }
      stepped[i] = beat;
    }
    bodies.instanceMatrix.needsUpdate = true; necks.instanceMatrix.needsUpdate = true;
  }

  /** The pictures: each fades in over its owner's head and out again. */
  function drawBubbles(/** @type {number} */ dt, /** @type {number} */ bob) {
    for (const who of /** @type {const} */ (['digby', 'dottie'])) {
      const b = bubbles[who], icon = icons[who], want = icon ? 1 : 0;
      if (icon) b.show(icon);
      fade[who] = still ? want : fade[who] + Math.sign(want - fade[who]) * Math.min(Math.abs(want - fade[who]), dt * 3);
      b.sprite.visible = fade[who] > 0.01;
      b.sprite.material.opacity = fade[who];
      const at = who === 'digby' ? { x: DIGBY.x, y: 1.95, z: DIGBY.z } : { x: led?.x ?? 0, y: 4.1, z: led?.z ?? 0 };
      b.sprite.position.set(at.x, at.y + bob, at.z);
    }
  }

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    green.update(_t, cat);
    if (!still) { const step = Math.min(dt, 0.1); T += step; clock += step; }
    const cx = cat?.x ?? lastCat.x, cz = cat?.z ?? lastCat.z;
    lastCat = { x: cx, z: cz };
    drawHerd(cx, cz);
    // Digby: look at her when she is within 10 m (as far round as a head can turn), else back to the way he was looking; blink now and then
    const dx = (looks?.x ?? cx) - DIGBY.x, dz = (looks?.z ?? cz) - DIGBY.z;
    near.digby = !!looks || (!!cat && Math.hypot(dx, dz) <= DIGBY.near);
    const want = near.digby ? Math.max(-DIGBY.turnMax, Math.min(DIGBY.turnMax, wrap(Math.atan2(dx, dz) - DIGBY.yaw))) : 0;
    turn = still ? want : turn + (want - turn) * Math.min(1, dt * 5);
    head.rotation.y = turn;
    const phase = (clock + 1.3) % 3.7, shut = !still && phase < 0.14; // a blink every 3.7 s, a seventh of a second long
    eyes.scale.y = shut ? 0.12 : 1;
    drawBubbles(dt, still ? 0 : Math.sin(T * 3) * 0.03);
  }
  update(0, 0, undefined);

  return {
    update,
    group,
    /** Who is drawn where (a test and the picture sheet read it). */
    digby: { x: DIGBY.x, z: DIGBY.z, head: () => head.rotation.y, eyesShut: () => eyes.scale.y < 0.5, looking: () => near.digby },
    thumps: () => near.thumps,
    /** The story's hooks (src/placestory/bonebrook/): Dottie's pose or null (the herd's own), the picture over Digby or Dottie (or null), the spot Digby looks at (or null: at the cat). */
    story: {
      dottie(/** @type {typeof led} */ at) { led = at ? { ...at } : null; },
      icon(/** @type {'digby' | 'dottie'} */ who, /** @type {import('./bonebrookbubble.js').Icon | null} */ name) { icons[who] = name; },
      look(/** @type {typeof looks} */ at) { looks = at; },
    },
    /** What is drawn now (the tests and the picture sheet read it). */
    state: () => ({ dottie: led ? { ...led } : H.poseAt(H.DOTTIE, T), digbyIcon: icons.digby, dottieIcon: icons.dottie, bubbleShown: { digby: bubbles.digby.sprite.visible, dottie: bubbles.dottie.sprite.visible } }),
    /** The herd's clock now. */
    clockT: () => T,
    /** Triangles the life costs this frame. */
    triangles: () => (bodyGeo.attributes.position.count / 3) * n + (neckGeo.attributes.position.count / 3) * n + [digbyBodyGeo, digbyHeadGeo, digbyEyesGeo].reduce((s, g) => s + g.attributes.position.count / 3, 0),
    stones,
    walls,
    dispose() {
      stones?.dispose();
      walls?.dispose();
      scene.remove(group);
      green.dispose();
      for (const g of [bodyGeo, neckGeo, digbyBodyGeo, digbyHeadGeo, digbyEyesGeo]) g.dispose();
      mat.dispose();
      bodies.dispose(); necks.dispose();
      for (const b of Object.values(bubbles)) b.dispose();
    },
  };
}
