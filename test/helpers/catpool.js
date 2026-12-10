// Built cats, kept for the next time the same cat is asked for.
//
// A sweep over hundreds of seeds builds the same few dozen cats (breed, wear,
// options) thousands of times, and a cat's build (torso, merged vertices) is
// most of its time. Where a sweep only reads where the cats STAND, it can take
// them from here instead. Mock the game's buildCat with this in the test file:
//
//   const pool = await vi.hoisted(async () => (await import('./helpers/catpool.js')).createCatPool());
//   vi.mock('../src/cat/model.js', async (original) => pool.mock(await original()));
//
// The pool is off until pool.on = true; off, every call is the real build. On,
// pool.recycle() says the cats handed out are done with, and each goes out
// again placed, turned and sized as it was built, without what was hung on it
// since (a name tag, a legend's glow). Anything else done to it (a material, a
// pose) stays, so never use it where a test reads how a cat looks.
//
// A build draws from Math.random (three's uuids, the fur), and a pooled cat
// draws nothing: a sweep that seeds Math.random must reseed after building.
export function createCatPool() {
  const spare = new Map();
  const out = [];
  const pool = {
    on: false,
    built: 0,
    recycle() {
      for (const { key, cat, as } of out.splice(0)) {
        cat.removeFromParent();
        for (const child of [...cat.children]) if (!as.children.has(child)) cat.remove(child);
        cat.position.copy(as.position);
        cat.quaternion.copy(as.quaternion);
        cat.scale.copy(as.scale);
        cat.userData = { ...as.userData };
        spare.get(key).push({ cat, as });
      }
    },
    mock(real) {
      return {
        ...real,
        buildCat(...args) {
          if (!pool.on) return real.buildCat(...args);
          const key = JSON.stringify(args);
          if (!spare.has(key)) spare.set(key, []);
          let entry = spare.get(key).pop();
          if (!entry) {
            pool.built++;
            const cat = real.buildCat(...args);
            entry = { cat, as: { children: new Set(cat.children), position: cat.position.clone(), quaternion: cat.quaternion.clone(), scale: cat.scale.clone(), userData: { ...cat.userData } } };
          }
          out.push({ key, ...entry });
          return entry.cat;
        },
      };
    },
  };
  return pool;
}
