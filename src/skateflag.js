// The skateboard's switch: ?skate=1 (or a test's setSkate(true)). OFF by default. Read at call time, never at import. With it off nothing of src/skate/ is ever fetched.
/** @type {boolean | null} */ let forced = null;
export function skateOn() {
  if (forced !== null) return forced;
  try {
    const search = globalThis.location?.search;
    return typeof search === 'string' && new URLSearchParams(search).get('skate') === '1';
  } catch {
    return false;
  }
}
/** For tests and harness pages: true or false forces it, null goes back to the address bar. */
export function setSkate(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}

/** A place's own life with the skateboard beside it: its found boards, its prompt and its frame. With the switch off the life is returned untouched.
 * @template {import('./types/skate.js').SkateHostLife} T
 * @param {T} life the place's own
 * @param {{ areaId: string, areaData: object, scene?: object, player?: object, ground?: object, reducedMotion?: boolean }} kit */
export function withSkate(life, kit) {
  if (!skateOn() || !kit.scene || !kit.player) return life;
  /** @type {ReturnType<typeof import('./skate/boardlive.js').createBoardLive> | null} */ let live = null;
  /** @type {typeof import('./skate/boardlive.js') | null} */ let module = null;
  let gone = false;
  const ready = import('./skate/boardlive.js').then((m) => { module = m; }).catch((err) => { console.warn('the skateboard did not load', err); });
  return {
    ...life,
    skateReady: ready,
    get skate() { return live; },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ catPos, /** @type {unknown} */ camera, /** @type {object} */ session) {
      life.update?.(dt, t, catPos, camera, session);
      if (!module || gone || !session) return;
      if (!live) { live = module.createBoardLive(/** @type {import('./types/skate.js').SkateSession} */ (session), /** @type {Parameters<typeof module.createBoardLive>[1]} */ (kit)); live.install(); }
      live.setCamera(/** @type {import('three').PerspectiveCamera} */ (camera));
    },
    promptAt(/** @type {unknown} */ p) { return live?.promptAt(/** @type {{ x: number, z: number }} */ (p)) ?? life.promptAt?.(p) ?? null; },
    interact() { return live?.interact() ?? life.interact?.() ?? null; },
    dispose() { gone = true; live?.dispose(); live = null; life.dispose?.(); },
  };
}
