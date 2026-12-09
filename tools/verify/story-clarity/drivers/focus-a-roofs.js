// The Rooftops: the nest is down and the bell lies below it. She is placed on the warehouse roof (the climb is not driven).
import { PILE } from '../../../../src/placestory/roofs/spots.js';
import { skills, record } from './_focus-a.js';
export default {
  id: 'focus-a-roofs', place: 'roofs', title: 'cue marks: the Magpie’s Stash', premise: 'the bell to take, on the warehouse roof: 5 m, then 13 m before and after a meow',
  async *run(h) {
    await h.load({ place: 'roofs', save: (p) => { skills(p); record(p, 'roofs', { step: 2, flags: 16 }); } });
    await h.explore();
    yield await h.arrive();
    h.closeCards();
    const at = (p) => { const g = h.S().ground.y(p.x, p.z); return { x: p.x, z: p.z, y: PILE.bell.y - g }; };
    for (const [name, d] of [['near', { x: -3, z: -4 }], ['far', { x: -12, z: -5 }]]) {
      const spot = at({ x: PILE.bell.x + d.x, z: PILE.bell.z + d.z });
      await h.stand(spot, PILE.bell, 1200);
      await h.sleep(4500);
      h.put(spot, PILE.bell); await h.sleep(600);
      yield h.shot(name, 'b', `${Math.hypot(d.x, d.z).toFixed(0)} m from the bell`);
    }
    await h.meow(); await h.sleep(1500);
    yield h.shot('far-meow', 'c', 'after one meow');
  },
};
