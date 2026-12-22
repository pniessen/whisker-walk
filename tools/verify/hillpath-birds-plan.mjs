// Prints the Long Hill birds-and-insects plan and the triangles each tier draws. node tools/verify/hillpath-birds-plan.mjs
import { birdsPlan } from '../../src/world/hillpathbirds.js';
import { makeBirds } from '../../src/world/naturebirds.js';
import { makeInsects } from '../../src/world/natureinsects.js';

for (const level of ['high', 'low', 'lite']) {
  const p = birdsPlan(level);
  const b = makeBirds({ birds: p.birds, quality: /** @type {any} */ (level), seed: 31 });
  const i = makeInsects({ insects: /** @type {any} */ (p.insects), sites: p.sites, quality: /** @type {any} */ (level), seed: 17 });
  console.log(level, JSON.stringify({ birds: p.birds.map((x) => [x.kind, x.x, x.z]), insects: p.insects.map((x) => [x.kind, x.x, x.z]), sites: p.sites.length, birdInfo: b.info, insectInfo: i.info }));
}
