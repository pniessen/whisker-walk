// checkRecipeHooks(recipe) -> string[]: what a recipe asks for that nothing provides (a typo silently does nothing at run time otherwise).
// Lists unknown step fx (step, handoff and beacon .fx), an unknown ending, unknown actor types, and handoff/beacon actor `who` names that the same
// step does not declare (a step's actors[], watcher.actor, mover.actor or actor). A recipe with resolve() is checked as resolve(seed) gives it for each of `seeds`.
// Place tests call it AFTER their registrations ran (registerActor, registerStepFx, registerEnding). An empty list is a good recipe.
import { hasActorType, hasStepFx } from '../../src/jobs/kindslive.js';
import { ENDINGS } from '../../src/jobs/live.js';

// `seeds`: for a recipe with resolve(), every resolved variant is checked (default seeds 1, 2, 3); a plain recipe is checked once.
export function checkRecipeHooks(recipe, seeds = [1, 2, 3]) {
  if (typeof recipe?.resolve !== 'function') return checkOne(recipe);
  const out = [];
  for (const sd of seeds) for (const line of checkOne(recipe.resolve(sd))) if (!out.includes(line)) out.push(line);
  return out;
}

function checkOne(r) {
  const out = [];
  if (!r || !Array.isArray(r.steps)) return ['recipe has no steps'];
  if (!ENDINGS[r.ending]) out.push(`unknown ending "${r.ending}"`);
  const cast = new Set();
  for (const a of r.cast ?? []) {
    if (a.who) cast.add(a.who);
    if (!hasActorType(a.type ?? 'person')) out.push(`cast: unknown actor type "${a.type}"`);
  }
  r.steps.forEach((s, i) => {
    const n = `steps[${i}]`;
    for (const [where, list] of [['fx', s.fx], ['handoff.fx', s.handoff?.fx], ['beacon.fx', s.beacon?.fx]]) {
      for (const f of list ?? []) if (!hasStepFx(f)) out.push(`${n}.${where}: unknown fx "${f}"`);
    }
    const specs = [...(s.actors ?? []), s.watcher?.actor, s.mover?.actor, s.actor].filter(Boolean);
    const declared = new Set(cast);
    for (const a of specs) {
      if (a.who) declared.add(a.who);
      if (!hasActorType(a.type ?? 'person')) out.push(`${n}: unknown actor type "${a.type}"`);
    }
    for (const part of ['handoff', 'beacon']) {
      const who = s[part]?.actor?.who;
      if (who !== undefined && !declared.has(who)) out.push(`${n}.${part}.actor.who "${who}" is not declared in the same step`);
    }
  });
  return out;
}
