// What the Fjord story wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and Tangle is who calls. No arrows in the world: the shared marks only.
import { BEAT, LEDGE_AT, RACK_STAND, FLOAT_SPOTS, FISH_SPOTS } from './beats.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
const SHELF_WAY = Object.freeze([{ x: -18, z: 24 }, { x: -13, z: 8 }, { x: -13, z: -18 }]); // the shelf path's bends (fjordharbourplan.js SHELF): the trail keeps to the path (play-test 15)

/**
 * @param {{ beat: number, tangle: { x: number, z: number }, holding: string | null, hung: boolean[], floats: boolean[], fishOut: boolean[] }} n what the story is doing now (hung: which racks are full; floats: which are found; fishOut: which fish still lie by the crate)
 * @returns {Cue | null}
 */
export function fjordCue(n) {
  const caller = { x: n.tangle.x, z: n.tangle.z };
  if (n.beat === BEAT.HELLO) return { key: '1.hello', goal: caller, caller, cueText: 'Say hello to Tangle, by the boathouse door' };
  if (n.beat === BEAT.FISH) {
    const hung = n.hung.filter(Boolean).length;
    if (n.holding?.startsWith('fish')) {
      const i = n.hung.findIndex((h) => !h);
      return { key: `2.rack.${hung}`, goal: RACK_STAND[i < 0 ? 0 : i], caller, cueText: 'Hang the fish on an empty drying rack' };
    }
    const take = FISH_SPOTS.flatMap((p, i) => (n.fishOut[i] ? [{ x: p.x, z: p.z, id: `fish${i}` }] : []));
    return { key: `2.fish.${hung}`, goal: take[0] ?? FISH_SPOTS[0], caller, take, cueText: 'Pick up a silver fish by the fish crate at the drying racks, under the tall light' };
  }
  if (n.beat === BEAT.FLOATS) {
    const found = n.floats.filter(Boolean).length;
    const next = FLOAT_SPOTS[n.floats.findIndex((f) => !f)] ?? FLOAT_SPOTS[0];
    return { key: `3.float.${found}`, goal: next, caller, take: [{ x: next.x, z: next.z }], cueText: `Pick up green glass float ${found + 1} of 3: they lie on the village lane, going west from the drying racks toward the boathouse` };
  }
  if (n.beat === BEAT.LEDGE) return { key: '4.ledge', goal: LEDGE_AT, caller, via: SHELF_WAY, cueText: 'Climb the stone path from the boathouse, south along the water and up the cliff, to the ledge behind the wide waterfall' };
  return null; // (the day is done: she only listens)
}
