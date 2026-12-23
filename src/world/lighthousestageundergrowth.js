// Stage "lighthouseundergrowth" of Lighthouse Point (see lighthousestages.js): the undergrowth pass's dune grass and sea holly drifts, from the shared nature kit. Its own small chunk, so the kit's code (about 20 kB gzipped)
// stays out of the story stage and out of the start-up; lighthouse.js makes the drifts with the place through ST.undergrowth, which the area loader has awaited with the base chunk.
import { ST } from './lighthousestages.js';
import { createLighthouseUndergrowth } from './lighthouseundergrowth.js';

Object.assign(ST, { undergrowth: Object.freeze({ createLighthouseUndergrowth }) });
