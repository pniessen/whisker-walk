// The door to the walkable world map (src/worldwalk/, a lazy chunk). It is the default Change place; ?map=old keeps the pannable map
// until the owner has tried the new one, and a device with no WebGL has no picture to walk, so it keeps the old map too. This is all
// start-up carries: the keeper (src/worldwalk/index.js createDoor) and the map itself arrive with the chunk, on the first look at Change place.
export const walkMapOn = (search = globalThis.location?.search ?? '') => !/[?&]map=old\b/.test(search) && typeof globalThis.WebGLRenderingContext !== 'undefined';

/** @param {Parameters<typeof import('../worldwalk/index.js').createDoor>[0] & { note: (e: unknown) => void }} o */
export function createWalkMapDoor(o) {
  /** @type {Promise<ReturnType<typeof import('../worldwalk/index.js').createDoor>> | null} */ let door = null;
  /** @type {ReturnType<typeof import('../worldwalk/index.js').createDoor> | null} */ let kept = null; // the keeper, once it is here
  const ask = () => (door ??= import('../worldwalk/index.js').then((m) => (kept = m.createDoor(o))).catch((err) => { door = null; throw err; }));
  return {
    on: walkMapOn,
    /** What the frame holds until the chunk arrives. */
    html: '<span class="wwm-loading" aria-hidden="true">🗺️</span>',
    mount() { ask().then((d) => { if (o.live()) d.mount(); }).catch(o.note); },
    drop(keep) { if (kept) kept.drop(keep); },
    depth: () => kept?.depth() ?? 0,
    back: () => kept?.back() ?? false,
  };
}
