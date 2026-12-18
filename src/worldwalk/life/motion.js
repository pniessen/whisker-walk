// The map's small movements: the landmarks' parts (parts.js), the clouds and gulls (sky.js) and the foam round the land
// (waves.js). It asks for a picture 30 times a second (15 on a slow device), never more; drops to 15, then to still, when the
// pictures come slowly; and comes to rest after a minute with nobody touching the map, until a hand or the view moves again.
// While it draws, it marks the map's root (data-wwm-paced) so the map's own idle redraw (sway.js) stands down: the cat and the
// gem are then drawn at this pace too. Reduced motion: everything stands at rest and there are no birds. A map style (the board)
// is a table-top picture with no moving parts and no coast: nothing is added to it.
import { createFramePacer } from '../../render/adaptive.js';
import { motionFor, phaseOf, putStill } from './parts.js';
import { createSky } from './sky.js';
import { createWaves } from './waves.js';

export const CALM_AFTER_S = 60;
export const SLOW_FRAME_S = 0.045;
export const SLOW_FOR_S = 3;
const GAP_S = 0.25; // longer than this is a tab put away, not a slow picture
const PACED = 'data-wwm-paced';
const WAKES = ['pointerdown', 'pointermove', 'wheel', 'click', 'focusin'];

/**
 * When to move, and by how much. `step(t)` once a frame (t in seconds) answers the seconds the movement goes on by: 0 means
 * "not this frame". `stir()` says a hand is there.
 * @param {{ lite?: boolean }} [o]
 */
export function createPace({ lite = false } = {}) {
  let fps = lite ? 15 : 30;
  let pacer = createFramePacer({ frameMs: 1000 / fps });
  let last = /** @type {number | null} */ (null), moved = /** @type {number | null} */ (null), slowSince = /** @type {number | null} */ (null);
  let idle = 0, asked = false;
  /** One step down: 30 to 15, 15 to still. */
  function slower() {
    fps = fps > 15 ? 15 : 0;
    if (fps) pacer = createFramePacer({ frameMs: 1000 / fps });
    slowSince = null;
  }
  return {
    get fps() { return fps; },
    get calm() { return idle >= CALM_AFTER_S; },
    /** Moving at all (not too slow a device, not resting). */
    get live() { return fps > 0 && idle < CALM_AFTER_S; },
    stir() { idle = 0; },
    /** The map came back on screen. */
    reset() { last = moved = slowSince = null; idle = 0; asked = false; pacer.reset(); },
    step(/** @type {number} */ t) {
      const gap = last === null || t < last ? 0 : t - last;
      last = t;
      // only a frame that drew for us says how long drawing takes
      if (asked && gap > 0 && gap < GAP_S) {
        if (gap <= SLOW_FRAME_S) slowSince = null;
        else { slowSince ??= t - gap; if (t - slowSince >= SLOW_FOR_S) slower(); }
      }
      asked = false;
      idle += Math.min(gap, GAP_S);
      if (!(fps > 0 && idle < CALM_AFTER_S)) { moved = null; return 0; }
      if (!pacer.due(t * 1000)) return 0;
      const by = moved === null ? 1 / fps : Math.min(GAP_S, Math.max(0, t - moved));
      moved = t;
      asked = true;
      return by;
    },
  };
}

/** The landmarks' parts that move, as the picture has them now. @param {import('../sceneapi.js').WorldSceneApi} scene */
function movingParts(scene) {
  const out = [];
  for (const [id, mesh] of scene.parts) {
    const move = motionFor(id), rest = scene.partRest(id);
    if (move && rest) out.push({ mesh, rest, move, phase: phaseOf(id) });
  }
  return out;
}

/** Anything a hand does on the map wakes it; returns the undoing. */
function listen(/** @type {HTMLElement} */ root, /** @type {() => void} */ stir) {
  const doc = root?.ownerDocument;
  for (const type of WAKES) root?.addEventListener?.(type, stir, { passive: true });
  doc?.addEventListener?.('keydown', stir);
  return () => {
    for (const type of WAKES) root?.removeEventListener?.(type, stir);
    doc?.removeEventListener?.('keydown', stir);
  };
}

/** @param {import('../features.js').FeatureCtx} ctx @returns {import('../features.js').Feature} */
export function createMotion(ctx) {
  const scene = ctx.scene;
  if (!scene || scene.style) return {};
  const sky = createSky({ lite: ctx.lite });
  const waves = scene.coast ? createWaves(scene.coast) : null;
  scene.add(sky.group);
  if (waves) scene.add(waves.group);
  const pace = createPace({ lite: ctx.lite });
  const unlisten = listen(ctx.root, pace.stir);
  let parts = /** @type {ReturnType<typeof movingParts>} */ ([]);
  let clock = 0;
  let still = false; // reduced motion is holding everything at rest
  let paced = false;
  let seenX = NaN, seenY = NaN;

  const mark = (/** @type {boolean} */ on) => {
    if (on === paced) return;
    paced = on;
    if (on) ctx.root?.setAttribute?.(PACED, ''); else ctx.root?.removeAttribute?.(PACED);
  };
  function pose() {
    for (const p of parts) p.move(p.mesh, p.rest, clock, p.phase);
    sky.pose(clock);
    waves?.pose(clock);
  }
  function rest() {
    for (const p of parts) putStill(p.mesh, p.rest);
    sky.pose(0);
    waves?.still();
  }
  /** Reduced motion may have changed: stand everything at rest, or let it go again. True when the picture changed. */
  function settle() {
    const reduced = ctx.reduced();
    if (reduced === still) return false;
    still = reduced;
    sky.setBirds(!still);
    if (still) rest(); else pose();
    return true;
  }

  return {
    tick(_dt, t) {
      const faded = sky.fade(scene.cam.zoomT);
      const settled = settle();
      if (still) { mark(false); return faded || settled; }
      const by = pace.step(t);
      mark(pace.live);
      if (by) { clock += by; pose(); }
      return faded || settled || by > 0;
    },
    update() { // (the picture was built again: its parts are new meshes, at rest)
      parts = movingParts(scene);
      settle();
      if (!still) for (const p of parts) p.move(p.mesh, p.rest, clock, p.phase);
    },
    placed(project) { // the view moved (a walk, a zoom, a look round): a point of the map lands somewhere new on the screen
      const at = project(92, 46, 0);
      if (!at) return;
      if (Math.abs(at.x - seenX) > 0.5 || Math.abs(at.y - seenY) > 0.5) pace.stir();
      seenX = at.x; seenY = at.y;
    },
    intents() { pace.stir(); },
    attach() { pace.reset(); },
    detach() { mark(false); },
    dispose() {
      mark(false);
      unlisten();
      scene.remove(sky.group);
      sky.dispose();
      if (waves) { scene.remove(waves.group); waves.dispose(); }
      parts = [];
    },
  };
}
