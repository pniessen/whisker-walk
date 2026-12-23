// The rides of the Fairground for cat two (rides.js), in a lazy chunk of their own: only a Fair with a second cat in it fetches them,
import { load } from './lazyload.js';
// and until they came this stands in with a ride that is not there (nothing boarded, no line, no jump taken). Same face as createRides().

/** @typedef {ReturnType<typeof import('./rides.js').createRides>} Rides */

/** @returns {Rides} */
export function createLazyRides() {
  /** @type {Rides | null} */
  let real = null;
  let want = 0; // bumped by every attach and detach, so a late chunk knows if it is still wanted
  const stub = {
    get seat() { return real ? real.seat : null; },
    get busy() { return real ? real.busy : false; },
    get leaping() { return real ? real.leaping : false; },
    attach(/** @type {Parameters<Rides['attach']>[0]} */ s, /** @type {Parameters<Rides['attach']>[1]} */ c = null) {
      const mine = ++want;
      if (real) { real.attach(s, c); return; }
      if (!s.fair) return; // no Fair, no rides: the chunk stays unfetched
      load('rides', () => import('./rides.js'), (m) => { real = real ?? m.createRides(); if (mine === want) real.attach(s, c); });
    },
    detach(/** @type {Parameters<Rides['detach']>[0]} */ s) { want++; real?.detach(s); },
    look(/** @type {number} */ dt, /** @type {number} */ t, /** @type {Parameters<Rides['look']>[2]} */ s, /** @type {Parameters<Rides['look']>[3]} */ g) { real?.look(dt, t, s, g); },
    jump(/** @type {Parameters<Rides['jump']>[0]} */ s, /** @type {Parameters<Rides['jump']>[1]} */ m) { return real ? real.jump(s, m) : false; },
    reach(/** @type {Parameters<Rides['reach']>[0]} */ s, /** @type {Parameters<Rides['reach']>[1]} */ m) { return real ? real.reach(s, m) : null; },
    frame(/** @type {number} */ dt, /** @type {Parameters<Rides['frame']>[1]} */ s, /** @type {Parameters<Rides['frame']>[2]} */ m) { return real ? real.frame(dt, s, m) : false; },
  };
  return /** @type {Rides} */ (/** @type {unknown} */ (stub));
}
