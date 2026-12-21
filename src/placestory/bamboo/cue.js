// What the Quiet Chimes wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the goal is where she goes next, and the one who calls is the frog, the heron or the tabby. No arrows in the world: the shared marks only.
import { FIND, CHIME_ID, CHIME_AT, REEDS, HERON_FOOT, BASKET_AT, FROG_SPOT, freePost } from './beats.js';
import { CHIME_POSTS } from '../../world/bamboomistplan.js';

/** @typedef {import('../cuestory.js').Cue} Cue */
const GUIDE = [FROG_SPOT, HERON_FOOT, BASKET_AT];
const TEXT = ['The reeds by the bridge', 'The heron’s post in the stream', 'The basket on the tea hut’s veranda'];

/**
 * @param {{ cat: { x: number, z: number }, holding: string | null, open: boolean[], out: boolean[], done: boolean[], hung: boolean[], guides: { x: number, z: number }[] }} n what the story is doing now: which finds are still waiting, which chimes lie out to take, which are hung
 * @returns {Cue | null}
 */
export function bambooCue(n) {
  const hungN = n.hung.filter(Boolean).length;
  if (hungN === 3) return null; // (the wind plays: she only listens)
  if (n.holding?.startsWith('chime')) {
    const i = freePost(n.cat, n.hung);
    return { key: `hook.${hungN}`, goal: { x: CHIME_POSTS[i].x, z: CHIME_POSTS[i].z }, caller: n.guides[0], n: hungN, cueText: 'A chime post with an empty hook' };
  }
  const lying = [FIND.FROG, FIND.HERON, FIND.TABBY].filter((i) => n.out[i] && !n.done[i]);
  if (lying.length) return { key: `take.${hungN}`, goal: CHIME_AT[lying[0]], caller: n.guides[lying[0]], take: lying.map((i) => ({ x: CHIME_AT[i].x, z: CHIME_AT[i].z, id: CHIME_ID[i] })), n: hungN, cueText: 'A bamboo chime to carry' };
  const next = [FIND.FROG, FIND.HERON, FIND.TABBY].find((i) => n.open[i]);
  if (next === undefined) return null;
  return { key: `find.${next}.${hungN}`, goal: next === FIND.FROG ? REEDS : GUIDE[next], caller: n.guides[next], n: hungN, cueText: TEXT[next] };
}
