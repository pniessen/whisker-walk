// May a place's story run now: one cat in the walk, or a second one that can play it as well (coop.story: src/coop/acts.js is in).
import { coop } from './coopseam.js';
export const solo = () => !coop.two || !!coop.story;
