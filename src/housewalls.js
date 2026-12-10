// Which walls sink between the camera and the cat, and how calmly they ease (Old House, H1/H2).
// Pure and THREE-free: sections come from houseplan.js, the view is plain {x, y, z} points.
import { WALL_T, underCellarLid } from './world/houseplan.js';

export const SINK = Object.freeze({
  downS: 0.2, holdS: 0.5, upS: 0.6, linePad: 0.25, nearCamera: 1.2,
  cutawayDist: 5.75, frontMargin: 0.5, paneHide: 0.5, stubPad: 0.05,
});
export const PAWS_Y = 0.2;

// Does the segment a-b touch the section's box? The box runs along the section's centreline,
// WALL_T / 2 + pad either side (and past each end), from base up to base + height.
export function segmentMeetsSection(/** @type {import('./types/nia15c.js').XYZ} */ a, /** @type {import('./types/nia15c.js').XYZ} */ b, /** @type {import('./types/nia15c.js').WallSection} */ s, pad = 0, height = s.height) {
  if (!(height > 0)) return false;
  const dx = s.x1 - s.x0;
  const dz = s.z1 - s.z0;
  const len = Math.hypot(dx, dz);
  if (len === 0) return false;
  // the whole box lies within half * 1.4143 of the centreline's own box: a segment wholly to one side of that cannot touch it
  const reach = (WALL_T / 2 + pad) * 1.4143 + 1e-9;
  if ((a.x < s.x0 - reach && a.x < s.x1 - reach && b.x < s.x0 - reach && b.x < s.x1 - reach)
    || (a.x > s.x0 + reach && a.x > s.x1 + reach && b.x > s.x0 + reach && b.x > s.x1 + reach)
    || (a.z < s.z0 - reach && a.z < s.z1 - reach && b.z < s.z0 - reach && b.z < s.z1 - reach)
    || (a.z > s.z0 + reach && a.z > s.z1 + reach && b.z > s.z0 + reach && b.z > s.z1 + reach)) return false;
  const ux = dx / len;
  const uz = dz / len;
  const half = WALL_T / 2 + pad;
  // The segment in the section's frame: u along, v across, y up.
  const au = (a.x - s.x0) * ux + (a.z - s.z0) * uz;
  const av = -(a.x - s.x0) * uz + (a.z - s.z0) * ux;
  const bu = (b.x - s.x0) * ux + (b.z - s.z0) * uz;
  const bv = -(b.x - s.x0) * uz + (b.z - s.z0) * ux;
  let t0 = 0;
  let t1 = 1;
  // Clip against each slab (Liang-Barsky).
  for (let k = 0; k < 3; k++) {
    let p0, p1, lo, hi;
    if (k === 0) { p0 = au; p1 = bu; lo = -half; hi = len + half; }
    else if (k === 1) { p0 = av; p1 = bv; lo = -half; hi = half; }
    else { p0 = a.y; p1 = b.y; lo = s.base; hi = s.base + height; }
    const d = p1 - p0;
    if (Math.abs(d) < 1e-12) {
      if (p0 < lo || p0 > hi) return false;
    } else {
      let ta = (lo - p0) / d;
      let tb = (hi - p0) / d;
      if (ta > tb) { const t = ta; ta = tb; tb = t; }
      if (ta > t0) t0 = ta;
      if (tb < t1) t1 = tb;
      if (t0 > t1) return false;
    }
  }
  return true;
}

export function makeView(/** @type {import('./types/nia15c.js').XYZ} */ cat, /** @type {import('./types/nia15c.js').XYZ} */ cam, /** @type {number} */ lookY, out = /** @type {import('./types/nia15c.js').WallView | Record<string, never>} */ ({})) {
  if (!out.cam) { out.cam = { x: 0, y: 0, z: 0 }; out.look = { x: 0, y: 0, z: 0 }; out.paws = { x: 0, y: 0, z: 0 }; out.cat = { x: 0, y: 0, z: 0 }; }
  out.cam.x = cam.x; out.cam.y = cam.y; out.cam.z = cam.z;
  out.cat.x = cat.x; out.cat.y = cat.y; out.cat.z = cat.z;
  out.look.x = cat.x; out.look.y = cat.y + lookY; out.look.z = cat.z;
  out.paws.x = cat.x; out.paws.y = cat.y + PAWS_Y; out.paws.z = cat.z;
  out.cutaway = Math.hypot(cam.x - cat.x, cam.z - cat.z) >= SINK.cutawayDist;
  return /** @type {import('./types/nia15c.js').WallView} */ (out);
}

// Horizontal distance from (px, pz) to the section's centreline segment.
function distToCentreline(/** @type {import('./types/nia15c.js').WallSection} */ s, /** @type {number} */ px, /** @type {number} */ pz) {
  const dx = s.x1 - s.x0;
  const dz = s.z1 - s.z0;
  const l2 = dx * dx + dz * dz;
  let t = l2 > 0 ? ((px - s.x0) * dx + (pz - s.z0) * dz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - (s.x0 + t * dx), pz - (s.z0 + t * dz));
}

// `capped`: the section is under the cellar's lid while the lid is on (createCellarLid). The
// cut-away leaves it standing then, so the lid never floats over sunk walls; the line and
// the camera's nearness still take it down.
export function wantsDown(/** @type {import('./types/nia15c.js').WallSection} */ s, /** @type {import('./types/nia15c.js').WallView | Record<string, never>} */ view, capped = false) {
  const { cam, look, paws, cat } = view;
  if (segmentMeetsSection(cam, look, s, SINK.linePad) || segmentMeetsSection(cam, paws, s, SINK.linePad)) return true;
  const near = distToCentreline(s, cam.x, cam.z);
  if (near < SINK.nearCamera && cam.y < s.base + s.height + 0.5) return true;
  if (view.cutaway && !capped) {
    const catDist = Math.hypot(cam.x - cat.x, cam.z - cat.z);
    if (near < catDist - SINK.frontMargin) return true;
  }
  return false;
}

// Does the section's own stub still stand in the line to her paws or her look point? Only when
// she is below the stub's floor: on a stair just under the upper room's floor, or on the ground
// beside a raised room, with the camera over that floor. On her own floor it never does: her
// colliders keep her 0.43 m from a wall's face, and the lowest camera's line to her paws is
// above a stub's top that far out (stubPad keeps it so).
function stubInLine(/** @type {import('./types/nia15c.js').WallSection} */ s, /** @type {import('./types/nia15c.js').WallView | Record<string, never>} */ view) {
  if (!(s.stub > 0)) return false;
  return segmentMeetsSection(view.cam, view.paws, s, SINK.stubPad, s.stub) || segmentMeetsSection(view.cam, view.look, s, SINK.stubPad, s.stub);
}

// The sink: each section eases between full height (fraction 1) and its stub (stub / height),
// down in downS, up in upS after holdS unwanted. A wall whose own stub stood in the line to her
// (stubInLine) is latched to 0 instead, so its fraction can reach 0, until it rises (Task 6).
// settle(view) is the start of a walk (final fix F1): every wanted wall is at its floor at once
// (its stub, or 0 when that stub is in the line too), every other wall stands, no easing, so the
// first picture is never of a wall. Allocates nothing.
// `covers` (optional): the ids of the sections the cellar's lid caps; while view.lidOn they
// are `capped` for wantsDown.
export function createWallSink(/** @type {readonly import('./types/nia15c.js').WallSection[]} */ sections, { reducedMotion = false, covers = null } = /** @type {any} */ ({})) {
  const n = sections.length;
  const index = new Map();
  const capped = sections.map((/** @type {import('./types/nia15c.js').WallSection} */ s) => !!covers && covers.includes(s.id));
  const wants = (/** @type {number} */ i, /** @type {import('./types/nia15c.js').WallView | Record<string, never>} */ view, /** @type {import('./types/nia15c.js').WallView | Record<string, never> | null=} */ v2) => wantsDown(sections[i], view, view.lidOn === true && capped[i]) || (v2 != null && wantsDown(sections[i], v2, view.lidOn === true && capped[i])); // v2: couch play's second cat, seen from the same camera
  const frac = new Float64Array(n);
  const lo = new Float64Array(n);
  // the floor it is sinking to: its stub, or 0 once that stub itself was in the line (Task 6);
  // kept at 0 until the wall rises again, so a stub never pumps as she walks
  const floor = new Float64Array(n);
  const unwanted = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const s = sections[i];
    index.set(s.id, i);
    lo[i] = s.height > 0 ? Math.min(1, (s.stub || 0) / s.height) : 0;
    floor[i] = lo[i];
    frac[i] = 1;
    unwanted[i] = SINK.holdS; // standing and settled
  }
  return {
    update(/** @type {number} */ dt, /** @type {import('./types/nia15c.js').WallView | Record<string, never>} */ view, /** @type {import('./types/nia15c.js').WallView | Record<string, never> | null=} */ v2) {
      for (let i = 0; i < n; i++) {
        const span = 1 - lo[i];
        if (wants(i, view, v2)) {
          unwanted[i] = 0;
          if (floor[i] > 0 && (stubInLine(sections[i], view) || (v2 != null && stubInLine(sections[i], v2)))) floor[i] = 0;
          // never up while wanted (caught rising from below its stub, it holds there)
          frac[i] = Math.min(frac[i], reducedMotion ? floor[i] : Math.max(floor[i], frac[i] - (span / SINK.downS) * dt));
        } else {
          unwanted[i] += dt;
          if (unwanted[i] >= SINK.holdS - 1e-9 && frac[i] < 1) {
            floor[i] = lo[i];
            frac[i] = reducedMotion ? 1 : Math.min(1, frac[i] + (span / SINK.upS) * dt);
          }
        }
      }
    },
    settle(/** @type {import('./types/nia15c.js').WallView | Record<string, never>} */ view, /** @type {import('./types/nia15c.js').WallView | Record<string, never> | null=} */ v2) {
      for (let i = 0; i < n; i++) {
        if (wants(i, view, v2)) {
          unwanted[i] = 0;
          floor[i] = lo[i] > 0 && (stubInLine(sections[i], view) || (v2 != null && stubInLine(sections[i], v2))) ? 0 : lo[i];
          frac[i] = floor[i];
        } else {
          unwanted[i] = SINK.holdS;
          floor[i] = lo[i];
          frac[i] = 1;
        }
      }
    },
    fraction(/** @type {string} */ id) { const i = index.get(id); return i === undefined ? 1 : frac[i]; },
    isDown(/** @type {string} */ id) { const i = index.get(id); return i !== undefined && frac[i] < 1; },
  };
}

export function blockers(/** @type {readonly import('./types/nia15c.js').WallSection[]} */ sections, /** @type {import('./types/nia15c.js').SinkFractions} */ sink, /** @type {import('./types/nia15c.js').WallView | Record<string, never>} */ view) {
  const out = [];
  for (const s of sections) {
    const h = sink.fraction(s.id) * s.height;
    if (segmentMeetsSection(view.cam, view.look, s, 0, h) || segmentMeetsSection(view.cam, view.paws, s, 0, h)) out.push(s.id);
  }
  return out;
}

// Does the segment a-b touch a lid piece (houseplan.js HOUSE_CELLAR_LID), padded by `pad` all
// round? The piece is a slab: u along its centreline, v across it, and its height over its
// underside (which rises linearly along u); each is a pair of planes (Liang-Barsky).
export function segmentMeetsSlab(/** @type {import('./types/nia15c.js').XYZ} */ a, /** @type {import('./types/nia15c.js').XYZ} */ b, /** @type {import('./types/nia15c.js').LidPiece} */ p, pad = 0) {
  const dx = p.x1 - p.x0;
  const dz = p.z1 - p.z0;
  const len = Math.hypot(dx, dz);
  if (len === 0) return false;
  const ux = dx / len;
  const uz = dz / len;
  const k = (p.y1 - p.y0) / len;
  const au = (a.x - p.x0) * ux + (a.z - p.z0) * uz;
  const av = -(a.x - p.x0) * uz + (a.z - p.z0) * ux;
  const bu = (b.x - p.x0) * ux + (b.z - p.z0) * uz;
  const bv = -(b.x - p.x0) * uz + (b.z - p.z0) * ux;
  let t0 = 0;
  let t1 = 1;
  for (let j = 0; j < 3; j++) {
    let p0, p1, lo, hi;
    if (j === 0) { p0 = au; p1 = bu; lo = -pad; hi = len + pad; }
    else if (j === 1) { p0 = av; p1 = bv; lo = -p.half - pad; hi = p.half + pad; }
    else { p0 = a.y - p.y0 - k * au; p1 = b.y - p.y0 - k * bu; lo = -pad; hi = p.thick + pad; }
    const d = p1 - p0;
    if (Math.abs(d) < 1e-12) {
      if (p0 < lo || p0 > hi) return false;
    } else {
      let ta = (lo - p0) / d;
      let tb = (hi - p0) / d;
      if (ta > tb) { const t = ta; ta = tb; tb = t; }
      if (ta > t0) t0 = ta;
      if (tb < t1) t1 = tb;
      if (t0 > t1) return false;
    }
  }
  return true;
}

// Does the line from the camera to her look point or her paws meet the lid (padded)?
export function lidInLine(/** @type {import('./types/nia15c.js').Lid} */ lid, /** @type {import('./types/nia15c.js').WallView | Record<string, never>} */ view, pad = 0) {
  const pieces = lid.pieces;
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    if (segmentMeetsSlab(view.cam, view.look, p, pad) || segmentMeetsSlab(view.cam, view.paws, p, pad)) return true;
  }
  return false;
}

// The cellar's lid (owner's fix B). It is wanted out of the way while she is in the cellar or
// on its stair (houseplan.js underCellarLid), or while the line to her meets it (linePad, as a
// wall's). Wanted, it hides at once, so it is never between the camera and her. It comes back
// only after holdS unwanted, and only once every wall it caps stands at full height, so it never
// floats over a sunk wall; while any of them is down it stays hidden. Each frame: look(view)
// before the sink (it marks view.lidOn, so the cut-away leaves the capped walls standing while
// the lid is on), then update(dt, sink) after it. settle(sink) is a walk's start. Allocates
// nothing per frame.
export function createCellarLid(/** @type {import('./types/nia15c.js').Lid} */ lid, /** @type {readonly import('./types/nia15c.js').WallSection[]} */ sections) {
  const covers = sections.filter((/** @type {import('./types/nia15c.js').WallSection} */ s) => s.owner === lid.owner).map((/** @type {import('./types/nia15c.js').WallSection} */ s) => s.id);
  let wanted = false;
  let unwanted = /** @type {number} */ (SINK.holdS);
  let shown = true;
  const standing = (/** @type {import('./types/nia15c.js').SinkFractions} */ sink) => {
    for (let i = 0; i < covers.length; i++) if (sink.fraction(covers[i]) < 1) return false;
    return true;
  };
  return {
    covers,
    look(/** @type {import('./types/nia15c.js').WallView | Record<string, never>} */ view, /** @type {import('./types/nia15c.js').WallView | Record<string, never> | null=} */ v2) {
      wanted = underCellarLid(view.cat.x, view.cat.z) || lidInLine(lid, view, SINK.linePad) || (v2 != null && (underCellarLid(v2.cat.x, v2.cat.z) || lidInLine(lid, v2, SINK.linePad)));
      view.lidOn = !wanted;
      return wanted;
    },
    update(/** @type {number} */ dt, /** @type {import('./types/nia15c.js').SinkFractions} */ sink) {
      unwanted = wanted ? 0 : unwanted + dt;
      shown = !wanted && unwanted >= SINK.holdS - 1e-9 && standing(sink);
    },
    settle(/** @type {import('./types/nia15c.js').SinkFractions} */ sink) {
      unwanted = wanted ? 0 : SINK.holdS;
      shown = !wanted && standing(sink);
    },
    get wanted() { return wanted; },
    get shown() { return shown; },
  };
}
