// Pirate Cove, stage b (the drawn pieces: sea, ship, boardwalk, stacks, bridge, rocks, beach props): fills ST.b when it loads (piratecovestages.js).
import { ST } from './piratecovestages.js';
import { drawCove } from './piratecovedraw.js';

ST.b = Object.freeze({ draw: drawCove });
