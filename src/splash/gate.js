// All of the new loading screen that start-up carries (loaded by index.html's own module script, ahead of main.js). The show's code
// (boot.js, then flat.js or the 3-D render3d.js) is fetched only when index.html's inline script found a show asked for: `?splash=` or the
// Settings choice, which it marks by setting `__splashHide`. With neither, nothing more is fetched and today's splash plays.

const win = /** @type {(Window & { __splashHide?: () => void }) | null} */ (typeof window === 'undefined' ? null : window);

/** Settles once boot.js has run (it reads `ww.splash` as it loads), or at once when no show is asked for. */
export const splashBooted = win?.__splashHide ? import('./boot.js').then(() => {}, () => win.__splashHide?.()) : Promise.resolve();

/**
 * Keeps her cat's colours in `ww.splash` for the next launch (coatof.js). It waits for boot.js, so this launch's show has read the record
 * before the game rewrites it (a first launch shows the logo cat).
 * @param {Parameters<typeof import('./coatof.js').installSplashCoat>[0]} progression @param {Pick<Storage, 'getItem' | 'setItem'> | null} raw
 */
export const keepSplashCoat = (progression, raw) => splashBooted.then(() => import('./coatof.js')).then((m) => m.installSplashCoat(progression, raw));
