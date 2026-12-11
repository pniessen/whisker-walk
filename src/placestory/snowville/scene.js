// Pocket and the Snow in the world: Pocket the hare, the fox cub that wakes, her paw prints from the burrow to the pond, the drift she hops
// up, the glints. rounds.js and index.js say what happens; nothing here saves. Everything is the walk's story group, so it all goes at walk end.
import * as THREE from 'three';
import { withLocalUuids } from '../../world/localuuids.js';
import { hareShape, foxShape } from './shapes.js';
import { PRINTS, DRIFT } from './spots.js';
import { printsShown, STEP } from './rules.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, y?: number, z: number }} At */
const HARE_SCALE = 2.3; // (the decoration hare is small: a child can see Pocket from across the lane)
const CUB_SCALE = 2.0;
const SINK = Object.freeze({ down: -1.5, ears: -0.62, up: 0 }); // how far Pocket is sunk in the snow, in metres: hidden, ears only, all of her

/** @param {StoryHost} host */
export function createPocketScene(host) {
  /** @template T @param {string} key @param {() => T} fn @returns {T} */
  const local = (key, fn) => /** @type {T} */ (withLocalUuids(`pocket:${key}`, fn));
  const root = local('group', () => host.add(new THREE.Group()));
  root.name = 'pocket';
  const y = (/** @type {At} */ p) => host.ground.y(p.x, p.z);
  const fur = local('fur', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));

  /** an animal: it stands where it is put, hops (a short arc) when told, and may be sunk in the snow */
  const animal = (/** @type {string} */ name, /** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ scale) => {
    const group = local(name, () => new THREE.Group());
    const mesh = local(`${name}:mesh`, () => new THREE.Mesh(geo, fur));
    mesh.userData.noCast = true;
    group.add(mesh);
    group.scale.setScalar(scale);
    group.name = `pocket:${name}`;
    group.visible = false;
    root.add(group);
    let from = { x: 0, y: 0, z: 0 }, to = { x: 0, y: 0, z: 0 }, t = 1, secs = 0.5, lift = 0.25, sink = 0, sinkTo = 0;
    return {
      group,
      get flying() { return t < 1; },
      get at() { return { x: group.position.x, y: group.position.y, z: group.position.z }; },
      show(/** @type {boolean} */ on) { group.visible = on; },
      /** put it down at `p`, sunk by `s` (SINK.down, SINK.ears or SINK.up) */
      place(/** @type {At} */ p, /** @type {number} */ s = SINK.up) { group.position.set(p.x, y(p) + s, p.z); from = { ...group.position }; t = 1; sink = sinkTo = s; this.base = { x: p.x, z: p.z }; },
      base: { x: 0, z: 0 },
      /** rise or sink where she stands, over a second */
      lower(/** @type {number} */ s) { sinkTo = s; },
      face(/** @type {At} */ p) { group.rotation.y = Math.atan2(p.x - group.position.x, p.z - group.position.z); },
      hop(/** @type {At} */ p, s = 0.5, h = 0.25) { from = { ...group.position }; to = { x: p.x, y: y(p), z: p.z }; secs = s; lift = h; t = 0; sink = sinkTo = SINK.up; this.base = { x: p.x, z: p.z }; this.face(p); },
      step(/** @type {number} */ dt, /** @type {boolean} */ reduced) {
        if (t < 1) {
          t = Math.min(1, t + dt / secs);
          group.position.set(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t + (reduced ? 0 : Math.sin(Math.PI * t) * lift), from.z + (to.z - from.z) * t);
          return;
        }
        if (sink !== sinkTo) {
          const d = (reduced ? 99 : 1.6) * dt;
          sink = Math.abs(sinkTo - sink) <= d ? sinkTo : sink + Math.sign(sinkTo - sink) * d;
          group.position.y = y(this.base) + sink;
        }
      },
    };
  };
  const pocket = animal('hare', local('hareGeo', () => hareShape()), HARE_SCALE);
  const cub = animal('cub', local('cubGeo', () => foxShape()), CUB_SCALE);

  // her paw prints, burrow to pond: little pairs of dark dents on the snow
  const prints = PRINTS.map((p, i) => {
    const m = local(`print${i}`, () => {
      const g = new THREE.Group();
      const dent = new THREE.MeshBasicMaterial({ color: 0x6f8bb0, transparent: true, opacity: 0.9 });
      for (const [dx, dz] of [[-0.09, 0], [0.09, 0.05], [-0.07, 0.3], [0.07, 0.34]]) {
        const d = new THREE.Mesh(new THREE.CircleGeometry(0.1, 8).rotateX(-Math.PI / 2).translate(dx, 0.03, dz), dent);
        d.userData.noCast = true;
        g.add(d);
      }
      return g;
    });
    m.position.set(p.x, y(p), p.z);
    m.rotation.y = i * 0.15;
    m.visible = false;
    root.add(m);
    return m;
  });

  // the drift she hops up beside the snowman
  const drift = local('drift', () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(DRIFT.r, 12, 8).scale(1, DRIFT.h / DRIFT.r, 0.8), new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 1 }));
    m.userData.noCast = true;
    return m;
  });
  drift.position.set(DRIFT.x, y(DRIFT) - 0.1, DRIFT.z);
  drift.visible = false;
  root.add(drift);

  const glints = [0, 1].map((i) => {
    const m = local(`glint${i}`, () => new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xd8f0ff })));
    m.visible = false;
    root.add(m);
    return m;
  });
  /** @type {{ t: number, fn: () => void }[]} */ const later = [];
  let t = 0;

  /** Everything at its home for this step. `open`: a stage is open today (what it shows has changed in view). */
  function sync(/** @type {number} */ step, /** @type {boolean} */ open) {
    prints.forEach((p) => { p.visible = printsShown(step); });
    drift.visible = open && step === STEP.POND; // (the snowman's day: stage 2 is open while the record says two days are done)
    if (open) return; // (the stage puts Pocket and the cub where its day wants them)
    pocket.show(step >= STEP.TOLD);
    cub.show(false);
    if (step >= STEP.TOLD) { pocket.place({ x: -8.4, z: -25.4 }); pocket.face({ x: 0, z: 0 }); }
  }
  function sparkle(/** @type {At} */ p, color = 0xe8f6ff, n = 10) { /** @type {{ fx?: { burst(at: At, color: number, count?: number): void } }} */ (host.session).fx?.burst(p, color, n); }

  return {
    pocket, cub, sync, sparkle, local, y, SINK,
    later(/** @type {number} */ secs, /** @type {() => void} */ fn) { later.push({ t: secs, fn }); },
    /** the glints: what is worth a look now */
    glint(/** @type {{ x: number, z: number, h?: number }[]} */ targets, /** @type {{ x: number, z: number }} */ cat) {
      const nearBy = targets.filter((p) => Math.hypot(p.x - cat.x, p.z - cat.z) < 18);
      glints.forEach((g, i) => {
        const p = nearBy[i];
        g.visible = !!p;
        if (!p) return;
        g.position.set(p.x, y(p) + (p.h ?? 0.5) + (host.reducedMotion ? 0 : Math.sin(t * 3 + i) * 0.05), p.z);
        g.rotation.y = host.reducedMotion ? 0 : t * 2;
      });
    },
    update(/** @type {number} */ dt) {
      t += dt;
      pocket.step(dt, host.reducedMotion);
      cub.step(dt, host.reducedMotion);
      for (let i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) later.splice(i, 1)[0].fn(); }
    },
    dispose() {},
  };
}
