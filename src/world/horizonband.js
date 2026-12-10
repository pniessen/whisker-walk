// The horizon band itself (builder.js re-exports it).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';
import { waterClearance } from './water.js';
import { hash01 } from './hashmath.js';
import { BAND_SINK, clamp01, smoothstep, macroField, squarePoint, rectAt, rectOut, rectSquare } from './horizonmath.js';
import { SKYLINE_PLAIN, sideTintColor, ROOFTOP_SALT, rooftopSpots, addRoofBlock, addHouse, houseLightsMesh } from './horizonskyline.js';
import { edgeMesh } from './horizonedge.js';

// =============================================================================
// THE HORIZON BAND (VISUAL-PASS.md Wave 4.3).
// =============================================================================
// The ground plane ends in a dead-straight line. Stand anywhere on the open
// lawn and look out and the world is two flat fields — green below, blue above
// — meeting at a ruled edge; stand at the corner of `bounds` and the plane's
// two edges converge to a literal point, which is the "the map ends here" read
// in its purest form. Nothing else in this pass shows up in a wide shot, and
// this is the only thing in it that does.
//
// WHAT THIS IS NOT. It is not terrain. The plan is explicit and it is right:
// displacing the ground plane collides with the collider system (2D circles at
// y=0), with spawn placement, with spots.js's clearSpot and with water
// clearance — a systems change wearing a visual change's clothes. Everything
// below sits BEYOND every area's `bounds`, carries no collider, no perch, no
// POI and no record of any kind, and is never walked on, climbed, hidden
// behind or collided with. It is scenery in the strictest sense: an area file
// adds it to the scene and returns nothing about it.
//
// ONE MESH PER AREA. The band is a single merged geometry — ~3,000 triangles,
// one draw call — because meshes are this scene's budget and triangles are
// not (section 0). It is deliberately NOT split into per-side meshes for
// frustum culling: four meshes would cull three of four, saving three draw
// calls' worth of *triangles* nobody is counting, at the cost of four
// bounding-sphere tests and four calls in the frame where you can see two
// sides at once. One mesh is one call, always, which is also the easiest
// number to hold anyone to.
//
// IT IS NOT A CONTACT-SHADOW CANDIDATE, and this was verified rather than
// assumed. render/contactshadows.js's scanFootprints() walks the scene's
// TOP-LEVEL children and qualifies() rejects anything whose larger horizontal
// span exceeds MAX_SPAN (6.5m). The narrowest band this file builds is 224m
// across. It is excluded by a factor of 34, by the same clause that already
// excludes every building — and a test pins it, because "obviously excluded"
// is exactly the kind of claim that stops being true when someone changes a
// constant.
//
// DETERMINISM. Every number below comes from hash01 — the same GLSL sin-hash
// the canopies, the ground macro variation and render/wind.js's windPhase all
// use, and for the identical multiplayer reason spelled out in the ORGANIC
// CANOPY block: two co-walkers build the same area from the same seed and must
// draw the same hills. No Math.random, no walkRng. The skyline's blocks hash
// off their index rather than off a world position, which is the same
// guarantee by a shorter route — the index is a loop counter, identical on
// both clients, and the position is derived FROM it.
// -----------------------------------------------------------------------------
// THE THREE NUMBERS THAT DECIDE WHETHER THIS WORKS, and they are all about
// where the band sits relative to things that already exist:
//
//   INNER, the ring's inner half-size, is set a few metres INSIDE the ground
//   plane's own edge and the surface there is sunk to BAND_SINK (3cm) below
//   y=0. That buries the seam under an opaque plane rather than butting two
//   surfaces edge to edge, which is the difference between "the land carries
//   on" and "a second sheet of paper was slid under the first". 3cm is chosen
//   against the depth buffer, not by eye: the overlap only extends to the
//   plane's edge, the furthest any point of it can be from inside `bounds` is
//   ~120m, and at 120m with a 0.1m near plane the 24-bit depth resolution is
//   ~9mm — so 30mm still separates cleanly, while being small enough that the
//   step where the plane ends is under two pixels at the closest a player can
//   get to it.
//
//   FLAT, how far out the surface stays sunk before it starts to rise. This is
//   the one that keeps a hill from becoming a wall. Every area's `bounds` come
//   within a few metres of its ground plane's edge — the neighbourhood's cat
//   can stand at 55 on a plane that ends at 60 — so ground is NOT the thing
//   that sets the distance to the nearest hill; FLAT is. At the default the
//   land does not begin to lift until ~10m past the inner rim and does not
//   reach full height for ~25m more, which puts the nearest crest ~35m from
//   the furthest a player can walk. A 7m hill at 35m subtends 6.5 degrees:
//   a low ridge, which is what was ordered, rather than a cliff.
//
//   TAPER, how far the OUTER rim falls back down. Without it the band's outer
//   edge is a hard line against the sky and the whole ring reads as a raised
//   tray. Dropping the last stretch back to 30% height guarantees the outer
//   rim is always hidden BEHIND the crests in front of it from any eye height
//   a cat camera reaches: the crest at ~90m and 7m tall sits ~2.0 degrees
//   above horizontal, the tapered rim at ~118m and 2.1m tall sits ~0.4 degrees
//   BELOW it. The silhouette against the sky is the ridge, which is the point.
//
// The band lives entirely inside the fog (`applySky` sets Fog(horizon, 40,
// 130)) and that is doing most of the art direction: from the middle of an
// area the crests are 55-70% faded into the horizon colour, which is what
// makes them read as distance rather than as a green fence.
// =============================================================================
// The band at the water (see `shore` in horizonBand): how far from a footprint
// the hills take to come down to it, where past the water they rise again (as
// fractions of the band's span), and the height under which a wet cell is
// left out because the water drawn over it hides it anyway (water is at 0.03).
const SHORE_RAMP = 12;
const CLOSE_FROM = 0.4;
const CLOSE_TO = 0.65;
const DROP_AT = 0.02;
// Within this many metres of a `keepLow` zone the band rises back from the
// waterline to its usual height.
const KEEP_LOW_RAMP = 4;
// A `shoreLip` (see horizonBand): how high its flat stretch stands over the
// band's sunk zero (just above the 0.03 waterline), how far in front of
// CLOSE_FROM it climbs out of the water, and over how much height above the
// lip its colour fades back into the hills'.
const LIP_H = 0.3;
const LIP_RISE = 2;
const LIP_FADE = 1.2;

// Distance from (x, z) to a capsule's spine: the segment (x1, z1)-(x2, z2),
// or the point (x1, z1) when x2/z2 are left out.
function segmentDist(/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x1: number, z1: number, x2?: number, z2?: number }} */ { x1, z1, x2 = x1, z2 = z1 }) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len2 = dx * dx + dz * dz;
  const t = len2 > 0 ? clamp01(((x - x1) * dx + (z - z1) * dz) / len2) : 0;
  return Math.hypot(x - (x1 + t * dx), z - (z1 + t * dz));
}

/**
 * horizonBand(opts) — one decorative mesh that breaks an area's horizon.
 *
 *   kind      'hills' | 'dunes' | 'skyline'. Only 'skyline' differs
 *             structurally: it adds merged rooftop blocks standing on an
 *             otherwise near-flat band, because a smooth height field cannot
 *             make a town and a town is what the Docks look out at.
 *   inner     half-size of the ring's inner edge. Put it a few metres INSIDE
 *             the ground plane's half-size so the seam is buried.
 *   outer     half-size of the outer edge. Keep it inside the fog's 130m far
 *             distance from the middle of the area; past that the band is
 *             fully faded and the triangles draw nothing.
 *   color     the area's own choice — muted toward its horizon hex, so the
 *             band reads distant even at the near corner where fog barely
 *             touches it. Colours belong to the area files everywhere else in
 *             this file and they belong to them here.
 *   height    peak crest height.
 *   wavelength  the ridge spacing, in metres.
 *   avoid     an array of water footprints (an area's own `waters` records —
 *             the same data test/water.test.js reads). The band slopes down
 *             to each one and a cell is dropped where it lies under the water
 *             all round (see `shore`), which is how the Seaside's dunes stop
 *             at the tideline instead of paving the bay.
 *   headland  { x, z, r, h } — one extra smooth lobe added to the height
 *             field, for the promontory the plan asks the Seaside for.
 *   sideTints { north, east, south, west } (hex) — colours the ring by side as
 *             vertex colours on the same mesh, mixing across the corners (see
 *             sideTint). The tint IS the colour then, so the material is white
 *             and `color` is not used. Omitted: the band is as it always was.
 *   rooftops  { from, to, count, height } — `count` skyline blocks on the
 *             perimeter arc u in [from, to) (0-0.25 is the east side), on any
 *             kind, merged into the same mesh. `height` defaults to the
 *             band's. Omitted: none.
 *   closeWater  true (default): a water in `avoid` that runs on past the
 *             bounds meets hills further out (see `shore`). false for the
 *             open sea, which runs to the horizon.
 *   keepLow   [{ x1, z1, x2, z2, r }] capsules (x2/z2 may be left out for a
 *             disc) where the band stays at the waterline, for things drawn
 *             out on the water such as the lake's island and its bridge.
 *   nearColor hex — the ring's colour from the inner rim out to `flat` (the
 *             stretch under and just past the ground plane's edge), blending
 *             by smoothstep to its usual colour (side tint or `color`) by
 *             flat + ramp/2: the lawn carries on instead of stopping at a pale
 *             strip. Vertex colours then, material white. Omitted: none.
 *   shoreLip  { width, color } — where the far side of `shore` lifts the hills
 *             over a water that runs on past the bounds, the band first climbs
 *             out of the water to a flat lip LIP_H over its zero (a beach, in
 *             `color`), holds it for `width` metres, and only then ramps up
 *             into the hills (the ramp moved out by `width`). Without it the
 *             hills rose straight out of the water as a dark face. Vertex
 *             colours then, material white. Omitted: the band is
 *             byte-for-byte what it was.
 *   edge      { half, style, gaps, avoid, props } — low dressing straddling the
 *             ground plane's edge (`half` its half-size) and a sparse tree row
 *             well outside it, in one of EDGE_STYLES (see edgeSpots), as ONE
 *             separate mesh 'horizonEdge', a noCast child of the band (see
 *             edgeMesh). `gaps` [{ x, z, r }] are left open (a hedge gets a
 *             gate in each); `avoid` (default: the band's) is the water the
 *             pieces keep off. `props` [{ x, z, yaw, kind }] are the
 *             area's own set pieces drawn into the same mesh (the dune
 *             edge's 'hut' and 'chair'). The band itself is byte-for-byte
 *             what it is without an edge. Omitted: no child.
 */
export function horizonBand({
  kind = 'hills',
  inner,
  outer,
  color = 0x8aa878,
  height = 7,
  wavelength = 34,
  salt = 7,
  flat = 10,
  ramp = 26,
  taper = 18,
  around = 152,
  outSegs = 12,
  blocks = 46,
  avoid = [],
  headland = null,
  sideTints = null,
  rooftops = null,
  closeWater = true,
  keepLow = [],
  nearColor = null,
  edge = null,
  shoreLip = null,
  rect = null,
  windowGap = 1,
} = /** @type {import('../types/builder.js').HorizonBandOptions} */ ({})) {
  // Bigger areas: `rect` ({ cx, cz, ex, ez }, see rectAt) rings a rectangle
  // instead of the square. Hills only so far (the River's): a skyline or
  // rooftops would need their blocks placed the same way.
  if (rect && (kind === 'skyline' || rooftops || headland)) throw new Error('horizonBand: rect supports plain hills only');
  const outOf = rect ? (/** @type {number} */ x, /** @type {number} */ z) => rectOut(rect, x, z) : (/** @type {number} */ x, /** @type {number} */ z) => Math.max(Math.abs(x), Math.abs(z));
  const tintOf = rect
    ? (/** @type {number} */ x, /** @type {number} */ z, /** @type {import('../types/builder.js').SideTints} */ tints) => { const q = rectSquare(rect, x, z); return sideTintColor(q[0], q[1], tints); }
    : sideTintColor;
  const span = outer - inner;
  // The vertical profile, as a pure function of how far out a point is. See
  // the FLAT/TAPER paragraphs above for why each of the two terms is here.
  const lift = (/** @type {number} */ d) => smoothstep(flat, flat + ramp, d)
    * (1 - 0.7 * smoothstep(span - taper, span, d));
  // The relief. macroField() is reused verbatim from the ground-macro wave
  // above: three broad plane waves whose direction, wavelength and phase are
  // each drawn once from `salt`, then evaluated at the vertex's own world
  // (x, z). Its header explains at length why this and NOT a per-vertex hash
  // — the same failure mode (television static instead of landform) applies
  // exactly as hard to a ridge line as to a lawn.
  const relief = (/** @type {number} */ x, /** @type {number} */ z) => {
    let r = 0.35 + 0.65 * clamp01(macroField(x, z, salt, wavelength) / 3 * 0.5 + 0.5);
    if (headland) {
      const g = Math.hypot(x - headland.x, z - headland.z) / headland.r;
      r += (headland.h ?? 0.8) * (1 - smoothstep(0, 1, clamp01(g)));
    }
    return r;
  };
  // `height` is what the SILHOUETTE reaches; the ring surface under it is a
  // separate number because the two kinds want opposite things from it. Hills
  // and dunes ARE the ring, so it carries the full height. A skyline is
  // buildings standing on flat-ish ground — a town on a 9m ridge is a town
  // sliding off a hill — so the ring drops to a gentle swell and `height`
  // becomes the roofline instead.
  const ringHeight = kind === 'skyline' ? Math.min(2, height * 0.2) : height;
  // Where the band meets water (Polish 2). Dropping the wet cells alone left
  // the dry cells beside them at full hill height, so every lake, river and
  // mire that ran out under the band cut it into flat-edged slabs with white
  // sky under their cut sides. Two terms fix it, both 1 away from any water:
  //   * the shore: within SHORE_RAMP of a footprint the hills come down to
  //     the waterline, so the band meets the water as a slope;
  //   * the far side: from CLOSE_FROM to CLOSE_TO of the span out, the hills
  //     rise again even over the water, so a lake or river that runs on past
  //     the bounds ends at far hills instead of a notch of open sky. The sea
  //     (`closeWater: false`) is meant to run to the horizon, and keeps that.
  // A cell is only dropped now when it is wet AND lies at the waterline all
  // round, so the water mesh covers the gap and no cut edge stands up.
  // `keepLow` zones (the lake's island and its bridge, seen from the Woods,
  // the River and the Moor) hold the band at the waterline whatever the two
  // terms say, so the far hills never bury something drawn out on the water.
  const lowZone = (/** @type {number} */ x, /** @type {number} */ z) => {
    let m = Infinity;
    for (const k of keepLow) m = Math.min(m, segmentDist(x, z, k) - k.r);
    return smoothstep(0, KEEP_LOW_RAMP, m);
  };
  // With a `shoreLip` the far rise starts `width` further out, and `lipAt`
  // (0-1) is how much of the lip stands at a point: past CLOSE_FROM, as much
  // as the point is water rather than dry shore, never over a keepLow zone.
  const lipW = shoreLip ? shoreLip.width : 0;
  const shore = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ d) => {
    if (avoid.length === 0) return 1;
    const c = waterClearance(avoid, x, z);
    const dry = smoothstep(0, SHORE_RAMP, c);
    const far = closeWater
      ? (shoreLip ? smoothstep(CLOSE_FROM * span + lipW, CLOSE_TO * span + lipW, d)
        : smoothstep(CLOSE_FROM * span, CLOSE_TO * span, d))
      : 0;
    const f = Math.max(c < 0 ? 0 : dry, far);
    return keepLow.length ? Math.min(f, lowZone(x, z)) : f;
  };
  const lipAt = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ d) => {
    if (!shoreLip || !closeWater || avoid.length === 0) return 0;
    const c = waterClearance(avoid, x, z);
    const k = (1 - (c < 0 ? 0 : smoothstep(0, SHORE_RAMP, c)))
      * smoothstep(CLOSE_FROM * span - LIP_RISE, CLOSE_FROM * span, d);
    return keepLow.length ? k * lowZone(x, z) : k;
  };
  const heightAt = shoreLip
    ? (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ d) => -BAND_SINK + Math.max(ringHeight * relief(x, z) * lift(d) * shore(x, z, d), LIP_H * lipAt(x, z, d))
    : (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ d) => -BAND_SINK + ringHeight * relief(x, z) * lift(d) * shore(x, z, d);
  const wet = (/** @type {number} */ x, /** @type {number} */ z) => avoid.length > 0 && waterClearance(avoid, x, z) < 0;

  // ---- the ring surface ----------------------------------------------------
  const pos = /** @type {number[]} */ ([]);
  const uv = [];
  for (let i = 0; i < around; i++) {
    const [px, pz] = squarePoint(i / around);
    for (let j = 0; j <= outSegs; j++) {
      const t = j / outSegs;
      const s = inner + t * span;
      const x = rect ? rect.cx + px * (s + rect.ex) : px * s;
      const z = rect ? rect.cz + pz * (s + rect.ez) : pz * s;
      pos.push(x, heightAt(x, z, t * span), z);
      // A plain planar uv so this geometry can be merged with the skyline's
      // BoxGeometries (mergeGeometries requires matching attribute sets) and
      // so a future caller could give the band a surface without rebuilding
      // it. Nothing uses it today — the material carries no map.
      uv.push(i / around, t);
    }
  }
  const index = [];
  const at = (/** @type {number} */ i, /** @type {number} */ j) => (i % around) * (outSegs + 1) + j;
  for (let i = 0; i < around; i++) {
    for (let j = 0; j < outSegs; j++) {
      // Cell centre decides wet/dry, so a dropped cell leaves a clean edge at
      // the waterline rather than a fringe of half-cells.
      const [cx, cz] = squarePoint((i + 0.5) / around);
      const cs = inner + ((j + 0.5) / outSegs) * span;
      if ((rect ? wet(...rectAt(rect, cx, cz, cs)) : wet(cx * cs, cz * cs))
        && [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)].every((v) => pos[v * 3 + 1] <= DROP_AT)) continue;
      // Winding derived once and then trusted: on side 0 of the square,
      // increasing i moves +z and increasing j moves +x, and z-hat cross x-hat
      // is +y — so (i,j), (i+1,j), (i+1,j+1) is counter-clockwise from above.
      index.push(at(i, j), at(i + 1, j), at(i + 1, j + 1));
      index.push(at(i, j), at(i + 1, j + 1), at(i, j + 1));
    }
  }
  const ring = new THREE.BufferGeometry();
  ring.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  ring.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  ring.setIndex(index);
  ring.computeVertexNormals();

  // ---- the skyline's rooftops ---------------------------------------------
  const parts = [ring];
  // One colour multiplier per part, applied as vertex colours below. Only the
  // skyline uses it; for hills every entry stays white and no attribute is set.
  const tones = [SKYLINE_PLAIN];
  // The side tint under each part (null: none), parallel to `parts`.
  const bases = [null];
  if (kind === 'skyline') {
    for (let k = 0; k < blocks; k++) {
      const u = (k + 0.15 + 0.7 * hash01(k, 0, salt + 1)) / blocks;
      const [px, pz] = squarePoint(u);
      // 0.50-0.94 of the span, i.e. the OUTER HALF of the band, and this range
      // is the one number in the skyline that was tuned by looking rather than
      // by argument. At 0.34 the nearest blocks land ~45m from the corner of
      // `bounds`, and 45m is inside the fog's 40m near plane by only five
      // metres — so they arrived at nearly full contrast as bright white slabs
      // while the rest of the rank was correctly hazed. Pushing the near end
      // out to 0.50 puts every block at least 60m from anywhere a cat can
      // stand, which is where this fog has actually started working (~25%),
      // and the whole rank reads as one distance again.
      const t = 0.50 + 0.44 * hash01(k, 1, salt + 2);
      const s = inner + t * span;
      const x = px * s;
      const z = pz * s;
      if (wet(x, z)) continue;
      const bh = height * (0.40 + 0.75 * hash01(k, 4, salt + 5));
      // Sunk half a metre into the band's own surface so a block never floats
      // above a dip in it — the land under a town is not a table.
      const base = heightAt(x, z, t * span) - 0.5;
      // Turned to face the middle of the area, so the town presents elevations
      // rather than corners. Squares of the perimeter parameter, not of the
      // block's own position, so a block on a side wall is parallel to it.
      const yaw = Math.atan2(px, pz);
      addRoofBlock(parts, tones, bases, { k, x, z, yaw, base, bh, salt, tint: sideTints ? sideTintColor(x, z, sideTints) : null, windowGap });
    }
  }

  let houseLightGeos = /** @type {THREE.BufferGeometry[] | null} */ (null);
  if (rooftops) {
    // Salted apart from the skyline kind's own blocks, so a band that has both
    // does not stack two blocks on the same spot.
    const rsalt = salt + ROOFTOP_SALT;
    const houses = rooftops.style === 'houses';
    const lit = /** @type {THREE.BufferGeometry[]} */ ([]);
    rooftopSpots(rooftops, inner, outer, rsalt).forEach(({ x, z, yaw }, k) => {
      if (wet(x, z)) return;
      // No height given: the band's own, the same default the skyline kind's
      // blocks are scaled from. Without it every block would be NaN tall.
      // (Houses: the retired blocks' height, `legacyHeight`, see below.)
      const bh = ((houses ? rooftops.legacyHeight : undefined) ?? rooftops.height ?? height)
        * (0.40 + 0.75 * hash01(k, 4, rsalt + 5));
      const surface = heightAt(x, z, Math.max(Math.abs(x), Math.abs(z)) - inner);
      const base = surface - 0.5;
      const tint = sideTints ? sideTintColor(x, z, sideTints) : new THREE.Color(color);
      if (!houses) {
        addRoofBlock(parts, tones, bases, { k, x, z, yaw, base, bh, salt: rsalt, pitched: true, tint });
        return;
      }
      // The Woods' Math.random draw count is pinned (test/waterlooks.test.js,
      // woods 11344) and the flat trace seeds Math.random before each build:
      // every THREE geometry the old block made outside withLocalUuids drew 4
      // numbers for its uuid. So the old block is still built, at the old
      // height (`legacyHeight`, which sets how many window quads it has), into
      // throwaway arrays and disposed at once; nothing of it is drawn. The
      // cottage itself is made under its own uuid stream.
      const junk = /** @type {THREE.BufferGeometry[]} */ ([]);
      addRoofBlock(junk, [], [], { k, x, z, yaw, base, bh, salt: rsalt, pitched: true, tint });
      for (const g of junk) g.dispose();
      withLocalUuids(`band-houses-${rsalt}-${k}`, () => addHouse(parts, tones, bases, {
        k, x, z, yaw, surface, height: rooftops.height ?? height, salt: rsalt, tint,
      }, lit));
    });
    if (lit.length) houseLightGeos = lit;
  }

  // Vertex colours: the skyline's per-block tones, and/or the side tints. A
  // part's colour is its tint (white when there are none) times its tone.
  // With `nearColor` or `rooftops` the material is white too, so the band's
  // own colour moves into the vertex colours. (Rooftops: a roof block's tint already IS the band colour, so on a
  // band-coloured material it would be applied twice. Every shipped band with
  // rooftops has sideTints and was white already, so none changes.)
  const white = !!sideTints || nearColor != null || !!rooftops || !!shoreLip;
  const plain = white && !sideTints ? new THREE.Color(color) : null;
  const near = nearColor != null ? new THREE.Color(nearColor) : null;
  const nearMix = new THREE.Color();
  const lipCol = shoreLip ? new THREE.Color(shoreLip.color) : null;
  const lipMix = new THREE.Color();
  const coloured = kind === 'skyline' || !!sideTints || !!rooftops || nearColor != null || !!shoreLip;
  if (coloured) {
    parts.forEach((p, i) => {
      if (p.attributes.color) return;
      const [r, g2, bl] = tones[i];
      const n = p.attributes.position.count;
      const pp = p.attributes.position;
      const c = new Float32Array(n * 3);
      for (let v = 0; v < n; v++) {
        // The ring takes its tint per vertex; a block takes one for the lot.
        let t = /** @type {THREE.Color} */ (i === 0 && sideTints ? tintOf(pp.getX(v), pp.getZ(v), sideTints) : (bases[i] ?? plain));
        if (i === 0 && near) {
          const d = outOf(pp.getX(v), pp.getZ(v)) - inner;
          t = nearMix.copy(near).lerp(t, smoothstep(flat, flat + 0.5 * ramp, d));
        }
        if (i === 0 && lipCol) {
          // The lip in its own colour, fading into the hills' as they rise
          // above it.
          const x = pp.getX(v);
          const z = pp.getZ(v);
          const d = outOf(x, z) - inner;
          const k = lipAt(x, z, d) * (1 - smoothstep(LIP_H - BAND_SINK, LIP_H - BAND_SINK + LIP_FADE, pp.getY(v)));
          if (k > 0) t = lipMix.copy(t).lerp(lipCol, k);
        }
        c[v * 3] = r * (t ? t.r : 1);
        c[v * 3 + 1] = g2 * (t ? t.g : 1);
        c[v * 3 + 2] = bl * (t ? t.b : 1);
      }
      p.setAttribute('color', new THREE.BufferAttribute(c, 3));
    });
  }
  const geo = parts.length === 1 ? ring : mergeGeometries(parts, false);
  if (parts.length > 1) for (const p of parts) p.dispose();
  geo.computeBoundingSphere();

  // flatShading, which is a FIRST for this game — VISUAL-PASS.md section 1
  // notes there is none anywhere — and it is deliberate rather than an
  // oversight corrected. Everything else in the world is a hand-placed prop
  // whose facets are already its shape; this is a swept height field, and a
  // smoothed one reads as a green dome. Faceted, each plane takes its own
  // value off the 19-degree sun and the ridge line resolves into planes
  // catching the light at different angles, which is precisely the low-poly
  // landform vocabulary the rest of the game is written in.
  //
  // No preset and no surface. A tiling map at 90m is smaller than a texel and
  // the band's whole job is to be a SHAPE — see the note in materials.js's
  // header about a texture resolving to its flat mean at distance, which here
  // is not a compromise but the correct answer.
  const m = new THREE.Mesh(geo, litMaterial(white ? 0xffffff : color, { flatShading: true, vertexColors: coloured }));
  // Named so a test (and a future draw-call audit) can find it without the
  // area files having to publish it as a record — the same trick path() uses.
  m.name = 'horizonBand';
  // Never culled: the camera is always INSIDE the ring's bounding sphere, so
  // the test can only ever come back true. Saying so costs nothing and stops
  // a future reader wondering whether it should have been split up.
  m.frustumCulled = false;
  if (houseLightGeos) m.add(houseLightsMesh(houseLightGeos, salt + ROOFTOP_SALT));
  if (edge) m.add(edgeMesh(rect ? { ...edge, rect } : edge, salt, edge.avoid ?? avoid, (/** @type {number} */ x, /** @type {number} */ z) => heightAt(x, z, outOf(x, z) - inner)));
  return m;
}
