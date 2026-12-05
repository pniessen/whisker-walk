// TRIAL ONLY (docs/trials/chick-hop.md): draws src/dev/chicksim.js in a Farm walk. Loaded by main.js only on the
// development server with ?chicktry=1 (&chickscale=N overrides the chick's size). No build contains it. Meow to call.
import * as THREE from 'three';
import { createChickSim, answerPose, gesturePose, STEPS, HURDLES, PUDDLES, RULES } from './chicksim.js';
import { buildHen, chickGeometry, farmAnimalMaterial } from '../farmmodels.js';

// The chick as drawn, and the grown hen it must not be mistaken for: black, and well over its height.
export const CHICK_SIZE = 2.4;
export const HEN = Object.freeze({ color: 0x4a3f3a, size: 1.6, x: -5.9, z: 3.0, yaw: -0.9 });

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

// One mesh, so every gesture is the whole bird: move, lean (x), tip sideways (z), turn (yaw), puff (scale.x).
function pose(mesh, sim, t) {
  const c = sim.chick, a = sim.act;
  let yaw = c.yaw;
  let g = { fwd: 0, lift: 0, lean: 0, tip: 0, puff: 1 };
  const k = a?.t ?? 0;
  if (a?.kind === 'walk') { g.tip = Math.sin(t * 26) * 0.13; g.lift = Math.abs(Math.sin(t * 26)) * 0.03; }
  if (a?.kind === 'flap') { g.tip = Math.sin(t * 30) * 0.5; g.puff = 1 + 0.5 * Math.abs(Math.sin(t * 34)); g.lean = -0.4; }
  if (a && ['gap', 'water', 'wood', 'lost'].includes(a.kind)) {
    g = gesturePose(a.kind, k);
    yaw = a.face;
    if (a.kind === 'lost') yaw = a.face + Math.PI + Math.sin(k * 3.6) * 1.9; // this way and that, never at her
    c.yaw = yaw;
  }
  const hi = answerPose(sim.answer);
  const wide = g.puff * hi.puff;
  mesh.position.set(c.x + Math.sin(yaw) * g.fwd, c.y + g.lift + hi.lift, c.z + Math.cos(yaw) * g.fwd);
  mesh.rotation.set(g.lean, yaw, g.tip, 'YXZ');
  mesh.scale.set(mesh.userData.size * wide, mesh.userData.size, mesh.userData.size);
}

function attach(session, size, camera, audio) {
  const farm = session.farm;
  const area = session.areaData;
  const scene = farm.groups[0].parent;
  const sim = createChickSim({ solids: area.colliders.slice() });
  const group = props();
  const mesh = new THREE.Mesh(chickGeometry(), farmAnimalMaterial());
  mesh.userData.size = size;
  group.add(mesh);
  const hen = buildHen(HEN.color, mesh.material).group;
  hen.position.set(HEN.x, session.ground?.y(HEN.x, HEN.z) ?? 0, HEN.z);
  hen.rotation.y = HEN.yaw;
  hen.scale.setScalar(HEN.size);
  group.add(hen);
  scene.add(group);
  const perches = new Map(STEPS.map((s) => [s.id, { x: s.x, z: s.z, y: s.h, kind: 'crate', step: s.id }]));
  area.perches.push(...perches.values());
  for (const s of STEPS) area.colliders.push({ x: s.x, z: s.z, r: RULES.HALF });
  for (const c of farm.sim.chicks) c.hidden = true; // today's chicks follow any calm cat: quiet, as the story says
  const log = [];
  let t = 0;
  const update = farm.update;
  farm.update = (dt, time, ctx) => { update(dt, time, ctx); t += dt; sim.step(Math.min(dt, 0.1)); pose(mesh, sim, t); };
  const meow = farm.reactToMeow;
  farm.reactToMeow = (pos) => {
    const on = session.perched?.step ?? null;
    log.push(sim.call({ x: pos.x, z: pos.z, on, yaw: session.cat.rotation.y, eye: { x: camera.position.x, z: camera.position.z } }));
    // it answers back, every time, a moment after her meow
    setTimeout(() => { audio?.peep(2); setTimeout(() => audio?.peep(2), 260); }, 300);
    return meow(pos);
  };
  return { sim, mesh, hen, group, perches, log };
}

export function install({ getSession, camera, audio }) {
  const size = Number(new URLSearchParams(location.search).get('chickscale')) || CHICK_SIZE;
  let seen = null;
  const watch = () => {
    const session = getSession();
    if (session && session !== seen && session.farm?.sim) { seen = session; Object.assign(window, { __chick: attach(session, size, camera, audio) }); }
    requestAnimationFrame(watch);
  };
  watch();
}
