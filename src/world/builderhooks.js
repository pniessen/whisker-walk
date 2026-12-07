// The few builders that start-up code calls (path(), puddle(), and the lake's plankBridge() and tree()), reached without importing builder.js (start-up diet 3).
// builder.js, the shared tree, rock and interior builders and everything that hangs on them are about 40 kB gzipped and are
// needed only once a place is built, so they live in the lazy place chunks. builder.js fills this slot when it loads, which is
// before any place is built. Leaf module: it imports nothing.
const notLoaded = () => { throw new Error('builder.js has not loaded'); };
export const builderHooks = /** @type {Pick<typeof import('./builder.js'), 'path' | 'puddle' | 'plankBridge' | 'tree'>} */ (
  /** @type {unknown} */ ({ path: notLoaded, puddle: notLoaded, plankBridge: notLoaded, tree: notLoaded }));
