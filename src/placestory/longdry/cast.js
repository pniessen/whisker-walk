// The Moor's two casts (moor.js): three GaleClan cats and three DuskClan cats facing each other across the track at the Pines
// border. Story actors only (actors.js), never the patrol or fight systems: they stand, they talk, they sit down. In the line of
// her own side one place is left for her.
import { createActor } from './actors.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {'gale' | 'dusk'} Side */

const coat = (/** @type {number} */ base, /** @type {number} */ belly, /** @type {number} */ accent) => Object.freeze({ base, belly, accent });
// GaleClan pale and sandy, DuskClan dark: the two lines read apart from a long way off. The first of each line speaks for it.
const LINES = Object.freeze({
  gale: Object.freeze([
    { x: -39.4, z: -11, coat: coat(0xcbb386, 0xefe2c4, 0x8f7448) },
    { x: -38.5, z: -8.8, coat: coat(0xb7a894, 0xe6ded0, 0x857764) },
    { x: -38.7, z: -13.3, coat: coat(0xd9c7a2, 0xf3ead6, 0xa98f66) },
  ]),
  dusk: Object.freeze([
    { x: -44.6, z: -11, coat: coat(0x2b2a30, 0x5a5760, 0x151419) },
    { x: -45.5, z: -8.8, coat: coat(0x45342a, 0x77604e, 0x241a13) },
    { x: -45.5, z: -13.3, coat: coat(0x3c3f45, 0x6c7078, 0x202226) },
  ]),
});
const EAST = (3 * Math.PI) / 2; // (the nose is at -z)
const WEST = Math.PI / 2;

/** @param {StoryHost} host @param {Side | null} mine */
export function createStandoff(host, mine) {
  const line = (/** @type {Side} */ side) => LINES[side]
    .slice(0, mine === side ? 2 : 3)
    .map((spot, i) => createActor(host, { name: `longdry:${side}${i || '-first'}`, coat: spot.coat, scale: i ? 0.95 : 1.15, x: spot.x, z: spot.z, yaw: side === 'gale' ? WEST : EAST, pose: 'follow' }));
  const gale = line('gale');
  const dusk = line('dusk');
  return { gale, dusk, all: [...gale, ...dusk] };
}
