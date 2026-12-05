// TRIAL ONLY, not for merging (docs/trials/park-run.md). The Meadow Run, as small as it can be felt: five hoops on
// the Park's east lawn, three of them in a tray or out on grass, and a stand-in dog on a fixed path.
// Dev server only: main.js imports this under import.meta.env.DEV with ?parkrun=SDS (S splash, D dry) in the address.
// Step onto the pad to start; keys 2, 3 and 4 move that hoop's flag between races. Nothing is saved.
import * as THREE from 'three';
import { createRace } from '../race.js';
import { FLAT_GROUND } from '../ground.js';
import { litMaterial } from '../render/materials.js';
import * as C from './parkruncourse.js';

/** @typedef {import('../types/session.js').WalkSession} Session */
/** @typedef {ReturnType<typeof import('../player.js').createPlayer>} Player */
/** @typedef {{ session: Session, chase: NonNullable<Session['dog']>['update'] | undefined, things: THREE.Group, dog: THREE.Group, race: ReturnType<typeof createRace>, colliders: Session['areaData']['colliders'], waters: Session['areaData']['waters'], layout: string, pace: number, dogT: number, leg: number, along: number, wait: number, dogDone: number, shown: boolean, onPad: boolean }} Live */

export const DOG = Object.freeze({ pace: 1.25, shake: 0.8 }); // times the cat's walking pace; seconds at each tray

/** @param {THREE.BufferGeometry} geo @param {number} color @param {number} x @param {number} y @param {number} z */
function mesh(geo, color, x, y, z) {
  const m = new THREE.Mesh(geo, litMaterial(color));
  m.position.set(x, y, z);
  return m;
}
/** @param {number} w @param {number} h @param {number} d */
const block = (w, h, d) => new THREE.BoxGeometry(w, h, d);

function standInDog() {
  const g = new THREE.Group();
  g.add(mesh(block(0.45, 0.35, 0.8), 0x9a6a3a, 0, 0.45, 0), mesh(block(0.32, 0.3, 0.34), 0x7a5230, 0, 0.72, 0.5),
    mesh(block(0.08, 0.08, 0.35), 0x7a5230, 0, 0.62, -0.5));
  for (const x of [-0.15, 0.15]) for (const z of [-0.28, 0.28]) g.add(mesh(block(0.1, 0.3, 0.1), 0x7a5230, x, 0.15, z));
  return g;
}

/** The course's things for one layout (not the hoops and pad, which are race.js's). @param {C.Course} course @param {string} layout */
export function buildCourse(course, layout) {
  const g = new THREE.Group();
  for (const t of C.trays(course, layout)) {
    const x = (t.minX + t.maxX) / 2, z = (t.minZ + t.maxZ) / 2, size = C.TRAY_HALF * 2;
    g.add(mesh(block(size, 0.02, size), 0x4aa8d8, x, 0.02, z));
    for (const s of [-1, 1]) {
      g.add(mesh(block(size, 0.08, 0.08), 0xd85a5a, x, 0.04, z + s * C.TRAY_HALF), mesh(block(0.08, 0.08, size), 0xd85a5a, x + s * C.TRAY_HALF, 0.04, z));
    }
  }
  for (const b of C.boxes(course, layout)) g.add(mesh(block(0.55, 0.5, 0.55), 0xc8a678, b.x, 0.25, b.z));
  course.mid.forEach((m, i) => {
    for (const p of [m.s, m.d]) {
      const ring = mesh(new THREE.RingGeometry(0.75, 0.9, 20), 0xf4f1e8, p.x, 0.045, p.z);
      ring.rotation.x = -Math.PI / 2;
      g.add(ring);
    }
    const at = layout[i] === 'S' ? m.s : m.d;
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), 0xf4efe6, at.x - 1, 0.6, at.z), mesh(block(0.4, 0.25, 0.03), 0xff7a3d, at.x - 0.8, 1.07, at.z));
  });
  // the keeper's cart
  g.add(mesh(block(1.2, 0.4, 0.8), 0x4f8a4a, course.pad.x - 3, 0.5, course.pad.z));
  for (const x of [-0.45, 0.45]) {
    for (const z of [-0.45, 0.45]) {
      const wheel = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 10), 0x333333, course.pad.x - 3 + x, 0.2, course.pad.z + z);
      wheel.rotation.x = Math.PI / 2;
      g.add(wheel);
    }
  }
  return g;
}

export const raceSpawn = (/** @type {C.Course} */ course) => ({ x: course.pad.x - 2, z: course.pad.z + 3 }); // race.js puts its pad at spawn + (2, -3)

/** @param {{ get: () => Session | null, player: Player }} game */
export function install({ get, player }) {
  const course = /[?&]course=1\b/.test(location.search) ? C.COURSE_1 : C.COURSE_2;
  const asked = (new URLSearchParams(location.search).get('parkrun') ?? '').toUpperCase();
  let layout = /^[SD]{3}$/.test(asked) ? asked : 'SDS';
  const note = document.createElement('div');
  note.id = 'parkrun-note';
  note.style.cssText = 'position:fixed;top:4px;left:50%;transform:translateX(-50%);z-index:99;background:#000a;color:#fff;padding:4px 10px;font:14px sans-serif;pointer-events:none';
  let live = /** @type {Live | null} */ (null);
  let last = performance.now();
  // the walk's pace, noted as walk.js hands it to the mover (the dog's speed is set from it)
  let pace = 4.2;
  const setAvatar = player.setAvatar;
  player.setAvatar = (...args) => { pace = args[1] ?? pace; setAvatar.apply(player, args); };

  function remove() {
    if (!live) return;
    const { session, things, race, dog, colliders, waters, chase } = live;
    if (session.dog && chase) session.dog.update = chase;
    race.dispose();
    for (const o of [things, dog]) {
      o.removeFromParent();
      o.traverse((m) => { if (m instanceof THREE.Mesh) { m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); } });
    }
    session.areaData.colliders = colliders;
    session.areaData.waters = waters;
    note.remove();
    live = null;
  }
  /** @param {Session} session */
  function add(session) {
    const scene = /** @type {THREE.Scene} */ (session.cat.parent);
    const things = buildCourse(course, layout), dog = standInDog();
    dog.position.set(course.pad.x + 1.5, FLAT_GROUND.y(course.pad.x + 1.5, course.pad.z), course.pad.z);
    scene.add(things, dog);
    const { colliders, waters } = session.areaData;
    // new arrays, never a push: the water code caches by array
    session.areaData.colliders = [...colliders, ...C.boxes(course, layout)];
    session.areaData.waters = [...(waters ?? []), ...C.trays(course, layout)];
    const race = createRace(scene, C.hoops(course, layout), raceSpawn(course));
    // the keeper's dog leaves cats alone while the story runs
    const chase = session.dog?.update;
    if (session.dog) session.dog.update = () => {};
    live = { session, chase, things, dog, race, colliders, waters, layout, dogT: 0, leg: 0, along: 0, wait: 0, dogDone: 0, pace, shown: false, onPad: true };
    document.body.appendChild(note);
    say(`Meadow Run ${layout}: go to the pad at x ${course.pad.x}, z ${course.pad.z}. Keys 2 3 4 move a flag.`);
  }
  const say = (/** @type {string} */ text) => { note.textContent = text; };

  /** @param {number} dt */
  function runDog(dt) {
    if (!live) return;
    const pts = [course.pad, ...C.hoops(course, live.layout)];
    if (live.leg >= pts.length - 1) return;
    live.dogT += dt;
    if (live.wait > 0) {
      live.wait -= dt;
      live.dog.rotation.z = Math.sin(live.dogT * 40) * 0.25; // splash and shake
      return;
    }
    live.dog.rotation.z = 0;
    const a = pts[live.leg], b = pts[live.leg + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    live.along += DOG.pace * live.pace * dt;
    const u = Math.min(1, live.along / len);
    const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u;
    live.dog.position.set(x, FLAT_GROUND.y(x, z), z);
    live.dog.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    if (u < 1) return;
    live.leg += 1;
    live.along = 0;
    if (live.leg >= 2 && live.leg <= 4 && live.layout[live.leg - 2] === 'S') live.wait = DOG.shake;
    if (live.leg === pts.length - 1) live.dogDone = live.dogT;
  }

  function frame() {
    requestAnimationFrame(frame);
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const session = get();
    if (live && session !== live.session) remove();
    if (!live) {
      if (session?.areaId === 'park' && session.cat?.parent) add(session);
      return;
    }
    if (!session) return;
    const { race } = live;
    const at = session.cat.position;
    const onPad = Math.hypot(at.x - race.pad.x, at.z - race.pad.z) < C.HOOP_COUNT_R;
    if (onPad && !live.onPad) {
      if (race.state === 'done') race.reset();
      if (race.state === 'idle') {
        race.begin();
        Object.assign(live, { dogT: 0, leg: 0, along: 0, wait: 0, dogDone: 0, shown: false, pace });
        say(`Go! ${live.layout}`);
      }
    }
    live.onPad = onPad;
    const was = race.state;
    race.update(dt, at, null);
    if (was === 'running' || (race.state === 'done' && !live.dogDone)) runDog(dt);
    if (race.state === 'done' && live.dogDone && !live.shown) {
      live.shown = true;
      const you = race.timeMs / 1000;
      say(`${live.layout} at pace ${live.pace.toFixed(1)}: you ${you.toFixed(1)} s, dog ${live.dogDone.toFixed(1)} s. ${you < live.dogDone ? 'You win!' : 'He wins.'}`);
    }
  }
  document.addEventListener('keydown', (e) => {
    const i = ['Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (i < 0 || !live || live.race.state === 'running') return;
    layout = [...layout].map((c, j) => (j !== i ? c : c === 'S' ? 'D' : 'S')).join('');
    const { session } = live;
    remove();
    add(session);
  });
  requestAnimationFrame(frame);
}
