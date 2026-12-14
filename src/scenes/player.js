// Scene player: plays back a scene (shots with camera, actors, captions, skip).
// A scene is data: shots with camera stops, actor actions, and captions played as a timeline.
// The player runs the timeline, holds the cat still, handles input, and skips.
// Lives in the lazy scenes chunk.

import { createGlimpse } from '../jobs/glimpse.js';
import { createStoryFrame } from '../placestory/storyframe.js';
import { clearToasts } from '../world/guideroom.js';

/** @type {(opts: { scene: import('../types/placestory.d.ts').Scene, world: import('../types/placestory.d.ts').ScenePlayerWorld, host: import('../types/placestory.d.ts').ScenePlayerHost, hudRoot: HTMLElement, onDone?: () => void }) => { update: (dt: number) => void, skip: () => void, dispose: () => void, active: boolean } | null} */
export function createScenePlayer(/** @type {{ scene: import('../types/placestory.d.ts').Scene, world: import('../types/placestory.d.ts').ScenePlayerWorld, host: import('../types/placestory.d.ts').ScenePlayerHost, hudRoot: HTMLElement, onDone?: () => void }} */ opts) {
  const { scene, world, host, hudRoot, onDone } = opts;
  if (!scene || !world || !host || !hudRoot) return null;

  let finished = false;
  let alive = true;
  let elapsed = 0;
  const session = host.session ?? {};
  const reduced = !!host.reducedMotion;

  // Build camera path: each shot has its own duration
  const camera = world.camera;
  const p = camera.position;
  let look = { x: p.x, y: p.y, z: p.z - 6 };
  if (typeof camera.getWorldDirection === 'function') {
    const d = camera.getWorldDirection(camera.position.clone());
    if (d && Number.isFinite(d.x)) look = { x: p.x + d.x * 6, y: p.y + d.y * 6, z: p.z + d.z * 6 };
  }

  // Create glimpse for camera with per-stop durations
  const glimpseStops = scene.shots.map((/** @type {import('../types/placestory.d.ts').SceneShot} */ shot) => ({
    x: shot.cam.x,
    y: shot.cam.y,
    z: shot.cam.z,
    lookX: shot.cam.lookX,
    lookY: shot.cam.lookY,
    lookZ: shot.cam.lookZ,
    dur: shot.dur,
  }));
  const totalTime = glimpseStops.reduce((/** @type {number} */ sum, /** @type {{ dur?: number }} */ s) => sum + (s.dur ?? 1), 0);
  const path = glimpseStops.length > 0 ? createGlimpse(glimpseStops, {
    reduced,
    total: totalTime,
    still: 2.0,
    from: { pos: { x: p.x, y: p.y, z: p.z }, look },
    perStop: true,
  }) : null;

  // Create the frame
  const frame = createStoryFrame(hudRoot, {
    tv: !!document.documentElement?.classList?.contains('tv'),
    reduced
  });

  // Input handling with grace period
  const events = ['keydown', 'pointerdown', 'touchstart', 'mousedown'];
  const GRACE = 0.25;
  const down = new Set();
  let attached = false;

  const onInput = (/** @type {Event & { key?: string, repeat?: boolean }} */ e) => {
    if (e?.repeat) return;
    if (elapsed < GRACE) return;
    skip();
  };

  function attach() {
    if (attached) return;
    attached = true;
    for (const e of events) document.addEventListener(e, onInput, true);
    padScan(true);
  }

  function padScan(/** @type {boolean} */ record) {
    const pads = globalThis.navigator?.getGamepads?.();
    let fresh = false;
    if (!pads) return false;
    for (let i = 0; i < pads.length; i++) {
      const bs = pads[i]?.buttons;
      if (!bs) continue;
      for (let j = 0; j < bs.length; j++) {
        const k = i * 64 + j;
        if (bs[j]?.pressed) {
          if (!down.has(k)) {
            down.add(k);
            if (!record) fresh = true;
          }
        } else {
          down.delete(k);
        }
      }
    }
    return fresh;
  }

  function release() {
    if (attached) {
      for (const e of events) document.removeEventListener(e, onInput, true);
      attached = false;
    }
    clearToasts(document, globalThis);
    frame?.dispose?.();
    if (session) session.glimpseHold = false;
  }

  function finishNow() {
    path?.skip?.();
    end();
  }

  function skip() {
    if (!alive) return;
    finishNow();
  }

  function end() {
    if (finished) return;
    finished = true;
    alive = false;
    release();
    if (typeof onDone === 'function') onDone();
  }

  function update(/** @type {number} */ dt) {
    if (!alive) return;
    attach();
    if (padScan(false)) skip();

    elapsed += Math.max(0, dt) || 0;

    // Update camera
    if (path) {
      const r = path.tick(dt);
      camera.position.set(r.pos.x, r.pos.y, r.pos.z);
      camera.lookAt(r.look.x, r.look.y, r.look.z);
      if (r.done) end();
    }

    // Update caption from current shot
    const currentShot = scene.shots.find((/** @type {{ dur?: number, caption?: () => string }} */ s, /** @type {number} */ i) => {
      const shotStart = scene.shots.slice(0, i).reduce((/** @type {number} */ sum, /** @type {{ dur?: number }} */ shot) => sum + (shot.dur ?? 1), 0);
      const shotEnd = shotStart + (s.dur ?? 1);
      return elapsed >= shotStart && elapsed < shotEnd;
    });
    if (currentShot?.caption) {
      frame?.caption?.(currentShot.caption());
    } else {
      frame?.caption?.('');
    }
  }

  function dispose() {
    if (finished) return;
    finished = true;
    alive = false;
    release();
  }

  // Set glimpseHold at start
  if (session) session.glimpseHold = true;

  return { update, skip, dispose, get active() { return alive; } };
}
