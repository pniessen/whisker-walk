// Pictures of The Moonflower (src/placestory/greenhouse/): the REAL Greenhouse, the REAL story code (start(host)) given a small in-memory host,
// put at each day's main moment, and the cat. Shots: d1 .. d4, ever, pin (the keepsake worn), shelf (the journal page, drawn with the game's own
// journalpage.js and style.css; not the whole home menu). Size follows the window (record-page.mjs --size).
import '/src/style.css';
import * as THREE from 'three';
import { buildEnvMap } from '/src/render/materials.js';
import { setTextureTier } from '/src/render/textures.js';
import { createSun, createFill, DEFAULT_GROUND_BOUNCE, SUN_BIAS, assignShadowCasters } from '/src/render/rig.js';
import { createShadowFit } from '/src/render/shadowfit.js';
import { skyBackground } from '/src/render/sky.js';
import { build } from '/src/world/greenhouse.js';
import { buildCat } from '/src/cat/model.js';
import { animateCat } from '/src/cat/animator.js';
import { start } from '/src/placestory/greenhouse/index.js';
import * as S from '/src/placestory/greenhouse/spots.js';
import { setMoonDayForced } from '/src/placestory/greenhouse/rules.js';
import { storyPagesBelowHtml } from '/src/placestory/journalpage.js';
import { setTeaselForced } from '/src/teaselflag.js';

setMoonDayForced(true); setTeaselForced(true);
const W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.prepend(renderer.domElement);
setTextureTier({ name: 'high', envIntensity: 0.45 });
const scene = new THREE.Scene();
scene.environment = buildEnvMap(renderer); scene.environmentIntensity = 0.45;
scene.background = skyBackground(0x8cc8ee, 0xe6f2e8);
scene.fog = new THREE.Fog(0xe6f2e8, 70, 170);
const sun = createSun(); scene.add(sun);
scene.add(createFill(DEFAULT_GROUND_BOUNCE));
const area = build(scene, { water: { quality: 'high', reducedMotion: true } });
const camera = new THREE.PerspectiveCamera(W < H ? 62 : 52, W / H, 0.05, 300);
const shadows = createShadowFit(sun, camera, { radius: 24, mapSize: 2048 });
sun.shadow.bias = SUN_BIAS;
const hud = (s) => { document.getElementById('hud').textContent = s; };
const FACE = (dx, dz) => Math.atan2(dx, dz) + Math.PI;
const cam = (x, y, z, tx, ty, tz) => { camera.position.set(x, y, z); camera.lookAt(tx, ty, tz); };

let cat = null, live = null, added = [];
const catFor = (collar) => { if (cat) scene.remove(cat); cat = buildCat('tabby', { collar }); scene.add(cat); return cat; };
// the in-memory host: the story's own calls, kept in a record
function makeHost(rec) {
  const items = {};
  return {
    place: 'greenhouse', resumed: true, reducedMotion: true, rng: () => 0.5, session: { carry: null, fx: null }, walk: { player: { speed: 0 } },
    scene, areaData: area, ground: { y: () => 0 }, get cat() { return cat; },
    record: () => rec, step: () => rec.step, isDone: () => rec.done === 1, advance: (n) => { rec.step = n; return true; }, finish: () => { rec.done = 1; return true; },
    setFlags: (f) => { rec.flags |= f; return true; }, hasFlags: (f) => (rec.flags & f) === f, keep: (b) => { rec.keeps |= 1 << b; return true; },
    slot: (i) => rec.slot[i], setSlot: (i, v) => { rec.slot[i] = v; return true; },
    add: (o) => { scene.add(o); added.push(o); return o; },
    addItem: (it) => { it.mesh.position.set(it.x, 0, it.z); scene.add(it.mesh); added.push(it.mesh); items[it.id] = it.mesh; return true; },
    removeItem() {}, holding: () => null, hold: () => false,
  };
}
const REC = (step, done = 0, flags = 0, keeps = 0) => ({ step, done, flags, keeps, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] });
function begin(rec, catAt, yaw, pose, collar = null) {
  live?.dispose?.(); for (const o of added) o.removeFromParent(); added = [];
  catFor(collar); cat.position.set(catAt.x, 0, catAt.z); cat.rotation.y = yaw; animateCat(cat, pose, 0.2, 0, true);
  live = start(makeHost(rec));
  return live;
}
const run = (secs, at, speed = 0) => { const host = live; for (let t = 0; t < secs; t += 1 / 30) { host.update(1 / 30, t, cat.position); } };
const draw = (label) => { assignShadowCasters(scene); shadows.update(); renderer.render(scene, camera); hud(label); };

const SHOTS = {
  // BEFORE: the same court and camera as d1b, with no story (the switch off)
  before: () => { live?.dispose?.(); live = null; for (const o of added) o.removeFromParent(); added = []; catFor(null); cat.position.set(1.6, 0, 28.4); cat.rotation.y = FACE(-0.5, -1); animateCat(cat, 'idle', 0.2, 0, true); cam(1.5, 1.9, 29.6, -2.5, 0.3, 23.5); },
  // day 1: Teasel curled up by the court's path, the dry bud beyond; then (d1b) on her way, the bud ahead
  d1: () => { begin(REC(0), { x: 2.6, z: 31.6 }, FACE(0.4, -1), 'idle'); run(0.2); cam(1.2, 1.5, 34.6, 3.2, 0.3, 28.6); },
  d1b: () => { begin(REC(0), { x: 1.2, z: 28.4 }, FACE(-0.5, -1), 'idle'); cat.position.set(1.6, 0, 28.4); live.update(0.1, 0, cat.position); for (let i = 0; i < 90; i++) { live.update(1 / 30, i / 30, { x: live.teasel.x + 1.5, y: 0, z: live.teasel.z + 1.5 }); } cam(1.5, 1.9, 29.6, -2.5, 0.3, 23.5); },
  // day 2: the small can on the path and the bud (a little taller now) with Teasel by it
  d2: () => { begin(REC(1), { x: -0.2, z: 27.4 }, FACE(-0.2, -1), 'idle'); run(0.3); cam(0.9, 1.4, 28.6, -2.4, 0.4, 23.6); },
  // day 3: the fluffs in the lamp baskets, one knocked down and Teasel running to it
  d3: () => { const l = begin(REC(2), { x: -4.2, z: 28.4 }, FACE(-0.5, -1), 'idle'); l.jump(); run(0.5); cam(-2.4, 1.5, 31.6, -5.2, 1.5, 26.4); },
  d3b: () => { const l = begin(REC(2), { x: -4.2, z: 28.4 }, FACE(-0.5, -1), 'idle'); l.jump(); run(2.6); cam(-0.8, 1.9, 29.6, -4.4, 0.3, 24.4); },
  // day 4: sitting still beside Teasel while the flower opens (about three seconds in), then the open flower
  d4: () => { begin(REC(3), { x: -1.6, z: 23.4 }, FACE(-1, -0.3), 'sit'); run(6); cam(-0.2, 1.1, 25.4, -3.6, 0.55, 22.6); },
  ever: () => { begin(REC(4, 1, 7, 1), { x: -1.8, z: 23.4 }, FACE(-1, -0.3), 'sit'); run(0.3); cam(-0.2, 1.1, 25.4, -3.6, 0.55, 22.6); },
  // the keepsake, worn (close on the collar)
  pin: () => { begin(REC(4, 1, 7, 1), { x: 0, z: 30 }, FACE(0, 1), 'sit', 'bloompin'); cam(0.35, 0.62, 31.1, 0, 0.4, 30); },
  // the journal's shelf: the page the game draws for this story, with the game's own style
  shelf: () => {
    const el = document.getElementById('shelf'); el.style.display = 'block';
    el.innerHTML = `<div class="homebase-scroll hb-sheet" data-sheet="journal" style="max-width:640px;margin:0 auto"><h2 style="color:#f2c14e">📖 Journal: bonus stories</h2>
      ${storyPagesBelowHtml({ greenhouse: REC(2) })}<p style="color:#a8c0e0;margin:14px 0 4px">…and when the flower has opened:</p>${storyPagesBelowHtml({ greenhouse: REC(4, 1, 7, 1) })}</div>`;
    hud('shelf');
  },
};
window.__shot = (name) => {
  if (!SHOTS[name]) throw new Error(`no shot ${name}`);
  document.getElementById('shelf').style.display = 'none';
  SHOTS[name]();
  if (name !== 'shelf') draw(name);
  return name;
};
window.__ready = true;
