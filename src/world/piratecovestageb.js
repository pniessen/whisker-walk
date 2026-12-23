// Pirate Cove, stage b (the drawn pieces: sea, ship, boardwalk, stacks, bridge, rocks, beach props, and the life): fills ST.b when it loads (piratecovestages.js).
import { ST } from './piratecovestages.js';
import { drawCove } from './piratecovedraw.js';
import { createPiratecoveLife } from './piratecovelife.js';
import { livelyStage } from './lively/plan.js';
import { PLAN as LIVELY } from './lively/plans/piratecove.js';

ST.b = Object.freeze({ draw: drawCove, life: (/** @type {Parameters<typeof createPiratecoveLife>[0]} */ ctx) => createPiratecoveLife(ctx), lively: livelyStage(LIVELY) });
