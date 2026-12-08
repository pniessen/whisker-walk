// =============================================================================
// CAMERA ZOOM — how far behind the cat the chase camera sits.
//
// WHY. The older playtester asked for "a zoom in/out feature that is
// easier to use". The game had no camera zoom at all, so the kids were
// pinch-zooming the browser page instead. A farther view also helps them see
// where they are in an area.
//
// NOT THE ZOOMIES. player.js's `zoom`/`zooming` is the sprint burst; this file
// is only the camera distance. Everything here is called "camera zoom" or
// "zoom step" to keep the two apart.
//
// STEPS, NOT A SLIDER. Four fixed steps are easier for a kid than a free
// slider: every press of +, −, a wheel notch or a pinch moves exactly one step.
// Step 1 is the camera the game always had (4.5 m back, 2.2 m up), so anyone
// who never touches zoom sees exactly today's view. The height grows faster
// than the distance, so the far view tilts down over the area rather than
// looking along the ground at a tiny cat.
//
// PURELY LOCAL. Nothing here goes on the wire and nothing draws from the
// seeded walkRng: the camera is the one player's own view of a shared world.
// The chosen step is remembered per device in settings.js, not in the save.
//
// No three.js import on purpose: settings.js reads the step range from here,
// and settings.js must stay loadable without the renderer.
// =============================================================================

// close → far. dist and height are the two arguments catcam.js's
// cameraOffset(yaw, pitch, dist, height) already takes.
export const ZOOM_STEPS = Object.freeze([
  Object.freeze({ dist: 3.0, height: 1.5 }),
  Object.freeze({ dist: 4.5, height: 2.2 }), // today's camera, unchanged
  Object.freeze({ dist: 7.0, height: 3.8 }),
  Object.freeze({ dist: 11.0, height: 6.5 }),
]);
export const DEFAULT_ZOOM_STEP = 1;
export const MAX_ZOOM_STEP = ZOOM_STEPS.length - 1;
// The den is a 16 x 16 room. At the default step the camera already reaches
// the walls when the cat stands against one, so the den never goes farther
// than that: zooming out indoors would only put the camera behind a wall.
export const DEN_MAX_ZOOM_STEP = DEFAULT_ZOOM_STEP;

// Any input (a stored setting, a stale number, junk) → a whole step inside
// 0..max. Junk becomes the default step rather than the nearest end, so a
// corrupt setting gives today's camera.
export function clampZoomStep(/** @type {unknown} */ step, max = MAX_ZOOM_STEP) {
  const top = Number.isInteger(max) ? Math.min(Math.max(max, 0), MAX_ZOOM_STEP) : MAX_ZOOM_STEP;
  if (typeof step !== 'number' || !Number.isFinite(step)) return Math.min(DEFAULT_ZOOM_STEP, top);
  return Math.min(Math.max(Math.round(step), 0), top);
}

// Places that stop short of the farthest step. The Crystal Cave's dome is 9 m over its floor at its lowest and step 3 reaches about that high, so the
// cave stops at step 2 (advisor answer 2, docs/superpowers/plans/2026-11-26-crystal-cave.md). Every other place is the full range.
// The Treehouse village stops at step 2 too: step 3 would put the camera about 12 m up over the Crown deck, among the leaves (plan section 2.6; no `ground.ceil`).
export const ZOOM_CAPPED_AREAS = Object.freeze({ den: DEN_MAX_ZOOM_STEP, upstairs: DEN_MAX_ZOOM_STEP, playroom: DEN_MAX_ZOOM_STEP, crystal: 2, treehouse: 2 }); // (the den's Upstairs rooms are smaller than the den)

// The farthest step allowed in an area. Takes the area's id; `true` still means the den (the old boolean).
export function maxZoomStep(/** @type {unknown} */ area) {
  if (area === true) return DEN_MAX_ZOOM_STEP;
  return typeof area === 'string' && Object.hasOwn(ZOOM_CAPPED_AREAS, area) ? ZOOM_CAPPED_AREAS[/** @type {keyof typeof ZOOM_CAPPED_AREAS} */ (area)] : MAX_ZOOM_STEP;
}

// level is a float step index (the camera eases through the in-between
// values). Returns the distance and height for it, interpolated linearly
// between neighbouring steps and clamped at both ends. Pass `out` to have it
// written into a reused object (player.update does, every frame).
export function zoomView(/** @type {unknown} */ level, out = { dist: 0, height: 0 }) {
  const l = typeof level === 'number' && Number.isFinite(level)
    ? Math.min(Math.max(level, 0), MAX_ZOOM_STEP)
    : DEFAULT_ZOOM_STEP;
  const i = Math.min(Math.floor(l), MAX_ZOOM_STEP - 1);
  const f = l - i;
  const a = ZOOM_STEPS[i];
  const b = ZOOM_STEPS[i + 1];
  out.dist = a.dist + (b.dist - a.dist) * f;
  out.height = a.height + (b.height - a.height) * f;
  return out;
}

// Exponential ease toward the target step. 12/s puts the camera ~95% of the
// way there in a quarter of a second, which is the feel asked for: quick
// enough that a press feels instant, slow enough to see the camera move.
// reducedMotion jumps straight there, like every other camera-ish motion in
// the game under that setting.
const EASE_RATE = 12;
export function easeZoomLevel(/** @type {number | null | undefined} */ level, /** @type {number} */ target, /** @type {number} */ dt, reducedMotion = false) {
  if (reducedMotion || typeof level !== 'number' || !Number.isFinite(level)) return target;
  const k = 1 - Math.exp(-EASE_RATE * Math.max(dt, 0));
  const next = level + (target - level) * k;
  return Math.abs(target - next) < 0.01 ? target : next;
}

// Gorge part 3, ruling C4: under a ceiling (a cave or a den) the camera comes
// in close and low. caveView eases a zoom view toward CAVE_VIEW by `blend`
// (0 outside, 1 under the ceiling; player.js eases it), taking the smaller of
// each value and the step's own, so it never widens a closer step: step 0's
// own 3.0 / 1.5 are capped to 2.4 / 0.9 as well. Writes into `out` (which may
// be `view` itself) and allocates nothing.
export const CAVE_VIEW = Object.freeze({ dist: 2.4, height: 0.9 });
export function caveView(/** @type {{ dist: number, height: number }} */ view, /** @type {number} */ blend, out = /** @type {{ dist: number, height: number }} */ ({})) {
  const d = view.dist;
  const h = view.height;
  out.dist = d + (Math.min(d, CAVE_VIEW.dist) - d) * blend;
  out.height = h + (Math.min(h, CAVE_VIEW.height) - h) * blend;
  return out;
}

// --- controls ---------------------------------------------------------------
// Direction convention everywhere: -1 is "zoom in" (closer, smaller step),
// +1 is "zoom out" (farther). + means in, as on every map app.

// Keyboard: the characters + / = zoom in and - zooms out. Matched on e.key
// first, so a German or French layout (where + and - sit on other physical
// keys) works; e.code is the fallback for the US positions and the numpad.
// Nothing else in the game binds these (main.js uses E V M T C Space, digits
// for chat, Enter, Escape).
export function keyZoomDir(/** @type {string} */ key, /** @type {string} */ code) {
  if (key === '+' || key === '=') return -1;
  if (key === '-') return 1;
  if (code === 'Equal' || code === 'NumpadAdd') return -1;
  if (code === 'Minus' || code === 'NumpadSubtract') return 1;
  return 0;
}

// Touch buttons (touchui.js's zoom pair) report these action names.
export function zoomActionDir(/** @type {string} */ name) {
  if (name === 'zoomIn') return -1;
  if (name === 'zoomOut') return 1;
  return 0;
}

// Mouse wheel. ONE GESTURE, ONE STEP. A trackpad flick is a stream of small
// deltas followed by a long momentum tail; a mouse notch is one event, which
// on some mice and browsers is well under 100 px. So wheel input is grouped
// into gestures: a gesture is a run of events with no gap longer than
// WHEEL_GAP_MS between them, and the gap is measured from the LATEST event,
// so a momentum tail that keeps arriving keeps its gesture open however long
// it lasts. Each gesture fires one step, as soon as it has added up to
// WHEEL_MIN px (enough to ignore a resting finger's 1-2 px twitches), and
// nothing more until the stream pauses. Slow notches more than WHEEL_GAP_MS
// apart are separate gestures and step once each; a fast spin of the wheel is
// one gesture and steps once, which suits a kid better than racing through
// all four steps. deltaMode 1 (lines, Firefox) and 2 (pages) are converted to
// pixels first. Scrolling up (negative deltaY) zooms in, as in map apps; a
// Mac trackpad pinch arrives as ctrl+wheel with the same sign convention.
const WHEEL_MIN = 30;
const WHEEL_GAP_MS = 200;
export function createWheelStepper() {
  let acc = 0;
  let lastT = -Infinity;
  let fired = false;
  return function onWheel(/** @type {number} */ deltaY, /** @type {number} */ deltaMode, /** @type {number} */ now) {
    const px = deltaMode === 1 ? deltaY * 40 : deltaMode === 2 ? deltaY * 400 : deltaY;
    if (typeof px !== 'number' || !Number.isFinite(px)) return 0;
    if (now - lastT > WHEEL_GAP_MS) {
      acc = 0;
      fired = false;
    }
    lastT = now;
    if (fired) return 0;
    acc += px;
    if (Math.abs(acc) < WHEEL_MIN) return 0;
    fired = true;
    return acc < 0 ? -1 : 1;
  };
}

// Two-finger pinch. Each time the finger spread changes by 30% from where the
// last step fired, one step fires: fingers apart zooms in (closer), together
// zooms out — the same way a photo or a map pinches. The baseline resets on
// every step so a long pinch walks through the steps one at a time.
const PINCH_RATIO = 1.3;
export function createPinchTracker() {
  let base = 0;
  return {
    start(/** @type {number} */ dist) { base = dist > 0 ? dist : 0; },
    move(/** @type {number} */ dist) {
      if (!(base > 0) || !(dist > 0)) return 0;
      const r = dist / base;
      if (r >= PINCH_RATIO) { base = dist; return -1; }
      if (r <= 1 / PINCH_RATIO) { base = dist; return 1; }
      return 0;
    },
  };
}

// The one place a step changes: keys, wheel, buttons and pinch all call
// step(dir). It reads and writes the remembered step in settings and hands the
// player the new target. In the den the step is capped; pushing past the cap
// calls onCapped (main.js shows a short toast) so a kid knows the button
// worked and the room is simply too small. The toast is throttled to one per
// CAPPED_TOAST_MS, so a held pinch-out cannot stack a column of them.
const CAPPED_TOAST_MS = 2500;
export function createZoomControl(/** @type {{ settings: { get(key: 'cameraZoom'): number, set(key: 'cameraZoom', v: number): unknown }, player: { setCameraZoom(step: number): unknown }, isDen?: () => unknown, area?: (() => string | boolean | undefined) | null, onCapped?: () => void, now?: () => number }} */ {
  settings, player, isDen = () => false, area = /** @type {(() => string | boolean | undefined) | null} */ (null), onCapped = () => {}, now = () => Date.now(),
}) {
  let lastCapped = -Infinity;
  return {
    step(/** @type {number} */ dir) {
      if (dir !== -1 && dir !== 1) return null;
      const max = maxZoomStep(area ? area() : !!isDen());
      const cur = clampZoomStep(settings.get('cameraZoom'), max);
      const next = clampZoomStep(cur + dir, max);
      if (next === cur) {
        if (dir > 0 && max < MAX_ZOOM_STEP) {
          const t = now();
          if (t - lastCapped >= CAPPED_TOAST_MS) {
            lastCapped = t;
            onCapped();
          }
        }
        return cur;
      }
      settings.set('cameraZoom', next);
      player.setCameraZoom(next);
      return next;
    },
  };
}

// --- camera safety ----------------------------------------------------------
// The game has no camera collision: the default camera has always been free to
// poke into a house when the cat backs against one. Zooming out must not make
// that worse, so beyond the default distance three rules apply. None of them
// ever pulls the camera closer than the default distance, which keeps every
// step at or inside the default byte-identical to the shipped camera.
//
//  1. Area edge. The default camera can sit up to its own 4.5 m outside the
//     walkable bounds (the cat at the edge, camera behind it), so that is the
//     margin: a far camera is held to the same box, never farther out over the
//     ridges and sea beyond the map.
//  2. Buildings. Colliders are circles with no height, so a footprint is the
//     best "building" test there is. Only big footprints count (r >= 1.9:
//     houses, warehouses, billboards, cliffs, containers); cars, benches and
//     crates are short and the camera rides over them. The whole cat→camera
//     SEGMENT is tested, not just the camera point: if it enters a footprint,
//     the camera is pulled in to just before the entry point. Testing only
//     the end point let a house sit wholly between cat and camera with no
//     pull, then snapped the camera through it as the end point entered.
//     A footprint the cat itself stands in (a perched cat on a roof) is
//     ignored, or the camera would collapse onto the cat.
//  3. Ground. The camera never goes below 0.5 m (player.js).
//
// CONTINUITY. A segment that first touches a circle at a tangent would make
// the limit jump from the full length to the tangent point in one frame. So
// each footprint also has a SOFT_EDGE band outside it: while the line passes
// within that band, the limit slides linearly from the full length (at the
// band's outer edge) down to the tangent point (at the footprint's edge),
// where the exact entry point takes over — the same value, so there is no
// step. player.js eases what is left and holds briefly before letting the
// camera back out, so grazing an edge does not flicker.
//
// Returns the scale (0..1] to apply to the whole offset, so the camera slides
// along its own line toward the cat and keeps its viewing angle. Arguments
// are positional and nothing is allocated: this runs every frame.
export const BIG_COLLIDER_R = 1.9;
const EDGE_MARGIN = ZOOM_STEPS[DEFAULT_ZOOM_STEP].dist;
const CLEARANCE = 0.4;
const SOFT_EDGE = 1.5;
export const MIN_CAMERA_Y = 0.5;

// Shrinks scale s so that c + o*s stays inside [lo, hi] on one axis.
function limitAxis(/** @type {number} */ s, /** @type {number} */ c, /** @type {number} */ o, /** @type {number} */ lo, /** @type {number} */ hi) {
  const p = c + o * s;
  if (p > hi && o > 0) return Math.min(s, (hi - c) / o);
  if (p < lo && o < 0) return Math.min(s, (lo - c) / o);
  return s;
}

export function cameraPullScale(/** @type {import('./types/nia15c.js').XZ} */ cat, /** @type {import('./types/nia15c.js').XZ} */ off, /** @type {number} */ dist, /** @type {readonly unknown[] | null=} */ colliders, /** @type {import('./types/nia15c.js').Bounds | null=} */ bounds) {
  const defDist = ZOOM_STEPS[DEFAULT_ZOOM_STEP].dist;
  if (!(dist > defDist)) return 1;
  const minScale = defDist / dist;
  let s = 1;
  const ox = off.x;
  const oz = off.z;
  if (bounds) {
    s = limitAxis(s, cat.x, ox, bounds.minX - EDGE_MARGIN, bounds.maxX + EDGE_MARGIN);
    s = limitAxis(s, cat.z, oz, bounds.minZ - EDGE_MARGIN, bounds.maxZ + EDGE_MARGIN);
  }
  const len = Math.hypot(ox, oz);
  if (len > 1e-6 && colliders) {
    const ux = ox / len;
    const uz = oz / len;
    for (let i = 0; i < colliders.length; i++) {
      const c = /** @type {import('./types/nia15c.js').Disc} */ (colliders[i]);
      if (!(c && c.r >= BIG_COLLIDER_R)) continue;
      const cx = c.x - cat.x;
      const cz = c.z - cat.z;
      if (cx * cx + cz * cz <= c.r * c.r) continue; // cat is on/in it (perched)
      const along = cx * ux + cz * uz; // metres along the line to the centre's foot
      if (along <= 0) continue; // behind the cat
      const side = Math.abs(cx * uz - cz * ux); // metres from the line to the centre
      let limit; // metres along the line the camera may go
      if (side < c.r) limit = along - Math.sqrt(c.r * c.r - side * side) - CLEARANCE;
      else if (side < c.r + SOFT_EDGE) {
        const f = (side - c.r) / SOFT_EDGE; // 0 at the footprint, 1 at the band's edge
        limit = (along - CLEARANCE) + (len - (along - CLEARANCE)) * f;
      } else continue;
      if (limit < len) s = Math.min(s, limit / len);
    }
  }
  return Math.min(1, Math.max(minScale, s));
}

// Gorge part 1, ruling R8: the camera keeps out of rock and under ceilings.
// Only on raised ground (player.js calls it behind `!ground.flat`).
//
// The camera goes on the segment from the cat's look point L to the wanted
// camera position W, at L + f*(W - L). This finds f: it marches ROCK_SAMPLES
// samples from L toward W, and at the first bad one (below ground.y +
// CAM_ROCK_CLEAR, or above ground.ceil - CAM_CEIL_CLEAR) bisects ROCK_BISECT
// times between the last good sample and it, so f moves continuously as the
// cat walks rather than in twelfths. cameraRockFraction never brings the
// camera nearer than MIN_CAM_DIST to L; cameraClearFraction is the same march
// without that floor, for player.js, which keeps MIN_CAM_DIST by rising
// instead of going on into the rock. Allocate nothing: they run every frame.
export const CAM_ROCK_CLEAR = 0.35;
export const CAM_CEIL_CLEAR = 0.3;
export const MIN_CAM_DIST = 0.3;
const ROCK_SAMPLES = 12;
// R8 asked for 5 bisections. Near a rim that leaves the clear point quantised
// to 1/384 of the segment (~3 cm at the far zoom), which made the camera jitter
// 1-2 cm a frame right behind her head; 12 bring it under a millimetre. Only
// raised ground pays for them.
const ROCK_BISECT = 12;

function camBad(/** @type {import('./types/nia15c.js').XYZ} */ look, /** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ dz, /** @type {number} */ t, /** @type {import('./types/nia15c.js').Ground} */ ground) {
  const x = look.x + dx * t;
  const y = look.y + dy * t;
  const z = look.z + dz * t;
  // (an area's camera ground may also name a pit the camera must not climb out of: the Old House's cellar, world/housecamera.js)
  return y < ground.y(x, z) + CAM_ROCK_CLEAR || y > ground.ceil(x, z) - CAM_CEIL_CLEAR || (ground.pit !== undefined && ground.pit(look, look.y + dy, x, z));
}

export function cameraClearFraction(/** @type {import('./types/nia15c.js').XYZ} */ look, /** @type {import('./types/nia15c.js').XYZ} */ wanted, /** @type {import('./types/nia15c.js').Ground} */ ground) {
  if (ground.flat) return 1;
  const dx = wanted.x - look.x;
  const dy = wanted.y - look.y;
  const dz = wanted.z - look.z;
  let good = 0;
  for (let i = 1; i <= ROCK_SAMPLES; i++) {
    const t = i / ROCK_SAMPLES;
    if (camBad(look, dx, dy, dz, t, ground)) {
      let bad = t;
      for (let k = 0; k < ROCK_BISECT; k++) {
        const m = (good + bad) / 2;
        if (camBad(look, dx, dy, dz, m, ground)) bad = m;
        else good = m;
      }
      return good;
    }
    good = t;
  }
  return 1;
}

export function cameraRockFraction(/** @type {import('./types/nia15c.js').XYZ} */ look, /** @type {import('./types/nia15c.js').XYZ} */ wanted, /** @type {import('./types/nia15c.js').Ground} */ ground) {
  if (ground.flat) return 1;
  const dx = wanted.x - look.x;
  const dy = wanted.y - look.y;
  const dz = wanted.z - look.z;
  const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (!(len > MIN_CAM_DIST)) return 1;
  return Math.max(MIN_CAM_DIST / len, cameraClearFraction(look, wanted, ground));
}
