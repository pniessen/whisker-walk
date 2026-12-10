// Dev page for the 3-D loading screen cat (src/splash/splash3d.js): see splash-3d-page.html for the URL params.
import { createSplash3d } from '../../src/splash/splash3d.js';

const params = new URLSearchParams(location.search);
// three sample coats as cat-builder looks, and the splash's own colour form (what the game will write to ww.splash)
const COATS = {
  cream: { coat: 'cream', marks: 'seal', pattern: 'solid', fur: 'short', eyes: 'blue', size: 1 },
  tabby: { coat: 'ginger', marks: 'orange', pattern: 'stripes', fur: 'short', eyes: 'green', size: 1 },
  bw: { coat: 'black', marks: 'white', pattern: 'patches', fur: 'short', eyes: 'gold', size: 1 },
  colours: { base: '#8a8f99', belly: '#e8e8ec', stripe: '#4a4f59', pattern: 'stripes', eye: '#d8b830' },
};
const coat = COATS[/** @type {keyof typeof COATS} */ (params.get('coat') ?? 'tabby')] ?? COATS.tabby;
const ending = Number(params.get('end') ?? 1);
const w = /** @type {any} */ (window);

// the logo's letters, so she can bat one
const logo = /** @type {HTMLElement} */ (document.getElementById('logo'));
const letters = [...'Whisker Walk'].map((ch) => { const s = document.createElement('span'); s.innerHTML = ch === ' ' ? '&nbsp;' : ch; logo.append(s); return s; });
const batIndex = 6;
const rect = letters[batIndex].getBoundingClientRect();
const wobble = (/** @type {number} */ since) => {
  letters.forEach((l) => { l.style.transform = ''; });
  if (since >= 0) { const k = Math.exp(-since * 3.2); letters[batIndex].style.transform = `rotate(${(-22 * k * Math.sin(since * 17)).toFixed(2)}deg) translateY(${(-10 * k * Math.abs(Math.sin(since * 9))).toFixed(1)}px)`; }
};

const t0 = performance.now();
const splash = createSplash3d();
w.__done = null;
splash.onDone = (why) => { w.__done = why; };
const still = params.has('still');
let frameClock = 0;
splash.start(/** @type {HTMLElement} */ (document.getElementById('host')), {
  ending, coat, reducedMotion: params.has('reduced'), letterX: (rect.left + rect.width / 2) / innerWidth, onLetter: wobble,
  // a still page has no clock: pictures step it by hand
  clock: still ? { now: () => 0, raf: () => 0, caf: () => {} } : undefined,
});
w.__catBuiltMs = performance.now() - t0; // page script start -> cat built and frame 0 drawn
requestAnimationFrame(() => { w.__catFrameAfterMs = performance.now() - t0; });
w.__shot = (/** @type {string} */ name) => { const m = /^t(\d+(?:\.\d+)?)$/.exec(name); splash.drawAt(m ? Number(m[1]) : 0); return name; };
w.__tour = () => { frameClock = 0; };
w.__frame = () => { const t = frameClock++ / 30; splash.drawAt(t); return { done: t >= splash.duration, caption: String(ending) }; };
w.__skip = () => splash.skip();
w.__splash = splash;
w.__ready = true;
