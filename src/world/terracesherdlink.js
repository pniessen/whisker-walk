// ANDEAN TERRACES (slice 2): the one thing the walk's life and the lazy jobs chunk share: the family's handle. The life stage sets it when it builds and clears it when it is disposed; the lead job's actor
// (src/jobs/places/terracesacts.js) and the sun-stone's step effect read it. Pure (no THREE import), so the jobs chunk takes nothing of the life with it.
/** @typedef {{ gather(): void, leadTo(p: { x: number, z: number }, speed?: number): void, call(): void, eat(seconds?: number): void, release(): void, leadGroup: import('three').Object3D }} HerdHandle */
/** @typedef {{ t(): number, height(): number, aligned(): boolean, restart(): void }} SunHandle */
/** @type {{ herd: HerdHandle | null, sun: SunHandle | null }} */
const link = { herd: null, sun: null };
export const setHerd = (/** @type {HerdHandle | null} */ h) => { link.herd = h; };
export const setSun = (/** @type {SunHandle | null} */ s) => { link.sun = s; };
export const getHerd = () => link.herd;
export const getSun = () => link.sun;
