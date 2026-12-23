import { errandsLater } from './storyfirst.js';
// Titles and "how" keys: guided-first-walk design, section 5 (2026-11-15). The
// title is the short line the HUD and the finished-goal toast read; `how`
// names the one sentence in tutorialwords.js that says how to do it, shown
// under the first unfinished goal only. Ids, types and targets are unchanged,
// and so is the order (createGoals draws by index).
export const GOAL_POOL = [
  { id: 'spot-critters', text: 'Spot 4 animals', how: 'how.spot-critters', type: 'critter', target: 4 },
  { id: 'collect', text: 'Pick up 2 treasures', how: 'how.collect', type: 'collectible', target: 2 },
  { id: 'tip-things', text: 'Knock 3 things over', how: 'how.tip-things', type: 'mischief', target: 3 },
  { id: 'greet-cats', text: 'Say hello to 3 cats', how: 'how.greet-cats', type: 'friend', target: 3 },
  { id: 'take-photos', text: 'Take 2 photos', how: 'how.take-photos', type: 'photo', target: 2 },
  { id: 'get-scratches', text: 'Get a head scratch', how: 'how.get-scratches', type: 'pet', target: 1 },
  { id: 'yarn-play', text: 'Play with a yarn ball', how: 'how.yarn-play', type: 'play', target: 1 },
  { id: 'dig-treasure', text: 'Dig up a treasure', how: 'how.dig-treasure', type: 'treasure', target: 1 },
  { id: 'box-sit', text: 'Sit in a box', how: 'how.box-sit', type: 'sits', target: 1 },
  { id: 'scenic-spots', text: 'Visit 2 special places', how: 'how.scenic-spots', type: 'scenic', target: 2 },
  { id: 'pounce-play', text: 'Pounce on 2 animals', how: 'how.pounce-play', type: 'hunt', target: 2 },
  // the Old House's east wing: only an area that lists the type (the house) ever offers it (goalFits)
  { id: 'house-wing', text: 'Find 2 things in the new rooms', how: 'how.house-wing', type: 'housewing', target: 2 },
];

// goalFits(goal, areaData) → false when the area itself has nothing that
// could finish the goal: no tippables to tip, no box to sit in, no villager
// to give head scratches (the Woods has none of the three). It reads only
// the area's built data, which is the same on both co-walk devices, so both
// still filter to the same pool. Missing areaData keeps every goal.
export function goalFits(goal, areaData) {
  // the east wing's goal is the Old House's alone: no area record, or one that does not list the type, never draws it
  if (goal.type === 'housewing') return Array.isArray(areaData?.goalTypes) && areaData.goalTypes.includes('housewing');
  if (!areaData) return true;
  // an area may list the goal types it can finish (the Old House, D11)
  if (Array.isArray(areaData.goalTypes)) return areaData.goalTypes.includes(goal.type);
  if (goal.type === 'mischief') return (areaData.tippables?.length ?? 0) >= goal.target;
  if (goal.type === 'sits') return (areaData.boxes?.length ?? 0) >= goal.target;
  if (goal.type === 'pet') return (areaData.critterSpawns ?? []).some((c) => c.type === 'villager');
  return true;
}

// Always exactly three rng draws, whatever the area: the walkRng is shared
// by co-walkers, and a different draw count would shift every roll after it.
// Filtering keeps GOAL_POOL's order, so an area that can finish every goal
// draws exactly what it drew before the filter existed.
export function createGoals(rng, areaData) {
  const pool = GOAL_POOL.filter((g) => goalFits(g, areaData));
  const goals = [];
  while (goals.length < 3) {
    const i = Math.floor(rng() * pool.length);
    const [entry] = pool.splice(i, 1);
    goals.push({ ...entry, progress: 0, done: false });
  }
  const api = {
    goals,
    // One extra row for her made cat's role (rolewalk.js), counted beside the three and never
    // part of them: not in `goals`, not in the jackpot, not in a saved walk. null when there is none.
    bonus: /** @type {{ id: string, text: string, type: string, target: number, progress: number, done: boolean, role: boolean } | null} */ (null),
    note(type) {
      if (type === 'goal' || type === 'jackpot') return {};
      const result = {};
      const b = api.bonus;
      if (b && !b.done && b.type === type) {
        b.progress += 1;
        if (b.progress >= b.target) { b.done = true; result.bonus = b; }
      }
      for (const g of goals) {
        if (g.done || g.type !== type) continue;
        g.progress += 1;
        if (g.progress >= g.target) {
          g.done = true;
          result.completed = g;
          if (goals.every((x) => x.done)) result.jackpot = true;
        }
      }
      return result;
    },
    // Duo-goal remote path: advances the SAME shared goal from a partner's
    // 'goal-progress' network event, so both co-walkers' progress bars stay
    // in lockstep even though only one side performed the actual action.
    // Deliberately narrow — only touches a goal matching `goalId` that is
    // flagged `duo` — and never broadcasts, so main.js can call this from
    // applyRemoteEvent without an echo loop back onto the wire.
    noteDuoRemote(goalId) {
      const g = goals.find((x) => x.id === goalId && x.duo);
      if (!g || g.done) return {};
      g.progress += 1;
      const result = {};
      if (g.progress >= g.target) {
        g.done = true;
        result.completed = g;
        if (goals.every((x) => x.done)) result.jackpot = true;
      }
      return result;
    },
  };
  return api;
}

// The rows of Today's errands: the three tallies, then her role's extra row when she has one, then the world errands she has started
// (`world`: session.errandRows, filled by src/errands/index.js). One list for the HUD.
// `storyOpen`: a place story's step is open, so the story line comes first: the rows that sound like a story step (the dig-up-a-treasure tally, the way to an errand's start) wait (play-test 2026-12-22).
export function goalRows(goalsObj, /** @type {readonly object[] | null | undefined} */ world = null, storyOpen = false) {
  if (!goalsObj) return null;
  const tallies = goalsObj.bonus ? [...goalsObj.goals, goalsObj.bonus] : goalsObj.goals;
  const rows = storyOpen ? tallies.filter((/** @type {{ type?: string }} */ g) => g.type !== 'treasure') : tallies;
  const start = storyOpen ? null : /** @type {{ start?: object | null } | null | undefined} */ (world)?.start; // (the world errand waiting to be started, with the way to it: errands/startline.js)
  const all = world?.length ? [...rows, ...world] : rows;
  return start ? [...all, start] : all;
}

/** Is a place story's step open on this walk (the cue card is up)? Read by every place that draws the rows. */
export const storyOpen = (/** @type {object | null | undefined} */ s) => !!(/** @type {{ story?: { cueOpen?: () => boolean } | null } | null | undefined} */ (s))?.story?.cueOpen?.() || errandsLater(s); // (or the world's story is not told yet: src/storyfirst.js)
