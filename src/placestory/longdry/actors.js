// The Long Dry's walkers: its cats (built with the walk's cat model, never the clan, patrol or fight systems) and, through the
// same moves, the beavers. A follower walks the
// way she walked (so it never meets anything she could not pass), cutting out any loop she made. Lazy, with the chapters.
import * as THREE from 'three';
import { litMaterial } from '../../render/materials.js';
import { buildCat } from '../../cat/model.js';
import { animateCat } from '../../cat/animator.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Point */

// A gold arrowhead over what she is to go to, seen from a long way off: add it with host.add and place it.
export function pointer(/** @type {string} */ name) {
  const mark = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 4).rotateX(Math.PI), litMaterial(0xffd34d, { emissive: 0x9a6a00 }));
  mark.name = name;
  mark.userData.noCast = true;
  mark.visible = false;
  return mark;
}

// Has she walked past it? True once as she draws well away after coming near (and again only after she has come back), so the
// chapter can say to turn round: the camera never turns by itself, and the pale spots lie behind it then.
export function createPassed({ near = 8, away = 4 } = {}) {
  let closest = Infinity;
  return (/** @type {number} */ far) => {
    closest = Math.min(closest, far);
    if (closest >= near || far < closest + away) return false;
    closest = Infinity;
    return true;
  };
}

const CRUMB = 0.6; // metres between the points of her way
const LOOP = 0.5; // back this near an earlier point: everything after it is a loop

/** @param {StoryHost} host @param {{ name: string, coat: { base: number, belly: number, accent: number }, scale: number, x: number, z: number, yaw?: number, pose?: string }} spec */
export function createActor(host, { name, coat, scale, x, z, yaw = 0, pose = 'perch' }) {
  const group = buildCat('tabby', undefined, { simple: true, style: { ...coat, scale: 1, stripes: true } });
  group.name = name;
  group.scale.multiplyScalar(scale);
  group.traverse((o) => { o.userData.noCast = true; o.castShadow = false; });
  return createWalker(host, group, { x, z, yaw, pose }, (rest, clock, speed) => animateCat(group, speed > 0 ? 'follow' : rest, clock, speed));
}

// Anything that stands, faces her and walks: `draw` poses it each frame (`speed` 0 when it stands still).
/** @param {StoryHost} host @param {import('three').Object3D} group @param {{ x: number, z: number, yaw?: number, pose?: string }} spec @param {(rest: string, clock: number, speed: number) => void} draw */
export function createWalker(host, group, { x, z, yaw = 0, pose = 'perch' }, draw) {
  group.position.set(x, host.ground.y(x, z), z);
  group.rotation.y = yaw;
  host.add(group);
  const p = group.position;
  let trail = /** @type {Point[]} */ ([]);
  let speed = 0, clock = Math.abs(x + z), rest = pose;
  const face = (/** @type {Point} */ to) => { group.rotation.y = Math.atan2(to.x - p.x, to.z - p.z) + Math.PI; }; // (the nose is at -z)
  const stepTo = (/** @type {Point} */ to, /** @type {number} */ pace, /** @type {number} */ dt) => {
    const d = Math.hypot(to.x - p.x, to.z - p.z);
    const s = Math.min(d, pace * dt);
    if (d > 1e-4) {
      face(to);
      p.x += ((to.x - p.x) / d) * s;
      p.z += ((to.z - p.z) / d) * s;
      p.y = host.ground.y(p.x, p.z);
      speed = pace;
    }
    return d - s < 0.05;
  };
  return {
    group,
    face,
    rest(/** @type {string} */ next) { rest = next; },
    // one more point of her way
    crumb(/** @type {Point} */ at) {
      const last = trail[trail.length - 1] ?? p;
      if (Math.hypot(at.x - last.x, at.z - last.z) < CRUMB) return;
      const back = trail.findIndex((q) => Math.hypot(at.x - q.x, at.z - q.z) < LOOP);
      if (back >= 0) trail.length = back;
      trail.push({ x: at.x, z: at.z });
    },
    // along her way, stopping `gap` metres short of her; quicker when left far behind
    follow(/** @type {Point} */ cat, /** @type {number} */ gap, /** @type {number} */ pace, /** @type {number} */ dt) {
      const d = Math.hypot(cat.x - p.x, cat.z - p.z);
      if (d <= gap) return;
      let left = (d > 8 ? pace * 1.4 : pace) * dt;
      const quick = left / dt;
      while (left > 1e-4 && trail.length) {
        const before = { x: p.x, z: p.z };
        const there = stepTo(trail[0], left / dt, dt);
        left -= Math.hypot(p.x - before.x, p.z - before.z);
        speed = quick;
        if (!there) break;
        trail.shift();
      }
    },
    // straight to a spot close by; true once there
    walkTo(/** @type {Point} */ to, /** @type {number} */ pace, /** @type {number} */ dt) { trail = []; return stepTo(to, pace, dt); },
    animate(/** @type {number} */ dt) {
      clock += dt;
      draw(rest, clock, speed);
      speed = 0;
    },
  };
}

// Clan cats of the camp that the story has elsewhere: out of the way (and out of reach) while it does.
/** @param {object} session @param {(cat: { id: string, rank: string }) => boolean} pick */
export function createCampHide(session, pick) {
  const away = /** @type {Map<{ group: import('three').Object3D }, number>} */ (new Map());
  return {
    hide() {
      const clan = /** @type {{ clanCats?: { list?: { id: string, rank: string, group: import('three').Object3D }[] } | null }} */ (session).clanCats?.list ?? [];
      for (const c of clan) {
        if (away.has(c) || !pick(c)) continue;
        away.set(c, c.group.position.x);
        c.group.userData.jobHeld = true; // (the camp leaves it where it is put)
        c.group.position.x += 500;
        c.group.visible = false;
      }
    },
    restore() {
      for (const [c, x] of away) {
        delete c.group.userData.jobHeld;
        c.group.position.x = x;
        c.group.visible = true;
      }
      away.clear();
    },
  };
}
