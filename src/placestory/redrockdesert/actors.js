// The First Water's cast: Mosey, Skitter and the wren are the life's (src/world/redrockdesertlife.js: the story only holds them where it wants them, `life.story`); Rusk and the two far bighorn are drawn here
// (the life does not have them yet). A guide walks a route and waits for her, so nobody is ever left behind and nothing is lost by dawdling. Animals only.
import { bighorn } from './props.js';
import { HERD } from './spots.js';
import { routeLength, routePoint, guideStep } from './beats.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ stand(id: string, at: { x: number, z: number, yaw?: number, walking?: boolean, step?: number, head?: number } | null): void, where(id: string): Pt | null }} LifeHook */

/**
 * @param {{ host: import('../../types/placestory.js').StoryHost, life: () => LifeHook | null | undefined, reduced: boolean }} o
 */
export function createCast({ host, life, reduced }) {
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const rusk = bighorn(false);
  rusk.group.visible = false;
  host.add(rusk.group);
  const herd = HERD.map((h) => { const b = bighorn(true); b.group.position.set(h.x, gy(h), h.z); b.group.rotation.y = h.yaw; b.group.visible = false; host.add(b.group); return b; });
  /** @type {Map<string, Pt>} */ const at = new Map();
  let walking = false, t = 0;

  /** Holds an animal where the story puts it (`walking`: its feet go). */
  function stand(/** @type {string} */ id, /** @type {{ x: number, z: number, yaw?: number, walking?: boolean, step?: number }} */ p) {
    at.set(id, { x: p.x, z: p.z });
    if (id === 'rusk') {
      rusk.group.visible = true;
      rusk.group.position.set(p.x, gy(p), p.z);
      rusk.group.rotation.y = p.yaw ?? rusk.group.rotation.y;
      walking = !!p.walking;
    } else life()?.stand(id, p);
  }
  /** Lets an animal go back to its own way (Rusk is simply not drawn). */
  function release(/** @type {string} */ id) {
    at.delete(id);
    if (id === 'rusk') rusk.group.visible = false; else life()?.stand(id, null);
  }
  const where = (/** @type {string} */ id) => at.get(id) ?? (id === 'rusk' ? null : life()?.where(id) ?? null);
  return {
    rusk, herd, stand, release, where,
    /** Rusk's little bounce while she walks, and a nod when she is still. */
    animate(/** @type {number} */ dt) {
      t += dt;
      rusk.body.position.y = reduced ? 0 : walking ? Math.abs(Math.sin(t * 7)) * 0.04 : 0;
      rusk.head.rotation.x = reduced || walking ? 0 : Math.sin(t * 1.4) * 0.08;
    },
    showHerd(/** @type {boolean} */ on) { for (const b of herd) b.group.visible = on; },
  };
}

/**
 * A guide: an animal that walks `route` at `speed` while she is within `near` metres of it, and waits otherwise.
 * `update(dt, cat)` puts it where it is; `done` once it stands at the end.
 * @param {{ cast: ReturnType<typeof createCast>, id: string, route: readonly Pt[], speed: number, near: number, reduced: boolean }} o
 */
export function createGuide({ cast, id, route, speed, near, reduced }) {
  const len = routeLength(route);
  let s = 0, step = 0;
  const here = () => routePoint(route, s);
  cast.stand(id, { ...here(), walking: false, step: 0 });
  return {
    id, len,
    get s() { return s; },
    get done() { return s >= len - 1e-6; },
    get at() { const p = here(); return { x: p.x, z: p.z }; },
    update(/** @type {number} */ dt, /** @type {Pt} */ cat) {
      const p = here(), before = s;
      s = guideStep(s, dt, len, speed, Math.hypot(cat.x - p.x, cat.z - p.z), near, reduced);
      step += (s - before) * 2.2;
      const q = here();
      cast.stand(id, { x: q.x, z: q.z, yaw: q.yaw, walking: s > before && s < len, step });
    },
  };
}
