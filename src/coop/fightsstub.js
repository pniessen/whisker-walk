// The clan fight for cat two (fights.js), in a lazy chunk of its own: only a place with a clan fight and a second cat in it fetches it.
import { load } from './lazyload.js';
// Until it came this stands in with a fight that is not showing (the walk's own pad, nothing answered). Same face as createFights().

/** @typedef {ReturnType<typeof import('./fights.js').createFights>} Fights */

const NOT_HERE = Object.freeze({ x: 0, z: 0, yaw: 0 });

/** @param {Parameters<typeof import('./fights.js').createFights>[0]} opts @returns {Fights} */
export function createLazyFights(opts) {
  /** @type {Fights | null} */
  let real = null;
  let want = 0; // bumped by every attach and detach, so a late chunk knows if it is still wanted
  const stub = {
    get state() { return real ? real.state : { fighter: 0, showing: null }; },
    get fighter() { return real ? real.fighter : 0; },
    get stage() { return real ? real.stage : null; },
    get showing() { return real ? real.showing : null; },
    get on() { return real ? real.on : false; },
    get twoFights() { return real ? real.twoFights : false; },
    get spot() { return real ? real.spot : NOT_HERE; },
    attach(/** @type {Parameters<Fights['attach']>[0]} */ s, /** @type {Parameters<Fights['attach']>[1]} */ o) {
      const mine = ++want;
      if (real) return real.attach(s, o);
      const f = s?.clanFight;
      if (!f || Object.isFrozen(f) || typeof f.update !== 'function') return false; // no clan fight here: the chunk stays unfetched
      load('fights', () => import('./fights.js'), (m) => { real = real ?? m.createFights(opts); if (mine === want) real.attach(s, o); });
      return false;
    },
    detach() { want++; real?.detach(); },
    answer(/** @type {string} */ name) { return real ? real.answer(name) : false; },
    padFor(/** @type {Parameters<Fights['padFor']>[0]} */ p0, /** @type {Parameters<Fights['padFor']>[1]} */ p1, /** @type {Parameters<Fights['padFor']>[2]} */ current) { return real ? real.padFor(p0, p1, current) : current; },
  };
  return /** @type {Fights} */ (/** @type {unknown} */ (stub));
}
