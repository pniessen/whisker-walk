// TRIAL ONLY (docs/trials/chick-hop.md): draws src/dev/chicksim.js in a Farm walk. Loaded by main.js only on the
// development server with ?chicktry=1 (&chickscale=N draws the chick bigger). No build contains it. Meow to call.
import * as THREE from 'three';
import { createChickSim, STEPS, HURDLES, PUDDLES } from './chicksim.js';
import { chickGeometry, farmAnimalMaterial } from '../farmmodels.js';
import { puddle } from '../world/builder.js';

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
    if (s.kind === 'bucket') add(new THREE.CylinderGeometry(0.25, 0.2, s.h, 12), COLORS[s.kind], s.x, s.h / 2, s.z);
    else add(new THREE.BoxGeometry(0.5, s.h, 0.5), COLORS[s.kind], s.x, s.h / 2, s.z);
  }
  for (const h of HURDLES) {
    const [x1, z1] = h.a, [x2, z2] = h.b;
    const len = Math.hypot(x2 - x1, z2 - z1);
    const yaw = -Math.atan2(z2 - z1, x2 - x1);
    for (const y of [0.16, 0.38]) add(new THREE.BoxGeometry(len, 0.07, 0.06), 0xb59b78, (x1 + x2) / 2, y, (z1 + z2) / 2, yaw);
    for (let i = 0; i <= 4; i++) add(new THREE.BoxGeometry(0.08, 0.45, 0.08), 0xb59b78, x1 + ((x2 - x1) * i) / 4, 0.22, z1 + ((z2 - z1) * i) / 4);
  }
  for (const p of PUDDLES) group.add(puddle(p.x, p.z, p.r));
  return group;
}

// One mesh, so every gesture is the whole bird: lean (x), tip sideways (z), turn (yaw), puff (scale.x).
function pose(mesh, sim, t) {
  const c = sim.chick, a = sim.act;
  let lean = 0, tip = 0, yaw = c.yaw, lift = 0, puff = 1;
  const k = a?.t ?? 0;
  if (a?.kind === 'walk') { tip = Math.sin(t * 26) * 0.13; lift = Math.abs(Math.sin(t * 26)) * 0.014; }
  if (a?.kind === 'flap') { tip = Math.sin(t * 30) * 0.5; puff = 1 + 0.5 * Math.abs(Math.sin(t * 34)); lean = -0.4; }
  if (a && ['gap', 'water', 'wood', 'lost'].includes(a.kind)) {
    yaw = a.face;
    if (a.kind === 'water') {
      if (k < 0.7) lean = 0.75;                                                  // looks down at it
      else if (k < 1.2) { lean = 0.2; tip = 0.45; lift = 0.03; }                // dips a toe
      else tip = 0.2 + Math.sin(k * 40) * 0.35;                                  // shakes it
    }
    if (a.kind === 'wood') lean = Math.max(0, Math.sin(k * Math.PI * 2.8)) * 1.0; // pecks
    if (a.kind === 'lost') { yaw = a.face + Math.PI + Math.sin(k * 3.6) * 1.9; lean = -0.2; } // this way and that, never at her
    if (a.kind === 'gap') { const s = Math.sin(k * Math.PI * 1.6); lean = s > 0 ? 0.55 * s : 0.2 * s; lift = 0; } // leans out, draws back
    c.yaw = yaw;
  }
  mesh.position.set(c.x, c.y + lift, c.z);
  mesh.rotation.set(lean, yaw, tip, 'YXZ');
  mesh.scale.set(mesh.userData.size * puff, mesh.userData.size, mesh.userData.size);
}

function attach(session, size) {
  const farm = session.farm;
  const area = session.areaData;
  const scene = farm.groups[0].parent;
  const sim = createChickSim({ solids: area.colliders.slice() });
  const group = props();
  const mesh = new THREE.Mesh(chickGeometry(), farmAnimalMaterial());
  mesh.userData.size = size;
  group.add(mesh);
  scene.add(group);
  const perches = new Map(STEPS.map((s) => [s.id, { x: s.x, z: s.z, y: s.h, kind: 'crate', step: s.id }]));
  area.perches.push(...perches.values());
  for (const s of STEPS) area.colliders.push({ x: s.x, z: s.z, r: 0.2 });
  for (const c of farm.sim.chicks) c.hidden = true; // today's chicks follow any calm cat: quiet, as the story says
  const log = [];
  let t = 0;
  const update = farm.update;
  farm.update = (dt, time, ctx) => { update(dt, time, ctx); t += dt; sim.step(Math.min(dt, 0.1)); pose(mesh, sim, t); };
  const meow = farm.reactToMeow;
  farm.reactToMeow = (pos) => {
    const on = session.perched?.step ?? null;
    log.push(sim.call({ x: pos.x, z: pos.z, on }));
    return meow(pos);
  };
  return { sim, mesh, perches, log };
}

export function install({ getSession }) {
  const size = Number(new URLSearchParams(location.search).get('chickscale')) || 1;
  let seen = null;
  const watch = () => {
    const session = getSession();
    if (session && session !== seen && session.farm?.sim) { seen = session; Object.assign(window, { __chick: attach(session, size) }); }
    requestAnimationFrame(watch);
  };
  watch();
}
