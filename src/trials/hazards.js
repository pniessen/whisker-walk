// The trial's hazards: the course's hazard list made live. Each has a prop, a rhythm (core.js hazardPhase, a pure function of
// the trial's clock, so a child can learn it) and a hit rule. They exist only while a trial runs: created when the player says
// Yes, disposed with the runner. Nothing here touches a world file. Reduced motion shortens the props' motion (the tell and the
// hit are unchanged), so the warning is never lost.
import { hazardPhase } from './core.js';
import { makeProp } from './props.js';

/** @typedef {import('../types/trials.js').Course} Course */
/** @typedef {import('../types/trials.js').HazardSpec} HazardSpec */
/** @typedef {import('../types/trials.js').TrialVec3} TrialVec3 */

const NEAR_Y = 2.5; // m: a hazard reaches this far above and below its centre

/**
 * @param {Course} course
 * @param {{ scene: import('three').Object3D, reducedMotion?: boolean, traversalOf?: (id: string) => ({ x0: number, z0: number, x1: number, z1: number } | null), onTell?: (spec: HazardSpec) => void }} o
 */
export function createHazards(course, { scene, reducedMotion = false, traversalOf, onTell }) {
  const amp = reducedMotion ? 0.4 : 1;
  const list = course.hazards.map((spec) => {
    const hop = spec.gap && traversalOf ? traversalOf(spec.gap) : null;
    const len = hop ? Math.hypot(hop.x1 - hop.x0, hop.z1 - hop.z0) : 0;
    const along = hop && len > 0 ? { x: (hop.x1 - hop.x0) / len, z: (hop.z1 - hop.z0) / len } : { x: 1, z: 0 };
    const prop = makeProp(spec, { along, amp, seconds: course.seconds });
    scene.add(prop.group);
    return { spec, prop, phase: /** @type {import('../types/trials.js').HazardPhase} */ ('idle') };
  });
  let t = 0;
  /** @param {{ at: { x: number, y: number, z: number }, radius: number }} spec @param {{ x: number, y: number, z: number }} p */
  const near = (spec, p) => Math.hypot(p.x - spec.at.x, p.z - spec.at.z) <= spec.radius && Math.abs(p.y - spec.at.y) <= NEAR_Y;

  return {
    /** @param {number} time the trial's clock, in seconds */
    update(time) {
      t = time;
      for (const h of list) {
        const phase = hazardPhase(h.spec.rhythm, time);
        if (phase === 'tell' && h.phase !== 'tell') onTell?.(h.spec);
        h.phase = phase;
        const { period, tell, active } = h.spec.rhythm;
        const u = ((time + h.spec.rhythm.offset) % period + period) % period;
        const start = period - tell - active + (phase === 'active' ? tell : 0);
        const len = phase === 'active' ? active : tell;
        h.prop.animate(phase, len > 0 ? Math.min(1, Math.max(0, (u - start) / len)) : 0, time);
      }
    },
    /**
     * The id of a hazard that hits the cat now, or null.
     * @param {TrialVec3} cat
     * @param {{ id: string, s: number } | null} hop the hop she is in (its gap id and progress 0..1)
     * @param {string | null} crossing the crossing she is on
     * @param {number} [speed] her speed on it, m/s
     * @returns {string | null}
     */
    hits(cat, hop, crossing, speed = 0) {
      for (const { spec, phase } of list) {
        if (phase !== 'active') continue;
        switch (spec.kind) {
        case 'washing': if (hop && hop.id === spec.gap && hop.s >= 0.2 && hop.s <= 0.8) return spec.id; break;
        case 'sleeper': case 'flock': case 'gulls': case 'sprinkler': case 'butt': if (near(spec, cat)) return spec.id; break;
        case 'wave': if (near(spec, cat) || (hop && hop.id === spec.gap && hop.s >= 0.5)) return spec.id; break;
        case 'wind': if (crossing && crossing === spec.crossing && speed > 0.2) return spec.id; break;
        default: break; // a jogger and a racing squirrel (crosser, racer) only dress the course: the clock alone fails a race
        }
      }
      return null;
    },
    /** The phases now, by id (for tests and the tell). @returns {Record<string, string>} */
    phases() { return Object.fromEntries(list.map((h) => [h.spec.id, h.phase])); },
    get time() { return t; },
    dispose() { for (const h of list) h.prop.dispose(); list.length = 0; },
  };
}
