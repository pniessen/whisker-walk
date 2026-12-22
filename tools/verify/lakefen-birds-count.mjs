// Prints the kit's triangle counts per bird kind (a scratch helper for the lakefen birds pass).
import { makeBirds } from '../../src/world/naturebirds.js';
import { makeInsects } from '../../src/world/natureinsects.js';
for (const kind of ['duck', 'wader', 'soarer', 'songbird']) {
  for (const quality of ['high', 'low']) {
    const f = makeBirds({ birds: [{ kind, x: 0, z: 0 }], quality });
    console.log(kind, quality, JSON.stringify(f.info));
  }
}
for (const kind of ['dragonfly', 'butterfly']) {
  const f = makeInsects({ insects: [{ kind, x: 0, z: 0 }], sites: [[0, 0.3, 0]] });
  console.log(kind, JSON.stringify(f.info));
}
