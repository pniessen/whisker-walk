// =============================================================================
// THE REEF, THE SEALAB'S AIRLOCK, DRAWN: the way in. A round brass-ringed door built into the station's west wall (the side facing the Sunken Boat), a porthole and a
// hand wheel on it, a short lit porch of boards in front with a lamp post on its corner, and a lamp over the door. All unlit vertex colour (it must read from a
// distance in the water's fog) and in the hatch mesh. The BEACON is a second tiny mesh (one draw): a soft halo round the lamp and a few bubbles rising from the porch;
// the life (reeflablive.js) lights it until she has been through the door once, moving the bubbles' vertices with L.airBubbleAt. reeflabparts.js hands in its small
// drawing kit (tone, bx, cy), so this file imports no three; it imports only the lab's own plan.
// =============================================================================
import * as L from './reeflabplan.js';

/** @typedef {import('three').BufferGeometry} Geo */
const LOOK = Object.freeze({ brass: 0xc99a3a, dark: 0x1d4a4f, teal: 0x2f6f73, wood: 0x9a7348, woodDark: 0x6e5034, lamp: 0xffe2a8, pane: 0x9fe0ff, metal: 0x9aaeb3, halo: 0xffe9b8, bubble: 0xd8f6ff });
export const BEACON = Object.freeze({ lampY: 2.55, bubbleR: 0.1, haloR: 0.65, opacityLo: 0.2, opacityHi: 0.36, opacityStill: 0.28 });

// The door, the porch and the lamps: [lit geometries]. `reefY` gives the seabed's height under the porch (the deck stands a hand above its highest corner).
export function airlockParts(/** @type {{ THREE: typeof import('three'), tone: (g: Geo, hex: number) => Geo, bx: (...a: number[]) => Geo }} */ kit, /** @type {(x: number, z: number) => number} */ reefY) {
  const { THREE, tone, bx } = kit;
  const a = L.AIRLOCK;
  const p = a.porch;
  const g = /** @type {Geo[]} */ ([]);
  const y0 = a.y + L.LAB_FLOOR_Y; // the door's middle, over the seabed's zero (the building's floor stands LAB_FLOOR_Y up)
  const face = (/** @type {Geo} */ geo, /** @type {number} */ off, /** @type {number} */ dy = 0) => geo.rotateY(-Math.PI / 2).translate(a.x - off, y0 + dy, a.z); // looks -x, `off` metres out of the wall
  // the door: a brass ring, the dark leaf, a porthole in it, a hand wheel with two spokes
  g.push(tone(face(new THREE.TorusGeometry(a.r, 0.1, 3, 16), 0.06), LOOK.brass));
  g.push(tone(face(new THREE.CircleGeometry(a.r - 0.04, 16), 0.07), LOOK.dark));
  g.push(tone(face(new THREE.TorusGeometry(0.2, 0.05, 3, 10), 0.1, 0.32), LOOK.metal), tone(face(new THREE.CircleGeometry(0.17, 10), 0.09, 0.32), LOOK.pane));
  g.push(tone(face(new THREE.TorusGeometry(0.22, 0.035, 3, 6), 0.14, -0.2), LOOK.brass));
  for (let k = 0; k < 2; k++) g.push(tone(face(new THREE.BoxGeometry(0.46, 0.03, 0.03).rotateZ((k * Math.PI) / 2), 0.14, -0.2), LOOK.brass));
  // a hood over the door (a brass half-ring on the wall) so it reads as a door from the side
  g.push(tone(new THREE.BoxGeometry(0.3, 0.1, a.r * 2 + 0.5).translate(a.x - 0.15, y0 + a.r + 0.2, a.z), LOOK.teal));
  // the porch: boards on the seabed, a brass edge, two low posts at the far end, and a lamp post on the north corner
  const top = Math.max(reefY(p.minX, p.minZ), reefY(p.minX, p.maxZ), reefY(p.maxX, p.minZ), reefY(p.maxX, p.maxZ)) + 0.12;
  const low = Math.min(reefY(p.minX, p.minZ), reefY(p.minX, p.maxZ)) - 0.4;
  const cx = (p.minX + p.maxX) / 2;
  const cz = (p.minZ + p.maxZ) / 2;
  g.push(bx(p.maxX - p.minX, top - low, p.maxZ - p.minZ, cx, low, cz, LOOK.wood));
  for (let k = 0; k < 3; k++) g.push(bx(0.04, 0.02, p.maxZ - p.minZ - 0.1, p.minX + 0.35 + k * 0.62, top, cz, LOOK.woodDark)); // the gaps between the boards
  g.push(bx(0.1, 0.1, p.maxZ - p.minZ, p.minX + 0.05, top - 0.05, cz, LOOK.brass));
  for (const z of [p.minZ + 0.1, p.maxZ - 0.1]) g.push(bx(0.1, 0.9, 0.1, p.minX + 0.1, top, z, LOOK.brass));
  const lampPost = { x: p.minX + 0.12, z: p.minZ + 0.1 };
  g.push(tone(new THREE.SphereGeometry(0.17, 6, 4).translate(lampPost.x, top + 1.1, lampPost.z), LOOK.lamp));
  g.push(tone(new THREE.SphereGeometry(0.14, 6, 4).translate(a.x - 0.35, y0 + a.r + 0.55, a.z), LOOK.lamp)); // the lamp over the door
  return g;
}

// The beacon's geometry: [the halo round the lamp over the door, then AIR_BUBBLES small bubbles at the foot of the porch], merged by the caller into one mesh. The
// bubbles' own count and size are returned so the live can move their vertices; `top` is where they start.
export function beaconParts(/** @type {{ THREE: typeof import('three'), tone: (g: Geo, hex: number) => Geo }} */ kit, /** @type {(x: number, z: number) => number} */ reefY) {
  const { THREE, tone } = kit;
  const a = L.AIRLOCK;
  const p = a.porch;
  const y0 = a.y + L.LAB_FLOOR_Y;
  const geos = /** @type {Geo[]} */ ([]);
  geos.push(tone(new THREE.SphereGeometry(BEACON.haloR, 6, 4).translate(a.x - 0.35, y0 + a.r + 0.55, a.z), LOOK.halo));
  const base = Math.max(reefY(p.minX, a.z), reefY(p.maxX, a.z)) + 0.5;
  const bubbles = [];
  for (let i = 0; i < L.AIR_BUBBLES; i++) bubbles.push(tone(new THREE.SphereGeometry(BEACON.bubbleR, 4, 2).translate(p.minX + 0.7 + (i % 3) * 0.55, base + (i % 2) * 0.2, a.z + ((i * 7) % 5 - 2) * 0.22), LOOK.bubble));
  const verts = bubbles[0].attributes.position.count;
  geos.push(...bubbles);
  return { geos, bubbles: { start: geos[0].attributes.position.count, verts, count: L.AIR_BUBBLES } };
}
