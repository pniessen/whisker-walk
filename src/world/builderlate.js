// What start-up modules import instead of builder.js for path(), puddle(), plankBridge() and tree() (start-up diet 3; see builderhooks.js).
// Under vitest builder.js is imported at once, so a test that calls these sees them as it did when they were static.
import { builderHooks } from './builderhooks.js';
if (import.meta.env.MODE === 'test') await import('./builder.js');
export const path = /** @type {typeof import('./builder.js').path} */ ((...a) => builderHooks.path(...a));
export const puddle = /** @type {typeof import('./builder.js').puddle} */ ((...a) => builderHooks.puddle(...a));
export const plankBridge = /** @type {typeof import('./builder.js').plankBridge} */ ((...a) => builderHooks.plankBridge(...a));
export const tree = /** @type {typeof import('./builder.js').tree} */ ((...a) => builderHooks.tree(...a));
