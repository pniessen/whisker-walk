// TV mode's wiring (the lazy chunk's context, the pad hint translator, the offer and the loader), lifted out of
// init() in main.js (review F). Pure move, same order. Nothing else in start-up may import src/tv/ (the build checks):
// every use here is a dynamic import().

import { createTvLoader, tvHooks, watchForTv } from '../tvseam.js';
import { createConfirmCard } from '../ui/confirmcard.js';
import { line as tutorialLine } from '../tutorialwords.js';
import { note } from '../diagnostics.js';

/** @param {import('../types/bootdeps.js').TvWiringDeps} d */
export function createTvWiring(d) {
  const { settings, hud, gamepad, homeClear, getHomebase } = d;
  const tvContext = () => ({ doc: document, win: window, settings, toast: (/** @type {Parameters<typeof hud.toast>[0]} */ m) => hud.toast(m), padInfo: () => gamepad.padInfo(), homeClear, createConfirmCard, enable: () => { tvLoader.apply(true); getHomebase().refresh(); } });
  // A pad used full-screen on a big display, at home: offer TV mode, once per page load.
  // A pad without TV mode: its first use loads the small hint translator (keys -> buttons), then says so again.
  let padHintsLoading = false;
  const padHintsOn = (/** @type {import('../types/padglue.js').PadInfo} */ i) => {
    if (padHintsLoading) return;
    padHintsLoading = true;
    import('../tv/index.js').then((m) => { m.startLite(tvContext()); tvHooks.padUse?.(i); }).catch((err) => { padHintsLoading = false; note('tv', err); });
  };
  const tvOffer = watchForTv({ win: window, settings, homeClear, onOffer: () => import('../tv/index.js').then((m) => m.offer(tvContext())).catch((err) => note('tv', err)) });
  const tvLoader = createTvLoader({
    load: () => import('../tv/index.js'),
    ctx: tvContext,
    settings,
    onFail: (err) => {
      note('tv', err);
      hud.toast(tutorialLine('pad.settings.tv-failed'));
      getHomebase().refresh();
    },
  });
  return { padHintsOn, tvOffer, tvLoader };
}
