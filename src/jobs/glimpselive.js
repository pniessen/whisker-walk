// The opening glimpse, live (place jobs, Task 9). While it runs the camera
// drifts through the job's stops and the job's one-line premise shows as a
// caption (#hud-job-caption). Any key, pointer, touch or pad button skips it.
// Lives in the lazy jobs chunk.
//
// HOW IT HOLDS THE GAME. Like the fight camera (src/fightcam.js) it writes the
// camera AFTER player.update has placed the follow camera each frame, so the
// caller runs update(dt) there; once it is done it simply stops writing and the
// follow rig is back next frame. The cat stands still through session.glimpseHold
// (game/avatar.js sets speedFactor 0 on it, as for a fight or a perch).
import { createGlimpse } from './glimpse.js';
import { ensureJobStyle } from './jobbox.js';
import { placeBelow, clearToasts } from '../world/guideroom.js';
import { phrase } from '../clanphrases.js';

const FADE_OUT = 0.5; // seconds before the end the caption starts to fade
const CSS = `
#hud-job-caption {
  position: absolute; left: 50%; top: calc(max(16px, env(safe-area-inset-top)) + 64px); transform: translateX(-50%);
  width: max-content; max-width: min(520px, calc(100vw - 48px)); text-align: center; pointer-events: none;
  background: rgba(20,26,38,0.6); border-radius: 12px; padding: 8px 14px; font-size: 18px; font-weight: 700;
  text-shadow: 0 1px 1px rgba(0,0,0,0.6); overflow-wrap: anywhere; opacity: 0; transition: opacity 0.5s ease;
}
#hud-job-caption.on { opacity: 1; }
#hud-job-caption.reduced { transition: none; }
html.tv #hud-job-caption { top: calc(var(--tv-s, 1) * 76px); font-size: calc(32px * var(--tv-s, 1)); max-width: calc(900px * var(--tv-s, 1)); padding: calc(10px * var(--tv-s, 1)) calc(22px * var(--tv-s, 1)); border-radius: calc(16px * var(--tv-s, 1)); }

#hud-preview-frame{inset:0;position:fixed;pointer-events:none;z-index:100}#hud-preview-frame-top,#hud-preview-frame-bottom{position:absolute;width:100%;background:rgba(32,24,16,.85);opacity:0;animation:fadeIn 0.4s ease-out forwards}#hud-preview-frame-top{top:0;height:10%}#hud-preview-frame-bottom{bottom:0;height:10%;animation-delay:.1s}#hud-preview-frame-top.reduced,#hud-preview-frame-bottom.reduced{animation:none;opacity:1}@media(max-height:500px){#hud-preview-frame-top,#hud-preview-frame-bottom{height:6%}}@keyframes fadeIn{to{opacity:1}}#hud-preview-title{position:absolute;top:50%;left:50%;translate:-50% -50%;color:#e8dcc0;font-weight:700;font-size:clamp(14px,3vw,20px);opacity:0;animation:fadeIn 0.3s ease-out 0.3s forwards;text-align:center;white-space:nowrap}#hud-preview-title.reduced{animation:none;opacity:1}#hud-preview-skip{position:absolute;bottom:50%;left:50%;translate:-50% 50%;color:#c0b8a8;font-size:clamp(12px,2.5vw,16px);opacity:0;animation:fadeIn 0.3s ease-out 0.5s forwards;text-align:center;white-space:nowrap}#hud-preview-skip.reduced{animation:none;opacity:1}#hud-preview-frame.closing #hud-preview-frame-top,#hud-preview-frame.closing #hud-preview-frame-bottom,#hud-preview-frame.closing #hud-preview-title,#hud-preview-frame.closing #hud-preview-skip{animation:none;opacity:0}
`;

const FALLBACK_REACH = 6; // metres ahead of the camera for the starting look target

export function createGlimpseLive(/** @type {{ camera: import('three').Camera, hudRoot?: HTMLElement, premise?: string, caption?: boolean, stops?: Parameters<typeof createGlimpse>[0], reduced?: boolean, session?: { glimpseHold?: boolean } | null, onDone?: (() => void) | null, total?: number, still?: number, grace?: number, title?: string | null, skipHint?: boolean }} */ { camera, hudRoot, premise, caption: wantCaption = true, stops, reduced = false, session = null, onDone = null, total = 3.0, still = 2.0, grace = 0.25, title = null, skipHint = true } = /** @type {{ camera: import('three').Camera }} */ ({})) {
  const doc = hudRoot?.ownerDocument ?? globalThis.document;
  let finished = false;
  let alive = true;
  let elapsed = 0;
  let frame = /** @type {HTMLElement | null} */ (null);

  // Start from where the player's view is.
  const p = camera.position;
  let look = { x: p.x, y: p.y, z: p.z - FALLBACK_REACH };
  if (typeof camera.getWorldDirection === 'function') {
    const d = camera.getWorldDirection(camera.position.clone());
    if (d && Number.isFinite(d.x)) look = { x: p.x + d.x * FALLBACK_REACH, y: p.y + d.y * FALLBACK_REACH, z: p.z + d.z * FALLBACK_REACH };
  }
  const path = createGlimpse(/** @type {NonNullable<typeof stops>} */ (stops), { reduced, total, still, from: { pos: { x: p.x, y: p.y, z: p.z }, look } });
  const span = reduced ? still : total;

  let caption = /** @type {HTMLElement | null} */ (null);
  // (caption: false is a step's own glance: the camera only)
  if (hudRoot && premise && wantCaption) {
    ensureJobStyle(hudRoot, CSS);
    caption = doc.createElement('div');
    caption.id = 'hud-job-caption';
    caption.className = reduced ? 'reduced' : '';
    caption.textContent = premise;
    hudRoot.appendChild(caption);
    hudRoot.classList?.add('job-glimpse'); // the job box's own heading is the same words: it waits while the caption shows
    if (reduced) caption.classList.add('on');
    else { void caption.offsetWidth; caption.classList.add('on'); } // flush style first so the fade-in runs
  }

  // the preview frame: letterbox bars and title banner
  if ((title || skipHint) && hudRoot) {
    ensureJobStyle(hudRoot, CSS);
    const frameRoot = hudRoot || doc.getElementById('hud') || doc.body;
    frame = doc.createElement('div');
    frame.id = 'hud-preview-frame';
    frame.className = reduced ? 'reduced' : '';

    const top = doc.createElement('div');
    top.id = 'hud-preview-frame-top';
    top.className = reduced ? 'reduced' : '';
    frame.appendChild(top);

    const bottom = doc.createElement('div');
    bottom.id = 'hud-preview-frame-bottom';
    bottom.className = reduced ? 'reduced' : '';
    frame.appendChild(bottom);

    if (title) {
      const titleEl = doc.createElement('div');
      titleEl.id = 'hud-preview-title';
      titleEl.className = reduced ? 'reduced' : '';
      titleEl.textContent = title;
      top.appendChild(titleEl);
    }

    if (skipHint) {
      const skipEl = doc.createElement('div');
      skipEl.id = 'hud-preview-skip';
      skipEl.className = reduced ? 'reduced' : '';
      skipEl.textContent = phrase('frame.skipHint');
      bottom.appendChild(skipEl);
    }

    frameRoot.appendChild(frame);
  }

  // it stands under whatever is at the top (the badges, the place's name), and a phone's toasts under it (world/guideroom.js)
  let placeIn = 0;
  const place = () => {
    if (!caption) return;
    const tv = !!doc.documentElement?.classList?.contains?.('tv');
    placeBelow(caption, doc, doc.defaultView ?? undefined);
    clearToasts(doc, doc.defaultView ?? undefined, tv);
  };
  if (session) session.glimpseHold = true;

  const events = ['keydown', 'pointerdown', 'touchstart', 'mousedown'];
  // The input that started the walk must not skip it: every input is ignored for a short grace (keys and pointers alike), and an autorepeating
  // key never counts. The listeners (and the pad's baseline) are attached on the FIRST update(), which only runs once the walk is engaged:
  // the key or button that started the walk can then never reach them (it is long up, or inside the grace).
  const GRACE = grace;
  const onInput = (/** @type {Event & { key?: string, repeat?: boolean }} */ e) => {
    if (e?.repeat) return;
    if (elapsed < GRACE) return;
    skip();
  };
  let attached = false;
  function attach() {
    if (attached) return;
    attached = true;
    for (const e of events) doc?.addEventListener?.(e, onInput, true);
    padScan(true);
  }

  function release() {
    if (attached) for (const e of events) doc?.removeEventListener?.(e, onInput, true);
    attached = false;
    if (caption) { caption.remove(); caption = null; clearToasts(doc, doc?.defaultView ?? undefined); }
    if (frame) {
      if (reduced) { frame.remove(); frame = null; } else {
        frame.classList.add('closing');
        setTimeout(() => { frame?.remove(); frame = null; }, 400);
      }
    }
    hudRoot?.classList?.remove('job-glimpse');
    if (session) session.glimpseHold = false;
  }
  function finish() {
    if (finished) return;
    finished = true;
    alive = false;
    release();
    if (typeof onDone === 'function') onDone();
  }
  // Buttons already down at construction (the one that dismissed the card) do not count until released; only a fresh up-to-down press skips.
  const down = new Set();
  function padScan(/** @type {boolean} */ record) {
    const pads = globalThis.navigator?.getGamepads?.();
    let fresh = false;
    if (!pads) return false;
    for (let i = 0; i < pads.length; i++) {
      const bs = pads[i]?.buttons;
      if (!bs) continue;
      for (let j = 0; j < bs.length; j++) {
        const k = i * 64 + j;
        if (bs[j]?.pressed) { if (!down.has(k)) { down.add(k); if (!record) fresh = true; } } else down.delete(k);
      }
    }
    return fresh;
  }
  function skip() { path.skip(); }
  function put(/** @type {ReturnType<ReturnType<typeof createGlimpse>['tick']>} */ r) {
    camera.position.set(r.pos.x, r.pos.y, r.pos.z);
    camera.lookAt(r.look.x, r.look.y, r.look.z);
  }

  function update(/** @type {number} */ dt) {
    if (!alive) return;
    attach();
    if (padScan(false)) path.skip();
    const r = path.tick(dt);
    elapsed += Math.max(0, dt) || 0;
    if (r.done) { finish(); return; }
    put(r);
    if (elapsed >= placeIn) { placeIn = elapsed + 0.25; place(); }
    if (caption && !reduced) {
      if (elapsed >= span - FADE_OUT) caption.classList.remove('on'); else caption.classList.add('on');
    }
  }
  function dispose() {
    if (finished) return;
    finished = true;
    alive = false;
    release();
  }
  return { update, skip, dispose, get active() { return alive; } };
}
