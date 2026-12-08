// The perf readout's start-up stub (start-up diet 3). The readout (perfhud.js and the frame counters it uses) is off for
// every child; it is wanted only with ?perf or the Settings box. This stub has the readout's four calls and does nothing
// until it is switched on, when it fetches the real one and passes every call on. A frame or two measured before the chunk
// arrives are simply not counted. Nothing here may import perfhud.js statically; test/perfhudlazy.test.js reads the source to keep it so.
const defaultLoad = () => import('./perfhud.js');

/** @typedef {Record<string, unknown>} PerfOpts */ // perfhud.js's options, passed through untouched
/** @typedef {() => Promise<typeof import('./perfhud.js')>} PerfLoad */
export function createLazyPerfHud(/** @type {PerfOpts} */ opts, /** @type {PerfLoad} */ load = defaultLoad) {
  let hud = /** @type {ReturnType<typeof import('./perfhud.js').createPerfHud> | null} */ (null);
  let loading = false;
  let wanted = false;
  function setEnabled(/** @type {boolean} */ on) {
    wanted = !!on;
    if (hud) { hud.setEnabled(wanted); return; }
    if (!wanted || loading) return;
    loading = true;
    load().then((m) => { hud = m.createPerfHud(/** @type {never} */ (opts)); hud.setEnabled(wanted); }, () => { loading = false; }); // offline: asked for again at the next setting
  }
  return {
    setEnabled,
    frameStart: (/** @type {number} */ now, /** @type {import('../types/ui-home.js').PerfSession | null} */ session) => { if (hud) hud.frameStart(now, session); },
    frameEnd: (/** @type {import('../types/ui-home.js').PerfSession | null} */ session, /** @type {number} */ now) => { if (hud) hud.frameEnd(session, now); },
    showDiagnostics: () => { if (hud) hud.showDiagnostics(); },
    get enabled() { return hud ? hud.enabled : false; },
  };
}
