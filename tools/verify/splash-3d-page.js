// Dev page for the 3-D loading screen cat (src/splash/splash3d.js): see splash-3d-page.html for the URL params.
import { createSplash3d } from '../../src/splash/splash3d.js';

const params = new URLSearchParams(location.search);
// sample coats as cat-builder looks (they go through lookToStyle), and the splash's own colour form (what the game writes to ww.splash)
const COATS = {
  cream: { coat: 'cream', marks: 'seal', pattern: 'solid', fur: 'short', eyes: 'blue', size: 1 },
  tabby: { coat: 'ginger', marks: 'orange', pattern: 'stripes', fur: 'short', eyes: 'green', size: 1 },
  bw: { coat: 'black', marks: 'white', pattern: 'patches', fur: 'short', eyes: 'gold', size: 1 },
  calico: { coat: 'cream', marks: 'orange', pattern: 'patches', fur: 'short', eyes: 'copper', size: 1 },
  points: { coat: 'seal', marks: 'seal', pattern: 'points', fur: 'short', eyes: 'blue', size: 1 },
  socks: { coat: 'black', marks: 'white', pattern: 'socks', fur: 'short', eyes: 'gold', size: 1 },
  colours: { base: '#8a8f99', belly: '#e8e8ec', stripe: '#4a4f59', pattern: 'stripes', eye: '#d8b830' },
};
const coat = COATS[/** @type {keyof typeof COATS} */ (params.get('coat') ?? 'tabby')] ?? COATS.tabby;
const ending = Number(params.get('end') ?? 1);
const w = /** @type {any} */ (window);

// the real logo's layout, measured now: where its ground line is, how wide it is, and where the "2" is (as fractions of the host)
const host = /** @type {HTMLElement} */ (document.getElementById('host'));
const letter = /** @type {Element} */ (document.getElementById('letter2'));
function measure() {
  const hr = host.getBoundingClientRect();
  const g = /** @type {Element} */ (document.getElementById('ground')).getBoundingClientRect();
  const st = /** @type {Element} */ (document.getElementById('splash-stage')).getBoundingClientRect();
  const l = letter.getBoundingClientRect();
  // the paw meets the "2" in the middle of its glyph
  return { ground: (g.top - hr.top) / hr.height, logoWidth: st.width / hr.width, letterX: (l.left + l.width / 2 - hr.left) / hr.width, letterY: (l.top + l.height / 2 - hr.top) / hr.height };
}
const m = measure();

// the "2" wobbles the way the flat version's does (flat.css @keyframes wobble: 1 s, ease-out between the keyframes)
const WOBBLE = [[0, 0, 0, 0], [0.1, 22, 8, -10], [0.28, -16, 0, 0], [0.46, 10, 0, 0], [0.64, -6, 0, 0], [0.82, 3, 0, 0], [1, 0, 0, 0]];
const easeOut = (/** @type {number} */ x) => x * (2 - x); // close to CSS ease-out
const wobble = (/** @type {number} */ since) => {
  const el = /** @type {HTMLElement} */ (letter);
  if (!(since >= 0) || since >= 1) { el.style.rotate = ''; el.style.translate = ''; return; }
  let i = 1; while (WOBBLE[i][0] < since) i++;
  const a = WOBBLE[i - 1], b = WOBBLE[i], k = easeOut((since - a[0]) / (b[0] - a[0]));
  el.style.rotate = `${a[1] + (b[1] - a[1]) * k}deg`;
  el.style.translate = `${a[2] + (b[2] - a[2]) * k}px ${a[3] + (b[3] - a[3]) * k}px`;
};

const t0 = performance.now();
const splash = createSplash3d();
w.__done = null;
splash.onDone = (why) => { w.__done = why; };
const still = params.has('still');
let frameClock = 0;
splash.start(host, {
  ending, coat, reducedMotion: params.has('reduced'), ground: m.ground, letterX: m.letterX, letterY: m.letterY, logoWidth: m.logoWidth, onLetter: wobble,
  // a still page has no clock: pictures step it by hand
  clock: still ? { now: () => 0, raf: () => 0, caf: () => {} } : undefined,
});
w.__catBuiltMs = performance.now() - t0; // page script start -> cat built and frame 0 drawn
requestAnimationFrame(() => { w.__catFrameAfterMs = performance.now() - t0; });
w.__shot = (/** @type {string} */ name) => { const mm = /^t(\d+(?:\.\d+)?)$/.exec(name); splash.drawAt(mm ? Number(mm[1]) : 0); return name; };
w.__tour = () => { frameClock = 0; };
w.__frame = () => { const t = frameClock++ / 30; splash.drawAt(t); return { done: t >= splash.duration, caption: String(ending) }; };
w.__skip = () => splash.skip();
w.__measure = () => ({ ...measure(), width: innerWidth, height: innerHeight });
w.__splash = splash;
w.__ready = true;
