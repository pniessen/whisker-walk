// THE LOOK UP (cat motion, round 6, motion 2; look only). When the glance (cat/headlife.js) chooses a flying thing
// that is clearly over her head (a bird that has climbed, a butterfly or firefly that has risen), her head tips right
// back to watch it, her ears pitched forward so they stay aimed up, and comes down slowly. Here: its numbers, what
// counts as overhead, and the ears. The head itself is the glance's.

export const LOOKUP = Object.freeze({
  above: 0.25, // m over her head, at the least
  elev: 0.35, // rad of elevation, at the least
  hysteresis: 0.5, // m looser before a look already up lets go
  range: 6, high: 10, // m: reach on the ground, and over her feet
  maxUp: 0.75, // rad of head pitch
  hatUp: 25 * Math.PI / 180, // the most in a hat whose back rim reaches low (a beanie, most caps)
  hatRim: -0.02, // m: "low": the rim's lowest point over the head's origin, tipped right back
  in: 0.22, out: 0.28, // s: the ease's time constants
  hold: 3.5, // s at the most
  cooldown: 20, // s after one before the next
  earShare: 0.4, // of the head's tilt, the ears pitch forward
});
const FLYING = new Set(['bird', 'seagull', 'butterfly', 'firefly']);

/** @param {string | undefined} type */
export const flies = (type) => FLYING.has(type ?? '');

/**
 * Is `o` clearly over her head? `rise`: the point of it she looks at, over its origin. `up`: already looking up at it.
 * @param {import('three').Object3D} cat @param {{ position: { x: number, y: number, z: number } }} o @param {number} rise @param {boolean} up
 */
export function overhead(cat, o, rise, up) {
  const d = Math.hypot(o.position.x - cat.position.x, o.position.z - cat.position.z);
  const above = o.position.y + rise - (cat.position.y + cat.userData.parts.head.position.y * cat.scale.y);
  const slack = up ? LOOKUP.hysteresis : 0;
  return above >= Math.max(LOOKUP.above, d * Math.tan(LOOKUP.elev)) - slack && d <= LOOKUP.range + slack && o.position.y - cat.position.y <= LOOKUP.high + slack;
}

// How far her head may tip: less in a hat whose back would dip into her shoulders. Read off the hat's own shape, once.
/** @param {import('three').Object3D} cat */
export function lookMax(cat) {
  const worn = cat.userData.parts.head.children;
  for (let i = 0; i < worn.length; i++) {
    const hat = /** @type {import('three').Mesh} */ (worn[i]);
    if (hat.userData.hat) return (hat.userData.lookMax ??= rimLow(hat.geometry.attributes.position) ? LOOKUP.hatUp : LOOKUP.maxUp);
  }
  return LOOKUP.maxUp;
}

/** @param {import('three').BufferAttribute | import('three').InterleavedBufferAttribute} p */
function rimLow(p) {
  const c = Math.cos(LOOKUP.maxUp), s = Math.sin(LOOKUP.maxUp);
  for (let i = 0; i < p.count; i++) if (p.getY(i) * c - p.getZ(i) * s < LOOKUP.hatRim) return true; // head frame: +z is behind
  return false;
}

// The ears, through the ears' one writer (idlelife.js, the ear seam: earBase + earShare). @param tilt rad forward
/** @param {import('three').Object3D['userData']} ud @param {number} tilt */
export function lookEars(ud, tilt) {
  const on = tilt > 0;
  if (!on && !ud.lookEared) return;
  (ud.earShare ??= { x: 0, y: 0 }).x = on ? -tilt : 0;
  ud.lookEared = on;
}
