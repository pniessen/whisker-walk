// What is added to the world map on top of its picture (wave 2). Each feature is a plain object with any of:
//   tick(dt, t) -> true when it moved something (the loop renders only then)   update(model, state)   the save changed
//   placed(project)  the place names were just positioned                      intents(list)          what a hand meant
//   attach() / detach()  the map came on screen / was drawn over               dispose()
// composeFeatures makes one feature of many. createFeatureHost fetches the lazy ones after the map's first frame, each its own
// chunk: a fetch or a feature that fails is logged and left out, and the map goes on without it.

import { tourOn } from '../tourflag.js';

/** @typedef {ReturnType<typeof import('./model.js').walkMapModel>} Model */
/** @typedef {(x: number, z: number, h?: number) => ({ x: number, y: number } | null)} Project */
/** @typedef {import('./gestures.js').Intent} Intent */
/**
 * @typedef {{
 *   tick?: (dt: number, t: number) => boolean | void,
 *   update?: (model: Model, state: import('../types/save.js').State) => void,
 *   placed?: (project: Project) => void,
 *   intents?: (list: Intent[]) => void,
 *   attach?: () => void,
 *   detach?: () => void,
 *   dispose?: () => void }} Feature
 */
/**
 * What a feature is given. `scene` is the only way to the picture (sceneapi.js). `reduced` is reduced motion (read it each
 * time), `lite` a slow device (render/adaptive.js's lite rung or below), `now` the clock (a test or a picture page gives its
 * own), `redraw` asks for one render after a change made outside tick.
 * @typedef {{
 *   scene: import('./sceneapi.js').WorldSceneApi,
 *   root: HTMLElement, view: HTMLElement, stopsEl: HTMLElement,
 *   getModel: () => Model,
 *   getState: () => import('../types/save.js').State,
 *   reduced: () => boolean,
 *   now: () => Date,
 *   lite: boolean,
 *   storage: Storage,
 *   visit: (id: string) => void,
 *   showCard: (id: string) => void,
 *   redraw: () => void }} FeatureCtx
 */
/** @typedef {() => Promise<(ctx: FeatureCtx) => Feature>} FeatureLoader */

const warn = (/** @type {string} */ what, /** @type {unknown} */ err) => console.warn(`Whisker Walk: a world map extra ${what}`, err);

/** Many features as one. A feature that throws is dropped, so one broken extra never stops the map. @param {Feature[]} list */
export function composeFeatures(list) {
  const live = [...list];
  /** @param {(f: Feature) => void} call */
  const each = (call) => {
    for (const f of [...live]) {
      try { call(f); } catch (err) {
        warn('failed and was switched off', err);
        live.splice(live.indexOf(f), 1);
        try { f.dispose?.(); } catch { /* gone */ }
      }
    }
  };
  return {
    /** @param {Feature} f */
    push: (f) => { live.push(f); },
    get size() { return live.length; },
    /** @param {number} dt @param {number} t */
    tick(dt, t) { let moved = false; each((f) => { if (f.tick?.(dt, t)) moved = true; }); return moved; },
    /** @type {NonNullable<Feature['update']>} */
    update(model, state) { each((f) => f.update?.(model, state)); },
    /** @param {Project} project */
    placed(project) { each((f) => f.placed?.(project)); },
    /** @param {Intent[]} intents */
    intents(intents) { each((f) => f.intents?.(intents)); },
    attach() { each((f) => f.attach?.()); },
    detach() { each((f) => f.detach?.()); },
    dispose() { each((f) => f.dispose?.()); live.length = 0; },
  };
}

/** The Board's table map: on the console builds, or ?table=1 on a desk. */
export function tableWanted(search = globalThis.location?.search ?? '') {
  return (typeof __BOARD__ !== 'undefined' && __BOARD__) || /[?&]table=1\b/.test(search);
}

/** The lazy extras this device gets. @returns {FeatureLoader[]} */
export function featureLoaders(table = tableWanted()) {
  /** @type {FeatureLoader[]} */
  const list = [() => import('./life/index.js').then((m) => m.createLife)];
  if (tourOn()) list.push(() => import('../tour/mapfeature.js').then((m) => m.createTourBalloon)); // ?tour=1: Juniper's balloon
  if (table) list.push(() => import('./table/index.js').then((m) => m.createTable));
  return list;
}

/** Run when the page next has a moment. @param {() => void} fn */
export function whenIdle(fn) {
  if (typeof globalThis.requestIdleCallback === 'function') globalThis.requestIdleCallback(() => fn(), { timeout: 1500 });
  else setTimeout(fn, 200);
}

/**
 * The map's one keeper of features. Nothing is fetched until `start(ctx)` (the first frame has been drawn); a feature that
 * arrives late is told the save as it is now, and whether the map is on screen.
 * @param {{ loaders?: FeatureLoader[], idle?: (fn: () => void) => void, own?: Feature[] }} [o]
 */
export function createFeatureHost({ loaders = featureLoaders(), idle = whenIdle, own = [] } = {}) {
  const all = composeFeatures(own);
  let started = false, attached = false, disposed = false;
  /** @param {FeatureCtx} ctx @param {FeatureLoader} load */
  const fetchOne = async (ctx, load) => {
    try {
      const create = await load();
      if (disposed) return;
      const f = create(ctx);
      const one = composeFeatures([f]); // (so a first call that throws drops it before it joins)
      one.update(ctx.getModel(), ctx.getState());
      if (attached) one.attach();
      if (!one.size) return;
      all.push(f);
      ctx.redraw();
    } catch (err) { warn('could not start', err); }
  };
  return {
    get size() { return all.size; },
    get started() { return started; },
    /** @param {FeatureCtx} ctx */
    start(ctx) {
      if (started || disposed) return;
      started = true;
      idle(() => { if (!disposed) for (const load of loaders) fetchOne(ctx, load); });
    },
    tick: all.tick,
    update: all.update,
    placed: all.placed,
    intents: all.intents,
    attach() { attached = true; all.attach(); },
    detach() { attached = false; all.detach(); },
    dispose() { disposed = true; attached = false; all.dispose(); },
  };
}
