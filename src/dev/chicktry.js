// TRIAL ONLY (docs/trials/chick-hop.md): draws src/dev/chicksim.js in a Farm walk. Loaded by main.js only on the
// development server with ?chicktry=1 (&chickscale=N overrides the chick's size). No build contains it. Meow to call.
import * as THREE from 'three';
import { createChickSim, answerPose, gesturePose, STEPS, HURDLES, PUDDLES, RULES, GESTURES } from './chicksim.js';
import { createNudge, nudgeYaw, eyeAt, edgeArrow } from './chickview.js';
import { SOUNDS, playSound } from './chicksound.js';
import { chickGeometry, farmAnimalMaterial } from '../farmmodels.js';
import { CAT_LOOK_Y } from '../cat/model.js';

// The chick as drawn, and the grown hen it must not be mistaken for: the farm's own black hen (hen-4, the fourth of
// farmmodels.js HEN_COLORS), scaled well over its height and living by the yard. No new hen, so no new meshes.
export const CHICK_SIZE = 2.4;
export const HEN = Object.freeze({ index: 3, size: 1.6, x: -5.9, z: 3.0, range: 1.2 });

export function growHen(farm) {
  const hen = farm.sim.hens[HEN.index];
  const view = farm.views.find((v) => v.a === hen);
  const { x, z, range } = HEN;
  Object.assign(hen, { x, z, home: { x, z }, zone: { minX: x - range, maxX: x + range, minZ: z - range, maxZ: z + range }, mode: 'peck', timer: 2, target: null, flutter: null });
  view.group.scale.setScalar(HEN.size);
  return view.group;
}

const COLORS = { bucket: 0x8a9aa8, box: 0xb98a52, bench: 0x9a6b3f, bale: 0xd9b45a };

// The yard's things, as plain boxes: the trial asks about the chick, not about the props.
function props() {
  const group = new THREE.Group();
  const add = (geo, color, x, y, z, yaw = 0) => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
    m.position.set(x, y, z);
    m.rotation.y = yaw;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  };
  for (const s of STEPS) {
    const w = RULES.HALF * 2;
    if (s.kind === 'bucket') add(new THREE.CylinderGeometry(RULES.HALF, RULES.HALF * 0.85, s.h, 16), COLORS[s.kind], s.x, s.h / 2, s.z);
    else add(new THREE.BoxGeometry(w, s.h, w), COLORS[s.kind], s.x, s.h / 2, s.z);
  }
  for (const h of HURDLES) {
    const [x1, z1] = h.a, [x2, z2] = h.b;
    const len = Math.hypot(x2 - x1, z2 - z1);
    const yaw = -Math.atan2(z2 - z1, x2 - x1);
    for (const y of [0.16, 0.38]) add(new THREE.BoxGeometry(len, 0.07, 0.06), 0xb59b78, (x1 + x2) / 2, y, (z1 + z2) / 2, yaw);
    for (let i = 0; i <= 4; i++) add(new THREE.BoxGeometry(0.08, 0.45, 0.08), 0xb59b78, x1 + ((x2 - x1) * i) / 4, 0.22, z1 + ((z2 - z1) * i) / 4);
  }
  // not the rain's puddle (src/world/builder.js): its glare swamps a yellow bird
  for (const p of PUDDLES) add(new THREE.CylinderGeometry(p.r, p.r, 0.02, 24), 0x3f6f8f, p.x, 0.01, p.z);
  return group;
}

// One mesh, so every gesture is the whole bird: move, lean (x), tip sideways (z), turn (yaw), puff (x), stretch (y).
// The moves are eased a very little (`drawn`), so a gesture cut short by a call does not jump.
const EASED = /** @type {const} */ (['fwd', 'side', 'lift', 'lean', 'tip']);
function pose(mesh, sim, t, dt, drawn) {
  const c = sim.chick, a = sim.act;
  let yaw = c.yaw;
  let g = { fwd: 0, side: 0, lift: 0, lean: 0, tip: 0, turn: 0, puff: 1, tall: 1 };
  const k = a?.t ?? 0;
  const gesture = !!a && a.kind in GESTURES;
  if (a?.kind === 'walk') { g.tip = Math.sin(t * 26) * 0.13; g.lift = Math.abs(Math.sin(t * 26)) * 0.03; }
  if (a?.kind === 'flap') { g.tip = Math.sin(t * 30) * 0.5; g.puff = 1 + 0.5 * Math.abs(Math.sin(t * 34)); g.lean = -0.4; }
  if (gesture) {
    g = gesturePose(a.kind, k);
    yaw = a.kind === 'lost' ? a.face + Math.PI : a.face; // lost: never at her
    c.yaw = yaw;
    if (c.on) { g.fwd *= 0.4; g.side *= 0.4; } // on a top there is not the room
  }
  for (const key of EASED) g[key] = drawn[key] += (g[key] - drawn[key]) * Math.min(1, dt * 30);
  const hi = answerPose(gesture ? 0 : sim.answer); // a gesture is its own answer
  const wide = g.puff * hi.puff, size = mesh.userData.size;
  mesh.position.set(c.x + Math.sin(yaw) * g.fwd + Math.cos(yaw) * g.side, c.y + g.lift + hi.lift, c.z + Math.cos(yaw) * g.fwd - Math.sin(yaw) * g.side);
  mesh.rotation.set(g.lean, yaw + g.turn, g.tip, 'YXZ');
  mesh.scale.set(size * wide, size * g.tall, size);
}

// Is the straight line between two points free of the scenery? Rays against the solid, still, standing things of the
// place (not the ground, grass, glass, animals, cats or the chick itself).
function sceneryTest(scene, skip) {
  const solid = /** @type {THREE.Mesh[]} */ ([]);
  const left = new Set();
  for (const root of skip) root.traverse((o) => left.add(o));
  const box = new THREE.Box3();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    const m = /** @type {THREE.Mesh & { isInstancedMesh?: boolean, isSkinnedMesh?: boolean }} */ (o);
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || left.has(m) || !m.visible) return;
    if (/** @type {THREE.Material} */ (m.material).transparent) return;
    box.setFromObject(m);
    if (box.max.y > 0.35 && box.max.y - box.min.y > 0.15) solid.push(m);
  });
  const ray = new THREE.Raycaster(), from = new THREE.Vector3(), way = new THREE.Vector3();
  return (/** @type {{ x: number, y: number, z: number }} */ a, /** @type {{ x: number, y: number, z: number }} */ b) => {
    from.set(a.x, a.y, a.z);
    way.set(b.x, b.y, b.z).sub(from);
    ray.far = way.length() - 0.2;
    ray.set(from, way.normalize());
    return ray.intersectObjects(solid, false).length === 0;
  };
}

// An arrow at the edge of the screen, toward a chick that is answering where she cannot see it.
function makeArrow() {
  const el = document.createElement('div');
  el.id = 'chick-arrow';
  el.textContent = '\u27a4';
  el.style.cssText = 'position:fixed;display:none;z-index:40;pointer-events:none;width:48px;height:48px;margin:-24px;line-height:48px;text-align:center;font-size:30px;color:#3a2a00;background:#f7da5c;border:3px solid #fff;border-radius:50%;';
  document.body.appendChild(el);
  return el;
}

function attach(session, size, camera, audio, player, arrow) {
  const farm = session.farm;
  const area = session.areaData;
  const scene = farm.groups[0].parent;
  const sim = createChickSim({ solids: area.colliders.slice() });
  const group = props();
  const mesh = new THREE.Mesh(chickGeometry(), farmAnimalMaterial());
  mesh.userData.size = size;
  group.add(mesh);
  const hen = growHen(farm);
  scene.add(group);
  const perches = new Map(STEPS.map((s) => [s.id, { x: s.x, z: s.z, y: s.h, kind: 'crate', step: s.id }]));
  area.perches.push(...perches.values());
  for (const s of STEPS) area.colliders.push({ x: s.x, z: s.z, r: RULES.HALF });
  for (const c of farm.sim.chicks) c.hidden = true; // today's chicks follow any calm cat: quiet, as the story says
  const log = [], soundLog = [], callMs = /** @type {number[]} */ ([]);
  // the other cats and the farm's animals walk about: they are not scenery
  const clear = sceneryTest(scene, [mesh, session.cat, ...farm.groups]);
  const nudge = createNudge();
  const drawn = { fwd: 0, side: 0, lift: 0, lean: 0, tip: 0 };
  let t = 0, quiet = 0, hush = () => {};
  let heard = /** @type {ReturnType<typeof createChickSim>['act']} */ (null);
  // the camera as it is now: how far out and how high over her it circles
  const rig = () => {
    const cat = session.cat.position;
    return { back: Math.hypot(camera.position.x - cat.x, camera.position.z - cat.z), up: camera.position.y - cat.y, lookY: CAT_LOOK_Y, fov: camera.fov, aspect: camera.aspect, clear };
  };
  const mid = new THREE.Vector3(), eyed = new THREE.Vector3();
  // the bird's middle as the real camera sees it this frame
  const sight = () => {
    camera.updateMatrixWorld();
    mesh.updateWorldMatrix(true, false);
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    mesh.geometry.boundingBox?.getCenter(mid).applyMatrix4(mesh.matrixWorld); // the drawn bird, hops and all
    eyed.copy(mid).applyMatrix4(camera.matrixWorldInverse);
    mid.project(camera);
    return { x: mid.x, y: mid.y, depth: -eyed.z, across: eyed.x, over: eyed.y };
  };
  const look = (dt) => {
    const cat = session.cat.position, c = sim.chick, r = rig();
    const yaw = nudge.step(dt, { yaw: player.viewYaw(), walking: player.inputActive, busy: sim.busy, chick: c, cat, rig: r });
    if (yaw !== null) player.setViewYaw(yaw);
    quiet = sim.busy ? 0 : quiet + dt;
    const at = quiet < 0.6 ? edgeArrow(sight(), camera.aspect) : null;
    arrow.style.display = at ? 'block' : 'none';
    if (at) Object.assign(arrow.style, { left: `${at.x * 100}%`, top: `${at.y * 100}%`, transform: `rotate(${at.angle}rad)` });
  };
  const voice = () => {
    if (sim.act === heard) return;
    hush();
    heard = sim.act;
    hush = () => {};
    if (heard && heard.kind in SOUNDS) { hush = playSound(audio, heard.kind); soundLog.push({ kind: heard.kind, at: t }); }
  };
  quiet = 9;
  const update = farm.update;
  farm.update = (dt, time, ctx) => { update(dt, time, ctx); const d = Math.min(dt, 0.1); t += d; sim.step(d); voice(); pose(mesh, sim, t, d, drawn); look(d); };
  const meow = farm.reactToMeow;
  farm.reactToMeow = (pos) => {
    const on = session.perched?.step ?? null;
    const yaw = player.viewYaw(), r = rig(), began = performance.now();
    // it picks its side as the camera WILL see it: where the view is about to be turned, if she is standing
    const eye = eyeAt(pos, player.inputActive ? yaw : nudgeYaw(yaw, sim.chick, pos, r), r);
    callMs.push(performance.now() - began);
    log.push(sim.call({ x: pos.x, z: pos.z, on, yaw: session.cat.rotation.y, eye: { x: eye.x, z: eye.z } }));
    nudge.call(yaw);
    // it answers back, a moment after her meow; a gesture that starts now has its own voice instead
    if (!(sim.next && sim.next.kind in GESTURES)) setTimeout(() => audio?.peep(2), 200);
    return meow(pos);
  };
  return { sim, mesh, hen, group, perches, log, soundLog, callMs, nudge, arrow, player, camera };
}

export function install({ getSession, camera, audio, player }) {
  const size = Number(new URLSearchParams(location.search).get('chickscale')) || CHICK_SIZE;
  const arrow = makeArrow();
  let seen = null;
  const watch = () => {
    const session = getSession();
    if (session && session !== seen && session.farm?.sim) { seen = session; Object.assign(window, { __chick: attach(session, size, camera, audio, player, arrow) }); }
    if (session !== seen) arrow.style.display = 'none';
    requestAnimationFrame(watch);
  };
  watch();
}
