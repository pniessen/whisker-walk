// The World Tour's balloon view (?balloonview=1, off by default; a lazy chunk of its own, fetched by src/tour/index.js only with the
// switch on and motion allowed). The cat looks out of the basket: lift-off beside the Fairground, a drift over the landscape map's
// land with cloud shadows and birds below, a bank of cloud (as long as the stop's world takes to load: the cloud moves, never a
// still picture), then down into the stop's own world, drawn by the game itself (world.js). Home the same way, shorter.
//
// Skip is always there (the button, any key but the arrows, a pad button); dragging, the arrows or a stick look round. If 3-D
// cannot start, or draws too slowly in the first second, the trip says so ('failed', 'slow') before the walk is touched, and the
// caller flies today's drawing instead. Nothing here writes the save, and no sound file is added.
import { WebGLRenderer, PerspectiveCamera, Color } from 'three';
import { CATALOG } from '../../progression.js';
import { tourSeam } from '../../tourflag.js';
import { make } from '../ui.js';
import { createBelow } from './below.js';
import { createBasket } from './basket.js';
import { worldView, hideWalkScreen } from './world.js';
import { LIFT, DRIFT, RISE, HOME_CLOUD, outPose, outPhase, landingPose, risePose, homePose, homePhase } from './path.js';

export const MAX_DT = 0.05; // a long frame (the world being built) moves the trip on by this at most: the cloud waits, it does not jump
export const SLOW_MS = 50; // a typical frame slower than this in the first second: today's drawing instead
const PROBE = [0.35, 1.35]; // the seconds of the trip whose frames are timed
const SKY = '#bfe6f5';
const BUTTON = 'font:inherit;font-weight:800;border:0;border-radius:14px;padding:12px 18px;min-height:48px;cursor:pointer;color:#33261c;';
const LOOK_KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

/** @typedef {'landed' | 'home' | 'slow' | 'failed' | 'gone'} Result */
/** @typedef {() => WebGLRenderer} MakeRenderer */
/** @typedef {import('./below.js').Kit} Kit */
/** @typedef {{ scene: import('three').Scene, cat?: import('three').Object3D, ground?: { y(x: number, z: number): number } }} Walk the walk's session, as much as the view reads */
const makeRenderer = () => new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });

/** The landscape map's chunk, whole (its land, and the Soup and noise it draws with), and the places' miniatures, both fetched through
 * the world map's own chunk (so neither is cut loose from it, and the map's download stays as it is); null: no 3-D view. */
const parts = () => import('../../worldwalk/index.js').then((m) => m.balloonViewParts()).then((k) => Promise.all([k, k.balloonViewPlaces().catch(() => null)]), () => null);
/** The places' miniatures; without them the plazas are bare. */
export const loadLandmarks = () => parts().then((p) => p?.[1]?.drawLandmark ?? null, () => null);
/** The landscape kit, or null (today's drawing). @returns {Promise<Kit | null>} */
export const loadKit = () => parts().then((p) => p?.[0] ?? null, () => null);

/**
 * The stage both trips play on: the canvas over everything, the line, Skip, the look round and the frame loop.
 * @param {{ doc: Document, words: ReturnType<typeof import('../words.js').tourWords>, line: string, createRenderer: MakeRenderer, opaque: boolean }} o
 */
function openStage({ doc, words, line, createRenderer, opaque }) {
  const win = /** @type {Window & typeof globalThis} */ (doc.defaultView ?? globalThis);
  const renderer = createRenderer();
  renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, 1.5));
  renderer.autoClear = false;
  const wrap = make(doc, 'div', { id: 'tour-flight', 'data-pad-layer': '', 'data-balloon-view': '', role: 'dialog', 'aria-label': line }, `position:fixed;inset:0;z-index:70;background:${opaque ? SKY : 'transparent'};overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;transition:opacity 300ms`);
  const canvas = renderer.domElement;
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  wrap.appendChild(canvas);
  const said = make(doc, 'p', { role: 'status' }, 'position:absolute;left:50%;top:max(18px,env(safe-area-inset-top));transform:translateX(-50%);margin:0;padding:6px 18px;border-radius:999px;white-space:nowrap;background:#fff8e8;font-weight:800;font-size:1.2em;color:#1f3a52;transition:opacity 900ms;pointer-events:none', line);
  wrap.appendChild(said);
  const skip = make(doc, 'button', { type: 'button', 'data-tour-skip': '' }, `${BUTTON}position:absolute;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));background:#fff8e8;box-shadow:0 3px 10px rgba(0,0,0,.25)`, words.skip);
  wrap.appendChild(skip);
  const look = { yaw: 0, pitch: 0 };
  let idle = 9, w = 1, h = 1, frame = 0, last = -1, over = false;
  /** @type {(() => void) | null} */ let onSkip = null;
  /** @type {((dt: number, ms: number) => void) | null} */ let onFrame = null;
  const turn = (/** @type {number} */ dyaw, /** @type {number} */ dpitch) => {
    look.yaw = Math.max(-1.7, Math.min(1.7, look.yaw + dyaw));
    look.pitch = Math.max(-0.5, Math.min(0.45, look.pitch + dpitch));
    idle = 0;
  };
  const pads = () => { try { return [...(win.navigator.getGamepads?.() ?? [])].filter((p) => !!p); } catch { return []; } };
  const pressed = () => pads().flatMap((p) => p.buttons.flatMap((b, i) => (b.pressed ? [i] : [])));
  const held = new Set(pressed());
  // dragging looks round (a pointer anywhere but on Skip); a tap does nothing, so a small hand cannot skip by mistake
  /** @type {{ id: number, x: number, y: number } | null} */ let drag = null;
  wrap.addEventListener('pointerdown', (ev) => { if (ev.target === skip) return; drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY }; try { wrap.setPointerCapture?.(ev.pointerId); } catch { /* fine */ } });
  wrap.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    turn(-((ev.clientX - drag.x) / Math.max(1, w)) * 2.4, -((ev.clientY - drag.y) / Math.max(1, h)) * 1.2);
    drag.x = ev.clientX; drag.y = ev.clientY;
  });
  const letGo = (/** @type {PointerEvent} */ ev) => { if (drag && ev.pointerId === drag.id) drag = null; };
  wrap.addEventListener('pointerup', letGo);
  wrap.addEventListener('pointercancel', letGo);
  skip.addEventListener('click', (ev) => { ev.stopPropagation(); onSkip?.(); });
  /** @type {Set<string>} */ const arrows = new Set();
  const onKey = (/** @type {KeyboardEvent} */ ev) => {
    ev.preventDefault(); ev.stopImmediatePropagation(); // (the walk under the basket hears no key)
    if (ev.key in LOOK_KEYS) { if (ev.type === 'keydown') arrows.add(ev.key); else arrows.delete(ev.key); return; }
    if (ev.type === 'keydown' && !ev.repeat) onSkip?.();
  };
  win.addEventListener('keydown', onKey, true);
  win.addEventListener('keyup', onKey, true);
  const resize = () => {
    w = Math.max(1, wrap.clientWidth || win.innerWidth || 1); h = Math.max(1, wrap.clientHeight || win.innerHeight || 1);
    renderer.setSize(w, h, false);
  };
  win.addEventListener('resize', resize);
  doc.body.appendChild(wrap);
  resize();
  skip.focus?.({ preventScroll: true });
  function step(/** @type {number} */ now) {
    if (over) return;
    const ms = last < 0 ? 16 : now - last;
    last = now;
    const dt = Math.min(MAX_DT, Math.max(0, ms / 1000));
    const down = pressed();
    if (down.some((i) => !held.has(i))) { onSkip?.(); for (const i of down) held.add(i); }
    for (const i of [...held]) if (!down.includes(i)) held.delete(i);
    for (const p of pads()) for (const [ax, ay] of [[0, 1], [2, 3]]) { const x = p.axes[ax] ?? 0, y = p.axes[ay] ?? 0; if (Math.hypot(x, y) > 0.25) turn(x * dt * 1.8, -y * dt * 1.0); }
    for (const k of arrows) { const [x, y] = LOOK_KEYS[/** @type {keyof typeof LOOK_KEYS} */ (k)]; turn(x * dt * 1.4, y * dt * 0.8); }
    idle += dt;
    if (idle > 2.5 && !drag) { const e = Math.exp(-dt * 0.9); look.yaw *= e; look.pitch *= e; } // (she looks ahead again by herself)
    onFrame?.(dt, ms);
    if (!over) frame = win.requestAnimationFrame(step);
  }
  return {
    win, wrap, renderer, look, said,
    get size() { return { w, h }; },
    /** Start the loop: `tick` each frame, `skipped` on a skip. */
    run(/** @type {(dt: number, ms: number) => void} */ tick, /** @type {() => void} */ skipped, seam = true) {
      onFrame = tick; onSkip = skipped;
      if (seam) tourSeam.close = skipped; // (the home screen's Back and Escape, ui/homenav.js, while the home screen is under the basket)
      frame = win.requestAnimationFrame(step);
    },
    /** The walk is under way: the home screen goes, and closing its layers must not skip the trip (keys and Skip still do). */
    unseam() { if (tourSeam.close === onSkip) tourSeam.close = null; },
    see(/** @type {boolean} */ opaque) { wrap.style.background = opaque ? SKY : 'transparent'; },
    close() {
      if (over) return;
      over = true;
      if (tourSeam.close === onSkip) tourSeam.close = null;
      win.cancelAnimationFrame?.(frame);
      win.removeEventListener('keydown', onKey, true);
      win.removeEventListener('keyup', onKey, true);
      win.removeEventListener('resize', resize);
      wrap.style.opacity = '0';
      wrap.style.pointerEvents = 'none';
      win.setTimeout(() => {
        wrap.remove();
        renderer.dispose();
        try { renderer.forceContextLoss?.(); } catch { /* gone already */ }
      }, 320);
    },
  };
}

/** Is the first second's typical frame too slow? (the middle of the timed frames) */
export function tooSlow(/** @type {number[]} */ times) {
  if (times.length < 8) return false;
  const s = [...times].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] > SLOW_MS;
}

/** The land's camera, set to a pose and her look round. */
function aimLand(/** @type {PerspectiveCamera} */ cam, /** @type {{ x: number, y: number, z: number, yaw: number, pitch: number }} */ p, /** @type {{ yaw: number, pitch: number }} */ look, /** @type {number} */ fov, /** @type {number} */ aspect) {
  cam.position.set(p.x, p.y, p.z);
  cam.rotation.set(p.pitch + look.pitch, p.yaw + look.yaw, 0, 'YXZ');
  if (cam.fov !== fov || cam.aspect !== aspect) { cam.fov = fov; cam.aspect = aspect; cam.updateProjectionMatrix(); }
}

/**
 * Draw one frame: the land below (or nothing: the stop's world shows through), then the cloud, then the basket.
 * @param {WebGLRenderer} renderer @param {ReturnType<typeof createBasket>} basket @param {{ scene: import('three').Scene } | null} below @param {PerspectiveCamera | null} landCam
 */
function draw(renderer, basket, below, landCam) {
  if (below && landCam) { renderer.setClearColor(/** @type {Color} */ (below.scene.background), 1); renderer.clear(); renderer.render(below.scene, landCam); }
  else { renderer.setClearColor(0x000000, 0); renderer.clear(); }
  renderer.clearDepth();
  renderer.render(basket.veilScene, basket.veilCam);
  renderer.clearDepth();
  renderer.render(basket.scene, basket.camera);
}

/**
 * The trip out. `start` starts the walk (called as the basket enters the cloud, or at once on a skip) and answers its session, or
 * null when it did not start; `land` sets the balloon down in it. Answers 'landed', 'home' (the walk did not start: the card
 * closes, she is home), or 'slow' / 'failed' (nothing started: fly today's drawing).
 * @param {{ doc: Document, words: ReturnType<typeof import('../words.js').tourWords>, line: string, stop: import('../stops.js').Stop,
 *   state?: import('../../types/save.js').State | null, catalog?: typeof CATALOG, camera?: PerspectiveCamera | null,
 *   start: () => Promise<Walk | null>, land: (session: Walk) => void, force?: boolean, createRenderer?: MakeRenderer,
 *   landmarks?: typeof import('../../worldwalk/landmarks.js').drawLandmark | null, kit?: Kit | null }} o
 * @returns {Promise<Result>}
 */
export function flyOut({ doc, words, line, stop, state = null, catalog = CATALOG, camera = null, start, land, force = false, createRenderer = makeRenderer, landmarks = null, kit = null }) {
  return new Promise((resolve) => {
    /** @type {ReturnType<typeof openStage>} */ let st;
    /** @type {ReturnType<typeof createBelow>} */ let below;
    /** @type {ReturnType<typeof createBasket>} */ let basket;
    if (!kit) { resolve('failed'); return; }
    const { groundH } = kit;
    try {
      st = openStage({ doc, words, line, createRenderer, opaque: true });
    } catch { resolve('failed'); return; }
    try {
      below = createBelow({ kit, state, catalog, landmarks });
      basket = createBasket({ kit, state, catalog });
    } catch { st.close(); resolve('failed'); return; }
    const landCam = new PerspectiveCamera(60, 1, 0.5, 900);
    let t = 0, readyAt = Infinity, asked = false, skipped = false, over = false, timed = /** @type {number[]} */ ([]);
    /** @type {Walk | null} */ let session = null;
    /** @type {ReturnType<typeof worldView> | null} */ let view = null;
    /** @type {(() => void) | null} */ let unhide = null;
    const finish = (/** @type {Result} */ r) => {
      if (over) return;
      over = true;
      view?.release();
      unhide?.();
      st.close();
      below.dispose(); basket.dispose();
      if (r === 'landed' && session) land(session);
      resolve(r);
    };
    const ask = () => {
      if (asked) return;
      asked = true;
      Promise.resolve().then(start).then((s) => {
        if (over) return;
        if (!s) { finish('home'); return; }
        session = s;
        st.unseam();
        unhide = hideWalkScreen(doc);
        const floor = s.ground?.y?.(stop.balloon.x, stop.balloon.z) ?? 0;
        if (s.scene) view = worldView({ scene: s.scene, camera, spot: { x: stop.balloon.x, y: floor, z: stop.balloon.z }, hide: [s.cat] });
        readyAt = t;
      }, () => finish('home'));
    };
    st.run((dt, ms) => {
      t += dt;
      if (!asked && t >= LIFT + DRIFT - 0.3) ask();
      if (!force && !asked && t > PROBE[0] && t < PROBE[1]) timed.push(ms);
      if (!force && !asked && t >= PROBE[1] && timed.length && tooSlow(timed)) { finish('slow'); return; }
      if (t >= PROBE[1]) timed = [];
      if (t > 3.5) st.said.style.opacity = '0';
      const ph = outPhase(t, readyAt);
      st.wrap.dataset.phase = ph.phase; st.wrap.dataset.t = t.toFixed(2); // (for the pictures and the tests)
      if (ph.phase === 'done' || (skipped && session) || (ph.phase === 'land' && !view)) { finish('landed'); return; }
      const { w, h } = st.size;
      basket.resize(w, h);
      if (ph.phase === 'land') {
        const p = landingPose(ph.k);
        /** @type {ReturnType<typeof worldView>} */ (view).set(p, st.look, basket.camera.fov);
        st.see(false);
        basket.update(t, { white: p.white, rush: -1, look: st.look.yaw });
        draw(st.renderer, basket, null, null);
        return;
      }
      const p = outPose(t, groundH);
      aimLand(landCam, p, st.look, basket.camera.fov, w / h);
      below.update(t, p);
      basket.update(t, { white: p.white, rush: 1, look: st.look.yaw });
      draw(st.renderer, basket, below, landCam);
    }, () => { // skip: into the cloud at once, and down as soon as the world is there
      skipped = true;
      ask();
      t = Math.max(t, LIFT + DRIFT);
    });
  });
}

/**
 * The trip home: up out of the stop's world, the cloud (where `end` ends the walk), down over the land to the Fairground. Answers
 * 'home', 'gone' (the walk ended some other way first), or 'slow' / 'failed' (the walk untouched: fly today's drawing).
 * @param {{ doc: Document, words: ReturnType<typeof import('../words.js').tourWords>, line: string, stop: import('../stops.js').Stop,
 *   session: Walk, current: () => boolean, end: () => void, state?: import('../../types/save.js').State | null, catalog?: typeof CATALOG,
 *   camera?: PerspectiveCamera | null, force?: boolean, createRenderer?: MakeRenderer, landmarks?: typeof import('../../worldwalk/landmarks.js').drawLandmark | null,
 *   kit?: Kit | null }} o
 * @returns {Promise<Result>}
 */
export function flyHome({ doc, words, line, stop, session, current, end, state = null, catalog = CATALOG, camera = null, force = false, createRenderer = makeRenderer, landmarks = null, kit = null }) {
  return new Promise((resolve) => {
    /** @type {ReturnType<typeof openStage>} */ let st;
    /** @type {ReturnType<typeof createBelow>} */ let below;
    /** @type {ReturnType<typeof createBasket>} */ let basket;
    if (!session?.scene || !kit) { resolve('failed'); return; }
    const { groundH } = kit;
    try {
      st = openStage({ doc, words, line, createRenderer, opaque: false });
    } catch { resolve('failed'); return; }
    try {
      below = createBelow({ kit, state, catalog, landmarks });
      basket = createBasket({ kit, state, catalog });
    } catch { st.close(); resolve('failed'); return; }
    const landCam = new PerspectiveCamera(60, 1, 0.5, 900);
    const unhide = hideWalkScreen(doc);
    const floor = session.ground?.y?.(stop.balloon.x, stop.balloon.z) ?? 0;
    const view = worldView({ scene: session.scene, camera, spot: { x: stop.balloon.x, y: floor, z: stop.balloon.z }, hide: [session.cat, session.scene.getObjectByName?.('tour-balloon')] });
    let t = 0, ended = false, over = false, timed = /** @type {number[]} */ ([]);
    const leave = () => { if (ended) return; ended = true; view.release(); if (current()) end(); };
    const finish = (/** @type {Result} */ r) => {
      if (over) return;
      over = true;
      if (r === 'home') leave(); else view.release();
      unhide();
      st.close();
      below.dispose(); basket.dispose();
      resolve(r);
    };
    st.run((dt, ms) => {
      t += dt;
      if (!ended && !current()) { finish('gone'); return; }
      if (!force && !ended && t > PROBE[0] && t < PROBE[1]) timed.push(ms);
      if (!force && !ended && t >= PROBE[1] && timed.length && tooSlow(timed)) { finish('slow'); return; }
      if (t >= PROBE[1]) timed = [];
      if (t > 2.5) st.said.style.opacity = '0';
      const ph = homePhase(t);
      if (ph.phase === 'done') { finish('home'); return; }
      const { w, h } = st.size;
      basket.resize(w, h);
      st.wrap.dataset.phase = ph.phase; st.wrap.dataset.t = t.toFixed(2);
      if (ph.phase === 'rise') {
        const p = risePose(ph.k);
        view.set(p, st.look, basket.camera.fov);
        basket.update(t, { white: p.white, rush: 1, look: st.look.yaw });
        draw(st.renderer, basket, null, null);
        return;
      }
      leave(); // (in the cloud: the walk ends out of sight)
      st.see(true);
      const p = homePose(Math.max(0, t - RISE - HOME_CLOUD), groundH);
      aimLand(landCam, p, st.look, basket.camera.fov, w / h);
      below.update(t, p);
      basket.update(t, { white: p.white, rush: ph.phase === 'cloud' ? 1 : -1, look: st.look.yaw });
      draw(st.renderer, basket, below, landCam);
    }, () => finish('home'), false); // (no home screen under the basket: the walk's; and when it ends, its layers must not skip the trip)
  });
}
