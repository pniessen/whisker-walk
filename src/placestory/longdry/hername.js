// The name her cat is called by now: a made cat's shown name (its ending follows her rank), or the one she gave a ready-made cat, or
// null for a cat with no name given. Shared by the Long Dry's ceremonies and chapters; no THREE.
import { activeCat, ownRole } from '../../customcats.js';
import { validPetName } from '../../net.js';

/** @param {import('../../types/save.js').State} state @returns {string | null} */
export function herNameNow(state) {
  const name = ownRole(state)?.name ?? activeCat(state).name;
  return validPetName(name) ? name : null;
}
