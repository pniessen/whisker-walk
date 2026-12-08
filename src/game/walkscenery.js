// The parts of a walk that start-up never needs, fifth part (see walkextras.js; start-up diet 4): the ground's dressing (grass, the paths
// drawn in it, the evening lawn, fish, the ambient life), the walk's goals and area life, the critters, quest and secrets, and the corner map. One lazy
// chunk beside the place's; only walk.js reads it (through the pack's life.walk), and only inside startWalk.
export { dressGround, setupGoalsAndLife } from './walkdress.js';
export { setupCritters } from './walkcritters.js';
export { buildMapLayer, createMinimap } from '../ui/minimap.js'; // here, not in walklive.js: the map reads the grass's and the ambient life's own shapes
