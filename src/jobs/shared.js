// What the jobs core shares with the job runner (live.js, a later chunk fetched with the place: places/registry.js loadPlace), as a leaf: a place chunk
// registers its endings and the job set asks HUSH without either of them bringing the runner along.
export const ENDINGS = /** @type {Record<string, Function>} */ ({});
export const registerEnding = (/** @type {string} */ id, /** @type {Function} */ fn) => { ENDINGS[id] = fn; };
// Yes, bystanders keep quiet within HUSH metres of anything a job's current step is about (live.js jobHush, notice.js).
export const HUSH = 10;
// A step actor is freed when its step ends, but what it watches with lives in the cast: this stand-in hands everything to the cast's actor `opts.of` and frees nothing.
export function makeStandIn(/** @type {unknown} */ actorCtx, /** @type {{ of?: string }} */ opts, /** @type {import('../types/jobs.js').JobKit} */ k) {
  const base = k?.cast?.actors?.get(/** @type {string} */ (opts.of));
  if (!base) return null;
  return {
    group: base.group, voice: base.voice,
    lookAt: (/** @type {import('../types/jobs.js').JobPoint} */ q) => base.lookAt?.(q), faceTo: (/** @type {import('../types/jobs.js').JobPoint} */ q) => base.faceTo?.(q), walkTo: (/** @type {import('../types/jobs.js').WalkTarget} */ q, /** @type {number | undefined} */ s) => base.walkTo?.(q, s), sit: () => base.sit?.(), call: () => base.call?.(), act: (/** @type {string} */ a) => base.act?.(a),
    update() {}, dispose() {},
  };
}
// The finish scene as the place files see it (through stay.js and cuddle.js). The code (staylive.js, cuddlelive.js) is in the scene's own chunk (scenekit.js, fetched
// beside a place's recipes), which fills these in as the walk fills tools.js; the forwarders ride in the core, so that no place's download carries any of it.
/** @typedef {Pick<typeof import('./staylive.js'), 'stayWith' | 'shotView'> & Pick<typeof import('./cuddlelive.js'), 'reunion' | 'cuddle'>} SceneKit */
let scene = /** @type {SceneKit} */ (/** @type {unknown} */ ({}));
export const useScene = (/** @type {SceneKit} */ k) => { scene = k; };
export const stayWith = (/** @type {Parameters<SceneKit['stayWith']>} */ ...a) => scene.stayWith(...a);
export const shotView = (/** @type {Parameters<SceneKit['shotView']>} */ ...a) => scene.shotView(...a);
export const reunion = (/** @type {Parameters<SceneKit['reunion']>} */ ...a) => scene.reunion(...a);
export const cuddle = (/** @type {Parameters<SceneKit['cuddle']>} */ ...a) => scene.cuddle(...a);
