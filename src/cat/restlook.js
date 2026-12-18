// The rest pose's own look at water and food (look only: the pose is still the
// game's 'sniff', rests.js keeps its timings). Head and neck only: the head
// dips to the water and comes up in a steady lapping beat, in bursts of 5 to 8
// laps with a short lift between; an eater takes small quick dips, head tilted.
// Every figure is an offset from today's sniff head (animator.js), whose height
// is the top of the range and whose ground limit (head centre 0.30 up) is never
// reached. Reduced motion: one slow dip, no laps. Pure; no allocation.
export const REST_LOOK = { lap: 4, cycle: 2.6, ease: 0.15, depth: 0.07, laps: 0.04, reach: 0.08, pitch: 0.15, eat: { rate: 3, depth: 0.04, laps: 0.03, tilt: 0.22 }, slow: 6 };
const R = REST_LOOK;
/** @type {{ dy: number, dz: number, rx: number, rz: number }} */
const out = { dy: 0, dz: 0, rx: 0, rz: 0 };
/** @param {number} x */
const smooth = (x) => { const k = x < 0 ? 0 : x > 1 ? 1 : x; return k * k * (3 - 2 * k); };

/**
 * @param {string} kind 'drink', or any other kind (an eater)
 * @param {number} t seconds into the rest
 * @param {boolean} reduced
 */
export function restHead(kind, t, reduced) {
  const eat = kind !== 'drink';
  let w, lap;
  if (reduced) { w = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / R.slow); lap = 0; } // one slow dip
  else if (eat) { w = 1; lap = 0.5 - 0.5 * Math.cos(2 * Math.PI * R.eat.rate * t); }
  else {
    const k = Math.floor(t / R.cycle), u = t - k * R.cycle, run = (5 + ((k * 3) % 4)) / R.lap; // 5, 8, 7, 6 laps, then the lift between
    w = smooth(u / R.ease) * smooth((run - u) / R.ease);
    lap = u < run ? 0.5 - 0.5 * Math.cos(2 * Math.PI * R.lap * u) : 0;
  }
  const d = eat ? R.eat.depth : R.depth, l = eat ? R.eat.laps : R.laps;
  out.dy = -w * (d + l * lap);
  out.dz = -w * R.reach * (eat ? 0.4 : 1);
  out.rx = w * (R.pitch * (eat ? 0.5 : 1) + 0.06 * lap);
  out.rz = eat && !reduced ? R.eat.tilt : eat ? R.eat.tilt * w : 0;
  return out;
}

/**
 * What the walk says of the rest pose: at water or food (not a nap, not a real sniff) the cat draws the look above.
 * @param {import('three').Object3D} cat
 * @param {{ rest?: { kind: string, t: number } | null, sniffTime?: number }} s
 * @param {string} pose the pose the game chose, before the water's
 */
export function markRest(cat, s, pose) {
  const r = pose === 'sniff' && !((s.sniffTime ?? 0) > 0) && s.rest && s.rest.kind !== 'nap' ? s.rest : null;
  cat.userData.restKind = r ? r.kind : null; cat.userData.restT = r ? r.t : undefined;
}
