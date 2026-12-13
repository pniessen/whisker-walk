// The tier language (docs/superpowers/specs/2026-12-12-quiet-hints-design.md): a shared module that decides which marks show at full strength (tier 1),
// quiet (tier 2 ring or tier 3 pip), or off, so the busy screens (the Market with a Race) have one star and four rings, not five stars.
// A lazy file: only imported by lazy chunks that draw marks (the jobs kit, later the stories). Start-up growth is 0 kB.
export const CLASS = Object.freeze({ story: 0, job: 1, errand: 2, find: 3, ambient: 4 });
export const FULL_MAX = 1, FULL_MAX_REACH = 2.5, PIP_FAR = 15, FULL_NEAR = 6; // metres; tuned by pictures
const HYST_RANGE = 1, HYST_TIME = 0.5; // metres and seconds: a mark keeps its tier unless distance + time both shift

/** @typedef {{ cls?: 0|1|2|3|4, task?: string, next?: boolean, reach?: number }} HintTag */
/** @typedef {{ obj: import('three').Object3D, mats: import('three').Material[], rings: boolean, job: boolean, cat: { x: number, z: number } | null, d: number, tag?: HintTag, tier?: 0|1|2|3 }} Mark */

/** @type {Map<Mark, { tier: 0|1|2|3, movedAt: number, distance: number }>} */
const history = new Map();

/** @param {Mark[]} marks @param {({ x: number; z: number } | null | undefined)} cat @param {import('three').Camera} camera */
export function decide(marks, cat, camera) {
  const now = performance.now() / 1000;
  /** @type {Array<{m: Mark, d: number, cls: number, next: boolean, task: string}>} */
  const candidates = [];
  for (const m of marks) {
    if (!m.tag) { m.tier = 1; continue; }
    const p = m.obj.position;
    const d = cat ? Math.hypot(cat.x - p.x, cat.z - p.z) : camera.position.distanceTo(p);
    if (d > PIP_FAR) { m.tier = 0; continue; }
    candidates.push({ m, d, cls: m.tag.cls ?? 3, next: !!m.tag.next, task: m.tag.task || '' });
  }

  /** @type {Map<string, Array<{m: Mark, d: number, cls: number, next: boolean, task: string}>>} */
  const byTask = new Map();
  for (const c of candidates) {
    if (!byTask.has(c.task)) byTask.set(c.task, []);
    const g = byTask.get(c.task);
    if (g) g.push(c);
  }

  let bestTask = '', bestCls = 999, bestD = Infinity;
  for (const [task, cs] of byTask) {
    const cls = Math.min(...cs.map(c => c.cls));
    const hasNext = cs.some(c => c.next);
    const d = hasNext ? Math.min(...cs.filter(c => c.next).map(c => c.d)) : Math.min(...cs.map(c => c.d));
    if (cls < bestCls || (cls === bestCls && hasNext) || (cls === bestCls && d < bestD)) {
      bestTask = task;
      bestCls = cls;
      bestD = d;
    }
  }

  let fullCount = 0;
  for (const { m: mark, d, task, next } of candidates) {
    const isWinner = task === bestTask;
    const inReach = mark.tag && mark.tag.reach && d <= mark.tag.reach;

    if (isWinner && next && fullCount < FULL_MAX) {
      mark.tier = 1;
      fullCount++;
    } else if (isWinner && next && fullCount === FULL_MAX && inReach && d <= FULL_MAX_REACH) {
      mark.tier = 1;
      fullCount++;
    } else {
      const h = history.get(mark);
      /** @type {0|1|2|3} */ let tier = d < FULL_NEAR ? 2 : 3;
      if (h && now - h.movedAt < HYST_TIME && Math.abs(d - h.distance) < HYST_RANGE) tier = h.tier;
      if (!isWinner && tier > 0) tier = /** @type {0|1|2|3} */ (Math.max(0, tier - 1));
      mark.tier = tier;
    }

    const h = history.get(mark) || { tier: 0, movedAt: now, distance: d };
    if (h.tier !== mark.tier) h.movedAt = now;
    h.tier = mark.tier;
    h.distance = d;
    history.set(mark, h);
  }

  for (const m of history.keys()) if (!candidates.some(c => c.m === m)) history.delete(m);
}

export function tierOf(/** @type {HintTag} */ tag, /** @type {number} */ d) {
  return d > PIP_FAR ? 0 : d < FULL_NEAR ? 2 : 3;
}

/** The scene's quiet layer: set(i, family, at, tier, k) / flush(). Made once per scene, on the first mark that asks. */
export function quietLayer(/** @type {unknown} */ scene, /** @type {unknown} */ options) {
  return { set() {}, flush() {} }; // placeholder; tier 2/3 rendering is Slice 2+
}
