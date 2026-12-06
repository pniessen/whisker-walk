// The visitors who gather to watch the show: a few of the Fair's own strollers are borrowed (src/fairvisitors.js `led`),
// walked to the show by a clear way, held as the far figure (src/people `holdFar`), and walked back to where they were
// before they go on with their stroll. They stop for her rather than walk into her. A cheer is their own hello wave.

/** @typedef {{ x: number, z: number }} Spot */
/** @typedef {{ x: number, z: number, yaw: number, moving: boolean, walked: number, hello: number, helloKind: string, led?: boolean, pair: boolean, childX: number, childZ: number, childYaw: number }} Visitor */
/** @typedef {{ v: Visitor | null, juggler: boolean, person: { holdFar?: boolean } }} Figure */
/** @typedef {{ visitors: { list: Visitor[] }, people: Figure[] }} Show */
/** @typedef {{ v: Visitor, home: { x: number, z: number, yaw: number, childX: number, childZ: number, childYaw: number, helloKind: string }, path: Spot[], back: Spot[], trail: Spot[], leaving: boolean }} Led */

const PACE = 1.5;     // m/s
const SHY = 1.15;     // never a step nearer her than this (the strollers' own rule)
const BEHIND = 0.7;   // a pair's child, this far behind along the way walked

/** @param {Show} show @param {ReturnType<typeof import('./ways.js').createWays>} ways */
export function createCrowd(show, ways) {
  /** @type {Led[]} */
  let led = [];
  let watching = /** @type {Spot} */ ({ x: 0, z: 0 });
  const peopleOf = (/** @type {Visitor} */ v) => show.people.filter((f) => f.v === v);
  const dist = (/** @type {Spot} */ a, /** @type {Spot} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

  function borrow(/** @type {Visitor} */ v) {
    const home = { x: v.x, z: v.z, yaw: v.yaw, childX: v.childX, childZ: v.childZ, childYaw: v.childYaw, helloKind: v.helloKind };
    v.led = true;
    v.moving = false;
    v.hello = 0;
    for (const f of peopleOf(v)) f.person.holdFar = true;
    return { v, home, path: [], back: [{ x: v.x, z: v.z }], trail: [{ x: v.x, z: v.z }], leaving: false };
  }
  function letGo(/** @type {Led} */ one) {
    const { v, home } = one;
    Object.assign(v, { x: home.x, z: home.z, yaw: home.yaw, moving: false, hello: 0, helloKind: home.helloKind });
    if (v.pair) Object.assign(v, { childX: home.childX, childZ: home.childZ, childYaw: home.childYaw });
    v.led = false;
    for (const f of peopleOf(v)) f.person.holdFar = false;
  }
  // the way from where one is to `to`, remembering it so the same way leads home
  function send(/** @type {Led} */ one, /** @type {Spot} */ to) {
    one.back.length -= one.path.length; // (the points it never reached)
    const from = { x: one.v.x, z: one.v.z };
    one.path = ways.find(from, to) ?? [];
    one.back.push(from, ...one.path.map((p) => ({ x: p.x, z: p.z })));
  }

  return {
    get count() { return led.length; },
    /** The nearest strollers come to `spots` and look at `at`. @param {readonly Spot[]} spots @param {Spot} at */
    gather(spots, at) {
      watching = at;
      const free = [...spots];
      const mine = led.filter((l) => !l.leaving);
      if (!mine.length) {
        const near = show.visitors.list.filter((v) => !v.led).sort((a, b) => dist(a, spots[0]) - dist(b, spots[0])).slice(0, spots.length);
        mine.push(...near.map(borrow));
        led.push(...mine);
      }
      for (const one of mine) {
        if (!free.length) break;
        let best = 0;
        free.forEach((s, i) => { if (dist(one.v, s) < dist(one.v, free[best])) best = i; });
        send(one, free.splice(best, 1)[0]);
      }
    },
    /** Everyone goes back the way they came, and strolls on. */
    release() {
      for (const one of led) {
        if (one.leaving) continue;
        one.leaving = true;
        one.v.hello = 0;
        // back along the way walked, from where it has got to
        const rest = one.path.length;
        one.path = one.back.slice(0, one.back.length - rest).reverse();
      }
    },
    cheer(seconds = 2.4) {
      for (const one of led) {
        if (one.leaving || one.path.length) continue;
        one.v.helloKind = 'wave';
        one.v.hello = seconds;
      }
    },
    update(/** @type {number} */ dt, /** @type {Spot} */ cat) {
      for (const one of led) {
        const v = one.v;
        v.moving = false;
        if (v.hello > 0) v.hello = Math.max(0, v.hello - dt);
        const p = one.path[0];
        if (p) {
          const dx = p.x - v.x, dz = p.z - v.z;
          const d = Math.hypot(dx, dz);
          const step = Math.min(d, PACE * dt);
          const nx = d > 1e-6 ? v.x + (dx / d) * step : p.x;
          const nz = d > 1e-6 ? v.z + (dz / d) * step : p.z;
          // she is there: it waits rather than step nearer
          const now = Math.hypot(v.x - cat.x, v.z - cat.z);
          const then = Math.hypot(nx - cat.x, nz - cat.z);
          if (!(then < SHY && then < now)) {
            v.x = nx;
            v.z = nz;
            v.walked += step;
            v.moving = step > 1e-6;
            if (d > 1e-6) v.yaw = Math.atan2(dx, dz);
            if (d <= step + 1e-9) one.path.shift();
            const last = one.trail[one.trail.length - 1];
            if (Math.hypot(v.x - last.x, v.z - last.z) > 0.1) {
              one.trail.push({ x: v.x, z: v.z });
              if (one.trail.length > 12) one.trail.shift();
            }
          }
        } else {
          v.yaw = Math.atan2(watching.x - v.x, watching.z - v.z);
        }
        if (v.pair) {
          // the child where its grown-up walked a moment ago
          let at = one.trail[0];
          for (let i = one.trail.length - 1; i >= 0; i--) {
            at = one.trail[i];
            if (Math.hypot(v.x - at.x, v.z - at.z) >= BEHIND) break;
          }
          if (one.leaving && !one.path.length) at = { x: one.home.childX, z: one.home.childZ }; // (home: the child back to its own spot first)
          const mx = at.x - v.childX, mz = at.z - v.childZ;
          const m = Math.hypot(mx, mz);
          const k = Math.min(m, 1.8 * dt) / (m || 1);
          v.childX += mx * k;
          v.childZ += mz * k;
          v.childYaw = m > 0.15 ? Math.atan2(mx, mz) : v.yaw;
        }
      }
      // home again: they are the stroll's own once more
      const done = led.filter((l) => l.leaving && !l.path.length && !(l.v.pair && Math.hypot(l.v.childX - l.home.childX, l.v.childZ - l.home.childZ) > 0.2));
      if (!done.length) return;
      done.forEach(letGo);
      led = led.filter((l) => !done.includes(l));
    },
    /** All of them back at once (the story is going). */
    dispose() {
      led.forEach(letGo);
      led = [];
    },
  };
}
