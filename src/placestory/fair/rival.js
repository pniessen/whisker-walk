// Marmalade, the ginger rival, as he moves: a list of things to do, one after another (walk somewhere, leap, ride a
// horse), and how he rests when there is nothing. The cat's own animator poses him (follow, stalk, pounce, land, perch, nap,
// and its stretch for a bow). He never slides: while he walks the gait is given the speed he is really going.
import { animateCat } from '../../cat/animator.js';

/** @typedef {{ x: number, z: number }} Spot */
/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {{ run(dt: number, cat: At): boolean }} Step  true once it is done */
/** @typedef {typeof import('./ways.js').createWays} CreateWays */

const TURN = 9;          // rad/s
const WAIT_FOR_HER = 2.5; // s he stands for a cat right in his way before he goes by

const facing = (/** @type {number} */ dx, /** @type {number} */ dz) => Math.atan2(dx, dz) + Math.PI; // (the cat's model faces -z)
const turnTo = (/** @type {number} */ yaw, /** @type {number} */ want, /** @type {number} */ most) => {
  const d = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
  return yaw + Math.max(-most, Math.min(most, d));
};

/** @param {import('three').Object3D} mesh @param {ReturnType<CreateWays>} ways @param {{ y(x: number, z: number): number }} ground */
export function createRival(mesh, ways, ground) {
  /** @type {Step[]} */
  let todo = [];
  let rest = { pose: 'perch', face: /** @type {Spot | null} */ (null) };
  let pose = 'perch', speed = 0, clock = 0;
  const show = (/** @type {string} */ p, v = 0) => { pose = p; speed = v; };
  const lookAt = (/** @type {Spot} */ at, /** @type {number} */ dt) => {
    const dx = at.x - mesh.position.x, dz = at.z - mesh.position.z;
    if (Math.hypot(dx, dz) > 0.05) mesh.rotation.y = turnTo(mesh.rotation.y, facing(dx, dz), TURN * dt);
  };

  // ---- what he can be asked to do ----
  /** Walks to `to` by a clear way, at `pace` m/s. @param {Spot} to @param {number} pace @returns {Step} */
  function walk(to, pace) {
    /** @type {Spot[] | null} */
    let path = null;
    let held = 0;
    return {
      run(dt, cat) {
        const way = (path ??= ways.find(mesh.position, to) ?? [to]);
        let left = pace * dt;
        const next = way[0];
        const ahead = Math.hypot(next.x - mesh.position.x, next.z - mesh.position.z) || 1;
        // she is right in front of his nose: he stands a moment rather than walk into her
        const nx = mesh.position.x + ((next.x - mesh.position.x) / ahead) * 0.55;
        const nz = mesh.position.z + ((next.z - mesh.position.z) / ahead) * 0.55;
        if (cat.y < 0.6 && held < WAIT_FOR_HER && Math.hypot(cat.x - nx, cat.z - nz) < 0.45) {
          held += dt;
          show('follow', 0);
          return false;
        }
        let moved = 0;
        while (way.length && left > 1e-9) {
          const p = way[0];
          const dx = p.x - mesh.position.x, dz = p.z - mesh.position.z;
          const d = Math.hypot(dx, dz);
          const step = Math.min(d, left);
          if (d > 1e-6) {
            mesh.position.x += (dx / d) * step;
            mesh.position.z += (dz / d) * step;
            mesh.rotation.y = turnTo(mesh.rotation.y, facing(dx, dz), TURN * dt);
          }
          left -= step;
          moved += step;
          if (d <= step + 1e-9) way.shift();
          else break;
        }
        mesh.position.y = Math.max(ground.y(mesh.position.x, mesh.position.z), mesh.position.y - 3 * dt);
        show('follow', dt > 0 ? moved / dt : 0);
        return way.length === 0;
      },
    };
  }
  /** A pose held for `seconds`, turning to `face`. @param {string} p @param {number} seconds @param {Spot | null} [face] @returns {Step} */
  function hold(p, seconds, face = null) {
    let t = 0;
    return { run(dt) { t += dt; show(p); if (face) lookAt(face, dt); return t >= seconds; } };
  }
  /** Stays put until `ready()`. @param {() => boolean} ready @param {string} p @param {Spot | null} [face] @returns {Step} */
  const waitFor = (ready, p, face = null) => ({ run(dt) { show(p); if (face) lookAt(face, dt); return ready(); } });
  /** A leap to `to()` (which may be moving), `height` above the straight line. @param {() => At} to @param {number} dur @param {number} height @returns {Step} */
  function leap(to, dur, height) {
    /** @type {At | null} */
    let from = null;
    let t = 0;
    return {
      run(dt) {
        from ??= { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z };
        t += dt;
        const u = Math.min(1, t / dur);
        const at = to();
        if (Math.hypot(at.x - from.x, at.z - from.z) > 0.05) mesh.rotation.y = facing(at.x - from.x, at.z - from.z);
        mesh.position.set(from.x + (at.x - from.x) * u, from.y + (at.y - from.y) * u + height * 4 * u * (1 - u), from.z + (at.z - from.z) * u);
        show('pounce');
        return u >= 1;
      },
    };
  }
  /** Rides `seatNow()` until `over(seat)`. @param {() => At & { yaw: number }} seatNow @param {(s: At) => boolean} over @returns {Step} */
  const ride = (seatNow, over) => ({
    run() {
      const seat = seatNow();
      mesh.position.set(seat.x, seat.y, seat.z);
      mesh.rotation.y = seat.yaw;
      show('perch');
      return over(seat);
    },
  });
  /** @param {() => void} fn @returns {Step} */
  const then = (fn) => ({ run() { fn(); return true; } });

  return {
    walk, hold, waitFor, leap, ride, then,
    get busy() { return todo.length > 0; },
    get pose() { return pose; },
    position: mesh.position,
    /** Drops what he was doing and does these. @param {...Step} steps */
    do(...steps) { todo = steps; },
    /** Adds to what he is doing. @param {...Step} steps */
    also(...steps) { todo.push(...steps); },
    /** How he is when there is nothing to do. @param {string} p @param {Spot | null} [face] */
    rest(p, face = null) { rest = { pose: p, face }; },
    /** Put down somewhere at once (a walk's start). @param {Spot} p @param {Spot} face */
    place(p, face) {
      todo = [];
      mesh.position.set(p.x, ground.y(p.x, p.z), p.z);
      mesh.rotation.y = facing(face.x - p.x, face.z - p.z);
    },
    update(/** @type {number} */ dt, /** @type {At} */ cat) {
      clock += dt;
      // (a done step passes straight on to the next; a few at most in one frame)
      for (let i = 0; todo.length && i < 4; i++) {
        if (!todo[0].run(dt, cat)) break;
        todo.shift();
        if (todo.length) dt = 0;
      }
      if (!todo.length) {
        show(rest.pose);
        if (rest.face && rest.pose !== 'nap') lookAt(rest.face, dt);
      }
      mesh.userData.pose = pose;
      animateCat(/** @type {import('three').Group} */ (mesh), pose, clock, speed);
    },
  };
}
