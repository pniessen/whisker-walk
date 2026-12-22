// Stage "lighthousewild" of Lighthouse Point (see lighthousestages.js): the wild animals (lighthousewild.js, drawn with the shared nature kit), in their own lazy chunk so the story stage stays under its ceiling.
// Fills ST.wild when it loads (the loader awaits it with the base chunk and the story stage); lighthouselife.js reads the builder from ST.wild, and makes no animals if it is not in.
import { ST } from './lighthousestages.js';
import { createLighthouseWild } from './lighthousewild.js';

ST.wild = Object.freeze({ createLighthouseWild });
