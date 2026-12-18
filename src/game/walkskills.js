// The in-walk skill-unlock celebration (lifted out of walk.js's createWalkLifecycle): one card owner for the whole app,
// created once with the lifecycle. celebrateNewSkills is its single door.
import { bus } from '../events.js';
import { createUnlockCelebration } from './celebrate.js';
import { skillShown, unlockedSkills } from '../skills.js';


export function createSkillCelebration(c) {
  const { sessionStore, progression, audio, hud } = c;
  // ------------------------------------------------------------------
  // v18 Task 2.7 — the in-walk skill-unlock celebration.
  //
  // ONE card owner for the whole app: createWalkLifecycle runs once from
  // main.js's init(), so this and the bus subscription below are created
  // once, not per walk.
  // ------------------------------------------------------------------
  const celebration = createUnlockCelebration(document.body, { held: () => !!sessionStore.get()?.story?.busy(), hudRoot: document.getElementById('hud') });

  // celebrateNewSkills() → the ids celebrated just now.
  //
  // SINGLE-FIRE, and the mechanism is progression.recordSkillUnlocks itself
  // rather than any bookkeeping here: it is the only writer of state.skills,
  // and it returns *what it added*, so the second call with the same ids
  // returns []. That one property gives all three guarantees at once —
  //
  //   * celebrates once: the ability is in state.skills by the time any
  //     later call asks, so it can never be "added" twice;
  //   * persists once: the same call that celebrates is the call that
  //     stores, and save() only runs when something actually changed;
  //   * never celebrates again next walk: state.skills is persisted, and
  //     hasSkill's union means a restored save reports it as already earned.
  //
  // — which is also why endWalk now routes its (previously discarded)
  // recordSkillUnlocks call through here instead of calling it directly.
  // Doing both is safe by construction, and it is what catches the two
  // TWO abilities that CANNOT complete mid-walk, both unlocked by a tally
  // completeWalk itself owns and which does not exist until the walk is over:
  // Night Eyes (duskWalks) and — as of the v19 collider wave — Sea Legs
  // (walks.seaside). Sea Legs was descoped in v18 and reinstated once water
  // became solid, so it is now genuinely the second case this guards, not the
  // hypothetical one the comment used to describe. completeWalk runs BEFORE
  // celebrateNewSkills in endWalk, which is what makes the fifth seaside walk
  // celebrate on the walk that earns it rather than the one after.
  // `ids` defaults to every skill the save now earns; a passed skill trial hands its own (game/trialhook.js onPass).
  function celebrateNewSkills(ids = unlockedSkills(progression.state)) {
    const added = progression.recordSkillUnlocks(ids);
    if (!added.length) return added;
    const session = sessionStore.get();
    // The burst is scene FX and needs a live walk; the card and the fanfare
    // do not, so an ability that only completes as the walk ends still gets
    // its moment.
    if (session?.fx) session.fx.burst(session.cat.position, 0xf2c14e, 26);
    audio.unlockFanfare();
    for (const id of added) celebration.show(skillShown(progression.state, id));
    hud.earnBadges?.(added);
    return added;
  }

  // The hook Stage 1 built for this: discoveries.js's pay() bumps the feat
  // tally and THEN emits 'discovery', so a listener here sees the fresh count.
  //
  // The check is deferred to a microtask, which is the difference between
  // catching most unlocks and catching all of them. Several feats are fed by
  // a tally recorded *alongside* the award rather than by the award itself
  // (feats.perch in game/interactions.js, feats.race in main.js,
  // progression.recordGreet for the two social feats), and at those sites the
  // award — and therefore this event — fires first. A microtask runs once the
  // whole synchronous award handler has unwound, by which point every one of
  // those siblings has landed too. It still resolves long before the next
  // frame, so the card is on screen in the same beat as the action.
  //
  // Coalesced: one cascade (Big Swat flattening three bins) emits three
  // discoveries and schedules exactly one check.
  let unlockCheckQueued = false;
  bus.on('discovery', () => {
    if (unlockCheckQueued) return;
    unlockCheckQueued = true;
    queueMicrotask(() => {
      unlockCheckQueued = false;
      celebrateNewSkills();
    });
  });
  return { celebration, celebrateNewSkills };
}
