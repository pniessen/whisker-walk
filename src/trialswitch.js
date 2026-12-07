// Which skills are earned by a trial, as opposed to opening silently at their star (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md
// §3 and §6). A skill listed here is a TRIAL skill: hasSkill reads the cat's own record only, and her stars only make the
// trial ready. Long Leap is the pilot. The three slice-1 skills are built (src/trials/courses/) but are added to this list
// only once step 0 (skillwrites.js keepEarnedSkills, which writes every star-earned non-trial skill into every cat's record
// at each load) has been out for a week or more: a cat that sleeps through the switch must already have each skill written
// down, so that "an earned skill is never taken away" holds. Flipping a skill live is adding its id here, and nothing else.
// Pure data with no imports, read by skills.js; test/trials.slice1.test.js mocks it to prove the switched world.
/** @type {readonly string[]} */
export const TRIAL_LIVE = Object.freeze(['long-leap']);
