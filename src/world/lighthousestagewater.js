// Stage "lighthousewater" of Lighthouse Point (see lighthousestages.js): the rock pools' damp bank and pebbles, from the shared nature kit (docs/nature-kit/water.md). Its own chunk, so the kit's code
// is not counted against the story stage's ceiling and only this world downloads it. lighthouselife.js calls it through ST.water when the life is made.
import { ST } from './lighthousestages.js';
import { createLighthouseWater } from './lighthousewater.js';

Object.assign(ST, { water: Object.freeze({ createLighthouseWater }) });
