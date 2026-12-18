// The parts of a walk that start-up never needs, fourth part (see walkextras.js): the fights (home, border patrol, away), only ever built inside a
// walk. One lazy chunk beside the place's; only walk.js reads it (through the pack's life.walk).
export { createClanFight } from './clanfight.js';
export { setupPatrolFights } from './walkfight.js';
export { createFightUiFor as createFightUi } from '../ui/flowfightui.js'; // the play-fight dance, or the panel
