// ww-private-family-file
// The private family edition's area: the house engine over the family plan. Only reachable through the
// `__PRIVATE_FAMILY__` block in src/world/areas.js. The real plan lives in the PRIVATE submodule at src/family/private
// (its own repository, never in this one); a checkout without it (CI, a public clone) builds the placeholder plan instead.
// Vite's glob import finds the file when it is there and gives an empty map when it is not, so nothing fails to resolve.
import { build as buildHouse } from '../world/house.js';
import { FAMILY_PLACEHOLDER_PLAN } from './placeholderplan.js';
import { FAMILY_SENTINEL } from './sentinel.js';

const found = import.meta.glob('./private/familyhome.js', { eager: true });
const own = /** @type {{ FAMILY_PLAN?: typeof FAMILY_PLACEHOLDER_PLAN } | undefined} */ (found['./private/familyhome.js']);
export { FAMILY_SENTINEL };
export const FAMILY_PLAN = own?.FAMILY_PLAN ?? FAMILY_PLACEHOLDER_PLAN;

/** @param {import('three').Scene} scene @param {Record<string, unknown>} [opts] */
export function build(scene, opts = {}) {
  return buildHouse(scene, { ...opts, plan: FAMILY_PLAN });
}
