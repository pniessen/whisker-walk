// The skateboard's switch. ON for everyone (the owner's yes, 2026-12-10); ?skate=0 (or a test's setSkate(false)) turns it off for one page load. Read at call time,
// never at import. With it off nothing of src/skate/ is ever fetched.
/** @type {boolean | null} */ let forced = null;
export function skateOn() {
  if (forced !== null) return forced;
  try {
    return new URLSearchParams(globalThis.location?.search ?? '').get('skate') !== '0';
  } catch {
    return true;
  }
}
/** For tests and harness pages: true or false forces it, null goes back to the address bar. */
export function setSkate(/** @type {unknown} */ value) {
  forced = value === null || value === undefined ? null : !!value;
}

/** A place's own life with the skateboard beside it: its found boards, its prompt and its frame. With the switch off the life is returned untouched. The life's getters stay
 * getters (the Market's has several).
 * @template {import('./types/skate.js').SkateHostLife} T
 * @param {T} life the place's own
 * @param {{ areaId: string, areaData: object, scene?: object, player?: object, ground?: object, reducedMotion?: boolean }} kit
 * @returns {T} */
export function withSkate(life, kit) {
  if (!skateOn() || !kit.scene || !kit.player) return life;
  /** @type {ReturnType<typeof import('./skate/boardlive.js').createBoardLive> | null} */ let live = null;
  /** @type {typeof import('./skate/boardlive.js') | null} */ let module = null;
  let gone = false;
  const ready = import('./skate/boardlive.js').then((m) => { module = m; }).catch((err) => { console.warn('the skateboard did not load', err); });
  const mine = {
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
  return /** @type {T} */ (Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(life), ...Object.getOwnPropertyDescriptors(mine) }));
}

/** A place with no life of its own (the Docks, the Fairground): with the switch on its record gets one that is the skateboard alone; with it off the record is untouched.
 * @template {object} R
 * @param {string} areaId @param {R} record @returns {R} */
export function skateRecord(areaId, record) {
  if (skateOn()) /** @type {R & { life?: unknown }} */ (record).life = (/** @type {{ scene?: object, player?: object, ground?: object, reducedMotion?: boolean }} */ { scene, player, ground, reducedMotion } = {}) => withSkate({ update() {}, dispose() {} }, { areaId, areaData: record, scene, player, ground, reducedMotion });
  return record;
}
