// The world map's frame: the hand, the walk, the camera, the cat, the extras, and then a picture only when something changed
// (she moved, the camera or a gate moved, something marked the picture dirty, or an extra says it moved). The frames keep
// coming while the map is on screen; the drawing does not.
import { animateCat } from '../cat/animator.js';

/**
 * @param {{
 *   raf: (cb: (t: number) => void) => number, caf: (id: number) => void,
 *   getScene: () => ReturnType<typeof import('./scene.js').createWorldScene> | null,
 *   walker: ReturnType<typeof import('./walker.js').createWalker>,
 *   features: Pick<ReturnType<typeof import('./features.js').createFeatureHost>, 'tick'>,
 *   reduced: () => boolean,
 *   hand: (dt: number) => void,
 *   drawBar: () => void, barStale: () => boolean,
 *   sync?: () => void,
 *   positionStops: () => void,
 *   onFirstRender?: () => void }} o
 */
export function createMapLoop({ raf, caf, getScene, walker, features, reduced, hand, drawBar, barStale, sync, positionStops, onFirstRender }) {
  let rafId = 0, last = 0, running = false;
  let dirty = true;
  let wasBusy = false; // something moved last frame: its resting place still has to be drawn
  let drawn = false;

  /** She stands where the walk says, and the camera follows. */
  function applyCat() {
    const scene = getScene();
    scene?.putCat(walker.x, walker.z, walker.h, walker.yaw);
    scene?.follow(walker.x, walker.z, walker.h);
  }
  function frame(/** @type {number} */ ts) {
    rafId = 0;
    if (!running) return;
    const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016);
    last = ts;
    const scene = getScene();
    if (scene) {
      hand(dt);
      walker.tick(dt);
      applyCat();
      const cat = scene.catObject;
      if (cat?.userData?.parts) {
        try { animateCat(cat, walker.moving ? 'follow' : 'requestPet', ts / 1000, walker.moving ? 4 : 0, reduced()); } catch { /* a cat that cannot pose still stands */ }
      }
      const moved = scene.step(dt);
      if (barStale()) drawBar(); // the whole-map button follows the camera
      sync?.(); // (and the round buttons on the map)
      const busy = moved || walker.moving;
      const dirtyNow = dirty, changed = busy || wasBusy || dirtyNow;
      wasBusy = busy;
      dirty = false;
      if (busy || dirtyNow) positionStops(); // (not on the settle frame: the names rest where they always have)
      const extra = features.tick(dt, ts / 1000); // (asked every frame, whatever else moved)
      if (changed || extra) {
        scene.render(ts / 1000);
        if (!drawn) { drawn = true; onFirstRender?.(); }
      }
    }
    rafId = raf(frame);
  }
  return {
    applyCat,
    /** Something changed outside the loop: draw at the next frame. */
    invalidate() { dirty = true; },
    start() { running = true; dirty = true; if (!rafId) { last = 0; rafId = raf(frame); } },
    stop() { running = false; if (rafId) caf(rafId); rafId = 0; },
  };
}
