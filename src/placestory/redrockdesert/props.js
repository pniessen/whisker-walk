// The First Water's things, drawn plain (primitives; the host frees them when the walk ends): the speaker's icon bubble, Rusk and the far herd, the dry cover of the rock pool, the water front, the far shower and the
// rainbow, the long shadows, the water in the nine potholes with its tiny life, the little stone window, the low sun and the stars. Soft and flat, nothing sharp: a young reader's place. Animals only; nothing
// here is a spire, a ruin, a pattern or a picture on a rock. Everything that fades takes `set(k)` with k 0 .. 1.
import * as THREE from 'three';
import { WASH, POOL, POTHOLE_DISHES, POTHOLE_SPOT, SHADOWS, PEEK_ARCH, SUN_AT } from './spots.js';
import { routeLength, routePoint } from './beats.js';
import { mudPlates } from './mudplates.js';

const WATER = 0x5d9fc0;
const HEAD_Y = 0.7; // the bighorn's head inside its own group (the group stands on the ground)
const FOAM_Y = 0.085; // the foam rides just over the flat wash bed (the dry bed is level, y 0)
const noShadow = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; o.userData.noCast = true; o.userData.noMerge = true; o.userData.noContactShadow = true; return o; };
const basic = (/** @type {number} */ color, /** @type {Partial<THREE.MeshBasicMaterialParameters>} */ extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });
const lit = (/** @type {number} */ color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const mesh = (/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ into) => {
  const o = noShadow(new THREE.Mesh(g, m));
  o.position.set(x, y, z);
  into.add(o);
  return /** @type {THREE.Mesh} */ (o);
};
/** A flat translucent piece on the ground: it draws over the world's own paint without flicker. */
const flat = (/** @type {number} */ color, /** @type {number} */ opacity = 1) => basic(color, { transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });

/** The speaker's icon bubble: a round white bubble over their head with a tiny picture in it (a picture, never a word). `show(name)` picks the picture. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'redrockdesert-story:bubble';
  mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 16), basic(0x9a7a52), 0, 0, 0.12, g).rotation.x = Math.PI / 2; // a darker rim, so the bubble reads against a pale sky
  mesh(new THREE.SphereGeometry(0.32, 14, 10), basic(0xfff4e0, { transparent: true, opacity: 0.95, depthWrite: false }), 0, 0, 0, g);
  /** @type {Record<string, THREE.Group>} */ const icons = {};
  const icon = (/** @type {string} */ name, /** @type {(into: THREE.Group) => void} */ draw) => { const i = new THREE.Group(); i.position.z = 0.28; i.visible = false; draw(i); g.add(i); icons[name] = i; };
  icon('drop', (i) => { mesh(new THREE.SphereGeometry(0.1, 10, 8), basic(0x3f86c4), 0, -0.04, 0, i); mesh(new THREE.ConeGeometry(0.075, 0.17, 10), basic(0x3f86c4), 0, 0.1, 0, i); });
  icon('cloud', (i) => { for (const [x, y, r] of [[-0.1, -0.02, 0.085], [0, 0.03, 0.11], [0.1, -0.02, 0.085]]) mesh(new THREE.SphereGeometry(r, 8, 6), basic(0x7c8da0), x, y, 0, i); });
  icon('bow', (i) => { ['#d8483c', '#e8b53c', '#4a9ad0'].forEach((c, k) => mesh(new THREE.TorusGeometry(0.17 - k * 0.045, 0.02, 4, 14, Math.PI), basic(new THREE.Color(c).getHex()), 0, -0.07, 0, i)); });
  icon('window', (i) => { mesh(new THREE.TorusGeometry(0.12, 0.035, 5, 14), basic(0xa8503a), 0, 0, 0, i); mesh(new THREE.CircleGeometry(0.09, 12), basic(0x9ec6e0), 0, 0, -0.01, i); });
  icon('sun', (i) => { mesh(new THREE.SphereGeometry(0.1, 10, 8), basic(0xf0a030), 0, 0, 0, i); mesh(new THREE.TorusGeometry(0.16, 0.012, 4, 16), basic(0xf0c060), 0, 0, 0, i); });
  icon('wren', (i) => { mesh(new THREE.SphereGeometry(0.1, 10, 8), basic(0x9a5a34), 0, 0, 0, i); mesh(new THREE.ConeGeometry(0.03, 0.1, 4), basic(0x3a2a1c), 0.12, 0.01, 0, i).rotation.z = -Math.PI / 2; });
  icon('pool', (i) => { mesh(new THREE.CircleGeometry(0.15, 14), basic(WATER), 0, 0, 0, i).scale.y = 0.7; mesh(new THREE.RingGeometry(0.17, 0.2, 14), basic(0xcfe6f0), 0, 0, 0, i).scale.y = 0.7; });
  let on = '';
  return {
    group: g,
    show(/** @type {string | null} */ name) { if (name === on) return; on = name ?? ''; for (const [k, i] of Object.entries(icons)) i.visible = k === name; g.visible = !!name; },
  };
}

/** One bighorn: Rusk the young lamb (`grown` false: a small cream-and-sand lamb with horn nubs, never a butt) or a grown one with curled horns, for the far herd. Faces +z. */
export function bighorn(grown = false) {
  const g = new THREE.Group();
  g.name = grown ? 'redrockdesert-story:bighorn' : 'redrockdesert-story:rusk';
  const hide = grown ? 0x8c7358 : 0xc9ac80, pale = 0xe8dcc4;
  const s = grown ? 1.5 : 1.35;
  const body = new THREE.Group();
  g.add(body);
  mesh(new THREE.SphereGeometry(0.28, 10, 8), lit(hide), 0, 0.5, 0, body).scale.set(0.8, 0.85, 1.35);
  mesh(new THREE.SphereGeometry(0.2, 8, 6), lit(pale), 0, 0.5, -0.32, body); // the pale rump
  for (const [x, z] of [[-0.12, 0.2], [0.12, 0.2], [-0.12, -0.2], [0.12, -0.2]]) mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.4, 5), lit(0x6e5a44), x, 0.2, z, body);
  const head = new THREE.Group();
  head.position.set(0, HEAD_Y, 0.36);
  body.add(head);
  mesh(new THREE.SphereGeometry(0.15, 10, 8), lit(hide), 0, 0, 0.04, head).scale.set(0.9, 0.95, 1.1);
  mesh(new THREE.SphereGeometry(0.075, 8, 6), lit(pale), 0, -0.05, 0.17, head); // the pale muzzle
  for (const sx of [-1, 1]) {
    mesh(new THREE.ConeGeometry(0.04, 0.12, 4), lit(hide), sx * 0.15, 0.05, 0, head).rotation.z = -sx * 1.2; // the ears
    mesh(new THREE.SphereGeometry(0.018, 5, 4), basic(0x1c1410), sx * 0.08, 0.04, 0.15, head);
    if (grown) mesh(new THREE.TorusGeometry(0.1, 0.03, 5, 10, Math.PI * 1.4), lit(0xc9b690), sx * 0.12, 0.1, -0.02, head).rotation.set(0, sx * 1.2, sx * 0.4);
    else mesh(new THREE.ConeGeometry(0.03, 0.08, 4), lit(0xd8cdb0), sx * 0.07, 0.15, 0, head); // horn nubs
  }
  g.scale.setScalar(s);
  return { group: g, head, body };
}

/** The dry cover of the rock pool: sand, cracked mud plates and one last bright puddle laid over the world's water, so the pool is dry until the water comes. `set(k)`: 1 is dry, 0 is gone (it fades, then the pool shows). */
export function dryPool() {
  const g = new THREE.Group();
  g.name = 'redrockdesert-story:drypool';
  const dish = (/** @type {number} */ r, /** @type {number} */ wob, /** @type {number} */ seed) => { const c = new THREE.CircleGeometry(r, 36), p = c.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), f = 1 + wob * (Math.sin(a * 3 + seed) * 0.6 + Math.sin(a * 7 + seed * 2.3) * 0.4); p.setXY(i, p.getX(i) * f, p.getY(i) * f); } return c; }; // round and uneven, like the pool it hides (never a square slab)
  const soft = (/** @type {number} */ color, /** @type {number} */ off) => new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: off, polygonOffsetUnits: off }); // lit like the ground, so it sits in it
  const m = soft(0xc0805e, -3);
  mesh(dish(3.55, 0.05, 1), m, POOL.cx, 0.082, POOL.cz, g).rotation.x = -Math.PI / 2; // dry red sand over the whole pool
  const mud = soft(0x6e4232, -4);
  mesh(dish(2.3, 0.09, 4), mud, POOL.cx, 0.09, POOL.cz, g).rotation.x = -Math.PI / 2; // the dark cracks between the mud plates
  const plates = soft(0xffffff, -5); plates.vertexColors = true;
  mesh(mudPlates(2.0, -0.95, 0.35, 0.62), plates, POOL.cx, 0.096, POOL.cz, g); // the cracked mud plates where the water was (look round two: no scattered pebbles)
  const wet = soft(0x5e3a2c, -6), puddle = new THREE.MeshStandardMaterial({ color: 0x9fcbe0, emissive: 0x3d6270, roughness: 0.12, metalness: 0.05, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 });
  mesh(dish(0.74, 0.12, 6), wet, POOL.cx - 0.95, 0.1, POOL.cz + 0.35, g).rotation.x = -Math.PI / 2; // its dark wet edge
  mesh(dish(0.56, 0.16, 9), puddle, POOL.cx - 0.95, 0.104, POOL.cz + 0.35, g).rotation.x = -Math.PI / 2; // the last bright puddle, by the reeds on the west side
  g.children.forEach((o, i) => { o.renderOrder = i; }); // drawn in layers, sand first and the puddle last (all flat and see-through, so their own order decides; before, the sand hid the mud)
  const mats = [m, mud, plates, wet, puddle];
  return { group: g, set(/** @type {number} */ k) { for (const x of mats) x.opacity = k; g.visible = k > 0.01; } };
}

/**
 * The water front: a strip of water laid down the wash from its head. `set(s)` draws it up to `s` metres along the wash; its leading edge is a little foam. Never leaves the dry bed's width.
 * @param {number} halfW
 */
export function waterFront(halfW = 2.7) {
  const total = routeLength(WASH), STEP = 1, n = Math.ceil(total / STEP);
  const pos = new Float32Array(n * 18);
  for (let i = 0; i < n; i++) {
    const a = routePoint(WASH, i * STEP), b = routePoint(WASH, Math.min(total, (i + 1) * STEP));
    const nx = Math.cos(a.yaw) * halfW, nz = -Math.sin(a.yaw) * halfW, mx = Math.cos(b.yaw) * halfW, mz = -Math.sin(b.yaw) * halfW;
    const q = [[a.x + nx, a.z + nz], [a.x - nx, a.z - nz], [b.x + mx, b.z + mz], [b.x - mx, b.z - mz]];
    [[0, 1, 2], [1, 3, 2]].forEach((t, j) => t.forEach((k, v) => { const o = i * 18 + j * 9 + v * 3; pos[o] = q[k][0]; pos[o + 1] = 0.07; pos[o + 2] = q[k][1]; }));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setDrawRange(0, 0);
  const g = new THREE.Group();
  g.name = 'redrockdesert-story:front';
  const strip = noShadow(new THREE.Mesh(geo, flat(WATER, 0.92)));
  strip.frustumCulled = false;
  g.add(strip);
  const foam = mesh(new THREE.CircleGeometry(halfW * 0.9, 12), flat(0xe6f2f6, 0.85), 0, 0.085, 0, g);
  foam.rotation.x = -Math.PI / 2;
  foam.scale.set(1, 0.45, 1);
  g.visible = false;
  return {
    group: g,
    set(/** @type {number} */ s) {
      const k = Math.max(0, Math.min(n, Math.floor(s / STEP)));
      geo.setDrawRange(0, k * 6);
      g.visible = s > 0.05;
      const p = routePoint(WASH, Math.min(total, s));
      foam.position.set(p.x, FOAM_Y, p.z);
      foam.rotation.z = p.yaw;
    },
    total,
  };
}

/** The far shower: a soft grey cloud and a few pale streaks, far off beyond the buttes. `set(k)` is how much of it there is; `sway(t)` moves the streaks. */
export function shower() {
  const g = new THREE.Group();
  g.name = 'redrockdesert-story:shower';
  const cloud = new THREE.MeshBasicMaterial({ color: 0x8795a8, transparent: true, opacity: 0, depthWrite: false, fog: false });
  for (const [x, y, z, r] of [[26, 24, -92, 11], [36, 25, -90, 9], [16, 23, -94, 8]]) mesh(new THREE.SphereGeometry(r, 10, 6), cloud, x, y, z, g).scale.y = 0.45;
  const streak = new THREE.MeshBasicMaterial({ color: 0xaec4d6, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide });
  /** @type {THREE.Mesh[]} */ const streaks = [];
  for (let i = 0; i < 9; i++) streaks.push(mesh(new THREE.PlaneGeometry(0.5, 16), streak, 14 + i * 2.8, 12, -91 + (i % 3) * 1.2, g));
  g.visible = false;
  return {
    group: g,
    set(/** @type {number} */ k) { cloud.opacity = 0.85 * k; streak.opacity = 0.5 * Math.min(1, k * 1.4); g.visible = k > 0.01; },
    sway(/** @type {number} */ t, reduced = false) { streaks.forEach((s, i) => { s.position.y = 12 + (reduced ? 0 : Math.sin(t * 1.3 + i) * 0.5); }); },
  };
}

/** The rainbow: five soft bands over the buttes, standing in the far sky. `set(k)` fades it in or out. */
export function rainbow() {
  const g = new THREE.Group();
  g.name = 'redrockdesert-story:rainbow';
  const mats = [0xd8483c, 0xe8913c, 0xe8d03c, 0x6cb860, 0x4a8ad0].map((c, i) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }); mesh(new THREE.TorusGeometry(30 - i * 0.9, 0.5, 4, 40, Math.PI), m, 14, 0, -80, g); return m; });
  g.visible = false;
  return { group: g, set(/** @type {number} */ k) { for (const m of mats) m.opacity = 0.55 * k; g.visible = k > 0.01; } };
}

/** The long shadows of the two buttes across the Gap. `set(k)` fades them in. */
export function longShadows() {
  const g = new THREE.Group();
  g.name = 'redrockdesert-story:shadows';
  const m = flat(0x3a2a40, 0);
  for (const s of SHADOWS) {
    const p = mesh(new THREE.PlaneGeometry(s.len, s.w), m, s.x + s.dx * s.len / 2, 0.075, s.z + s.dz * s.len / 2, g);
    p.rotation.set(-Math.PI / 2, 0, 0);
    p.rotation.z = Math.atan2(-s.dz, s.dx); // (after the pitch: the strip lies along the sun's way)
  }
  g.visible = false;
  return { group: g, set(/** @type {number} */ k) { m.opacity = 0.32 * k; g.visible = k > 0.01; } };
}

/** The water in the nine potholes' dishes, and tiny bright life in one of them. `set(k)` fills them; `life(t)` drifts the tiny life (still when `reduced`). */
export function potholeWater() {
  const g = new THREE.Group();
  g.name = 'redrockdesert-story:potholes';
  const m = flat(WATER, 0);
  POTHOLE_DISHES.forEach((d) => { mesh(new THREE.CircleGeometry(d.r * 0.92, 10), m, d.x, 0.09, d.z, g).rotation.x = -Math.PI / 2; });
  const dish = POTHOLE_DISHES.reduce((a, b) => (Math.hypot(b.x - POTHOLE_SPOT.x, b.z - POTHOLE_SPOT.z) < Math.hypot(a.x - POTHOLE_SPOT.x, a.z - POTHOLE_SPOT.z) ? b : a)); // the dish nearest where she sits holds the tiny life
  const bug = new THREE.MeshBasicMaterial({ color: 0xf6efe0, transparent: true, opacity: 0 });
  const bugs = Array.from({ length: 6 }, (_, i) => mesh(new THREE.SphereGeometry(0.035, 5, 4), bug, dish.x, 0.1, dish.z, g));
  g.visible = false;
  return {
    group: g, dish,
    set(/** @type {number} */ k) { m.opacity = 0.9 * k; g.visible = k > 0.01; },
    life(/** @type {number} */ k, /** @type {number} */ t, reduced = false) {
      bug.opacity = k;
      bugs.forEach((b, i) => { const a = (reduced ? 0 : t * (0.5 + i * 0.07)) + i * 1.05, r = dish.r * 0.55 * (0.4 + (i % 3) * 0.3); b.position.set(dish.x + Math.cos(a) * r, 0.1 + (reduced ? 0 : Math.sin(t * 2 + i) * 0.01), dish.z + Math.sin(a) * r); });
    },
  };
}

/** The little stone window at the slot's north end: a small arch of red stone, cat-sized, with nothing on top of it to climb. Not solid (the slot stays open). */
export function peekWindow() {
  const g = new THREE.Group();
  g.name = 'redrockdesert-story:window';
  const m = lit(0xa8503a);
  mesh(new THREE.TorusGeometry(0.5, 0.13, 6, 14, Math.PI), m, PEEK_ARCH.x, 0.04, PEEK_ARCH.z, g);
  for (const sx of [-1, 1]) mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.12, 6), m, PEEK_ARCH.x + sx * 0.5, 0.0, PEEK_ARCH.z, g);
  return g;
}

let dot = /** @type {THREE.CanvasTexture | null} */ (null);
function dotTexture() {
  if (dot) return dot;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  if (!x) return null;
  const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  dot = new THREE.CanvasTexture(c);
  return dot;
}

/** The low evening sun seen through the big arch: a soft orange glow. `set(k)` brings it up. */
export function lowSun() {
  const map = dotTexture();
  const m = map ? new THREE.SpriteMaterial({ color: 0xff9a40, map, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }) : new THREE.MeshBasicMaterial({ color: 0xff9a40, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const o = noShadow(map ? new THREE.Sprite(/** @type {THREE.SpriteMaterial} */ (m)) : new THREE.Mesh(new THREE.CircleGeometry(1, 16), m));
  o.name = 'redrockdesert-story:sun';
  o.position.set(SUN_AT.x, SUN_AT.y, SUN_AT.z);
  o.scale.setScalar(map ? 5.5 : 2.4);
  o.visible = false;
  return { object: o, set(/** @type {number} */ k) { m.opacity = (map ? 0.95 : 0.8) * k; o.visible = k > 0.01; } };
}

/** The stars: one pooled Points on a far dome. `set(k)` fades them in; `twinkle(t)` breathes the size (still when `reduced`). */
export function stars() {
  const N = 70, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const a = i * 2.39996, up = 0.18 + 0.8 * ((i * 37) % 70) / 70, r = 170; pos[i * 3] = Math.cos(a) * Math.sqrt(1 - up * up) * r; pos[i * 3 + 1] = up * r * 0.6 + 12; pos[i * 3 + 2] = -45 + Math.sin(a) * Math.sqrt(1 - up * up) * r; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: 0xfff4d8, size: 1.5, sizeAttenuation: false, map: dotTexture(), transparent: true, opacity: 0, depthWrite: false, fog: false });
  m.size = 5;
  const p = noShadow(new THREE.Points(geo, m));
  p.name = 'redrockdesert-story:stars';
  p.frustumCulled = false;
  p.visible = false;
  return { object: p, set(/** @type {number} */ k) { m.opacity = k; p.visible = k > 0.01; }, twinkle(/** @type {number} */ t, reduced = false) { m.size = reduced ? 5 : 5 + Math.sin(t * 1.7) * 0.6; } };
}
