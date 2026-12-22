// Stage "treehousestory" of the Treehouse village (see treehousestages.js): the walk's life side, made once a walk. T4's friendly life and sound (treehousecritters.js: the songbirds, owl, fireflies,
// leaves, creak and chime) and the tree's four low-poly cats (treehousecats.js). They moved out of the branches stage with no change of behaviour: treehouse.js calls them through ST.story inside its life,
// which runs after the area loader has awaited every stage with the base chunk.
import { ST } from './treehousestages.js';
import { createTreehouseCritters } from './treehousecritters.js';
import { createTreehouseCats } from './treehousecats.js';
import { createTreehouseGround } from './treehousegroundkit.js';
import { createTreehouseBirdsInsects } from './treehousebirdsinsects.js';

// The tree's cats come with the painted floor and its stones (treehousegroundkit.js): they share the walk's one life, and the floor is given back when the cats go.
function catsAndGround(/** @type {Parameters<typeof createTreehouseCats>[0]} */ ctx) {
  const cats = createTreehouseCats(ctx);
  if (!cats || !ctx?.scene) return cats;
  const ground = createTreehouseGround({ scene: ctx.scene, reducedMotion: ctx.reducedMotion, tier: ctx.tier });
  const done = cats.dispose;
  cats.dispose = () => { ground.dispose(); done.call(cats); };
  return cats;
}

// The beauty pass for birds (treehousebirdsinsects.js): a loose flock of three songbirds on the lawn beside the arrival path, made by treehouse.js's life beside the critters.
function birds(/** @type {Parameters<typeof createTreehouseBirdsInsects>[0]} */ ctx) {
  const scene = ctx?.scene;
  if (!scene) return null;
  const flock = createTreehouseBirdsInsects(ctx);
  for (const o of flock.objects) scene.add(o);
  return {
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ catPos) { flock.update(t, catPos); },
    dispose() { for (const o of flock.objects) scene.remove(o); flock.dispose(); },
  };
}

Object.assign(ST, { story: Object.freeze({ critters: createTreehouseCritters, cats: catsAndGround, birds }) });
