// What is under a finger: the walk's critters, cats and people as things a tap can pick (src/board/touchplay.js).
// Pure: it reads the session's lists and a camera, draws nothing. A thing is picked when its place on the screen is the
// nearest one within a finger's width of the tap.
import { worldToScreen } from './screenmath.js';
import { endsFor } from '../gateways.js';

export const PICK_PX = 72; // a tap this close (CSS px) to a thing's place on the glass picks it
const STALKABLE = new Set(['squirrel', 'bird', 'mouse', 'rat', 'rabbit', 'frog']); // what the game stalks (src/critters.js)
const HEIGHT = { critter: 0.25, cat: 0.35, person: 1.0, thing: 0.4 };
const THINGS_MAX = 120; // a place's perches and points of interest are scanned only up to this many

/** How high above its feet a thing's ring sits. @param {'critter' | 'cat' | 'person' | 'thing' | 'ground'} kind */
export const pickHeight = (kind) => (kind === 'ground' ? 0.05 : HEIGHT[kind]);

/**
 * @typedef {{ kind: 'critter' | 'cat' | 'person' | 'thing', ref: unknown, pos: { x: number, y: number, z: number } }} Pickable
 * @param {{ critters?: { list: { type: string, hidden?: boolean, fleeing?: boolean, people?: unknown[] | null, group: { position: { x: number, y: number, z: number } } }[] },
 *   strayCats?: { strays: { group: { position: { x: number, y: number, z: number } } }[] },
 *   clanCats?: { list: { group: { position: { x: number, y: number, z: number } } }[] },
 *   areaId?: string, areaData?: { perches?: { x: number, z: number, y?: number, requires?: unknown }[], pois?: { x: number, z: number }[] } }} session
 * @param {{ things?: boolean }} [opt]  things: also the place's gates, perches (benches, branches, ledges) and points of interest (a spotter's pick, never a walk's)
 * @returns {Pickable[]}
 */
export function pickables(session, { things = false } = {}) {
  /** @type {Pickable[]} */
  const out = [];
  for (const c of session?.critters?.list ?? []) {
    if (c.hidden || !c.group) continue;
    if (c.people && c.people.length) out.push({ kind: 'person', ref: c, pos: c.group.position });
    else if (STALKABLE.has(c.type) && !c.fleeing) out.push({ kind: 'critter', ref: c, pos: c.group.position });
  }
  for (const c of session?.strayCats?.strays ?? []) if (c.group) out.push({ kind: 'cat', ref: c, pos: c.group.position });
  for (const c of session?.clanCats?.list ?? []) if (c.group) out.push({ kind: 'cat', ref: c, pos: c.group.position });
  if (things) addThings(session, out);
  return out;
}

/** The place's own fixtures a helper can point at: gates, perches, points of interest. Not hiding spots (those are a secret). @param {Parameters<typeof pickables>[0]} session @param {Pickable[]} out */
function addThings(session, out) {
  const ok = (/** @type {{ x: unknown, z: unknown }} */ p) => Number.isFinite(p?.x) && Number.isFinite(p?.z);
  for (const e of endsFor(session?.areaId)) if (ok(e)) out.push({ kind: 'thing', ref: e, pos: { x: e.x, y: 0, z: e.z } });
  for (const p of (session?.areaData?.perches ?? []).slice(0, THINGS_MAX)) if (ok(p) && !p.requires) out.push({ kind: 'thing', ref: p, pos: { x: p.x, y: Number.isFinite(p.y) ? /** @type {number} */ (p.y) : 0, z: p.z } });
  for (const p of (session?.areaData?.pois ?? []).slice(0, THINGS_MAX)) if (ok(p)) out.push({ kind: 'thing', ref: p, pos: { x: p.x, y: 0, z: p.z } });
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
