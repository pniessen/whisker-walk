// =============================================================================
// ANDEAN TERRACES (slice 2: life). THE LLAMA FAMILY, THE VIZCACHA, THE CONDORS, THE SUN-STONE'S SHADOW AND THE POOL'S WISPS. The lazy life stage (terracesstagelife.js); the mist is slice 1's (terracesmist.js,
// joined to this in terraces.js). Nothing here is saved, draws a random number or reads a clock: the walk's dt arrives in update, and the walk-local sun runs on it.
//   * The family: five llamas, drawn by four InstancedMeshes (torso, neck and head, two diagonal pairs of legs: 4 draws for all). They graze in the pen, look up at the cat, and a lead job walks the young one
//     (the chain: terracesherd.js) down the terraces to the pool. The jobs reach them through terracesherdlink.js. Nothing frightens or chases the cat, and a llama is never in her way (no collider).
//   * The vizcacha peeps from a hole in the wall of the third terrace, and ducks in when she comes close. Two condors circle far overhead as flat painted cells (one Points draw). Wisps hang over the pool.
//   * The sun-stone's shadow is the walk-local sun (terraceslifeplan.js sunAt): it swings from the west to lie along the groove for 30 s of every 90, and the groove's far end glows then.
// Reduced motion holds still: the llamas stand (no graze, no turn), the vizcacha sits out, the condors hold a seeded still frame, the wisps hang, the sun holds at noon.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './terracesplan.js';
import * as L from './terraceslifeplan.js';
import * as A from './terracesanimals.js';
import { createChain, moveLead, stepChain } from './terracesherd.js';
import { setHerd, setSun } from './terracesherdlink.js';

const LABELS = Object.freeze({ llama: 'a llama', vizcacha: 'a vizcacha' });
const GROUND = P.createTerracesGround();
const lowTier = (/** @type {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} */ tier) => !!tier && (tier.name === 'low' || tier.name === 'lite' || tier.shadows === false || (tier.rung ?? 0) >= 3);
const wrapPi = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + 2 * Math.PI : a - Math.PI; };
const turnTo = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ most) => { const d = wrapPi(to - from); return Math.abs(d) <= most ? to : from + Math.sign(d) * most; };

/** @param {{ scene: THREE.Object3D, tier?: { name?: string, shadows?: boolean, rung?: number } | null, reducedMotion?: boolean }} ctx */
export function createTerracesLife({ scene, tier = null, reducedMotion = false }) {
  const still = reducedMotion, group = new THREE.Group();
  group.name = 'terraces:life';
  scene.add(group);
  const mk = (/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Material} */ m, /** @type {string} */ name, { cast = false } = {}) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = false; mesh.frustumCulled = false;
    Object.assign(mesh.userData, { noMerge: true, noContactShadow: true, ...(cast ? {} : { noCast: true }) });
    group.add(mesh);
    return mesh;
  };

  // ---- the llama family (four instanced draws) -------------------------------------------------------------------------------------------------------------
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 });
  const geos = { torso: A.llamaTorso(), head: A.llamaHead(), legA: A.llamaLegs(1), legB: A.llamaLegs(-1) };
  const N = L.LLAMAS.length;
  /** @param {THREE.BufferGeometry} g @param {string} name */
  const inst = (g, name) => {
    const im = new THREE.InstancedMesh(g, mat, N);
    im.name = `terraces:llama-${name}`; im.frustumCulled = false; im.castShadow = name === 'torso'; im.receiveShadow = false;
    Object.assign(im.userData, { noMerge: true, noContactShadow: true, ...(name === 'torso' ? {} : { noCast: true }) });
    L.LLAMAS.forEach((l, i) => im.setColorAt(i, new THREE.Color(l.tint)));
    group.add(im);
    return im;
  };
  const herdMesh = { torso: inst(geos.torso, 'torso'), head: inst(geos.head, 'head'), legA: inst(geos.legA, 'legA'), legB: inst(geos.legB, 'legB') };
  const chain = createChain(L.LLAMAS.map((l) => ({ x: l.home.x, z: l.home.z, yaw: l.yaw })));
  const idle = L.LLAMAS.map((l, i) => ({ yaw: l.yaw, phase: i * 1.7, walk: 0, dip: 0, look: 0 }));
  const leadGroup = new THREE.Group(); // where the lead llama stands (the job's actor hands it to the live layer)
  leadGroup.name = 'terraces:lead';
  group.add(leadGroup);
  const led = { on: false, chained: false, dest: /** @type {{ x: number, z: number } | null} */ (null), speed: L.HERD.leadSpeed, calls: 0, eat: 0, hold: 0 }; // (chained: a job has led the young one, so the others follow it; before that each stands at home)
  const catAt = { x: 0, z: 26 };
  const spottable = [
    ...L.LLAMAS.map((l) => ({ type: `terraces-llama-${l.id}`, label: LABELS.llama, pos: new THREE.Vector3() })),
    { type: 'terraces-vizcacha', label: LABELS.vizcacha, pos: new THREE.Vector3() },
  ];

  const herd = {
    /** The family stands in the pen again (a job begins: nothing walks yet). */
    gather() {
      L.LLAMAS.forEach((l, i) => { Object.assign(chain[i], { x: l.home.x, z: l.home.z, yaw: l.yaw, v: 0, trail: [], last: { x: l.home.x, z: l.home.z } }); idle[i].yaw = l.yaw; });
      led.on = false; led.dest = null; led.chained = false;
    },
    /** The job's lead mover has put the young llama at `p`: it walks there (at most `speed` m/s), the others follow it in the chain. */
    leadTo(/** @type {{ x: number, z: number }} */ p, speed = L.HERD.leadSpeed) { led.on = true; led.chained = true; led.dest = { x: p.x, z: p.z }; led.speed = speed; led.hold = 0.4; },
    /** The mother calls: every head lifts for a moment. */
    call() { led.calls = 0.9; },
    /** The family bends to the trough (the maize is in). */
    eat(seconds = 3) { led.eat = seconds; },
    /** Where each llama stands now (a test and the picture sheet read it). */
    positions: () => chain.map((c) => ({ x: c.x, z: c.z })),
    leadGroup,
    release() { led.on = false; led.dest = null; },
  };
  setHerd(herd);

  const m4 = new THREE.Matrix4(), base = new THREE.Matrix4(), part = new THREE.Matrix4(), rot = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0);
  let T = 0;
  function updateHerd(/** @type {number} */ dt) {
    if (led.on && led.dest) {
      if (led.hold > 0) led.hold -= dt; else { led.on = false; } // (the job moves her every frame; a frame with no word means it is waiting: she stands)
      const l = chain[0], d = Math.hypot(led.dest.x - l.x, led.dest.z - l.z), most = Math.max(led.speed, 0.1) * dt;
      if (d > 1e-4) { const k = Math.min(1, most / d); moveLead(chain, l.x + (led.dest.x - l.x) * k, l.z + (led.dest.z - l.z) * k, dt); } else moveLead(chain, l.x, l.z, dt);
    } else moveLead(chain, chain[0].x, chain[0].z, dt);
    if (led.chained) stepChain(chain, dt); // (they follow once it has been led, and come up behind it when it stops)
    led.calls = Math.max(0, led.calls - dt); led.eat = Math.max(0, led.eat - dt);
    for (let i = 0; i < N; i++) {
      const c = chain[i], s = idle[i], l = L.LLAMAS[i];
      const moving = c.v > 0.05;
      const gy = GROUND.y(c.x, c.z);
      let yaw = c.yaw, dip = 0;
      if (moving) s.yaw = c.yaw;
      else if (!still) {
        const dc = Math.hypot(catAt.x - c.x, catAt.z - c.z);
        if (dc < 9) s.yaw = turnTo(s.yaw, Math.atan2(catAt.x - c.x, catAt.z - c.z), 1.4 * dt); // she is about: it looks at her
        // grazing: the head goes down for a few seconds, up for a few, each llama on its own beat
        const g = Math.sin(T * 0.33 + s.phase);
        dip = (g > 0.2 ? 0.55 + 0.25 * Math.sin(T * 1.1 + s.phase) : g < -0.6 ? -0.18 : 0) * L.HERD.graze * 2;
      }
      if (!moving) yaw = s.yaw;
      if (led.calls > 0 && (i === 1 || !moving)) dip = -0.4 * Math.sin((1 - led.calls / 0.9) * Math.PI); // a call: head up (and a little back)
      if (led.eat > 0 && (i === 2 || i === 4)) dip = 1.0 + 0.1 * Math.sin(T * 5 + i);
      s.dip += (dip - s.dip) * Math.min(1, dt * 5);
      s.walk += moving ? c.v * dt * 2.4 : 0;
      s.look = moving ? Math.min(1, s.look + dt * 4) : Math.max(0, s.look - dt * 4);
      const swing = still ? 0 : Math.sin(s.walk * Math.PI * 2) * 0.55 * s.look;
      const bob = still || !moving ? 0 : Math.abs(Math.sin(s.walk * Math.PI * 2)) * 0.03;
      q.setFromAxisAngle(yAxis, yaw);
      pos.set(c.x, gy + bob, c.z); sc.setScalar(l.scale);
      base.compose(pos, q, sc);
      herdMesh.torso.setMatrixAt(i, base);
      part.makeTranslation(0, A.LLAMA.shoulder.y, A.LLAMA.shoulder.z); rot.makeRotationX(s.dip);
      herdMesh.head.setMatrixAt(i, m4.copy(base).multiply(part).multiply(rot));
      part.makeTranslation(0, A.LLAMA.hipY, 0);
      herdMesh.legA.setMatrixAt(i, m4.copy(base).multiply(part).multiply(rot.makeRotationX(swing)));
      herdMesh.legB.setMatrixAt(i, m4.copy(base).multiply(part).multiply(rot.makeRotationX(-swing)));
      spottable[i].pos.set(c.x, gy + 0.8, c.z);
    }
    for (const m of Object.values(herdMesh)) m.instanceMatrix.needsUpdate = true;
    leadGroup.position.set(chain[0].x, GROUND.y(chain[0].x, chain[0].z), chain[0].z);
    leadGroup.rotation.y = chain[0].yaw;
  }

  // ---- the vizcacha, in its hole in the third terrace's wall --------------------------------------------------------------------------------------------------
  const vizGeo = A.vizcachaGeometry(), holeGeo = A.holeGeometry();
  const vizMat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 });
  const viz = mk(vizGeo, vizMat, 'terraces:vizcacha');
  const hole = mk(holeGeo, vizMat, 'terraces:vizcacha-hole');
  hole.position.set(L.VIZCACHA.x, L.VIZCACHA.y + 0.1, L.VIZCACHA.z - 0.55);
  viz.position.set(L.VIZCACHA.x, L.VIZCACHA.y, L.VIZCACHA.z);
  viz.rotation.y = L.VIZCACHA.yaw;
  let vizOut = 1;
  spottable[N].pos.set(L.VIZCACHA.x, L.VIZCACHA.y + 0.4, L.VIZCACHA.z);

  // ---- the condors: two painted cells on slow circles, far overhead ---------------------------------------------------------------------------------------------
  const condorTex = A.condorCell();
  const condorGeo = new THREE.BufferGeometry();
  condorGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(L.CONDORS.length * 3), 3));
  const condorMat = new THREE.PointsMaterial({ color: 0xffffff, size: 9, map: condorTex, transparent: true, alphaTest: 0.04, depthWrite: false, fog: true, sizeAttenuation: true });
  const condors = new THREE.Points(condorGeo, condorMat);
  condors.name = 'terraces:condors'; condors.frustumCulled = false;
  Object.assign(condors.userData, { noMerge: true, noCast: true, noContactShadow: true });
  group.add(condors);
  function updateCondors() {
    const t = still ? L.CONDOR_STILL_T : T, a = condorGeo.attributes.position;
    for (let i = 0; i < L.CONDORS.length; i++) { const c = L.condorAt(i, t); a.setXYZ(i, c.x, c.y, c.z); }
    a.needsUpdate = true;
  }

  // ---- the wisps over the pool (the lower tiers draw half) -------------------------------------------------------------------------------------------------------------
  const puffTex = A.puffCell();
  const nW = lowTier(tier) ? Math.ceil(L.WISPS.count / 2) : L.WISPS.count;
  const wispGeo = new THREE.BufferGeometry();
  wispGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nW * 3), 3));
  const wispMat = new THREE.PointsMaterial({ color: 0xffffff, size: L.WISPS.size, map: puffTex, transparent: true, opacity: L.WISPS.opacity, depthWrite: false, fog: true, sizeAttenuation: true });
  const wisps = new THREE.Points(wispGeo, wispMat);
  wisps.name = 'terraces:wisps'; wisps.frustumCulled = false;
  Object.assign(wisps.userData, { noMerge: true, noCast: true, noContactShadow: true });
  group.add(wisps);
  function updateWisps() {
    const a = wispGeo.attributes.position, t = still ? 0 : T;
    for (let i = 0; i < nW; i++) {
      const ang = (i / nW) * Math.PI * 2 + Math.sin(t * 0.07 + i) * 0.4, rr = P.POOL.r * (0.2 + 0.8 * ((i * 0.618) % 1));
      a.setXYZ(i, P.POOL.x + Math.cos(ang) * rr, 0.25 + L.WISPS.height * (0.25 + 0.75 * ((i * 0.37) % 1)) * 0.5 + 0.35 * Math.sin(t * 0.3 + i * 1.9), P.POOL.z + Math.sin(ang) * rr + Math.sin(t * 0.15 + i) * L.WISPS.spread);
    }
    a.needsUpdate = true;
  }

  // ---- the maize trough in the pen ---------------------------------------------------------------------------------------------------------------------------------
  const troughGeo = A.troughGeometry(L.TROUGH.w, L.TROUGH.d);
  const trough = mk(troughGeo, vizMat, 'terraces:trough');
  trough.position.set(L.TROUGH.x, L.TROUGH.y, L.TROUGH.z);

  // ---- the sun-stone's shadow: it swings with the walk-local sun and lies along the groove at high sun -------------------------------------------------
  const flatGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x1f2a44, transparent: true, opacity: 0.38, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2 });
  const grooveMat = new THREE.MeshBasicMaterial({ color: 0x6d5f48, transparent: true, opacity: 0.9, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -1 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0.0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const glowGeo = new THREE.CircleGeometry(0.62, 14).rotateX(-Math.PI / 2);
  const shadow = mk(flatGeo, shadowMat, 'terraces:stone-shadow');
  const groove = mk(flatGeo, grooveMat, 'terraces:groove');
  const glow = mk(glowGeo, glowMat, 'terraces:groove-glow');
  groove.scale.set(L.GROOVE.w, 1, L.GROOVE.len);
  groove.position.set(L.GROOVE.x, L.GROOVE.y + 0.05, L.GROOVE.z + L.GROOVE.len / 2);
  glow.position.set(L.GROOVE_END.x, L.GROOVE.y + 0.07, L.GROOVE_END.z);
  let sunT = still ? L.SUN.stillT : 0, wasAligned = false;
  const sun = {
    t: () => sunT,
    height: () => L.sunHeight(sunT),
    aligned: () => L.sunHigh(sunT),
    /** The job's watching step starts the loop at its rising half (so the shadow reaches the groove after SUN_WAIT seconds). Reduced motion keeps noon. */
    restart() { if (!still) sunT = L.SUN.restartAt; },
  };
  function updateSun(/** @type {number} */ dt) {
    if (!still) sunT += Math.min(dt, 0.1);
    const s = L.shadowAt(sunT);
    shadow.scale.set(0.8, 1, s.len);
    shadow.position.set(L.GROOVE.x + s.dx * (s.len / 2 + 0.55), L.GROOVE.y + 0.06, P.STANDING_STONE.z + s.dz * (s.len / 2 + 0.55));
    shadow.rotation.y = Math.atan2(s.dx, s.dz);
    glowMat.opacity = s.aligned ? (still ? 0.7 : 0.5 + 0.2 * Math.sin(T * 3)) : 0;
    glow.visible = s.aligned;
    wasAligned = s.aligned;
  }

  // ---- per frame -------------------------------------------------------------------------------------------------------------------------------------------------------
  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (!still) T += Math.min(dt, 0.1);
    if (cat) { catAt.x = cat.x; catAt.z = cat.z; }
    updateHerd(dt);
    vizOut = L.vizcachaOut(Math.hypot(catAt.x - L.VIZCACHA.x, catAt.z - L.VIZCACHA.z), vizOut, dt, still);
    viz.scale.setScalar(Math.max(0.001, vizOut));
    viz.visible = vizOut > 0.02;
    updateCondors(); updateWisps(); updateSun(dt);
  }
  setSun(sun);
  update(0, 0, undefined); // the first frame is already drawn

  const drawn = [...Object.values(herdMesh).map((m, i) => [m, Object.values(geos)[i]]), [viz, vizGeo], [hole, holeGeo], [trough, troughGeo], [shadow, flatGeo], [groove, flatGeo], [glow, glowGeo]];
  const trisOf = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  return {
    update,
    group,
    herd,
    sun,
    spottable,
    /** Meshes and triangles the life adds to a frame (the points cost no triangle): a test and the budget note read it. */
    cost: () => ({ meshes: drawn.length, draws: drawn.length + 2, triangles: Math.round(drawn.reduce((n, [m, g]) => n + trisOf(/** @type {THREE.BufferGeometry} */ (g)) * ((/** @type {THREE.InstancedMesh} */ (m)).isInstancedMesh ? /** @type {THREE.InstancedMesh} */ (m).count : 1), 0)) }),
    state: () => ({ vizOut, sunT, aligned: wasAligned, llamas: herd.positions(), eating: led.eat > 0 }),
    dispose() {
      setHerd(null); setSun(null);
      scene.remove(group);
      for (const g of [...Object.values(geos), vizGeo, holeGeo, troughGeo, flatGeo, glowGeo, condorGeo, wispGeo]) g.dispose();
      for (const m of [mat, vizMat, shadowMat, grooveMat, glowMat, condorMat, wispMat]) m.dispose();
      for (const m of Object.values(herdMesh)) m.dispose();
      condorTex?.dispose(); puffTex?.dispose();
    },
  };
}
