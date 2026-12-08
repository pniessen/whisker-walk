// The parts of a walk that start-up never needs, sixth part (see walkextras.js; start-up diet 4): the walk's chat (bubbles, the
// wheel, the room's handlers). One lazy chunk beside the place's; only walk.js reads it (through the pack's life.walk), and only
// inside startWalk. The rivals (walkrival.js) stay in start-up: the role quests' own download counts what they share (intruders.js).
export { wireChat } from './walkchat.js';
