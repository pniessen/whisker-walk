// What is under a finger: the walk's critters, cats and people as things a tap can pick (src/board/touchplay.js).
// Pure: it reads the session's lists and a camera, draws nothing. A thing is picked when its place on the screen is the
// nearest one within a finger's width of the tap.
import { worldToScreen } from './screenmath.js';

export const PICK_PX = 72; // a tap this close (CSS px) to a thing's place on the glass picks it
const STALKABLE = new Set(['squirrel', 'bird', 'mouse', 'rat', 'rabbit', 'frog']); // what the game stalks (src/critters.js)
const HEIGHT = { critter: 0.25, cat: 0.35, person: 1.0 };

/** How high above its feet a thing's ring sits. @param {'critter' | 'cat' | 'person' | 'ground'} kind */
export const pickHeight = (kind) => (kind === 'ground' ? 0.05 : HEIGHT[kind]);

/**
 * @typedef {{ kind: 'critter' | 'cat' | 'person', ref: unknown, pos: { x: number, y: number, z: number } }} Pickable
 * @param {{ critters?: { list: { type: string, hidden?: boolean, fleeing?: boolean, people?: unknown[] | null, group: { position: { x: number, y: number, z: number } } }[] },
 *   strayCats?: { strays: { group: { position: { x: number, y: number, z: number } } }[] },
 *   clanCats?: { list: { group: { position: { x: number, y: number, z: number } } }[] } }} session
 * @returns {Pickable[]}
 */
export function pickables(session) {
  /** @type {Pickable[]} */
  const out = [];
  for (const c of session?.critters?.list ?? []) {
    if (c.hidden || !c.group) continue;
    if (c.people && c.people.length) out.push({ kind: 'person', ref: c, pos: c.group.position });
    else if (STALKABLE.has(c.type) && !c.fleeing) out.push({ kind: 'critter', ref: c, pos: c.group.position });
  }
  for (const c of session?.strayCats?.strays ?? []) if (c.group) out.push({ kind: 'cat', ref: c, pos: c.group.position });
  for (const c of session?.clanCats?.list ?? []) if (c.group) out.push({ kind: 'cat', ref: c, pos: c.group.position });
  return out;
}

/**
 * The nearest pickable to a tap, within `radius` px on the screen, or null.
 * @param {{ x: number, y: number }} tap  CSS px, the page's frame
 * @param {Pickable[]} things
 * @param {import('three').Camera} camera
 * @param {number} w  @param {number} h
 * @param {number} [radius]
 */
export function pickAt(tap, things, camera, w, h, radius = PICK_PX) {
  let best = /** @type {Pickable | null} */ (null);
  let bestD = radius;
  for (const t of things) {
    const s = worldToScreen({ x: t.pos.x, y: t.pos.y + HEIGHT[t.kind], z: t.pos.z }, camera, w, h);
    if (!s) continue;
    const d = Math.hypot(s.x - tap.x, s.y - tap.y);
    if (d < bestD) { bestD = d; best = t; }
  }
  return best;
}
