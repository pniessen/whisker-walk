// The parts of a walk that start-up never needs, eighth part (see walkextras.js; start-up diet 6): what startWalk builds a walk out of
// (the cat, the look, the cast, the props, the session, the finish), the teardown, the ghosts' spawn and the sun's shadow fit. With
// them go the dusk look and what only they import. One lazy chunk beside the place's; only walk.js reads it (through the pack's
// life.walk), and only from startWalk on. walkbuild.js, walkareas.js and walksession.js stay in start-up: the wind, the traversal rules and
// the water surfaces they hold are drawn on by places that are at their size ceilings.
export { setupSelf } from './walkself.js';
export { setupLook } from './walklook.js';
export { setupCast } from './walkcast.js';
export { setupGiftsAndDen, setupProps } from './walkprops.js';
export { setupEncounters } from './walkencounters.js';
export { finishStart } from './walkstart.js';
export { createWalkTeardown } from './walkend.js';
export { spawnGhosts as spawnGhostsFor } from './walkghosts.js';
export { createShadowFit, createNoShadows } from '../render/shadowfit.js';
// startWalk's two lifted blocks (game/walkstartextras.js): the decals and the sun's shadows, and the session's extras. Only startWalk reads them.
export { setupDecalsAndShadows, attachSessionExtras } from './walkstartextras.js';
// The walk's end (game/walkbank.js: bankWalk, endWalk, takeCrossing, arrivalLines): made by the first startWalk, so a walk's start-up is not held by it.
export { createWalkBank } from './walkbank.js';
