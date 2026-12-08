// =============================================================================
// THE GROUND (Gorge part 1). One pure module: ground.y(x, z), 0 on every map
// that exists today, real only where an area returns `ground: createGround(..)`.
//
// Shapes, not a heightmap (ruling R1): a STRIP is a centreline segment with a
// half-width each side and a height that runs linearly from y0 to y1; a DISC is
// a flat landing. y() is the MAX over every shape that contains the point, else
// `base`, so shapes may overlap with no seam and no authoring order. A CEILING
// is a strip-shaped lid; ceil() is the MIN over the ceilings that contain the
// point, else Infinity.
//
// Edges come from the heights alone (R2): canStep() walks the segment in
// sub-steps and a rim of ~0.3 m or more is a wall in both directions.
//
// y, ceil, canStep, slide, sameLevel and gradient allocate nothing: they run
// per actor per frame.
// =============================================================================

export const STEP_MAX = 0.12; // a legal step may jump this much...
export const MAX_GRADE = 0.5; // ...plus this much per metre walked
export const SUBSTEP = 0.25; // canStep's longest sub-step, so a fast frame can't tunnel
export const MAX_PATH_GRADE = 1 / 3; // no walkable strip is steeper than 1 in 3
export const LEVEL_TOL = 0.5; // "the same level" for proximity checks
export const TILT_MAX = 0.35; // rad, cap on a cat's pitch and roll to a slope
export const TILT_RATE = 10; // 1/s, how fast her cat's and a co-walker's lean eases to the slope
export const STACK_CLIMB = 0.45; // stacked floors (spec.stack): the most a floor may stand above her feet and still be hers

// validateGround: every ceiling must clear the ground under it by this much
// (MIN_CAMERA_Y 0.5 + CAM_CEIL_CLEAR 0.3, ruling R8).
const CEIL_MIN_CLEAR = 0.8;

// A strip-like record with its derived numbers precomputed.
function prep(/** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y0?: number, y1?: number, y?: number, terrain?: boolean }} */ s) {
  const dx = s.x1 - s.x0;
  const dz = s.z1 - s.z0;
  const len2 = dx * dx + dz * dz;
  const y0 = /** @type {number} */ (s.y0 ?? s.y);
  const y1 = s.y1 ?? y0;
  return { x0: s.x0, z0: s.z0, dx, dz, len2, hw2: (s.width / 2) * (s.width / 2), y0, dy: y1 - y0, y: s.y, terr: s.terrain === true };
}

// Projection parameter t of (x, z) on the segment when the point is inside the
// strip (square ends), else -1.
function stripT(/** @type {{ x0: number, z0: number, dx: number, dz: number, len2: number, hw2: number }} */ s, /** @type {number} */ x, /** @type {number} */ z) {
  const px = x - s.x0;
  const pz = z - s.z0;
  let t = s.len2 > 0 ? (px * s.dx + pz * s.dz) / s.len2 : 0;
  if (t < 0 || t > 1) return -1;
  const ex = px - t * s.dx;
  const ez = pz - t * s.dz;
  return ex * ex + ez * ez <= s.hw2 ? t : -1;
}

// stripT with a micrometre of slack at the edges: a stacked ground (scanStack) must not drop through a seam where two floors
// of one level meet (the floor over them would otherwise be the only one found on the exact line).
const SEAM = 1e-6;
function stripTSeam(/** @type {{ x0: number, z0: number, dx: number, dz: number, len2: number, hw2: number }} */ s, /** @type {number} */ x, /** @type {number} */ z) {
  const px = x - s.x0;
  const pz = z - s.z0;
  let t = s.len2 > 0 ? (px * s.dx + pz * s.dz) / s.len2 : 0;
  if (t < 0 || t > 1) {
    if ((t < 0 ? -t : t - 1) * Math.sqrt(s.len2) > SEAM) return -1;
    t = t < 0 ? 0 : 1;
  }
  const ex = px - t * s.dx;
  const ez = pz - t * s.dz;
  return ex * ex + ez * ez <= s.hw2 + 2 * SEAM * Math.sqrt(s.hw2) ? t : -1;
}

// The ground's height under a spot; a stacked ground (createGround's `stack`) also notes it as the floor she stands on.
export function standOn(/** @type {{ y: (x: number, z: number) => number, focus?: (y: number, x: number, z: number) => void }} */ ground, /** @type {{ x: number, z: number }} */ p) {
  const y = ground.y(p.x, p.z);
  ground.focus?.(y, p.x, p.z);
  return y;
}

export const FLAT_GROUND = Object.freeze({
  flat: true,
  y: (/** @type {number} */ x, /** @type {number} */ z) => 0,
  ceil: (/** @type {number} */ x, /** @type {number} */ z) => Infinity,
  canStep: () => true,
  slide: (/** @type {number} */ px, /** @type {number} */ pz, /** @type {import('./types/nia15b').XZ} */ out) => false,
  sameLevel: () => true,
  gradient(/** @type {number} */ x, /** @type {number} */ z, /** @type {import('./types/nia15b').XZ} */ out) {
    out.x = 0;
    out.z = 0;
    return out;
  },
  tilt(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {import('./types/nia15b').Tilt} */ out) {
    out.pitch = 0;
    out.roll = 0;
    return out;
  },
});

// A strip-like record's bounding box, as [minX, maxX, minZ, maxZ].
function stripBox(/** @type {{ x0: number, z0: number, dx: number, dz: number, len2: number, hw2: number }} */ s) {
  const len = Math.sqrt(s.len2);
  const hw = Math.sqrt(s.hw2);
  // the half-width runs along the unit normal (-dz, dx) / len
  const ox = len > 0 ? Math.abs((s.dz / len) * hw) : hw;
  const oz = len > 0 ? Math.abs((s.dx / len) * hw) : hw;
  const xa = s.x0;
  const xb = s.x0 + s.dx;
  const za = s.z0;
  const zb = s.z0 + s.dz;
  return [Math.min(xa, xb) - ox, Math.max(xa, xb) + ox, Math.min(za, zb) - oz, Math.max(za, zb) + oz];
}

// The bucket grid (Gorge ruling G12): with more than INDEX_MIN shapes, every
// shape is listed in each BUCKET-metre cell its bounding box (padded by
// BUCKET_PAD, well past any rounding in stripT) touches, so a lookup scans
// only the cell under the point. Each cell keeps its shapes in their original
// order, so ties fall the same way and every answer is identical to a full
// scan. A point off the grid is in no shape. Flat cells are packed into one
// Int32Array (cell start offsets, then shape indices), so lookups allocate
// nothing.
const INDEX_MIN = 16;
const BUCKET = 4;
const BUCKET_PAD = 1e-6;

function bucketGrid(/** @type {number[][]} */ boxes) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const b of boxes) {
    minX = Math.min(minX, b[0] - BUCKET_PAD);
    maxX = Math.max(maxX, b[1] + BUCKET_PAD);
    minZ = Math.min(minZ, b[2] - BUCKET_PAD);
    maxZ = Math.max(maxZ, b[3] + BUCKET_PAD);
  }
  if (!boxes.length) {
    minX = maxX = minZ = maxZ = 0;
  }
  const nx = Math.max(1, Math.floor((maxX - minX) / BUCKET) + 1);
  const nz = Math.max(1, Math.floor((maxZ - minZ) / BUCKET) + 1);
  const lists = Array.from({ length: nx * nz }, () => /** @type {number[]} */ ([]));
  boxes.forEach((b, k) => {
    const i0 = Math.floor((b[0] - BUCKET_PAD - minX) / BUCKET);
    const i1 = Math.min(nx - 1, Math.floor((b[1] + BUCKET_PAD - minX) / BUCKET));
    const j0 = Math.floor((b[2] - BUCKET_PAD - minZ) / BUCKET);
    const j1 = Math.min(nz - 1, Math.floor((b[3] + BUCKET_PAD - minZ) / BUCKET));
    for (let i = Math.max(0, i0); i <= i1; i++) {
      for (let j = Math.max(0, j0); j <= j1; j++) lists[i * nz + j].push(k);
    }
  });
  const start = new Int32Array(nx * nz + 1);
  for (let c = 0; c < lists.length; c++) start[c + 1] = start[c] + lists[c].length;
  const items = new Int32Array(start[lists.length]);
  for (let c = 0; c < lists.length; c++) items.set(lists[c], start[c]);
  return { minX, minZ, maxX, maxZ, nx, nz, start, items };
}

// The cell of `grid` under (x, z), or -1 off the grid.
function cellOf(/** @type {ReturnType<typeof bucketGrid>} */ grid, /** @type {number} */ x, /** @type {number} */ z) {
  if (!(x >= grid.minX && x <= grid.maxX && z >= grid.minZ && z <= grid.maxZ)) return -1;
  const i = Math.min(grid.nx - 1, Math.floor((x - grid.minX) / BUCKET));
  const j = Math.min(grid.nz - 1, Math.floor((z - grid.minZ) / BUCKET));
  return i * grid.nz + j;
}

// `options.index: false` turns the bucket grid off (for the test that proves
// it changes no answer).
//
// `stack` (opt-in, houseplan.js `plan.stack`): floors may lie over one another in plan. { climb, cell, camera }:
// `cell` {y, x, z} is the cat's floor, written once a frame through focus() (player.js; Infinity until she first
// moves: the plain highest-wins rule). With it, y/gradient/canStep read the highest floor no more than `climb`
// above her feet (the floor under her; floors overhead are not hers), canStep follows the surface it walks, and
// ceil() counts only ceilings above her floor. A strip or disc marked `terrain` (the lawn) is the ground under every
// floor and is never one to stand on beneath a floor: with only terrain under her, a floor over her spot is still the
// ground there (the old rule: a raised room seen from the lawn is a rim, a wall).
// `camera` is the house's camera ground (the floors without ledges): while she is under a floor (focus() noted one
// over her spot) it reads as she does, so the camera may sit under that floor, wherever it swings; otherwise it is
// the plain highest-wins ground, so the camera never dips under any floor, and has no ceilings. `camera` is the house's camera ground: every floor still counts
// (the camera never dips under one) except a shape lying over her own spot above her floor (her ceiling).
export function createGround({ base = 0, strips = /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y0?: number, y1?: number, y?: number, terrain?: boolean }[]} */ ([]), discs = /** @type {{ x: number, z: number, r: number, y: number, terrain?: boolean }[]} */ ([]), ceilings = /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y0?: number, y1?: number, y: number }[]} */ ([]), stack = /** @type {{ climb?: number, cell?: { y: number, x: number, z: number, under: boolean }, camera?: boolean } | null} */ (null) } = {}, /** @type {{ index?: boolean }} */ { index = true } = {}) {
  const STK = stack ? { climb: stack.climb ?? STACK_CLIMB, cell: stack.cell ?? { y: Infinity, x: 0, z: 0, under: false }, camera: !!stack.camera } : null;
  const S = strips.map(prep);
  const D = discs.map((d) => ({ x: d.x, z: d.z, r2: d.r * d.r, y: d.y, terr: d.terrain === true }));
  const C = /** @type {(ReturnType<typeof prep> & { y: number })[]} */ (ceilings.map(prep));

  // Strips and discs share one grid (strip indices first, then discs at
  // S.length + k); ceilings have their own.
  const useIndex = index && S.length + D.length + C.length > INDEX_MIN;
  const G = useIndex
    ? bucketGrid([...S.map(stripBox), ...discs.map((d) => [d.x - d.r, d.x + d.r, d.z - d.r, d.z + d.r])])
    : null;
  const GC = useIndex ? bucketGrid(C.map(stripBox)) : null;

  // The highest shape at (x, z) is left in `top` (a strip, a disc, or null
  // for the base), so gradient shares the one scan with y.
  let top = /** @type {(typeof S)[number] | (typeof D)[number] | null} */ (null);
  function scan(/** @type {number} */ x, /** @type {number} */ z) {
    let best = base;
    top = null;
    let from = 0;
    let to = S.length + D.length;
    if (G) {
      const c = cellOf(G, x, z);
      if (c < 0) return best;
      from = G.start[c];
      to = G.start[c + 1];
    }
    for (let n = from; n < to; n++) {
      const k = G ? G.items[n] : n;
      if (k < S.length) {
        const s = S[k];
        const t = stripT(s, x, z);
        if (t >= 0) {
          const h = s.y0 + t * s.dy;
          if (h > best) {
            best = h;
            top = s;
          }
        }
      } else {
        const d = D[k - S.length];
        const dx = x - d.x;
        const dz = z - d.z;
        if (dx * dx + dz * dz <= d.r2 && d.y > best) {
          best = d.y;
          top = d;
        }
      }
    }
    return best;
  }

  // stacked walk ground: the highest floor no more than `lim` high, over the terrain; with no floor of hers and a
  // floor over the spot, the highest of all (so a raised room from the lawn is a rim)
  function scanStack(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ lim) {
    let tBest = base;
    let tTop = null;
    let fBest = -Infinity;
    let fTop = null;
    let hBest = -Infinity;
    let hTop = null;
    let from = 0;
    let to = S.length + D.length;
    if (G) {
      const c = cellOf(G, x, z);
      if (c < 0) {
        top = null;
        return base;
      }
      from = G.start[c];
      to = G.start[c + 1];
    }
    for (let n = from; n < to; n++) {
      const k = G ? G.items[n] : n;
      let h;
      let shape;
      if (k < S.length) {
        shape = S[k];
        const t = shape.terr ? stripT(shape, x, z) : stripTSeam(shape, x, z); // terrain keeps its exact edges (the plain highest-wins rule); only the floors lying over it get the seam slack
        if (t < 0) continue;
        h = shape.y0 + t * shape.dy;
      } else {
        shape = D[k - S.length];
        const dx = x - shape.x;
        const dz = z - shape.z;
        if (dx * dx + dz * dz > shape.r2) continue;
        h = shape.y;
      }
      if (shape.terr) {
        if (h > tBest) { tBest = h; tTop = shape; }
      } else {
        if (h > hBest) { hBest = h; hTop = shape; }
        if (h <= lim && h > fBest) { fBest = h; fTop = shape; }
      }
    }
    lastHi = hBest;
    if (fBest > tBest) { top = fTop; return fBest; }
    if (fBest === -Infinity && hBest > tBest) { top = hTop; return hBest; }
    top = tTop;
    return tBest;
  }
  let lastHi = -Infinity; // the highest floor at the last scanStack's spot, whatever its height
  const readsLikeHer = () => STK !== null && (!STK.camera || STK.cell.under === true); // walk ground, or camera ground while she is under a floor

  function y(/** @type {number} */ x, /** @type {number} */ z) {
    return STK && readsLikeHer() ? scanStack(x, z, STK.cell.y + STK.climb) : scan(x, z);
  }

  function ceil(/** @type {number} */ x, /** @type {number} */ z) {
    let best = Infinity;
    let from = 0;
    let to = C.length;
    if (GC) {
      const c = cellOf(GC, x, z);
      if (c < 0) return best;
      from = GC.start[c];
      to = GC.start[c + 1];
    }
    for (let n = from; n < to; n++) {
      const c = C[GC ? GC.items[n] : n];
      if (c.y < best && (!STK || (c.y > STK.cell.y && readsLikeHer())) && stripT(c, x, z) >= 0) best = c.y;
    }
    return best;
  }

  function canStep(/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.sqrt(dx * dx + dz * dz);
    if (len === 0) return true;
    const n = Math.max(1, Math.ceil(len / SUBSTEP - 1e-9));
    const seg = len / n;
    const tol = STEP_MAX + MAX_GRADE * seg;
    let prev = y(ax, az);
    for (let i = 1; i <= n; i++) {
      // stacked floors: read the surface this sub-step walks onto, not the floor of her feet at the start
      const cur = STK && readsLikeHer() ? scanStack(ax + (dx * i) / n, az + (dz * i) / n, prev + STK.climb) : y(ax + (dx * i) / n, az + (dz * i) / n);
      if (Math.abs(cur - prev) > tol) return false;
      prev = cur;
    }
    return true;
  }

  // Leaves pos alone and returns false when the step from (px, pz) is legal;
  // otherwise keeps the x half, else the z half, else neither, and returns true.
  function slide(/** @type {number} */ px, /** @type {number} */ pz, /** @type {import('./types/nia15b').XZ} */ pos) {
    if (canStep(px, pz, pos.x, pos.z)) return false;
    if (canStep(px, pz, pos.x, pz)) pos.z = pz;
    else if (canStep(px, pz, px, pos.z)) pos.x = px;
    else {
      pos.x = px;
      pos.z = pz;
    }
    return true;
  }

  function sameLevel(/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) {
    return Math.abs(y(ax, az) - y(bx, bz)) <= LEVEL_TOL;
  }

  // dy/dx, dy/dz of the highest containing strip; a disc or the base is 0.
  function gradient(/** @type {number} */ x, /** @type {number} */ z, /** @type {import('./types/nia15b').XZ} */ out) {
    if (STK && readsLikeHer()) scanStack(x, z, STK.cell.y + STK.climb);
    else scan(x, z);
    const s = /** @type {(typeof S)[number] | null} */ (top);
    if (s && s.len2 !== undefined) {
      out.x = (s.dy * s.dx) / s.len2;
      out.z = (s.dy * s.dz) / s.len2;
    } else {
      out.x = 0;
      out.z = 0;
    }
    return out;
  }

  // groundTilt as a method, for the modules whose imports are pinned (clancats,
  // intruders) and so take the ground as given.
  const self = Object.freeze({
    flat: false, y, ceil, canStep, slide, sameLevel, gradient,
    tilt: (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {import('./types/nia15b').Tilt} */ out) => groundTilt(self, x, z, yaw, out),
    ...(STK ? {
      stacked: true,
      focus(/** @type {number} */ fy, /** @type {number} */ fx, /** @type {number} */ fz) {
        STK.cell.y = fy;
        STK.cell.x = fx;
        STK.cell.z = fz;
        scanStack(fx, fz, fy + STK.climb);
        STK.cell.under = lastHi > fy + STK.climb; // a floor over her spot: her camera may go under it
      },
      focusY: () => STK.cell.y,
    } : null),
  });
  return self;
}

// Two signatures: any area record (or none), and (last, so Parameters<typeof groundOf> reads it) a full one.
/** @overload @param {object | null | undefined} areaData @returns {import('./types/nia15b').Ground} */
/** @overload @param {import('./types/nia15b').AreaRecord} areaData @returns {import('./types/nia15b').Ground} */
export function groundOf(/** @type {{ ground?: import('./types/nia15b').Ground | null } | null | undefined} */ areaData) {
  return areaData?.ground ?? FLAT_GROUND;
}

// Adds the ground under a placed prop's origin to its position.y. With
// children: true each direct child of a group at the origin is seated instead
// (addCamp builds such groups).
export function seatOnGround(/** @type {import('three').Object3D} */ obj, /** @type {Pick<import('./types/nia15b').Ground, 'flat' | 'y'>} */ ground, /** @type {{ children?: boolean }} */ { children = false } = {}) {
  if (ground.flat) return obj;
  if (children) {
    for (let i = 0; i < obj.children.length; i++) {
      const c = obj.children[i];
      c.position.y += ground.y(c.position.x, c.position.z);
    }
  } else {
    obj.position.y += ground.y(obj.position.x, obj.position.z);
  }
  return obj;
}

// Pitch and roll that lay a walking cat's paws on the slope under (x, z).
//
// CONVENTION (checked against three.js, see test/ground.test.js): the cat is a
// THREE.Group with rotation.order 'YXZ', rotation.y = yaw (player.js:
// atan2(vx, vz) + PI), so its nose is at local -z, which points at world
// (-sin yaw, -cos yaw), and local +x points at world (cos yaw, -sin yaw). In
// that order a POSITIVE rotation.x raises the nose (local -z) and a POSITIVE
// rotation.z raises the local +x flank. So write out.pitch to cat.rotation.x
// and out.roll to cat.rotation.z: pitch = atan(slope along the nose), roll =
// atan(slope along local +x), each capped at TILT_MAX.
const gradScratch = { x: 0, z: 0 };
export function groundTilt(/** @type {Pick<import('./types/nia15b').Ground, 'flat' | 'gradient'>} */ ground, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, out = { pitch: 0, roll: 0 }) {
  if (ground.flat) {
    out.pitch = 0;
    out.roll = 0;
    return out;
  }
  const gr = ground.gradient(x, z, gradScratch);
  const s = Math.sin(yaw);
  const c = Math.cos(yaw);
  const along = gr.x * -s + gr.z * -c;
  const across = gr.x * c + gr.z * -s;
  out.pitch = Math.max(-TILT_MAX, Math.min(TILT_MAX, Math.atan(along))) + 0;
  // Exact plane under 'YXZ': local up = (-sin r, cos r cos p, cos r sin p) in
  // the yaw frame must be parallel to (-b, 1, a), so tan p = a and
  // tan r = b cos p = b / sqrt(1 + a^2). Derived, then verified in the tests.
  out.roll = Math.max(-TILT_MAX, Math.min(TILT_MAX, Math.atan(across / Math.sqrt(1 + along * along)))) + 0;
  return out;
}

// Eases `cur` toward `target` ({ pitch, roll }) at TILT_RATE, in place. An
// exponential ease: a frame never moves either angle by more than
// TILT_RATE * dt * |target - cur|, which is under TILT_RATE * dt (each angle
// is capped at TILT_MAX, so |target - cur| <= 2 * TILT_MAX < 1).
export function easeTilt(/** @type {import('./types/nia15b').Tilt} */ cur, /** @type {import('./types/nia15b').Tilt} */ target, /** @type {number} */ dt) {
  const k = 1 - Math.exp(-TILT_RATE * dt);
  cur.pitch += (target.pitch - cur.pitch) * k;
  cur.roll += (target.roll - cur.roll) * k;
  return cur;
}

// An NPC cat leans to the slope under it, set outright (R7): order 'YXZ',
// rotation.x = pitch, rotation.z = roll for its own yaw. Call once its
// position and rotation.y are final for the frame. Flat ground: nothing is
// written, so every shipped map runs today's code.
const leanScratch = { pitch: 0, roll: 0 };
export function leanOnGround(/** @type {import('three').Object3D} */ obj, /** @type {Pick<import('./types/nia15b').Ground, 'flat' | 'gradient'>} */ ground) {
  if (ground.flat) return;
  groundTilt(ground, obj.position.x, obj.position.z, obj.rotation.y, leanScratch);
  obj.rotation.order = 'YXZ';
  obj.rotation.x = leanScratch.pitch;
  obj.rotation.z = leanScratch.roll;
}

// validateGround(spec) -> string[] of problems: non-finite numbers, a strip
// steeper than 1 in 3 (spec.maxGrade: a plan's own cap, the stairs of a house whose real flights are steeper),
// a ceiling under CEIL_MIN_CLEAR above the ground under it.
export function validateGround(/** @type {NonNullable<Parameters<typeof createGround>[0]> & { maxGrade?: number }} */ spec = {}) {
  const problems = [];
  const { base = 0, strips = [], discs = [], ceilings = [] } = spec;
  const maxGrade = spec.maxGrade ?? MAX_PATH_GRADE;
  // every key must be a finite number: a missing field would silently drop the shape
  const finite = (/** @type {Record<string, unknown>} */ o, /** @type {string[]} */ keys) => keys.every((k) => Number.isFinite(o[k]));
  let ok = Number.isFinite(base);
  if (!ok) problems.push('base is not finite');
  strips.forEach((s, i) => {
    if (!finite({ ...s, y0: s.y0 ?? s.y, y1: s.y1 ?? s.y0 ?? s.y }, ['x0', 'z0', 'x1', 'z1', 'width', 'y0', 'y1'])) {
      problems.push(`strip ${i} has a non-finite number`);
      ok = false;
      return;
    }
    const len = Math.hypot(s.x1 - s.x0, s.z1 - s.z0);
    const rise = Math.abs(/** @type {number} */ (s.y1 ?? s.y0) - /** @type {number} */ (s.y0));
    if (len === 0 ? rise > 0 : rise / len > maxGrade + 1e-9) {
      problems.push(`strip ${i} is steeper than ${spec.maxGrade === undefined ? '1 in 3' : `the plan's cap of ${maxGrade}`} (${rise} m over ${len} m)`);
    }
  });
  discs.forEach((d, i) => {
    if (!finite(d, ['x', 'z', 'r', 'y'])) {
      problems.push(`disc ${i} has a non-finite number`);
      ok = false;
    }
  });
  ceilings.forEach((c, i) => {
    if (!finite(c, ['x0', 'z0', 'x1', 'z1', 'width', 'y'])) {
      problems.push(`ceiling ${i} has a non-finite number`);
      ok = false;
    }
  });
  if (!ok) return problems;
  // a stacked ground is read with its own cell, a metre under each ceiling (the floor that ceiling covers)
  const ground = createGround(/** @type {Parameters<typeof createGround>[0]} */ (spec.stack ? { ...spec, stack: { ...spec.stack, cell: { y: Infinity, x: 0, z: 0 } } } : spec));
  ceilings.forEach((c, i) => {
    const len = Math.hypot(c.x1 - c.x0, c.z1 - c.z0);
    const n = Math.max(1, Math.ceil(len / 0.5));
    let worst = -Infinity;
    for (let k = 0; k <= n; k++) {
      const px = c.x0 + ((c.x1 - c.x0) * k) / n;
      const pz = c.z0 + ((c.z1 - c.z0) * k) / n;
      for (const side of [-1, 0, 1]) {
        const ox = len > 0 ? (-(c.z1 - c.z0) / len) * side * (c.width / 2) : side * (c.width / 2);
        const oz = len > 0 ? ((c.x1 - c.x0) / len) * side * (c.width / 2) : 0;
        if (ground.focus) ground.focus(c.y - 1, 0, 0);
        worst = Math.max(worst, ground.y(px + ox, pz + oz));
      }
    }
    if (c.y - worst < CEIL_MIN_CLEAR - 1e-9) {
      problems.push(`ceiling ${i} is only ${(c.y - worst).toFixed(2)} m over the ground (needs ${CEIL_MIN_CLEAR})`);
    }
  });
  return problems;
}
