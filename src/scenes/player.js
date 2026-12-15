// Scene player: plays one scene (camera shots, captions, one-tap skip). It holds the cat still (session.glimpseHold) for its length and
// gives control back through one end() path, however the scene ends. Lives in the lazy scenes chunk (src/scenes/run.js loads it).
// The camera is written AFTER the follow camera each frame (afterCamera, as src/placestory/longdry/promotion.js does), never in update.
// Actor actions are not run yet: slice 1 and slice 3 play camera moves and captions only (the design's section 1.3 lists what is missing).

import { createGlimpse } from '../jobs/glimpse.js';
import { createStoryFrame } from '../placestory/storyframe.js';
import { clearToasts } from '../world/guideroom.js';
import { phrase } from '../clanphrases.js';
import { note } from '../diagnostics.js';
import { sceneTimeline, shotAt } from './validate.js';

/** @typedef {{ x: number, y: number, z: number, lookX: number, lookY: number, lookZ: number }} Pose */
/** @typedef {{ update: (dt: number) => void, afterCamera: (dt: number) => void, skip: () => void, dispose: () => void, readonly active: boolean }} Player */

const GRACE = 0.25; // s: the press that started the scene cannot skip it
const TIMEOUT = 1.5; // x the declared length: the scene ends even if its timeline never reports done

/**
 * @param {{ scene: import('../types/placestory.d.ts').Scene, world: { camera: import('three').Camera }, host: { session?: Record<string, unknown>, reducedMotion?: boolean }, hudRoot: HTMLElement, onDone?: () => void }} opts
 * @returns {Player | null}
 */
export function createScenePlayer({ scene, world, host, hudRoot, onDone }) {
  if (!scene || !world?.camera || !host || !hudRoot) return null;
  const camera = world.camera;
  const session = host.session ?? {};
  const reduced = !!host.reducedMotion;
  const doc = /** @type {Document} */ (hudRoot.ownerDocument ?? globalThis.document);

  let alive = true;
  let elapsed = 0;
  /** @type {Pose | null} */ let pose = null;
  let attached = false;
  const down = new Set();

  const timeline = sceneTimeline(scene, { reduced });
  const declared = scene.shots.reduce((sum, s) => sum + s.dur, 0);

  // The camera's own view: the drift begins where it is now.
  const p = camera.position;
  let look = { x: p.x, y: p.y, z: p.z - 6 };
  if (typeof camera.getWorldDirection === 'function') {
    const d = camera.getWorldDirection(camera.position.clone());
    if (d && Number.isFinite(d.x)) look = { x: p.x + d.x * 6, y: p.y + d.y * 6, z: p.z + d.z * 6 };
  }
  const from = { pos: { x: p.x, y: p.y, z: p.z }, look };

  // Motion: one glimpse through the shots' stops, each with its own span. Reduced motion has no drift: the camera cuts to each shot.
  const path = reduced ? null : createGlimpse(scene.shots.map((s) => ({ ...s.cam, dur: s.dur })), {
    total: declared, still: 2.0, from, perStop: true,
  });

  const frame = createStoryFrame(hudRoot, { tv: !!doc.documentElement?.classList?.contains('tv'), reduced });
  frame.hint(phrase('frame.skipHint'));

  // Every input is answered by the scene: nothing reaches the world while it plays. A fresh press after the grace is the skip.
  const events = /** @type {const} */ (['keydown', 'pointerdown', 'touchstart', 'mousedown']);
  /** @param {Event & { repeat?: boolean }} e */
  const onInput = (e) => {
    if (!alive) return;
    e.stopPropagation?.();
    if (e.repeat || elapsed < GRACE) return;
    skip();
  };

  function attach() {
    if (attached) return;
    attached = true;
    for (const ev of events) doc.addEventListener(ev, onInput, true);
    padScan(true);
  }

  /** @param {boolean} record @returns {boolean} true when a pad button was newly pressed */
  function padScan(record) {
    const pads = globalThis.navigator?.getGamepads?.();
    let fresh = false;
    if (!pads) return false;
    for (let i = 0; i < pads.length; i++) {
      const bs = pads[i]?.buttons;
      if (!bs) continue;
      for (let j = 0; j < bs.length; j++) {
        const k = i * 64 + j;
        if (bs[j]?.pressed) {
          if (!down.has(k)) { down.add(k); if (!record) fresh = true; }
        } else down.delete(k);
      }
    }
    return fresh;
  }

  function release() {
    if (attached) {
      for (const ev of events) doc.removeEventListener(ev, onInput, true);
      attached = false;
    }
    try { clearToasts(doc, globalThis); } catch { /* the toast queue is not the scene's */ }
    frame.dispose();
    session.glimpseHold = false;
  }

  /** Ends the scene once: the one path every ending takes. */
  function end() {
    if (!alive) return;
    alive = false;
    release();
    if (typeof onDone === 'function') onDone();
  }

  // A skip lands on the end state: the drift jumps to its last stop (the cat itself is never moved by a scene).
  function skip() {
    if (!alive) return;
    path?.skip?.();
    end();
  }

  function update(/** @type {number} */ dt) {
    if (!alive) return;
    try {
      attach();
      if (padScan(false)) { skip(); return; }
      elapsed += Math.max(0, dt) || 0;
      if (path) {
        const r = path.tick(dt);
        pose = r.pos && r.look ? { x: r.pos.x, y: r.pos.y, z: r.pos.z, lookX: r.look.x, lookY: r.look.y, lookZ: r.look.z } : pose;
        if (r.done) { end(); return; }
      } else {
        const shot = scene.shots[shotAt(timeline, elapsed)];
        const c = shot.cam;
        pose = { x: c.x, y: c.y, z: c.z, lookX: c.lookX, lookY: c.lookY, lookZ: c.lookZ };
        if (elapsed >= timeline.total) { end(); return; }
      }
      if (elapsed > declared * TIMEOUT + 1) { end(); return; }
      const shot = scene.shots[shotAt(timeline, elapsed)];
      const text = typeof shot?.caption === 'function' ? shot.caption() : '';
      frame.caption(typeof text === 'string' ? text : '');
    } catch (err) {
      note('scene', err);
      end();
    }
  }

  // Written after the follow camera, once per frame, while the scene plays.
  function afterCamera(/** @type {number} */ _dt) {
    if (!alive || !pose) return;
    camera.position.set(pose.x, pose.y, pose.z);
    camera.lookAt(pose.lookX, pose.lookY, pose.lookZ);
  }

  function dispose() {
    if (!alive) return;
    alive = false;
    release();
  }

  session.glimpseHold = true;
  return { update, afterCamera, skip, dispose, get active() { return alive; } };
}
