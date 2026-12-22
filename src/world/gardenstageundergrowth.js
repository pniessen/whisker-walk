// Stage "gardenundergrowth" of the Secret Garden (see gardenstages.js): the grass tufts in the drifts and the bluebells under the apple tree, from the shared nature kit.
// Its own chunk, so the kit's code stays out of the garden's base chunk (the garden is over its size ceiling without it); garden.js makes the undergrowth through ST.undergrowth.
import { ST } from './gardenstages.js';
import { makeGardenUndergrowth } from './gardenundergrowth.js';

Object.assign(ST, { undergrowth: Object.freeze({ makeGardenUndergrowth }) });
