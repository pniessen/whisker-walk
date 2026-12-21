// =============================================================================
// AURORA ICE BAY: THE COLONY'S PLAN (slice 3). Pure data and pure functions (no THREE, no clock, no Math.random): where the twelve penguins stand, the four who slide in a line, Fizz the chick,
// the seal pup on its floe, the lookout's bench reach, which beat a run on the slide brings, and the words' keys. The story is walk-scoped: the runs she has made THIS walk decide it, in memory
// only; there is no save key. The drawing and the life are auroracolony.js; the ledges are auroraplan.js LEDGES.
// =============================================================================
import * as P from './auroraplan.js';
import { hash01 } from './hashmath.js';

export const BEAT_KEYS = Object.freeze({ watch: 'aurora.colony.watch', lip: 'aurora.colony.lip', tumble: 'aurora.colony.tumble', full: 'aurora.colony.full' });
export const COLONY_KEYS = Object.freeze({ ...BEAT_KEYS, pup: 'aurora.pup.hello', pupHappy: 'aurora.pup.happy', lights: 'aurora.lights.watch', lightsGlow: 'aurora.lights.glow' });

/** The ledge's top (aurorastageb.js draws a ledge this high, plus its 0.14 snow cap). */
export const ledgeTop = (/** @type {{ x: number, z: number }} */ k) => 0.45 + hash01(k.x, k.z, 1) * 0.5 + 0.14;

const END = P.SLIDE[P.SLIDE.length - 1];
/** Eight penguins stand on the ledges, looking at the finish (the line's four are the colony's others, waiting by the slide's start). */
export const LEDGE_SPOTS = Object.freeze(P.LEDGES.flatMap((k, i) => {
  const n = [2, 2, 2, 1, 1][i], top = ledgeTop(k), yaw = Math.atan2(END[0] - k.x, END[1] - k.z);
  return Array.from({ length: n }, (_, j) => {
    const a = (j / n) * Math.PI * 2 + i * 1.3;
    return Object.freeze({ x: k.x + Math.cos(a) * k.r * 0.38, y: top, z: k.z + Math.sin(a) * k.r * 0.38, yaw: yaw + (j - 0.5) * 0.5 });
  });
}));

/** The line's four wait in a row beside the start mark, off the groove, looking at it. */
export const QUEUE = Object.freeze([[24.9, 15.4], [25.4, 14.1], [25.1, 12.8], [24.9, 11.6]].map(([x, z]) => Object.freeze({ x, y: 0.02, z, yaw: -Math.PI / 2 - 0.5 })));
/** Where the line comes to rest after the slide: round the finish, in front of the ledges. */
export const LANDING = Object.freeze([[-15.2, 4.2], [-15.6, 2.6], [-16.6, 5.4], [-17.2, 3.4], [-14.6, 5.6]].map(([x, z]) => Object.freeze({ x, y: 0.02, z, yaw: Math.PI / 2 })));
/** Fizz: at home beside the banner; the lip is the groove's first metre; she tumbles at `tumbleAt` metres. */
export const FIZZ = Object.freeze({ home: Object.freeze({ x: 23.6, y: 0.02, z: 16.6, yaw: -2.2 }), lip: Object.freeze({ x: 22, y: 0.02, z: 14.4, yaw: Math.PI }), scale: 0.62, tumbleAt: 9 });
export const COLONY_COUNT = LEDGE_SPOTS.length + QUEUE.length; // 12 penguins, and Fizz makes 13

/** The seal pup, lying on the near floe at the bay's north edge, and how near she must stand to say hello. */
export const PUP = Object.freeze({ x: 14, y: 0.12, z: -29.4, yaw: 0.4, reach: 2.6 });
/** Where she stands at the lookout's bench to watch (the bench is a collider, so in front of it), how near, and the show's length and fades (s). */
export const LIGHTS = Object.freeze({ x: P.BENCH.x, z: P.BENCH.z + 1.3, reach: 2.8, hold: 90, fadeIn: 3, fadeOut: 5, brighten: 1.2, rose: 0.7 });

export const SLIDE_END = P.slideLength(); // metres: the groove's length, where the line comes to rest
export const SLIDER_SPEED = 6; // m/s down the groove (her own slide is 4 to 9)
export const SLIDER_GAP = 0.9; // s between one penguin and the next at the start
export const BEAT_DELAY = 2.5; // s after her run ends before the colony slides (her own cheer is said first)
export const STAND_FOR = 7; // s the line stands at the landing before it waddles off

/** What a run on the slide brings, by how many runs she has made this walk (1-based). From the fourth run on it is the same: Fizz last, all the way. */
export function beatFor(/** @type {number} */ run) {
  const r = Math.max(1, Math.floor(run));
  const fizz = r === 1 ? 'watch' : r === 2 ? 'lip' : r === 3 ? 'tumble' : 'full';
  return Object.freeze({ run: r, fizz, line: BEAT_KEYS[/** @type {'watch' | 'lip' | 'tumble' | 'full'} */ (fizz)], sliders: QUEUE.length });
}

/** The point at distance s along the groove (clamped to its ends), and the way the groove runs there. */
export function slideAt(/** @type {number} */ s) {
  const pts = P.SLIDE;
  let left = Math.max(0, s);
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (left <= len || i === pts.length - 1) {
      const u = Math.min(1, left / len);
      return { x: pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, z: pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u, yaw: Math.atan2(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) };
    }
    left -= len;
  }
  return { x: pts[0][0], z: pts[0][1], yaw: 0 };
}
