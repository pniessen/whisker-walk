// E BY A STAR NEVER DOES NOTHING. Two kinds of Twinkle are not simply taken by walking into them: an errand's start while it waits or is refused (the
// parcel, the long grass: errands/index.js press()) and, at the Seaside, the creature of a job's hunt (the gull, the beach ball), which wants a
// pounce. Offered only when the walk has nothing else for the button (interactprompts.js calls it last), and by an errand's start a stray's offers
// keep quiet for it: a cat that wandered up to the star must not take E from it.

/** @typedef {{ x: number, z: number }} Spot */
/** @typedef {{ line: string, run?: () => string | null }} Press  run absent: pounce */
/** @typedef {{ errands?: { press?(): Press | null } | null, job?: { active?: boolean, near?(at: Spot): boolean, recipe?: { place?: string, steps: { kind: string }[] }, run?: { index: number } } | null, perched?: unknown, prompt?: unknown }} Session */

/** The E offer of the errand start she is by, or null. */
export const errandStar = (/** @type {Session} */ s) => (s.perched ? null : s.errands?.press?.() ?? null);

export function starPress(/** @type {Session} */ s, /** @type {Spot} */ at, /** @type {(text: string) => void} */ setPrompt) {
  const job = s.job;
  const hunting = !!job?.active && job.recipe?.place === 'seaside' && job.recipe.steps[job.run?.index ?? -1]?.kind === 'hunt' && !!job.near?.(at);
  const press = hunting && !s.perched ? { line: 'E — pounce!' } : errandStar(s);
  if (!press) return;
  s.prompt = { kind: 'star', data: press };
  setPrompt(press.line);
}
