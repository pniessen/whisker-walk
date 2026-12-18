// E BY A STAR NEVER DOES NOTHING. Two kinds of Twinkle are not simply taken by walking into them: an errand's start while it waits or is refused (the
// parcel, the long grass: errands/index.js offer()) and, at the Seaside, the creature of a job's hunt (the gull, the beach ball), which wants a
// pounce. Offered only when the walk has nothing else for the button (interactprompts.js calls it last).

/** @typedef {{ x: number, z: number }} Spot */
/** @typedef {{ line: string, run?: () => string | null, note?: boolean, pounce?: boolean, again?: () => void }} Press  a line only: it cannot be taken now (E answers again if again is set) */
/** @typedef {{ cueTakes?: { offer?(at: Spot, y: number): Press | null } | null, errands?: { offer?(at: Spot): Press | null } | null, job?: { active?: boolean, near?(at: Spot): boolean, recipe?: { place?: string, steps: { kind: string }[] }, run?: { index: number } } | null, perched?: unknown, prompt?: unknown }} Session */

export function starPress(/** @type {Session} */ s, /** @type {Spot} */ at, /** @type {(text: string) => void} */ setPrompt, pawsY = 0) {
  const job = s.job;
  const hunting = !!job?.active && job.recipe?.place === 'seaside' && job.recipe.steps[job.run?.index ?? -1]?.kind === 'hunt' && !!job.near?.(at);
  const press = s.perched ? null : hunting ? { line: 'E — pounce!', pounce: true } : s.errands?.offer?.(at) ?? s.cueTakes?.offer?.(at, pawsY) ?? null;
  if (!press) return;
  s.prompt = { kind: 'star', data: press };
  setPrompt(press.line);
}
