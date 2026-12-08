// Where each place story has its spots (src/placestory/), and how near she must be for the story to answer there. -> [{ name, x, z, reach }], [] for a place with no story.
// Read from each story's own data, so a spot that moves is seen.
export async function storySpots(place) {
  const out = [];
  const add = (name, p, reach) => out.push({ name: `story ${name}`, x: p.x, z: p.z, reach });
  if (place === 'neighborhood') {
    const L = await import('../../src/placestory/neighborhood/layout.js');
    add('the woman', L.WOMAN, L.R.woman);
    add('the peg', L.PEG, L.R.clue);
    add('the drag line', L.DRAG_FROM, L.R.clue);
    add('the trail end', L.TRAIL_END, L.R.end);
    for (const [i, w] of L.WRONG_TRAILS.entries()) add(`wrong trail ${i}`, w.to, L.R.end);
    for (const [who, p] of Object.entries(L.PATCHES)) add(`the ${who} patch`, p, L.R.patch);
    for (const [id, p] of Object.entries(L.SOFT)) add(`the ${id}`, p, L.R.thing);
    add('the nest', L.NEST, L.R.porch);
    add('the porch crack', L.CRACK, L.R.crack);
    add('the hollow', L.HOLLOW, L.R.hollow);
  }
  if (place === 'seaside') {
    const L = await import('../../src/placestory/seaside/layout.js');
    for (const [i, p] of L.DIGS.entries()) add(`heap ${i}`, p, L.R.dig);
    for (const [i, p] of L.PLANKS.entries()) add(`plank ${i}`, p, 1);
    for (const [i, p] of L.SLOTS.entries()) add(`plank mark ${i}`, p, L.R.lay);
  }
  if (place === 'house') {
    const S = await import('../../src/placestory/house/spots.js');
    add('the cushion', S.CAT_AT, S.SPOT.ask);
    for (const c of S.CORNERS) { add(`corner ${c.id}`, c.spot, S.SPOT.near); add(`look-alike ${c.id}`, c.like, S.SPOT.near); }
    for (const n of S.NAPS) add(`nap ${n.id}`, n.spot, S.SPOT.near);
    for (const [id, d] of Object.entries(S.DOORS)) add(`${id} door`, d.step, S.DOOR.ask);
  }
  if (place === 'docks') {
    const L = await import('../../src/placestory/docks/layout.js');
    add('the plate', L.PLATE, L.R.start);
    for (const [i, p] of L.PATH.entries()) if (p.look !== undefined) add(`corner ${i}`, p, 1);
    for (const [i, c] of L.CRATES.entries()) add(`hiding crates ${i}`, c, 1.4);
    add('the old cat', L.OLD, L.R.old);
    add('the sitting mat', L.SIT, 0.5);
    for (const id of ['north', 'south']) add(`the ${id} steps`, L.MOORINGS[id].land, L.R.step);
  }
  if (place === 'lighthouse') {
    const S = await import('../../src/placestory/lighthouse/spots.js');
    for (const c of S.COILS) add(`coil ${c.id}`, c, S.TAKE_R);
    add('the near post', S.NEAR_POST, S.NEAR_R);
    add('the biscuit', S.BISCUIT_AT, S.TAKE_R);
    add('the porch', S.PORCH, S.TAKE_R);
    add('the cliff lip', S.LIP, S.TAKE_R);
    add('the blanket', S.BLANKET_AT, S.TAKE_R);
  }
  if (place === 'roofs') {
    const S = await import('../../src/placestory/roofs/spots.js');
    add('the take-off', S.TAKEOFF, S.TAKEOFF_R);
    add('the nest', S.NEST, S.NEST_R);
    add('the foil', S.FOIL_AT, S.TAKE_R);
    for (const [i, p] of S.FOIL_SPOTS.entries()) add(`foil place ${i}`, p, S.TAKE_R);
    for (const [id, p] of Object.entries(S.PILE)) add(`the ${id}`, p, S.TAKE_R);
    add('the loft', S.LOFT_PERCH, S.NEST_R);
    add('the telescope', S.TELESCOPE_AT, S.TELESCOPE_R);
    add('the spike', S.SPIKE_AT, S.SPIKE_R);
  }
  if (place === 'fair') {
    const L = await import('../../src/placestory/fair/layout.js');
    add('the rival', L.HOME, L.R.rival);
    add('the star flag', L.FLAG_ASK, L.R.flag - Math.hypot(L.FLAG_ASK.x - L.FLAG.x, L.FLAG_ASK.z - L.FLAG.z));
    add('the bell pad', L.PAD, 1);
    add('the run-up', L.runStart(L.PAD, 5.4), 0.5);
    for (const [i, m] of L.MARKS.entries()) add(`chalk mark ${i}`, m.mark, L.R.mark);
  }
  if (place === 'market') {
    const L = await import('../../src/placestory/market/layout.js');
    add('the boy', L.BOY, L.BOY_R);
    add('the basket', L.BASKET, L.BASKET_R);
    for (const [id, p] of Object.entries(L.HOMES)) add(`the ${id}`, p, L.OFFER_R);
    const { STALLS } = await import('../../src/world/marketplan.js');
    for (const s of STALLS.filter((q) => q.w > 0 && Object.hasOwn(L.WANT_LX, q.id))) add(`the ${s.id} stall`, L.offerSpot(s.id), L.OFFER_R);
    for (let i = 0; i < L.KEY_LX.length; i++) add(`key ${i}`, L.keySpot(i), L.KEY_R);
    for (const [id, b] of Object.entries(L.BOARDS)) add(`the ${id} board`, b.from, L.OFFER_R);
  }
  return out;
}
