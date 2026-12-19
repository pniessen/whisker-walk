// The parts of a walk that start-up never needs, sixth part (see walkextras.js; start-up diet 4): the walk's chat (bubbles, the
// wheel, the room's handlers). One lazy chunk beside the place's; only walk.js reads it (through the pack's life.walk), and only
// inside startWalk. The rivals are their own walk chunk (walkrival.js, start-up diet 5).
export { wireChat } from './walkchat.js';
export { setupCritters } from './walkcritters.js'; // the critters, quest and secrets: here, not in walkscenery.js (start-up diet 6), for its 30 kB ceiling
export { createPartyBalloons } from '../render/partyballoons.js'; // the birthday balloons: here, not in walklive.js, for its 30 kB ceiling
