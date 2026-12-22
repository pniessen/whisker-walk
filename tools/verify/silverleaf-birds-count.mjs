// Prints the kit's triangle counts for one bird of each kind and one insect of each kind, high and low.
import { makeBirds } from '../../src/world/naturebirds.js';
import { makeInsects } from '../../src/world/natureinsects.js';
for (const q of ['high', 'low']) {
  for (const kind of ['songbird', 'crow', 'soarer']) console.log(q, kind, makeBirds({ birds: [{ kind, x: 0, z: 0 }], quality: q }).info);
  for (const kind of ['butterfly', 'bee']) console.log(q, kind, makeInsects({ insects: [{ kind, x: 0, z: 0 }], quality: q }).info);
}
