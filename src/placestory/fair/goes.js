// Watching her goes at the two tricks: a pounce at the Fair's bell pad, and getting off a horse of the merry-go-round.
// Scored by the walked cat's own stars: Speed shortens the run-up needed, Agility widens the star's window.
import * as L from './layout.js';
import { HELP_AFTER, runNeeded, middleRadius, dingRibbons, hopWindows, hopRibbons, hopOffBy } from './rules.js';
import { effectStars } from '../../catstats/effects.js';
import { walkedId, statParts } from '../../catstats/held.js';
import { starsOf } from '../../catstats/stats.js';

const NEAR_GO = 3.5; // a pounce that comes down this near the pad's middle was a go at it

/**
 * @param {import('./types.js').Ctx} c
 * @param {{ ding(n: number): void, hop(n: number): void }} on  told the ribbons of each go
 */
export function createGoes(c, on) {
  const { host, session, fair } = c;
  let go = /** @type {{ run: number, nearest: number } | null} */ (null);
  let pounced = false, lastHorse = /** @type {number | null} */ (null);

  // (per cat: the walked one's own stars, read as they are now)
  const speedStars = () => effectStars(host.progression.state, walkedId(host.progression.state), session.cat.userData.breed).speed;
  const agilityStars = () => {
    const p = statParts(host.progression.state, walkedId(host.progression.state), 'agility');
    return p ? starsOf(p.start, p.grow ?? 0) : 2;
  };
  const helped = () => c.saved().best[2] >= HELP_AFTER;
  const need = () => runNeeded(speedStars());

  function dingGo(/** @type {{ run: number, nearest: number }} */ g, /** @type {number} */ landed) {
    on.ding(dingRibbons({ nearest: g.nearest, landed, run: g.run }, { need: need(), middle: middleRadius(helped()) }));
  }

  return {
    /** Metres of run-up the second ribbon asks of her now. */
    need,
    /** Three shows lost: the middle of the pad and the star's window are bigger, for her only. */
    helped,
    /** What she was in the middle of counts for nothing. */
    forget() { go = null; },
    update() {
      const pouncing = (session.pounceTime ?? 0) > 0 && !session.perched;
      if (pouncing && !pounced) go = { run: fair.games.bell.primed, nearest: Infinity };
      pounced = pouncing;
      if (go) {
        const d = Math.hypot(session.cat.position.x - L.PAD.x, session.cat.position.z - L.PAD.z);
        go.nearest = Math.min(go.nearest, d);
        if (!pouncing) {
          const g = go;
          go = null;
          if (d < NEAR_GO) dingGo(g, d);
        }
      }
      // off a horse: where the horse was when she left it
      const seat = fair.riding;
      if (seat?.seatKind === 'horse') lastHorse = Math.atan2(seat.z, seat.x);
      else {
        if (lastHorse !== null && !seat) on.hop(hopRibbons(hopOffBy(lastHorse, L.HOP_ANGLE), hopWindows(agilityStars(), helped())));
        lastHorse = null;
      }
    },
  };
}
