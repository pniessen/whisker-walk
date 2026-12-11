// The loading screen's 3-D version (behind ?splash=3d): the player's own cat, the game's real rig, walks in over the flat logo on
// its own transparent canvas and does one cute ending (docs/superpowers/specs/2026-12-09-loading-screen-design.md). Poses: splash3dposes.js.
//
//   const r = createSplash3d(); r.onDone = (why) => ...; r.start(host, { ending: 'wave', coat, reducedMotion });
//   r.skip()      ends it at once (a tap): onDone('skipped'), everything disposed
//   r.dispose()   the core calls it when the splash leaves; until then a finished cat stays in her last pose
// onDone gets 'done' (the show ran out), 'skipped', or 'unavailable' (no WebGL: the flat logo carries on alone).
// Two WebGL contexts: this canvas has its own, closed (forceContextLoss) when the show is over, so the walk never inherits one.
// The game's own context is not an option: its canvas sits under the splash and the engine is not up when she must walk in.
import * as THREE from 'three';
import { buildCat } from '../cat/model.js';
import { lookToStyle, COATS, MARKS, EYES } from '../customcats.js';
import { installIdleLife } from '../cat/idlelife.js';
import { createButterfly, placeButterfly } from './splashbutterfly.js';
import { BED, createBed, placeBed } from './splashbed.js';
import { createMouse, placeMouse } from './splashmouse.js';
import { poseCat, DURATION, REDUCED_LEN, ENDINGS } from './splash3dposes.js';
import { buildKitten, poseKitten } from './splash3dkitten.js';
import { kittenCoat } from './kitcoat.js';

/** @typedef {import('./splash3dposes.js').Ending} Ending */
/** @typedef {{ base: number | string, belly?: number | string, stripe?: number | string, pattern?: string, eye?: number | string }} SplashCoat */
/** @typedef {{ ending?: Ending | number, coat?: unknown, reducedMotion?: boolean, ground?: number, letterX?: number, letterY?: number, logoWidth?: number, onLetter?: (sinceHit: number) => void,
 *   createCanvas?: () => HTMLCanvasElement, createRenderer?: (canvas: HTMLCanvasElement) => Renderer, clock?: Clock }} StartOpts */
/** @typedef {Pick<THREE.WebGLRenderer, 'setPixelRatio' | 'setClearColor' | 'setSize' | 'render' | 'dispose' | 'forceContextLoss'>} Renderer */
/** @typedef {{ now: () => number, raf: (cb: () => void) => number, caf: (id: number) => void }} Clock */

/** The `?splash=` switch: 'flat', '3d', or null. @param {string} [search] */
export function splashSwitch(search = typeof location === 'undefined' ? '' : location.search) {
  const v = new URLSearchParams(search).get('splash');
  return v === 'flat' || v === '3d' ? v : null;
}

const CREAM = { base: 0xf1e0c2, belly: 0xf8f1de, stripe: 0xd8bd8f, pattern: 'solid', eye: 0x2c3e2c }; // the logo's own cat

const hex = (/** @type {unknown} */ v, /** @type {number} */ d) => {
  if (typeof v === 'number' && Number.isFinite(v)) return Math.min(0xffffff, Math.max(0, Math.floor(v)));
  if (typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v)) return parseInt(v.replace('#', ''), 16);
  return d;
};

/**
 * The coat as the game builds it: a cat-builder look (coat, marks, pattern, fur, eyes) goes through lookToStyle; the splash's own
 * colours (ww.splash: base, belly, stripe, pattern, eye) become the same style row by the same rules. Nothing else is read.
 * @param {unknown} coat
 */
export function coatToStyle(coat) {
  const c = /** @type {Record<string, unknown>} */ (coat && typeof coat === 'object' ? coat : {});
  if (typeof c.coat === 'string' && Object.hasOwn(COATS, c.coat)) return lookToStyle(c);
  const k = 'base' in c ? c : CREAM;
  const base = hex(k.base, CREAM.base);
  const accent = hex(k.stripe, CREAM.stripe);
  const s = /** @type {Record<string, unknown>} */ ({ base, belly: hex(k.belly, base), accent, scale: 1, eyeColor: hex(k.eye, CREAM.eye) });
  const pattern = typeof k.pattern === 'string' ? k.pattern : 'solid';
  if (pattern === 'stripes') { s.stripes = true; s.headStripes = 'M'; }
  else if (pattern === 'points') s.points = true;
  else if (pattern === 'patches') { s.patches = true; s.patch2 = accent; s.headPatch = accent; }
  else if (pattern === 'calico') { s.patches = true; s.patch2 = hex(/** @type {Record<string, unknown>} */ (k).patch2, accent); s.headPatch = accent; } // the ready-made calico: two patch colours
  else if (pattern === 'socks') { s.socks = true; s.chin = true; s.bib = true; }
  return Object.freeze(s);
}
export { COATS, MARKS, EYES };

const hexStr = (/** @type {number} */ n) => '#' + (n & 0xffffff).toString(16).padStart(6, '0');
const hexNum = (/** @type {string} */ h) => parseInt(h.slice(1), 16);
/** The kitten's look: her coat, lightened (the cream tabby when hers is dark), always a tabby. @param {unknown} coat */
export function kittenStyle(coat) {
  const s = /** @type {{ base: number, belly: number, accent: number, eyeColor: number }} */ (coatToStyle(coat));
  const k = kittenCoat({ base: hexStr(s.base), belly: hexStr(s.belly), stripe: hexStr(s.accent), eye: hexStr(s.eyeColor) });
  return Object.freeze({ base: hexNum(k.base), belly: hexNum(k.belly), accent: hexNum(k.stripe), scale: 1, eyeColor: hexNum(k.eye), stripes: true, headStripes: 'M' });
}

const FOV = 28;
const CAT_LEN = 0.95; // m: how big she is in this scene (measured: the rig, sitting, is nearly a metre); she is CAT_SHARE of the logo's width on screen, but the view is never narrower than MIN_VIS_W m
const CAT_SHARE = 0.3;
const MIN_VIS_W = 2.4;
// the splash's own flat stage: the floor is y = 0 (there is no terrain); the shadow lies a hair above it, the lights are fixed
const SHADOW_Y = 0.002;
/** @type {[number, number, number]} */ const SUN = [2, 4, -3];
/** @type {[number, number, number]} */ const FILL = [-3, 2, 4];

/** Free what a scene holds: geometry, materials and the textures on them. @param {THREE.Object3D} root */
function disposeTree(root) {
  /** @type {Set<{ dispose: () => void }>} */
  const seen = new Set();
  root.traverse((o) => {
    const m = /** @type {THREE.Mesh} */ (o);
    if (m.geometry) seen.add(m.geometry);
    for (const mat of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
      seen.add(mat);
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture) seen.add(v);
    }
  });
  for (const x of seen) x.dispose();
}

export function createSplash3d() {
  /** @type {null | ReturnType<typeof setup>} */
  let run = null;
  let finished = false;
  const api = {
    /** @type {(why: 'done' | 'skipped' | 'unavailable') => void} */
    onDone: () => {},
    /** @param {HTMLElement} host @param {StartOpts} [opts] */
    start(host, opts = {}) {
      if (run || finished) return;
      try { run = setup(host, opts, (why) => { finish(why); }); } catch (e) { run = null; finish('unavailable'); }
    },
    skip() { if (run && !finished) finish('skipped'); },
    dispose() { teardown(); },
    /** Draw the moment t seconds in (pictures and films step it by hand). @param {number} t */
    drawAt(t) { run?.draw(t); },
    get duration() { return run ? run.duration : 0; },
    /** What a test can look at: the scene, and whether it was torn down. */
    get debug() { return run ? { scene: run.scene, renderer: run.renderer, cat: run.cat, canvas: run.canvas, camera: run.camera } : null; },
  };
  /** @param {'done' | 'skipped' | 'unavailable'} why */
  function finish(why) {
    if (finished) return;
    finished = true;
    run?.stop();
    if (why === 'skipped') teardown();
    try { api.onDone(why); } catch (e) { /* a listener's slip must not strand the cat */ }
  }
  function teardown() {
    finished = true;
    const r = run; run = null;
    r?.destroy();
  }
  return api;
}

/** @param {HTMLElement} host @param {StartOpts} opts @param {(why: 'done' | 'skipped') => void} done */
function setup(host, opts, done) {
  installIdleLife();
  const clock = opts.clock ?? { now: () => performance.now(), raf: (/** @type {() => void} */ cb) => requestAnimationFrame(cb), caf: (/** @type {number} */ id) => cancelAnimationFrame(id) };
  const reduced = !!opts.reducedMotion;
  const ending = ENDINGS[(typeof opts.ending === 'number' ? opts.ending - 1 : ENDINGS.indexOf(/** @type {Ending} */ (opts.ending ?? 'wave'))) | 0] ?? 'wave';
  const canvas = opts.createCanvas ? opts.createCanvas() : document.createElement('canvas');
  Object.assign(canvas.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', pointerEvents: 'none' });
  canvas.setAttribute?.('aria-hidden', 'true');
  const renderer = opts.createRenderer ? opts.createRenderer(canvas) : new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  host.append(canvas);
  const pr = typeof devicePixelRatio === 'number' ? Math.min(2, devicePixelRatio) : 1;
  renderer.setPixelRatio(pr);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(...SUN); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5); fill.position.set(...FILL); scene.add(fill);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 50);

  const cat = buildCat('tabby', undefined, { style: coatToStyle(opts.coat) });
  cat.userData.idleSeed = 7;
  scene.add(cat);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), new THREE.MeshBasicMaterial({ color: 0x20301c, transparent: true, opacity: 0.22 }));
  shadow.rotation.x = -Math.PI / 2; shadow.rotation.z = Math.PI / 2; shadow.scale.set(1.35, 1, 0.75); scene.add(shadow);

  const kitten = buildKitten(kittenStyle(opts.coat));
  scene.add(kitten);
  const kshadow = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), new THREE.MeshBasicMaterial({ color: 0x20301c, transparent: true, opacity: 0.22 }));
  kshadow.rotation.x = -Math.PI / 2; kshadow.rotation.z = Math.PI / 2; kshadow.scale.set(1.35, 1, 0.75); scene.add(kshadow);

  const fly = createButterfly(); fly.visible = false; scene.add(fly); // ending 4
  const bed = createBed(); scene.add(bed); // ending 3
  const mouse = createMouse(); scene.add(mouse); // ending 5

  // the nap's z: a small filled Z that floats up and fades (two of them, one after the other)
  const zShape = new THREE.Shape([[-1, 1], [1, 1], [-0.5, -0.6], [1, -0.6], [1, -1], [-1, -1], [0.5, 0.6], [-1, 0.6]].map(([x, y]) => new THREE.Vector2(x * 0.5, y * 0.5)));
  const zGeo = new THREE.ShapeGeometry(zShape).rotateY(Math.PI / 2).scale(0.13, 0.13, 0.13);
  const zs = [0, 1].map(() => { const m = new THREE.Mesh(zGeo, new THREE.MeshBasicMaterial({ color: 0x5b7fb5, transparent: true, opacity: 0, side: THREE.DoubleSide })); m.visible = false; scene.add(m); return m; });

  let W = 1, H = 1, halfW = 1;
  /** Sizes the canvas to the host and frames her: feet on the logo's ground line (`ground`, 0 = top of the host, 1 = bottom), and her
   *  size set by the logo's width (`logoWidth`, a fraction of the host's), so on every screen she is the same part of the logo. */
  function layout() {
    const r = host.getBoundingClientRect?.();
    W = Math.max(1, Math.round(r?.width || host.clientWidth || 960)); H = Math.max(1, Math.round(r?.height || host.clientHeight || 540));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const visW = Math.max(MIN_VIS_W, CAT_LEN / (CAT_SHARE * Math.min(1, Math.max(0.2, opts.logoWidth ?? 0.55))));
    const visH = visW / camera.aspect;
    const dist = visH / 2 / Math.tan((FOV / 2) * Math.PI / 180);
    const g = opts.ground ?? 0.78;
    const cy = (g - 0.5) * visH; // camera height that puts the ground line `g` of the way down
    const az = 0.35; // seen a little from the front: the face and the wiggle read
    camera.position.set(dist * Math.cos(az), cy, -dist * Math.sin(az));
    camera.lookAt(0, cy, 0);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    halfW = visH * camera.aspect / 2;
  }
  layout();
  /** World z on the plane x = 0 for a screen fraction (0 = left): the ray through that column at the camera's own height. @param {number} frac */
  const worldZ = (frac) => {
    const o = camera.position, d = new THREE.Vector3(2 * frac - 1, 0, 0.5).unproject(camera).sub(o).normalize();
    return o.z + d.z * (-o.x / d.x);
  };
  /** World height on the plane x = 0 for a screen fraction down from the top (0 = top): where the "2" hangs above her floor. @param {number} frac */
  const worldY = (frac) => {
    const o = camera.position, d = new THREE.Vector3(0, 1 - 2 * frac, 0.5).unproject(camera).sub(o).normalize();
    return o.y + d.y * (-o.x / d.x);
  };
  const stage = { letterY: opts.letterY === undefined ? undefined : Math.max(0, worldY(opts.letterY)), startZ: worldZ(-0.14), stopZ: worldZ(ending === 'fly' ? 0.4 : ending === 'nap' ? 0.62 : ending === 'mouse' ? 0.5 : 0.58), letterZ: worldZ(opts.letterX ?? 0.4), flyZ: (/** @type {number} */ f) => worldZ(f) };

  const duration = reduced ? REDUCED_LEN : DURATION(ending);
  let raf = 0, t0 = -1, stopped = false, lastWobble = -2;
  /** @param {number} t */
  function draw(t) {
    const tt = Math.min(Math.max(0, t), duration);
    let props;
    // reduced motion: the nap and the chase show their last moment (curled in the bed; the mouse on her head), the rest only sit
    const still = ending === 'nap' || ending === 'mouse';
    if (reduced && still) props = { ...poseCat(cat, ending, DURATION(ending), stage), zz: -1 };
    else if (reduced) { poseCat(cat, 'wave', 1.1, { ...stage, startZ: stage.stopZ }); props = { wobble: -1, fly: null, zz: -1, stop: stage.stopZ }; } // sits (the paw is not up yet)
    else props = poseCat(cat, ending, tt, stage);
    poseKitten(kitten, reduced && !still ? 'wave' : ending, reduced ? (still ? DURATION(ending) : 0) : tt, stage, props.stop, reduced && !still);
    kshadow.position.set(kitten.position.x, SHADOW_Y, kitten.position.z); kshadow.visible = kitten.position.y < 0.2 && Math.abs(kitten.rotation.z) < 0.3;
    placeBed(bed, props.bed ?? null);
    shadow.position.set(cat.position.x, SHADOW_Y, cat.position.z); shadow.visible = cat.position.y < 0.3 && Math.abs(cat.rotation.z) < 0.3 && !(props.bed && Math.abs(cat.position.z - props.bed.z) < BED.r);
    shadow.rotation.z = Math.PI / 2 + (ending === 'mouse' ? cat.rotation.y : 0); // it lies along her as she turns
    placeButterfly(fly, props.fly);
    placeMouse(mouse, props.mouse);
    cat.updateMatrixWorld(true);
    const head = cat.userData.parts.head.getWorldPosition(new THREE.Vector3());
    zs.forEach((m, i) => {
      const u = (props.zz - i * 0.5) / 1.0; // each z floats up over a second, the second a beat after the first
      m.visible = props.zz >= 0 && u >= 0 && u <= 1;
      if (m.visible) { m.position.set(head.x + 0.22, head.y + 0.2 + 0.28 * u, head.z); m.scale.setScalar(0.8 + 0.5 * u); /** @type {THREE.MeshBasicMaterial} */ (m.material).opacity = Math.sin(Math.PI * u); }
    });
    // the paw meets the letter: onLetter(0) once, then the seconds since the hit on each frame, until the show ends
    if (props.wobble >= 0 && props.wobble !== lastWobble) { opts.onLetter?.(lastWobble < 0 && props.wobble < 0.1 ? 0 : props.wobble); }
    else if (props.wobble < 0 && lastWobble >= 0) opts.onLetter?.(-1); // stepped back before the hit: the letter settles
    lastWobble = props.wobble;
    renderer.render(scene, camera);
  }
  const tick = () => {
    if (stopped) return;
    const now = clock.now();
    if (t0 < 0) t0 = now;
    const t = (now - t0) / 1000;
    draw(t);
    if (t >= duration) { stopped = true; done('done'); return; }
    raf = clock.raf(tick);
  };
  draw(0);
  raf = clock.raf(tick);

  return {
    scene, renderer, cat, canvas, camera, duration, draw,
    stop() { stopped = true; if (raf) clock.caf(raf); },
    destroy() {
      stopped = true; if (raf) clock.caf(raf);
      opts.onLetter?.(-1);
      disposeTree(scene); scene.clear();
      renderer.dispose?.(); renderer.forceContextLoss?.();
      canvas.remove?.();
    },
  };
}
