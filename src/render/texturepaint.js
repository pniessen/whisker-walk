// The surface painters, lifted out of textures.js (docs/file-splitting.md).
// Each takes (ctx, S, rand) and only darkens an opaque white ground; the rules
// they live by (STACK_MAX, FLOOR_LUM, the clamp) are in textures.js. This file
// imports nothing from it.

// The darkening ink. A warm near-black rather than pure black, so the shading
// nudges a surface very slightly warm instead of desaturating it toward grey.
// At these alphas the hue shift is barely measurable and entirely intentional
// — it is what stops the grain reading as dirt.
export const INK = [40, 34, 28];
const ink = (/** @type {number} */ a) => `rgba(${INK[0]},${INK[1]},${INK[2]},${a})`;

// ---------------------------------------------------------------------------
// Painters
// ---------------------------------------------------------------------------
// Every painter must satisfy two rules.
//
// SEAMLESS: anything crossing an edge is drawn again shifted by a whole tile,
// and anything with per-unit randomness indexes a precomputed table by unit
// position (never by draw order), so a unit and its wrapped twin get the SAME
// jitter. Getting that second one wrong produces a seam that is invisible in
// a screenshot of the tile and glaring on a wall.
//
// IN BUDGET: the worst-case STACK of overlapping strokes at any one texel
// stays under STACK_MAX. Each painter states its own worst case in a comment
// and those comments are arithmetic, not aspiration — 1 - Π(1 - aᵢ). If you
// add a stroke to a painter, redo that product.

// Per-painter alphas. Deliberately NOT one shared set: the whole lesson of
// the first cut is that "every stroke <= X" says nothing about the result, so
// each painter's numbers are sized against ITS OWN overlap pattern.
const BRICK_FACE = 0.075; // a brick against its mortar
const BRICK_JITTER = 0.04; // +/- per-brick value variation
const BRICK_BED = 0.065; // the horizontal bed joint, drawn in the mortar gap

const SIDING_LAP = 0.1; // the shadow under each lap: the whole read
const SIDING_CURVE = 0.05; // the board's own curve, drawn below the lap band
const SIDING_GRAIN = 0.035; // timber grain, max

const SHINGLE_TAB = 0.035; // a tab against the course line
const SHINGLE_JITTER = 0.02; // +/- per-tab
const SHINGLE_LINE = 0.085; // both the split and the course shadow; they abut

const PLANK_BOARD = 0.04; // board-to-board variation, max
const PLANK_SEAM = 0.1; // the gap between boards
const PLANK_GRAIN = 0.05; // grain streaks, max

const COBBLE_GROUT = 0.12; // the channel between setts
const COBBLE_JITTER = 0.02; // +/- per-stone, on the stones only
const FLAG_JOINT = 0.10; // the mortar joint between slabs
const FLAG_JITTER = 0.05; // per-slab value, on the slab only
const FLAG_SPECKLE = 0.035; // weathering flecks, on the slab only

// Sand is per-texel rather than per-dot; see paintSand for why the scattered
// version it replaced was invisible.
const SAND_GRAIN = 0.09; // the 2px grain octave, max
const SAND_CLUMP = 0.035; // the 8px clumping octave, max
const SAND_SKEW = 2.5; // pow() bias: most texels near clean, a tail of dark grains

// Gravel. Same machinery as sand, tuned the other way on every axis: coarser,
// harder-edged and higher-contrast. See paintGravel.
// Most of the budget goes to the CHIPS, because a bimodal field (stone or
// not-stone) carries far more contrast per unit of darkening than a smooth
// one. The first cut of this painter had it the other way round — fat
// continuous octaves and 90 sparse chips covering 3% of the tile — and
// measured sigma 5.64, BELOW sand's 6.15, which is the opposite of what a
// coarse aggregate should be. Variance, not mean darkening, is what reads.
const GRAVEL_CHIP = 0.095; // one stone, max — the dominant mark
const GRAVEL_CHIPS = 1200; // stones per tile, max-merged (see chipField)
const GRAVEL_GRAIN = 0.035; // the 2px fines octave, max
const GRAVEL_CLUMP = 0.015; // the 8px patchiness octave, max
const GRAVEL_SKEW = 1.4; // flatter than sand's 2.5 — many dark texels, not a thin tail

const GRASS_BLOB = 0.028; // one mottle patch at its centre, max
const GRASS_FLECK = 0.028; // a blade fleck, max

// Deterministic per-unit jitter table. `count` entries drawn once, then
// indexed by a possibly-negative unit index — which is how a unit drawn off
// the left edge gets the same value as its twin drawn off the right.
function jitterTable(/** @type {() => number} */ rand, /** @type {number} */ count, /** @type {number} */ amp) {
  const t = new Array(count);
  for (let i = 0; i < count; i++) t[i] = (rand() - 0.5) * 2 * amp;
  return t;
}
const wrapIndex = (/** @type {number} */ i, /** @type {number} */ n) => ((i % n) + n) % n;

// The opaque white ground. Every painter's first call, without exception —
// see the clamp's step 1 for what happens to a painter that skips it.
function fillWhite(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {number} */ S) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, S, S);
}

// --- brick -----------------------------------------------------------------
// Running bond: 4 courses of 2 stretchers, every other course offset by half
// a brick. White ground = the mortar (mortar is lighter than brick on every
// real wall, which is lucky, because darken-only painting wants the ground to
// be the lightest thing in the tile).
//
// Worst-case stack: the bed joint is drawn INSIDE the mortar gap, in the
// JOINT/2 band the bricks are inset out of, so it never lands on a brick.
// Worst texel is therefore a single dark brick: 0.075 + 0.04 = 0.115.
export function paintBrick(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {number} */ S, /** @type {() => number} */ rand) {
  const COURSES = 4;
  const PER_COURSE = 2;
  const H = S / COURSES;
  const W = S / PER_COURSE;
  // The joint. ~4px at 256 — thin enough to vanish into flat colour by the
  // second mip level, thick enough to survive the first.
  const JOINT = Math.max(2, Math.round(S / 64));
  fillWhite(ctx, S);
  for (let row = 0; row < COURSES; row++) {
    const jitter = jitterTable(rand, PER_COURSE, BRICK_JITTER);
    const y = row * H;
    const offset = row % 2 ? W / 2 : 0;
    // -1 .. PER_COURSE inclusive: the extra units on each side are the
    // wrapped halves, and they read the same jitter slot as their twin.
    for (let i = -1; i <= PER_COURSE; i++) {
      ctx.fillStyle = ink(BRICK_FACE + jitter[wrapIndex(i, PER_COURSE)]);
      ctx.fillRect(offset + i * W + JOINT / 2, y + JOINT / 2, W - JOINT, H - JOINT);
    }
  }
  // The horizontal bed joints get a touch more weight than the perpends, as
  // they do on a real wall where they carry the run of the courses.
  ctx.fillStyle = ink(BRICK_BED);
  for (let row = 0; row < COURSES; row++) ctx.fillRect(0, row * H, S, JOINT / 2);
}

// --- siding ----------------------------------------------------------------
// Clapboard. The read is entirely the shadow under each lap, so that is the
// only strong mark; the faint gradient below it is the board's own curve
// catching light, and the vertical streaks are just enough timber grain to
// stop the boards looking like extruded plastic.
//
// The curve gradient starts BELOW the lap shadow rather than under it. That
// is not a detail: overlapped, those two are the pair that put the first cut
// of this surface 23% out of range. Abutting, they cost nothing and the board
// still reads as curved, because the eye takes the shadow and the falloff as
// one continuous thing.
//
// Worst-case stack: lap shadow ∘ grain = 1 - (0.90)(0.965) = 0.1315.
export function paintSiding(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {number} */ S, /** @type {() => number} */ rand) {
  const LAPS = 6;
  const H = S / LAPS;
  const SHADOW = Math.max(2, Math.round(S / 72)); // ~4px at 256
  fillWhite(ctx, S);
  for (let i = 0; i < LAPS; i++) {
    const y = i * H;
    ctx.fillStyle = ink(SIDING_LAP);
    ctx.fillRect(0, y, S, SHADOW);
    if (typeof ctx.createLinearGradient === 'function') {
      // A linear gradient rather than a second flat band because a hard
      // second edge reads as two boards, not one board with a shadow.
      const top = y + SHADOW;
      const g = ctx.createLinearGradient(0, top, 0, top + H * 0.4);
      g.addColorStop(0, ink(SIDING_CURVE));
      g.addColorStop(1, ink(0));
      ctx.fillStyle = g;
      ctx.fillRect(0, top, S, H * 0.4);
    }
  }
  // Vertical grain. Full-height lines, so they tile vertically for free, and
  // integer x inside [0,S) so they tile horizontally for free too.
  for (let n = 0; n < 34; n++) {
    ctx.fillStyle = ink(SIDING_GRAIN * (0.4 + rand() * 0.6));
    ctx.fillRect(Math.floor(rand() * S), 0, 1, S);
  }
}

// --- shingle ---------------------------------------------------------------
// Asphalt/slate tabs: 4 courses of 4, half-offset, each course casting a line
// of shadow onto the one below. Per-tab jitter is what sells it — a roof of
// identically-valued tabs reads as graph paper.
//
// The split lines run from the bottom of the course shadow rather than the
// top of the course, so a split and a shadow never cross. Same reasoning as
// siding: the two strong marks abut, and the L-junction at each tab corner
// (which is where the first cut stacked three passes into a 26% range) simply
// stops existing.
//
// Worst-case stack: tab ∘ line = 1 - (0.945)(0.915) = 0.1352.
export function paintShingle(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {number} */ S, /** @type {() => number} */ rand) {
  const COURSES = 4;
  const PER_COURSE = 4;
  const H = S / COURSES;
  const W = S / PER_COURSE;
  const SPLIT = Math.max(1, Math.round(S / 128)); // ~2px: tabs butt, they do not grout
  const SHADOW = Math.max(2, Math.round(S / 64));
  fillWhite(ctx, S);
  for (let row = 0; row < COURSES; row++) {
    const jitter = jitterTable(rand, PER_COURSE, SHINGLE_JITTER);
    const y = row * H;
    const offset = row % 2 ? W / 2 : 0;
    for (let i = -1; i <= PER_COURSE; i++) {
      const x = offset + i * W;
      ctx.fillStyle = ink(SHINGLE_TAB + jitter[wrapIndex(i, PER_COURSE)]);
      ctx.fillRect(x, y, W, H);
    }
    // The overlap shadow along the butt edge of the course above.
    ctx.fillStyle = ink(SHINGLE_LINE);
    ctx.fillRect(0, y, S, SHADOW);
    // The splits between tabs, starting where the shadow ends.
    for (let i = -1; i <= PER_COURSE; i++) {
      ctx.fillStyle = ink(SHINGLE_LINE);
      ctx.fillRect(offset + i * W, y + SHADOW, SPLIT, H - SHADOW);
    }
  }
}

// --- plank -----------------------------------------------------------------
// Sawn boards with grain. The seams are the structure; the grain is the
// texture. Grain lines are sine-warped with a whole number of periods across
// the tile height so their x at y=0 matches their x at y=S — that is what
// makes a wavy line tile vertically, and it is the reason the frequency is an
// integer rather than something prettier.
//
// The wander amplitude is subtracted from the streak's usable span, so a
// streak can never wash across a seam. That keeps grain and seam from ever
// stacking, and also stops grain from a board bleeding onto its neighbour.
//
// Worst-case stack: board ∘ seam = 1 - (0.96)(0.90) = 0.136.
export function paintPlank(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {number} */ S, /** @type {() => number} */ rand) {
  const PLANKS = 4;
  const W = S / PLANKS;
  const SEAM = Math.max(2, Math.round(S / 96));
  fillWhite(ctx, S);
  for (let p = 0; p < PLANKS; p++) {
    const x0 = p * W;
    // Board-to-board value variation: real timber never comes off the stack
    // matched, and this is the cheapest way to say so.
    ctx.fillStyle = ink(Math.max(0, (rand() - 0.5) * 2 * PLANK_BOARD));
    ctx.fillRect(x0, 0, W, S);
    ctx.fillStyle = ink(PLANK_SEAM);
    ctx.fillRect(x0, 0, SEAM, S);
    // ~7 grain streaks per board.
    for (let n = 0; n < 7; n++) {
      const amp = 1 + rand() * (W * 0.1);
      const span = W - SEAM - 2 * amp;
      if (span <= 0) continue;
      const baseX = x0 + SEAM + amp + rand() * span;
      const freq = 1 + Math.floor(rand() * 3); // integer periods => vertical tiling
      const phase = rand() * Math.PI * 2;
      ctx.fillStyle = ink(PLANK_GRAIN * (0.5 + rand() * 0.5));
      for (let y = 0; y < S; y++) {
        const dx = Math.sin((y / S) * Math.PI * 2 * freq + phase) * amp;
        ctx.fillRect(Math.round(baseX + dx), y, 1, 1);
      }
    }
  }
}

// --- cobble ----------------------------------------------------------------
// Setts on a 4x4 grid. This is the one surface where the ground colour is not
// also the lightest thing in the tile: cobble grout really is darker than the
// stone, so the grout is laid as one flat pass over white and the stones are
// then painted back to opaque white on top. Each stone stays strictly inside
// its cell, which is what makes the tile seamless without any wrapped copies.
//
// The first cut of this painter laid the grout WITHOUT whitening the canvas
// first. Over transparent black, an 0.12-alpha ink fill leaves raw RGB of
// (40,34,28) — near-black — and a material map is sampled for RGB with its
// alpha ignored, so the road rendered as a black grid. fillWhite below is
// that fix; the clamp's flatten-onto-white step is the backstop that makes
// the same mistake un-shippable in any future painter.
//
// Worst-case stack: grout alone, 0.12. The per-stone jitter is filled on the
// stone path only, so it never lands on grout. Grout is a touch under the
// other surfaces' strongest marks on purpose — a road is seen at a shallow
// grazing angle, which stretches a grid pattern across far more screen than a
// wall's equivalent, and the whole point of this surface is not to be a grid.
export function paintCobble(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {number} */ S, /** @type {() => number} */ rand) {
  const CELLS = 4;
  const C = S / CELLS;
  fillWhite(ctx, S);
  ctx.fillStyle = ink(COBBLE_GROUT);
  ctx.fillRect(0, 0, S, S);
  for (let row = 0; row < CELLS; row++) {
    for (let col = 0; col < CELLS; col++) {
      // Inset 8-14% of the cell, jittered per stone and independently per
      // edge, so the grout channels wander instead of ruling straight lines
      // across the road. Straight grout is the tell that gives away a grid.
      const l = C * (0.08 + rand() * 0.06);
      const t = C * (0.08 + rand() * 0.06);
      const r = C * (0.08 + rand() * 0.06);
      const b = C * (0.08 + rand() * 0.06);
      const x = col * C + l;
      const y = row * C + t;
      const w = C - l - r;
      const h = C - t - b;
      const rad = Math.min(w, h) * (0.22 + rand() * 0.16);
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, rad);
      else ctx.rect(x, y, w, h);
      // Opaque white: this erases the grout under the stone rather than
      // tinting it, which is what keeps the stone at the tile's maximum.
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      // Per-stone value, on the stone only. Half the amplitude of brick's,
      // because a road is seen at a grazing angle where value differences
      // stretch and exaggerate, whereas a wall is seen face on.
      ctx.fillStyle = ink(Math.max(0, (rand() - 0.5) * COBBLE_JITTER));
      ctx.fill();
    }
  }
}

// --- flagstone -------------------------------------------------------------
// Two courses of large dressed slabs, each course broken at random lengths and
// the two courses offset, so the joints never line up into a grid. Built the
// way cobble is (mortar laid over white, slabs painted back to white on top),
// with two differences that are the whole point of the surface:
//
//   * FEW, BIG units. Two to three slabs per course, so the eye reads stones
//     rather than texture. Per-slab value jitter is stronger than cobble's
//     (0.05 against 0.02) because a slab covers enough screen for a tone
//     change to read as "a different stone" rather than as noise.
//   * Weathering flecks inside each slab, small and sparse, so a 1m slab does
//     not read as a flat plastic panel up close.
//
// Seamless by construction: the first course's breaks start at x = 0, so its
// tile-edge mortar is half a joint on each side. The second course is shifted
// along by 30-50% of the tile, and a slab pushed past the right edge is drawn
// in two pieces, the overhang at the left edge where the next repeat puts it.
// That shift is what stops the tile edge becoming one straight joint running
// through both courses down the whole length of a quay.
//
// Worst-case stack: joint alone 0.10; on a slab, jitter then a fleck,
// 1 - (0.95)(0.965) = 0.083. Joints and flecks never overlap (each fleck
// is placed wholly inside its slab).
export function paintFlagstone(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {number} */ S, /** @type {() => number} */ rand) {
  const COURSES = 2;
  const H = S / COURSES;
  const J = S * 0.012; // half a joint, in px
  fillWhite(ctx, S);
  ctx.fillStyle = ink(FLAG_JOINT);
  ctx.fillRect(0, 0, S, S);
  for (let row = 0; row < COURSES; row++) {
    // 2 or 3 slabs; break points jittered so the rhythm is not even. The
    // second course is shifted by 30-50% of the tile, so its joints fall
    // between the first course's and nothing lines up along a long quay.
    const n = rand() < 0.5 ? 2 : 3;
    const cuts = [0];
    for (let i = 1; i < n; i++) cuts.push((i / n + (rand() - 0.5) * (0.5 / n)) * S);
    cuts.push(S);
    const shift = row === 0 ? 0 : Math.round(S * (0.3 + 0.2 * rand()));
    const y = row * H + J;
    const h = H - 2 * J;
    for (let i = 0; i < n; i++) {
      const x = cuts[i] + J + shift;
      const w = cuts[i + 1] - cuts[i] - 2 * J;
      const jitter = rand() * FLAG_JITTER;
      // A shifted slab may run off the right edge; the overhang is drawn at
      // the left edge, which is exactly where the next tile repeat puts it.
      const pieces = [];
      const x0 = x % S;
      if (x0 + w <= S) pieces.push([x0, w]);
      else pieces.push([x0, S - x0], [0, x0 + w - S]);
      for (const [px, pw] of pieces) {
        ctx.beginPath();
        ctx.rect(px, y, pw, h);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.fillStyle = ink(jitter);
        ctx.fill();
      }
      // Flecks are placed wholly inside the slab (wrapped the same way), so
      // none ever reaches a joint and the stack stays jitter + fleck.
      const flecks = 6 + Math.floor(rand() * 6);
      ctx.fillStyle = ink(FLAG_SPECKLE);
      for (let f = 0; f < flecks; f++) {
        // Square chips, 2-6px (~2-6cm of world): at this size a square and a
        // round fleck are the same texel blob once mipmapped.
        const d = Math.max(2, Math.round(S * (0.008 + rand() * 0.016)));
        let fx = Math.round(x + rand() * (w - d)) % S;
        if (fx + d > S) fx = S - d; // keep a chip from straddling the seam
        ctx.fillRect(fx, Math.round(y + rand() * (h - d)), d, d);
      }
    }
  }
}

// --- sand ------------------------------------------------------------------
// Two octaves of per-texel grain: a 2px "grain" octave that gives the surface
// its tooth, and an 8px "clump" octave that keeps the beach from reading as
// uniform static. Every texel carries some grain — this is a value field, not
// a scatter of dots.
//
// WHY IT IS BUILT THIS WAY, because the first version was a measured failure.
// It scattered ~2600 one-pixel dots at alpha <= 0.04, which covered about 2%
// of the tile and landed the mean at 0.998. On the real renderer that is a
// pixel sigma of roughly half a value step: two people measuring three
// different areas independently reported the same thing, which is that the
// beach, the gravel walks and the street strips were all paying ~350KB for a
// tile that rendered as nothing at all.
//
// The reasoning behind that 0.998 was wrong in a specific and instructive
// way. It held sand's mean near 1.0 on the grounds that a beach which darkens
// when textured looks wet. That is true of a LARGE shift and false of a small
// one — brick sits at 0.948, a 5% darkening, and reads as brick rather than
// as wet brick. Worse, it asked for something the pipeline cannot provide: a
// colour map MULTIPLIES, so it can only darken. "Variance with no change in
// mean" is not on the menu. Some mean reduction is the price of any visible
// grain at all, and sand was the only surface in the vocabulary held to a
// standard that made it invisible.
//
// So sand now sits with everything else, around 0.96.
//
// ALIASING, which sand is the surface most at risk of. Its features are the
// smallest in the set, and at the default 0.8m tile one texel is 3.1mm of
// world — at cat height (0.6m eye) that is roughly one screen pixel on the
// near ground, exactly where per-texel white noise shimmers as the camera
// moves. Hence the 2px block rather than 1px: the finest feature is two
// texels wide, ~6mm of world, which the trilinear mip chain can actually
// resolve instead of flickering between levels. The trade is that a grain is
// twice the size it could be — coarse sand rather than fine — and that is the
// right side to err on, because a shimmering beach is a bug and a slightly
// chunky one is a style.
//
// The 8px octave's block edges are hard, which is a grid risk. It is capped
// at 0.035 so the largest step across an edge is a 3.5% value change — under
// the ~5% where a hard edge starts reading as a line rather than as a change
// of tone. Do not raise it without checking that on a real screen.
//
// Worst-case stack: grain ∘ clump = 1 - (0.91)(0.965) = 0.122.
export function paintSand(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {number} */ S, /** @type {() => number} */ rand) {
  fillWhite(ctx, S);
  grainPass(ctx, S, rand, [
    { block: 8, amp: SAND_CLUMP, skew: SAND_SKEW },
    { block: 2, amp: SAND_GRAIN, skew: SAND_SKEW },
  ]);
}

// --- gravel ----------------------------------------------------------------
// Road aggregate: a park's gravel walk, an unmetalled lane, a chip-sealed
// street. Three layers, coarse to fine:
//
//   1. CHIPS — ~90 scattered stones per tile at 4-7px (22-38mm at the 1.4m
//      tile). Drawn as plain axis-aligned rects, deliberately: crushed
//      aggregate is ANGULAR, and the rounded setts of paintCobble are exactly
//      what gravel is not. They vary in size and overlap freely, which is
//      what stops a field of rectangles reading as a mosaic.
//   2. CLUMP — the 8px octave, 44mm patches, so the road is not uniform.
//   3. GRAIN — the 2px octave, 11mm fines, the dust and chippings between
//      the stones.
//
// It is sand's machinery pointed the other way on every axis. Where sand
// skews 2.5 (most texels near clean, a thin tail of dark grains — which is
// what a beach is), gravel skews 1.4, much closer to flat, so a large
// fraction of texels are meaningfully dark. That is the "harder-edged and
// higher-contrast" difference, and it is why gravel's sigma comes out roughly
// double sand's from octaves whose amplitudes are actually slightly smaller.
//
// The chips are laid into a FIELD with a max-merge rather than painted onto
// the canvas with source-over, and that is the load-bearing decision here.
//
// Source-over stacks: two overlapping chips at 0.095 composite to 0.181,
// straight through STACK_MAX, and at the ~40% coverage a real aggregate needs
// overlaps are not a rare tail but a constant. The alternatives were all
// worse — thin the chips until a double overlap fits the budget (which is the
// low-contrast painter this replaced), or place them on a non-overlapping
// grid (which needs chips nearly as large as their cells, and reads as a
// grid). Merging with max() means two stones that touch become ONE LARGER
// STONE, which is both what crushed aggregate actually looks like and a hard
// guarantee that the chip layer never exceeds GRAVEL_CHIP.
//
// The field also wraps by modulo, so the tile is seamless without the nine
// whole-tile copies paintGrass needs.
//
// Worst-case stack, and it is now exact rather than statistical:
//   chip ∘ clump ∘ grain = 1 - (0.905)(0.985)(0.965) = 0.140.
// That is the tightest budget in the vocabulary and it is deliberate — gravel
// carries the most contrast of any ground surface. Do not add a fourth layer
// without taking amplitude out of one of these three.
export function paintGravel(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {number} */ S, /** @type {() => number} */ rand) {
  fillWhite(ctx, S);
  const chips = chipField(S, rand, {
    count: GRAVEL_CHIPS,
    // Two grades, 4px and 6px, which at 256px over a 1.4m tile is 22mm and
    // 33mm stones — squarely inside the 10-40mm that road aggregate is
    // actually graded to. Even sizes only; see chipField for why that
    // matters more than a wider size range does.
    minPx: Math.max(2, Math.round(S / 64)),
    grades: 2,
    amp: GRAVEL_CHIP,
  });
  grainPass(ctx, S, rand, [
    { field: chips },
    { block: 8, amp: GRAVEL_CLUMP, skew: GRAVEL_SKEW },
    { block: 2, amp: GRAVEL_GRAIN, skew: GRAVEL_SKEW },
  ]);
}

// A scatter of angular stones as a per-texel alpha field.
//
// Rects, not rounded shapes: crushed aggregate is angular, and paintCobble's
// rounded setts are precisely what gravel is not. Overlapping rects of varied
// size are what keeps a field of rectangles from reading as a mosaic.
//
// max() rather than +: see paintGravel. Stones merge, they never stack.
// Modulo wrap: a stone running off one edge continues on the other, so the
// tile is seamless with no wrapped copies.
function chipField(/** @type {number} */ size, /** @type {() => number} */ rand, /** @type {{ count: number, minPx: number, grades: number, amp: number }} */ { count, minPx, grades, amp }) {
  const f = new Float32Array(size * size);
  for (let n = 0; n < count; n++) {
    // EVERY chip edge lands on an even coordinate, and every chip is an even
    // number of texels across. That snaps all of them to the 2x2 cells the
    // first mip level averages over, which makes mip1 an exact reduction of
    // mip0 rather than a blur of it — measured, the mip0->mip1 contrast step
    // goes from 10.6% to nothing. Odd-positioned chip edges were the only
    // high-frequency energy in the tile that the mip chain could not carry
    // cleanly, and edges are exactly what shimmers.
    const x0 = Math.floor(rand() * (size / 2)) * 2;
    const y0 = Math.floor(rand() * (size / 2)) * 2;
    const w = minPx + 2 * Math.floor(rand() * grades);
    const h = minPx + 2 * Math.floor(rand() * grades);
    const a = amp * (0.4 + rand() * 0.6);
    for (let dy = 0; dy < h; dy++) {
      const y = (y0 + dy) % size;
      for (let dx = 0; dx < w; dx++) {
        const i = y * size + ((x0 + dx) % size);
        if (a > f[i]) f[i] = a;
      }
    }
  }
  return f;
}

// Lays one or more octaves of per-texel value noise over whatever is already
// painted, via a single ImageData round trip.
//
// Per-texel rather than per-fillRect for two reasons. Coverage: a grain field
// that touches every texel is 65536 draw calls as fillRects and one pass as
// pixels. And control: the alpha of each texel is known exactly here, so an
// octave's worst case is its amp and not a statistical tail.
//
// `block` must divide `size` — the field is laid on a size/block grid and
// every texel in a block takes its cell's value, which is what keeps the tile
// seamless (the grid wraps exactly) and what sets the octave's frequency.
//
// The noise is skewed by pow(rand(), skew): with skew 2.5 most texels come
// out near clean and a minority are properly dark, which is what granular
// material looks like. A flat distribution reads as television static.
//
// Guarded like everything else that touches real pixels: with no readback
// (the headless recording contexts in the tests) this is a no-op and the
// surface keeps whatever the fillRect layers drew. It draws no random numbers
// in that case, so it must stay LAST in a painter or the two paths' rng
// streams would diverge.
function grainPass(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {number} */ size, /** @type {() => number} */ rand, /** @type {({ field: Float32Array, block?: undefined, amp?: undefined, skew?: undefined } | { field?: undefined, block: number, amp: number, skew: number })[]} */ octaves) {
  if (typeof ctx.getImageData !== 'function' || typeof ctx.putImageData !== 'function') {
    return false;
  }
  // Every field is drawn up front, in a fixed order, so the values do not
  // depend on how the pixels are subsequently walked.
  //
  // An octave is either generated here from {block, amp, skew} — a block/block
  // grid of skewed noise — or supplied whole as {field}, a full-resolution
  // per-texel array built by the painter (chipField does this). A supplied
  // field is just block 1.
  const fields = octaves.map((o) => {
    if (o.field) return { block: 1, cells: size, f: o.field };
    const cells = Math.round(size / o.block);
    const f = new Float32Array(cells * cells);
    for (let i = 0; i < f.length; i++) f[i] = o.amp * Math.pow(rand(), o.skew);
    return { block: o.block, cells, f };
  });

  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let a = 0;
      // Octaves composite against each other exactly as overlapping strokes
      // would, so the worst case is the same product the painters quote.
      for (const { block, cells, f } of fields) {
        const v = f[((y / block) | 0) * cells + ((x / block) | 0)];
        a = a + v - a * v;
      }
      if (a <= 0) continue;
      const i = (y * size + x) * 4;
      d[i] = d[i] * (1 - a) + INK[0] * a;
      d[i + 1] = d[i + 1] * (1 - a) + INK[1] * a;
      d[i + 2] = d[i + 2] * (1 - a) + INK[2] * a;
    }
  }
  ctx.putImageData(img, 0, 0);
  return true;
}

// --- grass -----------------------------------------------------------------
// Low-frequency mottle — patches of slightly deeper green — plus a scatter of
// darker flecks for blade detail. Soft radial gradients rather than shapes,
// because a lawn has no edges in it anywhere, and every blob is drawn nine
// times at whole-tile offsets so the ones straddling an edge come back on the
// far side. Nine unconditional copies rather than a nearness test: it is 26
// extra fills once in the app's lifetime, and the test is the kind of thing
// that is subtly wrong for months.
//
// Like sand, this surface's overlap is statistical: blobs are wide and do
// pile up. Four overlapping blob centres plus a fleck is 1 - (0.972)^5 =
// 0.133, which is the practical worst case and is in budget; a deeper pile-up
// than that is rare and is the clamp's job.
export function paintGrass(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {number} */ S, /** @type {() => number} */ rand) {
  fillWhite(ctx, S);
  const BLOBS = 26;
  for (let n = 0; n < BLOBS; n++) {
    const cx = rand() * S;
    const cy = rand() * S;
    const rad = S * (0.09 + rand() * 0.13);
    const a = GRASS_BLOB * (0.5 + rand() * 0.5);
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        const x = cx + ox * S;
        const y = cy + oy * S;
        if (typeof ctx.createRadialGradient === 'function') {
          const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
          g.addColorStop(0, ink(a));
          g.addColorStop(1, ink(0));
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = ink(a);
        }
        ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    }
  }
  for (let n = 0; n < 900; n++) {
    ctx.fillStyle = ink(GRASS_FLECK * (0.4 + rand() * 0.6));
    ctx.fillRect(Math.floor(rand() * S), Math.floor(rand() * S), 1, 2);
  }
}
