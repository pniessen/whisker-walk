// =============================================================================
// TULIP POLDER (slice 2: life). THE DRAWING of the polder's ambient life: Wiek the mill's cat pacing the track, six lambs and two ewes in the meadow, the pair of storks, four duck pairs on the ditch
// banks. Seven draws in all (one instanced mesh per kind). Where each creature IS comes from polderlifemove.js alone, a pure function of the life's one clock T and the cat's spot; under reduced motion
// T stays at STILL_T, so everything holds still. They notice the cat within a radius and turn to her, lift a head or hop; nothing chases, flees or is solid. The five sound spots play EXISTING sounds only
// (audio.bleat, peep, creak), while she stands near one; the wind and water are the area's ambience (audioambient.js). Part of the lazy stage (polderstageb.js); nothing here runs at start-up.
// Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { paint, place } from './hollowkit.js';
import * as L from './tulippolderlifeplan.js';
import * as M from './polderlifemove.js';
import { polderColliders } from './polderplan.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.SphereGeometry(r, 6, 4), x, y, z, o), hex, 0);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.ConeGeometry(r, h, 5), x, y, z, o), hex, 0);
const limb = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.CylinderGeometry(r * 0.8, r, h, 5), x, y, z, o), hex, 0);

const WOOL = 0xf2ead6, FACE = 0x4a3a30, CREAM = 0xe9dcc0, FLOUR = 0xa8a49a, RED = 0xb8352a, WHITE = 0xf6f3ec, ORANGE = 0xe0782a;

/** A sheep's woolly body, facing +z: the fleece, four legs; the head is its own piece (it lifts). Unit size; lambs are drawn smaller. */
const sheepBody = () => merged([ball(0.4, 0, 0.62, 0, WOOL, { sy: 0.85, sz: 1.35 }), ball(0.22, 0, 0.66, -0.45, WOOL), ...[[-0.18, 0.3], [0.18, 0.3], [-0.18, -0.3], [0.18, -0.3]].map(([x, z]) => limb(0.05, 0.4, x, 0.2, z, FACE))]);
const sheepHead = () => merged([ball(0.16, 0, 0, 0.12, FACE, { sz: 1.3 }), cone(0.06, 0.16, -0.14, 0.04, 0.02, FACE, { roll: 1.7 }), cone(0.06, 0.16, 0.14, 0.04, 0.02, FACE, { roll: -1.7 }), ball(0.2, 0, 0.14, -0.04, WOOL, { sy: 0.6 })]);
/** A duck, facing +z: a white body with an orange bill and feet. */
const duckBody = () => merged([ball(0.17, 0, 0.17, 0, WHITE, { sy: 0.8, sz: 1.5 }), ball(0.1, 0, 0.36, 0.17, 0x2f6f4a), cone(0.04, 0.12, 0, 0.35, 0.3, ORANGE, { pitch: Math.PI / 2 }), cone(0.07, 0.16, 0, 0.22, -0.28, WHITE, { pitch: -Math.PI / 2 })]);
/** A stork's body, facing +z: white, a long neck, a red bill, long red legs. */
const storkBody = () => merged([ball(0.28, 0, 0.9, 0, WHITE, { sy: 0.7, sz: 1.6 }), limb(0.05, 0.6, 0, 1.15, 0.35, WHITE, { pitch: 0.4 }), ball(0.08, 0, 1.5, 0.55, WHITE), cone(0.04, 0.5, 0, 1.5, 0.85, RED, { pitch: Math.PI / 2 }), limb(0.025, 0.7, -0.1, 0.35, 0, RED), limb(0.025, 0.7, 0.1, 0.35, 0, RED), cone(0.1, 0.4, 0, 0.88, -0.55, 0x2a2622, { pitch: -Math.PI / 2 })]);
/** The stork's two wings, one flat piece, wide across x. */
const storkWings = () => merged([paint(place(new THREE.BoxGeometry(2.6, 0.04, 0.55), 0, 0.98, -0.05), 0x2a2622, 0), paint(place(new THREE.BoxGeometry(2.0, 0.045, 0.45), 0, 0.99, 0.05), WHITE, 0)]);
/** Wiek: a stocky cream cat with a flour-grey back, white socks and a red neckerchief (about 450 triangles), facing +z, sitting on her paws as she paces. */
const wiekBody = () => merged([ball(0.3, 0, 0.36, -0.05, CREAM, { sz: 1.5, sy: 0.9 }), ball(0.26, 0, 0.46, -0.1, FLOUR, { sy: 0.55, sz: 1.5 }), ball(0.2, 0, 0.62, 0.42, CREAM), cone(0.07, 0.15, -0.12, 0.8, 0.4, CREAM), cone(0.07, 0.15, 0.12, 0.8, 0.4, CREAM), ball(0.03, -0.07, 0.65, 0.6, 0x1c1410), ball(0.03, 0.07, 0.65, 0.6, 0x1c1410), ball(0.03, 0, 0.58, 0.62, 0xd88a8a), paint(place(new THREE.TorusGeometry(0.17, 0.04, 5, 9), 0, 0.5, 0.36, { pitch: 1.2 }), RED, 0), ...[[-0.14, 0.3], [0.14, 0.3], [-0.14, -0.3], [0.14, -0.3]].map(([x, z]) => limb(0.06, 0.3, x, 0.15, z, CREAM)), ...[[-0.14, 0.32], [0.14, 0.32], [-0.14, -0.28], [0.14, -0.28]].map(([x, z]) => ball(0.07, x, 0.05, z, WHITE))]);
const wiekTail = () => merged([paint(place(new THREE.CylinderGeometry(0.04, 0.06, 0.55, 5), 0, 0.27, 0, {}), FLOUR, 0), ball(0.06, 0, 0.56, 0, CREAM)]);

export function createPolderLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const group = new THREE.Group();
  group.name = 'polder:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });

  const sheep = [...L.LAMBS.map((c) => ({ ...c, ewe: false })), ...L.EWES.map((c) => ({ ...c, ewe: true }))];
  const solids = polderColliders(), ducks = L.DUCK_PAIRS.flatMap((c, i) => { const route = M.trimRoute(c.route, solids); return [0, 1].map((k) => ({ route, lag: k * 2.6, phase: i * 1.7 + k })); });
  const geos = [sheepBody(), sheepHead(), duckBody(), storkBody(), storkWings(), wiekBody(), wiekTail()];
  const [gSheep, gHead, gDuck, gStork, gWings, gWiek, gTail] = geos;
  const inst = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ n, /** @type {string} */ name) => { const m = mark(new THREE.InstancedMesh(g, mat, n)); m.name = name; m.frustumCulled = false; group.add(m); return /** @type {THREE.InstancedMesh} */ (m); };
  const sheepMesh = inst(gSheep, sheep.length, 'polder:sheep'), headMesh = inst(gHead, sheep.length, 'polder:sheep-heads'), duckMesh = inst(gDuck, ducks.length, 'polder:ducks');
  const storkMesh = inst(gStork, 2, 'polder:storks'), wingMesh = inst(gWings, 2, 'polder:stork-wings');
  const wiek = mark(new THREE.Group());
  wiek.name = 'polder:wiek';
  wiek.add(mark(new THREE.Mesh(gWiek, mat)));
  const tail = mark(new THREE.Mesh(gTail, mat));
  tail.position.set(0, 0.3, -0.45);
  wiek.add(tail);
  group.add(wiek);

  const pose = { x: 0, z: 0, yaw: 0 }, sp = { x: 0, y: 0, z: 0, yaw: 0, perched: false, flap: 0 };
  const dummy = new THREE.Object3D(), body = new THREE.Matrix4(), local = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const heads = { pitch: 0 }; // (reused by the head matrix below)
  let T = M.STILL_T, S = 0, disposed = false, frames = 0;
  /** @type {number[]} */ const beat = L.SOUND_SPOTS.map(() => -1);
  const told = { storks: /** @type {'away' | 'fly' | 'home' | null} */ (null), flown: 0, wiek: /** @type {{ x: number, y: number, z: number } | null} */ (null) }; // (the story's say over the storks and Wiek; null: the life's own)
  const noticed = { wiek: 0, lamb: 0, ewe: 0, duck: 0, stork: 0 };
  const SOUND_OF = /** @type {Record<string, [string, number] | undefined>} */ ({ lambs: ['bleat', 0.5], ducks: ['peep', 0.5], barge: ['creak', 0.4], quay: ['creak', 0.3] });
  const PERIOD = 11;

  /** Yaw: her own way along the route, turned toward the cat by how much she has noticed. */
  const facing = (/** @type {number} */ own, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {{ x: number, z: number } | undefined} */ cat) => (cat && w > 0 ? M.turnToward(own, Math.atan2(cat.x - x, cat.z - z), w) : own);

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    if (!still) T += step;
    frames++;
    // ---- Wiek: paces the farm track; stops to look at the cat, tail up, and gives a small hop of welcome ----
    M.routePose(L.WIEK.route, M.SPEED.wiek, T, pose);
    if (told.wiek) { pose.x = told.wiek.x; pose.z = told.wiek.z; }
    const wn = noticed.wiek = M.notice(pose.x, pose.z, cat, M.NOTICE.wiek);
    wiek.position.set(pose.x, (told.wiek?.y ?? 0) + (still ? 0 : Math.abs(Math.sin(T * 2)) * 0.03 * wn), pose.z);
    wiek.rotation.y = facing(pose.yaw, pose.x, pose.z, wn, cat);
    tail.rotation.x = -0.3 - wn * 0.9 + (still ? 0 : Math.sin(T * 1.5) * 0.1);
    // ---- the lambs and ewes: lambs race their circles and hop when she is near; ewes graze and lift their heads ----
    let lambN = 0, eweN = 0;
    sheep.forEach((s, i) => {
      M.routePose(s.route, s.ewe ? M.SPEED.ewe : M.SPEED.lamb, T, pose, i * 0.7);
      const w = M.notice(pose.x, pose.z, cat, s.ewe ? M.NOTICE.ewe : M.NOTICE.lamb);
      if (s.ewe) eweN = Math.max(eweN, w); else lambN = Math.max(lambN, w);
      const hop = s.ewe || still ? 0 : (0.06 + 0.16 * w) * Math.abs(Math.sin(T * (4 + w * 2) + i * 1.3));
      const scale = s.ewe ? 1.15 : 0.7;
      dummy.position.set(pose.x, hop, pose.z);
      dummy.rotation.set(0, facing(pose.yaw, pose.x, pose.z, w, cat), 0);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      sheepMesh.setMatrixAt(i, dummy.matrix);
      body.copy(dummy.matrix);
      heads.pitch = s.ewe ? 0.7 - w * 0.9 : 0.1 - w * 0.2; // ewes graze head-down and look up when she comes near
      local.compose(v.set(0, 0.78, 0.55), q.setFromEuler(e.set(heads.pitch, 0, 0)), sc.set(1, 1, 1));
      headMesh.setMatrixAt(i, body.multiply(local));
    });
    noticed.lamb = lambN; noticed.ewe = eweN;
    sheepMesh.instanceMatrix.needsUpdate = true; headMesh.instanceMatrix.needsUpdate = true;
    // ---- the duck pairs: one a little behind the other along the bank; they pause and turn to her ----
    let duckN = 0;
    ducks.forEach((d, i) => {
      M.routePose(d.route, M.SPEED.duck, T + d.phase * 3, pose, d.lag);
      const w = M.notice(pose.x, pose.z, cat, M.NOTICE.duck);
      duckN = Math.max(duckN, w);
      dummy.position.set(pose.x, 0, pose.z);
      dummy.rotation.set(0, facing(pose.yaw, pose.x, pose.z, w, cat), still ? 0 : Math.sin(T * 5 + i) * 0.08);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      duckMesh.setMatrixAt(i, dummy.matrix);
    });
    noticed.duck = duckN;
    duckMesh.instanceMatrix.needsUpdate = true;
    // ---- the storks: one long loop (the circling line, the ring round the mill, down to the nest, a perch, away); perched, they turn to her and clatter their beaks ----
    let storkN = 0;
    if (told.storks === 'fly') told.flown += step;
    for (let i = 0; i < 2; i++) {
      M.storkPose(i, told.storks === 'home' || (told.storks === 'fly' && still) ? M.HOME_T + i * M.FLIGHT.lag : told.storks === 'fly' ? told.flown : T, sp);
      const w = sp.perched ? M.notice(sp.x, sp.z, cat, M.NOTICE.stork) : 0;
      storkN = Math.max(storkN, w);
      dummy.position.set(sp.x, sp.y, sp.z);
      dummy.rotation.set(sp.perched ? 0 : -0.15, facing(sp.yaw, sp.x, sp.z, w, cat), 0);
      dummy.scale.setScalar(told.storks === 'away' ? 0 : 1);
      dummy.position.y += (sp.perched ? 0 : -0.9) + (sp.perched && w > 0 && !still ? Math.abs(Math.sin(T * 9 + i)) * 0.04 * w : 0); // (the body hangs from its flight height; on the nest the feet are on it)
      dummy.updateMatrix();
      storkMesh.setMatrixAt(i, dummy.matrix);
      dummy.scale.set(told.storks === 'away' ? 0 : sp.perched ? 0.3 : 0.55 + 0.45 * sp.flap, 1, 1);
      dummy.updateMatrix();
      wingMesh.setMatrixAt(i, dummy.matrix);
    }
    noticed.stork = storkN;
    storkMesh.instanceMatrix.needsUpdate = true; wingMesh.instanceMatrix.needsUpdate = true;
    // ---- the sound spots: while she stands near one, its own small sound every PERIOD seconds (existing sounds; the wind and water are the area's ambience) ----
    L.SOUND_SPOTS.forEach((spot, i) => {
      const k = Math.floor(S / PERIOD + i * 0.37), near = !!cat && Math.hypot(cat.x - spot.x, cat.z - spot.z) < 10;
      if (k === beat[i]) return;
      beat[i] = k;
      const pick = SOUND_OF[spot.kind];
      if (near && pick) audio?.[pick[0]]?.(pick[1]);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** The story's say (src/placestory/polder): the storks 'away' (hidden), 'fly' (the flight from its start; perched at once under reduced motion), 'home' (on the nest), null (the life's own loop); where Wiek stands (null: she paces). */
    story: {
      storks(/** @type {'away' | 'fly' | 'home' | null} */ mode) { told.storks = mode; told.flown = 0; },
      flown: () => told.flown,
      wiek(/** @type {{ x: number, y: number, z: number } | null} */ at) { told.wiek = at; },
    },
    /** What the last frame shows (a test and the picture sheet read it): how strongly each kind has noticed the cat, and the frame count. */
    state: () => ({ frames, noticed: { ...noticed }, wiek: { x: wiek.position.x, z: wiek.position.z, yaw: wiek.rotation.y } }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of geos) g.dispose();
      mat.dispose();
      for (const m of [sheepMesh, headMesh, duckMesh, storkMesh, wingMesh]) m.dispose();
    },
  };
}
