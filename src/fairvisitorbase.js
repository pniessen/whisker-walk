// The Fairground visitors' numbers and plain helpers (split out of src/fairvisitors.js, which re-exports them):
// VISITOR and PAIR, the child spots, and the closed line a loop is walked along. No THREE, no DOM.

export const VISITOR = Object.freeze({
  MAX: 8,             // on the high tier (visitorCount below)
  R: 0.32,            // a person's own radius
  KEEP: 1.0,          // never nearer the cat than this, middle to middle
  NEAR: 1.15,         // with the cat this near, it never takes a step towards her
  WALK: 1.05,         // metres a second, a stroll (each has a pace of its own round this)
  GAP: 1.6,           // strollers keep this far apart along the loop
  LOOK_AHEAD: 2.0,    // metres of its own way it watches for the cat
  GIVE_WAY: 1.7,      // it stops for a moving cat this near its way
  ROUND: 1.5,         // how far to one side it will step to walk round her
  SIDE_SPEED: 1.6,    // metres a second: stepping to the side and back
  CAT_HIGH: 1.3,      // a cat this high up (a counter, a horse) is not in anyone's way
  WATCH_MIN: 6, WATCH_MAX: 14,   // seconds at a watch spot
  STROLL_MIN: 35, STROLL_MAX: 110, // metres strolled between two watches
  HELLO_R: 5,         // a meow this near gets a hello
  HELLO_TIME: 2.4,    // seconds it lasts
  HELLO_RISE: 0.8,    // seconds it still holds still after (the kneel's way up)
  MARGIN: 0.12,       // clear of every collider by its radius and this
});

export const PAIR = Object.freeze({
  R: 0.65,            // a pair's own radius, side by side, round its middle
  CHILD_R: 0.18,      // the child's own radius
  BESIDE: 0.65,       // metres to the grown-up's side, middle to middle
  BEHIND: 0.6,        // a step behind, where beside is not clear
  CLEAR: 1.6,         // beside only where the way is this wide: clear this far across the pair's middle
  TRAIL: 2.5,         // never further from its grown-up than this (pinned by a cat, it trails)
  APART: 0.45,        // nor nearer, middle to middle: it goes round its grown-up, never through
  NEAR_CAT: 3,        // a cat this near the grown-up: of two clear sides, the one further from her
  LEAD: 0.6,          // up to this much further than KEEP from a cat on the move, where it means to stand
});

// Whether a look spot holds a child: src/people/look.js spotKind, the same
// hash and the same cut. Here rather than imported, so that the bundler does
// not split the people's look out into a chunk of its own that every place
// pack then fetches (test/fairgames.test.js holds the two equal).
export function isChildSpot(x, z) {
  let h = Math.imul(Math.round(x * 100) | 0, 0x27d4eb2d) ^ Math.imul(Math.round(z * 100) | 0, 0x165667b1) ^ Math.imul(20 + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296 < 0.18;
}

// How many visitors a quality tier has (src/render/quality.js `strays`: 22 on
// HIGH, 14, 8, fewer on the lite rungs): 8, 5, 3, and never fewer than 2.
export function visitorCount(strays) {
  const n = Number.isFinite(strays) ? strays : 22;
  return Math.max(2, Math.min(VISITOR.MAX, Math.round((n * VISITOR.MAX) / 22)));
}

export const TAU = Math.PI * 2;
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const turn = (yaw, want, maxStep) => {
  const d = wrap(want - yaw);
  return Math.abs(d) <= maxStep ? want : yaw + Math.sign(d) * maxStep;
};

// A closed loop of points, by distance along it.
const ROUND_CORNER = 1.0; // metres either side of a corner the rounded way turns over
export function closedLine(points) {
  const n = points.length;
  const cum = [0];
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    cum.push(cum[i] + Math.hypot(b.x - a.x, b.z - a.z));
  }
  const length = cum[n];
  return {
    length,
    cum,
    // at(s, out, round) → out { x, z, hx, hz }: the point s metres along, and
    // the way the line runs there. With `round`, the way turns smoothly
    // through each corner (over ROUND_CORNER either side of it, half each
    // way at the corner itself), so that a point to one side of the line
    // moves on without a jump as s passes the corner.
    at(s, out, round = false) {
      let t = s % length;
      if (t < 0) t += length;
      let i = 0;
      while (i < n - 1 && cum[i + 1] <= t) i++;
      const a = points[i];
      const b = points[(i + 1) % n];
      const seg = cum[i + 1] - cum[i] || 1;
      const k = (t - cum[i]) / seg;
      out.x = a.x + (b.x - a.x) * k;
      out.z = a.z + (b.z - a.z) * k;
      out.hx = (b.x - a.x) / seg;
      out.hz = (b.z - a.z) / seg;
      if (round) {
        const span = Math.min(ROUND_CORNER, seg / 2);
        const from = t - cum[i];
        const to = cum[i + 1] - t;
        const j = from < to ? (i + n - 1) % n : (i + 1) % n; // the segment round the nearer corner
        const w = 0.5 * Math.max(0, 1 - Math.min(from, to) / span);
        if (w > 0) {
          const c = points[j];
          const e = points[(j + 1) % n];
          const sl = Math.hypot(e.x - c.x, e.z - c.z) || 1;
          const hx = out.hx * (1 - w) + ((e.x - c.x) / sl) * w;
          const hz = out.hz * (1 - w) + ((e.z - c.z) / sl) * w;
          const hl = Math.hypot(hx, hz) || 1;
          out.hx = hx / hl;
          out.hz = hz / hl;
        }
      }
      return out;
    },
  };
}
