// How each of the landmarks' moving parts moves (landmarkkit.js k.part; ids are `<place>:<name>`). Every part is either in
// PART_MOTION (by its whole id, else by its name) or on the still list: test/worldwalk.motion.test.js fails on a new part that is
// in neither. A motion sets the mesh's position, turn or size from the time alone (it never touches the geometry, and makes
// nothing new), round the pose the part rests in. `p` is the part's own seeded phase in [0, 1), so no two move in step.

/** @typedef {{ x: number, y: number, z: number }} Spot */
/** @typedef {(m: import('three').Mesh, rest: Spot, t: number, p: number) => void} Motion */

const TAU = Math.PI * 2;
/** How far through a hop that comes every `every` seconds and lasts `lasts` (0..1), else 0. */
const burst = (/** @type {number} */ t, /** @type {number} */ every, /** @type {number} */ lasts, /** @type {number} */ p) => { const at = (t + p * every) % every; return at < lasts ? at / lasts : 0; };
const arc = (/** @type {number} */ u) => 4 * u * (1 - u);

/** @type {Motion} */
const boat = (m, rest, t, p) => {
  m.position.y = rest.y + Math.sin(t * 1.4 + p * TAU) * 0.14;
  m.rotation.x = Math.sin(t * 1.1 + p * TAU) * 0.09; // (its bow points along x: a roll is about x)
  m.rotation.z = Math.sin(t * 0.8 + p * TAU * 2) * 0.03;
};
/** A string of flags swings about its own line, so its ends stay on their posts. */
const sway = (/** @type {number} */ ax, /** @type {number} */ az) => {
  const n = Math.hypot(ax, az), x = ax / n, z = az / n;
  return /** @type {Motion} */ ((m, _rest, t, p) => {
    const half = (Math.sin(t * 1.7 + p * TAU) * 0.24 + Math.sin(t * 0.7) * 0.06) / 2, s = Math.sin(half);
    m.quaternion.set(x * s, 0, z * s, Math.cos(half));
  });
};

/** @type {Record<string, Motion>} */
export const PART_MOTION = {
  wheel: (m, _rest, t, p) => { m.rotation.z = p * TAU + t * 0.28; },
  carousel: (m, _rest, t, p) => { m.rotation.y = p * TAU + t * 0.7; },
  boat,
  boat2: boat,
  flag: (m, _rest, t, p) => { m.rotation.y = Math.sin(t * 3.1 + p * TAU) * 0.3 + Math.sin(t * 5.3) * 0.1; },
  bunting: sway(1, 0),
  'fair:bunting': sway(4, -1.4), // (the Fair's string runs aslant: landmarks.js)
  duck: (m, rest, t, p) => { // round the middle of the pond, bill first
    const a = p * TAU + t * 0.35;
    m.position.x = rest.x - 0.28 + Math.cos(a) * 1.3;
    m.position.z = rest.z - 0.28 + Math.sin(a) * 1.1;
    m.rotation.y = Math.atan2(-Math.cos(a) * 1.1, -Math.sin(a) * 1.3);
  },
  weathervane: (m, _rest, t, p) => { m.rotation.y = Math.sin(t * 0.31 + p * TAU) * 1.2 + Math.sin(t * 0.83) * 0.35; },
  crane: (m, _rest, t, p) => { m.rotation.y = Math.sin(t * 0.22 + p * TAU) * 0.55; },
  lamp: (m, _rest, t, p) => { m.rotation.y = p * TAU + t * 0.9; }, // the lighthouse's beam goes round
  earth: (m, _rest, t, p) => { m.rotation.y = p * TAU + t * 0.4; },
  star: (m, _rest, t, p) => {
    const s = 1 + 0.25 * Math.sin(t * 3.3 + p * TAU) * Math.sin(t * 1.3);
    m.scale.set(s, s, s);
    m.rotation.y = t * 0.8;
  },
  fish: (m, rest, t, p) => { const u = burst(t, 5, 1.1, p); m.position.y = rest.y + arc(u) * 1.8; m.rotation.z = u ? (u - 0.5) * 1.6 : 0; },
  crab: (m, rest, t, p) => { // sideways, with a rest at each end
    const s = Math.max(-1, Math.min(1, Math.sin(t * 0.9 + p * TAU) * 1.7));
    m.position.x = rest.x + s * 0.8;
    m.position.y = rest.y + (Math.abs(s) < 1 ? Math.abs(Math.sin(t * 11)) * 0.08 : 0);
  },
  frog: (m, rest, t, p) => { m.position.y = rest.y + arc(burst(t, 6, 0.6, p)) * 0.8; },
  squirrel: (m, rest, t, p) => { // two quick hops, then a look the other way
    const u = burst(t, 4.5, 0.7, p);
    m.position.y = rest.y + Math.abs(Math.sin(u * TAU)) * 0.45;
    m.rotation.y = (Math.floor((t + p * 4.5) / 4.5) % 2) * 0.8;
  },
};

/** Parts that stay as they are: a parked car, the Gorge's rope bridge and the two umbrellas in the sand. */
export const PART_STILL = Object.freeze(['car', 'bridge', 'umbrella1', 'umbrella2']);

const nameOf = (/** @type {string} */ id) => id.slice(id.indexOf(':') + 1);

/** The motion of the part with this id, or null (it stays still). @param {string} id @returns {Motion | null} */
export function motionFor(id) {
  if (Object.hasOwn(PART_MOTION, id)) return PART_MOTION[id];
  const name = nameOf(id);
  return Object.hasOwn(PART_MOTION, name) ? PART_MOTION[name] : null;
}
/** Is this part known to stay still on purpose? @param {string} id */
export const isStill = (id) => PART_STILL.includes(nameOf(id));

/** A number in [0, 1) from a name: the same every time, different from its neighbours. */
export function phaseOf(/** @type {string} */ id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Back to how it rests. @param {import('three').Mesh} m @param {Spot} rest */
export function putStill(m, rest) {
  m.position.set(rest.x, rest.y, rest.z);
  m.rotation.set(0, 0, 0); // (the quaternion follows)
  m.scale.set(1, 1, 1);
}
