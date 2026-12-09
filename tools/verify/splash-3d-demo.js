// SPIKE (throwaway, never in the production build): the loading screen with the REAL 3D cat. The game's own buildCat() rig,
// posed by its own animateCat(), walks in front of the logo (a flat HTML backdrop) and then does one of four cute endings:
//   1 wave   sits, waves a paw, slow blink            (existing: requestPet sit + slow-blink lids; the paw raise is a one-line leg tweak)
//   2 bat    crouches (stalk), wiggles, pounces, bats a letter, the letter wobbles (existing: stalk, pounce+land, swipe)
//   3 nap    circles twice, curls up (existing: follow turning, nap loaf)
//   4 fly    a butterfly drifts past, she hops after it and tumbles (existing: pounce+land, roll; the butterfly is a tiny new prop)
// The page is a pure function of the clock: scene(t) poses everything, so the film recorder can step it frame by frame.
import * as THREE from 'three';
import { buildCat } from '../../src/cat/model.js';
import { animateCat } from '../../src/cat/animator.js';
import { installIdleLife } from '../../src/cat/idlelife.js';
import { sanitizeLook } from '../../src/customcats.js';

installIdleLife();

const params = new URLSearchParams(location.search);
// three sample coats, as the cat builder's looks (coat, marks, pattern)
export const COATS = {
  cream: { coat: 'cream', marks: 'seal', pattern: 'solid', fur: 'short', eyes: 'blue', size: 1 },
  tabby: { coat: 'ginger', marks: 'orange', pattern: 'stripes', fur: 'short', eyes: 'green', size: 1 },
  bw: { coat: 'black', marks: 'white', pattern: 'patches', fur: 'short', eyes: 'gold', size: 1 },
};
const ENDINGS = ['wave', 'bat', 'nap', 'fly'];
const coatName = params.get('coat') in COATS ? /** @type {keyof typeof COATS} */ (params.get('coat')) : 'tabby';
const endName = ENDINGS[Number(params.get('end') ?? 1) - 1] ?? 'wave';
const W = Number(params.get('w') ?? innerWidth), H = Number(params.get('h') ?? innerHeight);

// ---- the stage: logo backdrop (HTML) under a transparent WebGL canvas
const LOGO = 'Whisker Walk';
const logo = /** @type {HTMLElement} */ (document.getElementById('logo'));
const letters = [...LOGO].map((ch) => { const s = document.createElement('span'); s.textContent = ch === ' ' ? ' ' : ch; logo.append(s); return s; });
const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('gl'));
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 4, -3); scene.add(sun);
const fill = new THREE.DirectionalLight(0xffffff, 0.5); fill.position.set(-3, 2, 4); scene.add(fill);
const FOV = 28, DIST = 4.6, TARGET = new THREE.Vector3(0, 0.62, 0);
const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.05, 50);
camera.position.set(DIST, 0.62 + 0.35, 0); camera.lookAt(TARGET); // the side view: screen right is -z
const WIDTH = 2 * DIST * Math.tan((FOV / 2) * Math.PI / 180) * (W / H); // metres across the screen at the cat
const zAt = (/** @type {number} */ frac) => (0.5 - frac) * WIDTH; // screen fraction (0 left) -> world z

const cat = buildCat('tabby', undefined, { look: sanitizeLook(COATS[coatName]) });
cat.userData.idleSeed = 7;
scene.add(cat);
const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), new THREE.MeshBasicMaterial({ color: 0x20301c, transparent: true, opacity: 0.22 }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; shadow.scale.set(1.35, 1, 0.75); shadow.rotation.z = Math.PI / 2; scene.add(shadow);

// the butterfly (ending 4): two flapping wings, the only new prop
const wingGeo = new THREE.CircleGeometry(0.09, 10).rotateY(Math.PI / 2); // facing the side camera
const fly = new THREE.Group();
const wingMat = new THREE.MeshBasicMaterial({ color: 0xf2a33a, side: THREE.DoubleSide });
const wings = [-1, 1].map((s) => { const m = new THREE.Mesh(wingGeo, wingMat); m.userData.side = s; fly.add(m); return m; });
fly.visible = false; scene.add(fly);

// ---- where the letter is that she bats (the 'r' that ends "Whisker"), as a world z
const batIndex = 6;
const letterZ = () => { const r = letters[batIndex].getBoundingClientRect(); return zAt((r.left + r.width / 2) / innerWidth); };

// ---- the clock: scene(t) poses cat, letter and butterfly for t seconds from the page start
const LEFT_Z = zAt(-0.12), WALK = 1.35; // she enters from beyond the left edge
const ease = (/** @type {number} */ x) => x * x * (3 - 2 * x);
const clamp01 = (/** @type {number} */ x) => Math.min(1, Math.max(0, x));
const set = (/** @type {string} */ state, /** @type {number} */ t, /** @type {number} */ speed, /** @type {number} */ jump) => animateCat(cat, state, t, speed, false, 1, jump);
const nearPaw = () => { cat.updateMatrixWorld(true); const [a, b] = cat.userData.parts.legs; return (b.getWorldPosition(new THREE.Vector3()).x > a.getWorldPosition(new THREE.Vector3()).x) ? b : a; }; // front legs are 0 and 1
let wobbleAt = -1; // when the letter was hit

function slowBlink(/** @type {number} */ u) { // u 0..1: eyes ease shut and open (the sit's own slow blink, forced to the moment we want)
  const set1 = cat.userData.parts.head.userData.eyes;
  if (!set1) return;
  const lid = 1 - 0.85 * Math.min(1, 1.6 * Math.sin(Math.PI * clamp01(u)));
  for (const e of [...set1.eyes, ...set1.pupils]) e.scale.y *= lid;
}

function scene_(/** @type {number} */ t) {
  wobbleAt = -1; fly.visible = false;
  cat.position.set(0, 0, 0); cat.rotation.set(0, 0, 0);
  const stop = endName === 'bat' ? letterZ() + 0.95 : zAt(0.62);
  const x = (/** @type {number} */ u) => LEFT_Z + (stop - LEFT_Z) * ease(clamp01(u)); // along the walk
  if (t < WALK) { cat.position.z = x(t / WALK); set('follow', t, 1.4 * (1 - 0.25 * ease(t / WALK)), 0); return; }
  const s = t - WALK; // seconds into the ending
  cat.position.z = stop;
  if (endName === 'wave') {
    set('requestPet', t, 0, 0);
    const p = clamp01((s - 0.5) / 0.35), down = 1 - clamp01((s - 1.9) / 0.3); // paw up at 0.5 s, waves to 1.9 s
    if (p > 0 && down > 0) {
      const leg = nearPaw(); // the front paw on the camera's side, lifted and waved
      leg.rotation.x = 1.9 * ease(p) * down + 0.22 * Math.sin(s * 13) * down;
      leg.rotation.z = 0.2 * Math.sin(s * 13) * down;
    }
    slowBlink((s - 2.1) / 1.0);
  } else if (endName === 'bat') {
    const hit = letterZ() + 0.55; // where she lands, nose at the letter
    if (s < 0.25) { set('follow', t, 0, 0); }
    else if (s < 0.95) { set('stalk', t, 0, 0); cat.position.z = stop; cat.rotation.y = 0.07 * Math.sin((s - 0.25) * 22) * clamp01((s - 0.4) / 0.15); } // the crouch and the bum wiggle
    else if (s < 1.3) { const u = (s - 0.95) / 0.35; set('pounce', t, 0, u); cat.position.z = stop + (hit - stop) * u; cat.position.y = 0.18 * Math.sin(Math.PI * u); }
    else if (s < 1.5) { set('land', t, 0, (s - 1.3) / 0.2); cat.position.z = hit; }
    else if (s < 2.0) { // the swipe raises legs[0], which is the far paw from the side: swap it to the near one
      set('swipe', t, 0, 0); cat.position.z = hit; if (s > 1.65) wobbleAt = s - 1.65;
      const far = cat.userData.parts.legs[0], near = nearPaw();
      if (near !== far) { near.rotation.x = -far.rotation.x; far.rotation.x = 0.12; }
    }
    else { set('requestPet', t, 0, 0); cat.position.z = hit; wobbleAt = s - 1.65; }
  } else if (endName === 'nap') {
    const R = 0.2, TURNS = 2, CIRCLE = 1.9;
    if (s < CIRCLE) {
      const u = s / CIRCLE, ry = u * TURNS * 2 * Math.PI;
      cat.rotation.y = ry; cat.position.set(R * (Math.cos(ry) - 1), 0, stop - R * Math.sin(ry)); // round the spot she picked
      set('follow', t, 1.2, 0);
    } else { cat.position.z = stop; cat.rotation.y = 0; set(s < CIRCLE + 0.35 ? 'requestPet' : 'nap', t, 0, 0); }
  } else { // fly
    const gone = clamp01((s - 1.0) / 1.2); // she hops, and it flutters up and away over the hop
    const fx = zAt(1.05 - 0.3 * clamp01(s / 1.0) - 0.2 * ease(gone)); // drifts in from the right to just ahead of her nose
    fly.visible = s > 0 && gone < 1;
    fly.position.set(0.1, 0.55 + 0.06 * Math.sin(s * 5) + 0.9 * ease(gone), fx);
    wings.forEach((m) => { const k = 0.25 + 0.75 * Math.abs(Math.sin(s * 22)); m.scale.z = k; m.position.z = m.userData.side * 0.09 * k; }); // the flap
    if (s < 1.0) set('requestPet', t, 0, 0);
    else if (s < 1.45) { const u = (s - 1.0) / 0.45; set('pounce', t, 0, u); cat.position.z = stop - 0.4 * u; cat.position.y = 0.26 * Math.sin(Math.PI * u); } // the hop after it
    else if (s < 1.65) { set('land', t, 0, (s - 1.45) / 0.2); cat.position.z = stop - 0.4; }
    else if (s < 2.7) { set('roll', t, 0, 0); cat.position.z = stop - 0.4 - 0.12 * ease((s - 1.65) / 1.05); cat.rotation.z = 0; } // the tumble
    else { set('requestPet', t, 0, 0); cat.position.z = stop - 0.52; }
  }
}

function draw(/** @type {number} */ t) {
  scene_(t);
  shadow.position.set(cat.position.x, 0.002, cat.position.z); shadow.visible = cat.position.y < 0.3;
  cat.updateMatrixWorld(true);
  // the letter she bats: a quick hop and a wobble that dies away
  letters.forEach((l, i) => { l.style.transform = ''; if (i === batIndex && wobbleAt >= 0) { const k = Math.exp(-wobbleAt * 3.2); l.style.transform = `rotate(${(-22 * k * Math.sin(wobbleAt * 17)).toFixed(2)}deg) translateY(${(-10 * k * Math.abs(Math.sin(wobbleAt * 9))).toFixed(1)}px)`; } });
  renderer.render(scene, camera);
}

export const DURATION = WALK + (endName === 'nap' ? 3.5 : endName === 'fly' ? 3.2 : endName === 'bat' ? 3.0 : 2.9);
// ready: the first frame with the cat has been drawn (this is the figure the spike measures)
const shown = (() => { draw(0); const ms = performance.now(); requestAnimationFrame(() => { window.__firstCatFrameMs = performance.now(); }); return ms; })();
const w = /** @type {any} */ (window);
w.__catDrawnMs = shown;
w.__legs = () => cat.userData.parts.legs.map((l) => ({ rx: +l.rotation.x.toFixed(2), x: +l.getWorldPosition(new THREE.Vector3()).x.toFixed(2), hipX: l.userData.hipX })); // debugging aid
w.__shot = (/** @type {string} */ name) => { const m = /^t(\d+(?:\.\d+)?)$/.exec(name); draw(m ? Number(m[1]) : 0); return name; };
let frame = 0;
w.__tour = () => { frame = 0; };
w.__frame = () => { const t = frame++ / 30; draw(t); return { done: t >= DURATION, caption: endName }; };
if (!params.has('still')) { const t0 = performance.now(); const loop = () => { const t = (performance.now() - t0) / 1000; draw(Math.min(t, DURATION)); if (t < DURATION) requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
w.__ready = true;
