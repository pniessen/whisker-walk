// =============================================================================
// PLACE JOBS, SCOTTISH HIGHLANDS: THE TWO JOBS (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish (their lines are in scottishhighlandsjobs.js, with the job set rows).
//   scottishhighlands-peat    Stack the Peat     listen (the heap), then twice: carry (pick a block up), carry (put it on the stack)
//   scottishhighlands-heron   Follow the Heron   listen (a heron calls), follow (it walks the shore and waits), carry (the bobbin), carry (home to the bothy)
// No timer, no way to fail, no danger: the heron waits and is never chased, and nothing is lost for good.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerScottishhighlandsActs } from './scottishhighlandsacts.js';
import { PEAT_LISTEN, PEAT_LISTEN_R, PEAT_HEAP, PEAT_DROP, PEAT_DROP_R, HERON_PATH, HERON_LISTEN_R, HERON_END_R, BOBBIN_AT, BOBBIN_R, BOBBIN_DROP, BOBBIN_DROP_R } from './scottishhighlandsdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */

registerJobText({
  'scottishhighlands.job.peat.premise': () => phrase('scottishhighlands.job.peat.premise'),
  'scottishhighlands.job.peat.finish': () => phrase('scottishhighlands.job.peat.finish'),
  'scottishhighlands.job.heron.premise': () => phrase('scottishhighlands.job.heron.premise'),
  'scottishhighlands.job.heron.finish': () => phrase('scottishhighlands.job.heron.finish'),
});
registerScottishhighlandsActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI;

// ---- Stack the Peat ----
const ORDINAL = ['first', 'last'];
/** The two steps for one block: pick it up at the heap, put it on the stack. */
const block = (/** @type {XZ} */ p, /** @type {number} */ i) => {
  const item = `scottishhighlands-peat${i + 1}`, carry = { kind: 'carry', item, itemKind: 'parcel', itemAt: at2(p) };
  return [
    {
      ...carry, grab: true, where: { x: p.x, z: p.z, r: 1.1 },
      handoff: { sight: `The ${ORDINAL[i]} block of peat lies on the heap with a twinkle on it`, at: at2(p) },
      beacon: { sight: `a twinkle on the ${ORDINAL[i]} block of peat`, at: at2(p) },
      notice: { x: p.x, y: 0.3, z: p.z }, state: `the ${ORDINAL[i]} block of peat is in her mouth`, stamp: '🟫',
      kidSays: `{Act} to pick up the ${ORDINAL[i]} block of peat.`,
    },
    {
      ...carry, autoDrop: true, where: { x: PEAT_DROP.x, z: PEAT_DROP.z, r: PEAT_DROP_R },
      handoff: { sight: 'A column of light stands on the peat stack beside the bothy', at: at2(PEAT_DROP), shaft: at2(PEAT_DROP) },
      beacon: { sight: 'a column of light and a glow on the peat stack', at: at2(PEAT_DROP), shaft: at2(PEAT_DROP) },
      notice: { x: PEAT_DROP.x, y: 0.4, z: PEAT_DROP.z }, state: `the ${ORDINAL[i]} block is on the stack`, stamp: '✨',
      kidSays: 'Carry the peat to the stack beside the bothy.',
    },
  ];
};
const PEAT = Object.freeze({
  id: 'scottishhighlands-peat', place: 'scottishhighlands', noticeStill: 0.6, waitStory: true, icon: 'branch', premise: 'scottishhighlands.job.peat.premise', finish: 'scottishhighlands.job.peat.finish', ending: 'scottishhighlands-peat',
  cast: PEAT_HEAP.map((p, i) => ({ type: `scottishhighlands-peat${i + 1}`, who: `peat${i + 1}`, at: at2(p), yaw: 0 })),
  glimpse: [
    { x: PEAT_LISTEN.x - 4, y: 2.6, z: PEAT_LISTEN.z + 5, lookX: PEAT_HEAP[0].x, lookY: 0.3, lookZ: PEAT_HEAP[0].z },
    { x: PEAT_DROP.x - 4, y: 2.4, z: PEAT_DROP.z + 5, lookX: PEAT_DROP.x, lookY: 0.4, lookZ: PEAT_DROP.z },
  ],
  steps: [
    {
      kind: 'listen', where: { x: PEAT_LISTEN.x, z: PEAT_LISTEN.z, r: PEAT_LISTEN_R },
      handoff: { sight: 'Two blocks of peat lie in a heap near the bothy, with a column of light on them', at: at2(PEAT_HEAP[0]), shaft: at2(PEAT_HEAP[0]) },
      beacon: { sight: 'a column of light and a twinkle on the heap of peat', at: at2(PEAT_HEAP[0]), shaft: at2(PEAT_HEAP[0]) },
      notice: { x: PEAT_LISTEN.x, y: 0.5, z: PEAT_LISTEN.z }, state: 'she is beside the heap of peat', stamp: '🔥',
      kidSays: 'Walk to the heap of peat beside the bothy.',
    },
    ...PEAT_HEAP.flatMap(block),
  ],
});

// ---- Follow the Heron ----
const HERON_END = HERON_PATH[HERON_PATH.length - 1];
const HERON = Object.freeze({
  id: 'scottishhighlands-heron', place: 'scottishhighlands', noticeStill: 0.6, waitStory: true, icon: 'bird', premise: 'scottishhighlands.job.heron.premise', finish: 'scottishhighlands.job.heron.finish', ending: 'scottishhighlands-heron',
  cast: [{ type: 'scottishhighlands-bobbin', who: 'bobbin', at: at2(BOBBIN_AT), yaw: 0 }],
  glimpse: [
    { x: HERON_PATH[0].x + 5, y: 3, z: HERON_PATH[0].z + 7, lookX: HERON_PATH[0].x, lookY: 0.8, lookZ: HERON_PATH[0].z },
    { x: HERON_END.x + 5, y: 2.6, z: HERON_END.z + 6, lookX: BOBBIN_AT.x, lookY: 0.2, lookZ: BOBBIN_AT.z },
  ],
  steps: [
    {
      kind: 'listen', where: { x: HERON_PATH[0].x, z: HERON_PATH[0].z, r: HERON_LISTEN_R },
      handoff: { sight: 'A tall grey heron stands at the west end of the loch, calling, and turns its head along the shore', at: at2(HERON_PATH[0]), sound: 'call', actor: { who: 'heron', act: 'call' } },
      beacon: { sight: 'twinkles on the heron at the water\'s edge', at: at2(HERON_PATH[0]), sound: 'call', actor: { who: 'heron', act: 'call' } },
      notice: { x: HERON_PATH[0].x, y: 1, z: HERON_PATH[0].z }, state: 'she is beside the heron', stamp: '🐦',
      kidSays: 'Walk to the heron at the west end of the loch.',
      actors: [{ who: 'heron', type: 'scottishhighlands-heron', at: at2(HERON_PATH[0]), yaw: yawFacing(HERON_PATH[0], HERON_PATH[1]) }],
    },
    {
      kind: 'follow', where: { x: HERON_END.x, z: HERON_END.z, r: HERON_END_R }, retry: at2(HERON_PATH[0]),
      mover: { type: 'follow', path: HERON_PATH.map(at2), wake: 3, lag: 2.8, speed: 1.2, actor: { who: 'heron', act: 'show' } },
      handoff: { sight: 'The heron steps slowly along the shore and waits for her', at: at2(HERON_PATH[0]), sound: 'call', actor: { who: 'heron', act: 'call' } },
      beacon: { sight: 'twinkles follow the heron along the shore', at: at2(HERON_PATH[1]) },
      notice: { x: HERON_END.x, y: 0.8, z: HERON_END.z }, state: 'she followed the heron along the shore', stamp: '🐾',
      kidSays: 'Follow the heron along the shore. It will wait for you.',
    },
    {
      kind: 'carry', item: 'scottishhighlands-bobbin', itemKind: 'pin', itemAt: at2(BOBBIN_AT), grab: true, where: { x: BOBBIN_AT.x, z: BOBBIN_AT.z, r: BOBBIN_R },
      handoff: { sight: 'A little wooden bobbin of lantern wick lies on the shore where the heron stopped', at: at2(BOBBIN_AT), shaft: at2(BOBBIN_AT) },
      beacon: { sight: 'a column of light on the lost bobbin', at: at2(BOBBIN_AT), shaft: at2(BOBBIN_AT) },
      notice: { x: BOBBIN_AT.x, y: 0.2, z: BOBBIN_AT.z }, state: 'the bobbin is in her mouth', stamp: '🧵',
      kidSays: '{Act} to pick up the bobbin of wick.',
    },
    {
      kind: 'carry', item: 'scottishhighlands-bobbin', itemKind: 'pin', itemAt: at2(BOBBIN_AT), autoDrop: true, where: { x: BOBBIN_DROP.x, z: BOBBIN_DROP.z, r: BOBBIN_DROP_R },
      handoff: { sight: 'A column of light stands by the bothy door, far along the shore', at: { x: (BOBBIN_AT.x + BOBBIN_DROP.x) / 2, z: (BOBBIN_AT.z + BOBBIN_DROP.z) / 2 }, shaft: at2(BOBBIN_DROP) },
      beacon: { sight: 'a column of light and a glow by the bothy door', at: at2(BOBBIN_DROP), shaft: at2(BOBBIN_DROP) },
      notice: { x: BOBBIN_DROP.x, y: 0.4, z: BOBBIN_DROP.z }, state: 'the bobbin is home at the bothy', stamp: '✨',
      kidSays: 'Carry the bobbin home to the bothy door.',
    },
  ],
});

export const RECIPES = Object.freeze([PEAT, HERON]);
