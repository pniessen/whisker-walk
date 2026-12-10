// A WORLD AREA'S OWN STORY AND THE CUE MARKS (?cues=1). The place stories of placestory/list.js get their marks from the story host; a story kept in its
// area's life (Snowville's Lantern Night) has no host, so this stands in for one around the same engine (cuestory.js). Lazy: imported only with the flag.
// To give another area's story the marks (the Jungle's, the Treehouse's):
//   1. write a pure function that answers what the open step wants (the Cue of cuestory.js), or null (world/snowvillecue.js is the model);
//   2. in the area's life, `if (cuesOn()) import(...)`, make one with createAreaStoryCues and call update() LAST in the life's own update (the walk has
//      placed the follow camera by then, so the camera beat can write it), and dispose() with the life;
//   3. hide the story's old glints and rings when cuesOn(), and bring them back if that import fails (world/snowville.js marksLost).
import { createStoryCues } from './cuestory.js';

/** @typedef {import('./cuestory.js').Cue} Cue */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ update(dt: number, cat: Pt | null | undefined, camera: unknown, session: unknown, quiet?: boolean): void, dispose(): void, readonly open: string | null }} AreaCues */

/**
 * @param {{ place: string, scene: import('three').Scene, ground: { y(x: number, z: number): number }, reducedMotion?: boolean, audio?: unknown, cue(dt: number, session: unknown): Cue | null }} o
 * @returns {AreaCues}
 */
export function createAreaStoryCues({ place, scene, ground, reducedMotion = false, audio, cue }) {
  let engine = /** @type {ReturnType<typeof createStoryCues> | null} */ (null);
  const stop = () => { engine?.dispose(); engine = null; };
  const cat = { position: /** @type {Pt} */ ({ x: 0, z: 0 }) };
  const walk = { camera: /** @type {unknown} */ (null), audio };
  return {
    // quiet: a place job (which has its own marks) or a second cat on this screen: everything is taken down, with no celebration
    update(dt, catPos, camera, session, quiet = false) {
      if (quiet || !catPos || !session) { stop(); return; }
      cat.position = catPos;
      walk.camera = camera;
      engine ??= createStoryCues(/** @type {never} */ ({ place, session, scene, ground, cat, reducedMotion, walk }));
      engine.update(dt, catPos, cue(dt, session));
      engine.afterCamera(dt);
    },
    dispose: stop,
    get open() { return engine?.open ?? null; },
  };
}
