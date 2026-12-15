// The player's own cat as the five colours the loading screen draws (src/splash/store.js), and the hook that keeps
// `ww.splash` current: written whenever the active cat is loaded or changed (progression's save). Colours only.
import { activeCat, sanitizeLook, COATS, MARKS, EYES } from '../customcats.js';
import { catStyle } from '../cat/model.js';
import { LOGO_COAT, PATTERNS, readSplash, writeSplash } from './store.js';

/** @param {number | undefined} n */ const hex = (n = 0) => '#' + (n & 0xffffff).toString(16).padStart(6, '0');
const READY_MADE_EYE = hex(EYES.gold.hex);

/** The one pattern a ready-made breed's style draws (the game's own flags, src/cat/model.js): points, patches (calico when it has a second colour), stripes, then socks. @param {{ stripes?: boolean, points?: boolean, patches?: boolean, calicoMore?: boolean, socks?: boolean }} s */
function readyMadePattern(s) {
  if (s.points) return 'points';
  if (s.patches) return s.calicoMore ? 'calico' : 'patches';
  if (s.stripes) return 'stripes';
  return s.socks ? 'socks' : 'solid';
}

/** @param {Parameters<typeof activeCat>[0] | null | undefined} state @returns {import('./store.js').SplashCoat} */
export function coatFromState(state) {
  if (!state?.equipped) return LOGO_COAT; // a brand-new device: no cat chosen yet
  const a = activeCat(state);
  if (a.look) {
    const l = sanitizeLook(a.look);
    // stripe is the marks colour: the tabby stripes, the points, the patches
    return { base: hex(COATS[l.coat].hex), belly: hex(COATS[l.coat].belly), stripe: hex(MARKS[l.marks].hex), pattern: PATTERNS.includes(l.pattern) ? l.pattern : 'solid', eye: hex(EYES[l.eyes].hex) };
  }
  const s = /** @type {{ base?: number, belly?: number, accent?: number, stripes?: boolean, points?: boolean, patches?: boolean, calicoMore?: boolean, patch2?: number, socks?: boolean }} */ (catStyle(a.breed));
  const base = s.base;
  if (typeof base !== 'number') return LOGO_COAT; // a breed with no coat row (Hagrid is built apart)
  const coat = { base: hex(base), belly: hex(s.belly ?? base), stripe: hex(s.accent ?? base), pattern: readyMadePattern(s), eye: READY_MADE_EYE };
  return coat.pattern === 'calico' && typeof s.patch2 === 'number' ? { ...coat, patch2: hex(s.patch2) } : coat;
}

/** Writes her colours when they changed. @param {Pick<Storage, 'getItem' | 'setItem'> | null} storage @param {Parameters<typeof activeCat>[0] | null | undefined} state */
export function syncSplashCoat(storage, state) {
  if (!storage) return;
  const coat = coatFromState(state);
  if (JSON.stringify(readSplash(storage).coat) === JSON.stringify(coat)) return;
  writeSplash(storage, { coat });
}

/** Called once from main.js: now, and after every save of the progression. @param {{ onSaved: ((s: import('../types/save.js').State) => void) | null, state: import('../types/save.js').State }} progression @param {Pick<Storage, 'getItem' | 'setItem'> | null} raw the unscoped storage the splash reads */
export function installSplashCoat(progression, raw) {
  const sync = () => { try { syncSplashCoat(raw, progression.state); } catch { /* the splash is never worth a crash */ } };
  progression.onSaved = sync;
  sync();
}
