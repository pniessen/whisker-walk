// =============================================================================
// THE SEASIDE'S LIFE (areaData.life: walk.js makes it once per walk with its
// context, main.js calls update(dt, t, catPos, camera, session) every frame,
// endWalk calls dispose()). Part of the Seaside's chunk. Everything it adds is
// decoration at the plan's spots (seasideplan.js): the bathers and the two
// vendors (seasidefolk.js) and the gulls (seasidegulls.js). None of it is a find, a prompt, a
// perch or a word; nothing is networked (each screen draws the same plan on its
// own clock, which only matters to the eye); no real light is added.
//
// ctx: { scene, reducedMotion, tier, people (the pack's people factory),
// lodNear }. Without the people factory (the picture pages, the plain tests)
// there are no people; the gulls need only the scene.
// =============================================================================
import { createSeasideFolk, NO_FOLK } from './seasidefolk.js';
import { createSeasideGulls, NO_GULLS } from './seasidegulls.js';

// PLACE JOBS (src/jobs/places/seaside.js): WHILE a job runs the boy at the mound castle and the gull on the pier's first post are the job's own characters (in the Seaside's plan: SEASIDE_FOLK 'kneel-kid',
// SEASIDE_GULLS 'post-1'), so these two sit out; his grown-up and the other gulls stay. restoreFolk() puts them back (the job's finish, or the job gone).
export const JOB_BORROWS = Object.freeze({ folk: Object.freeze(['kneel-kid']), gulls: Object.freeze(['post-1']), villager: Object.freeze({ x: 32, z: -10 }) });

export function createSeasideLife(ctx = {}) {
  const scene = ctx.scene ?? null;
  const rung = Number.isFinite(ctx.tier?.rung) ? ctx.tier.rung : 0;
  const reducedMotion = ctx.reducedMotion ?? false;
  const folk = scene && ctx.people ? createSeasideFolk({ people: ctx.people, lodNear: ctx.lodNear, reducedMotion, rung }) : NO_FOLK;
  const gulls = scene ? createSeasideGulls({ reducedMotion, rung }) : NO_GULLS;
  if (folk.group) scene.add(folk.group);
  if (gulls.mesh) scene.add(gulls.mesh);
  let gone = false;
  return {
    folk, gulls,
    borrowFolk() { for (const id of JOB_BORROWS.folk) folk.hide(id); gulls.hide(JOB_BORROWS.gulls); },
    restoreFolk() { for (const id of JOB_BORROWS.folk) folk.hide(id, false); gulls.show(); },
    update(dt, t, catPos) {
      if (gone || !catPos) return;
      folk.update(dt, t, catPos);
      gulls.update(dt, t, catPos);
    },
    dispose() {
      if (gone) return;
      gone = true;
      folk.dispose();
      gulls.dispose();
    },
  };
}

// PLACE JOBS: the quiet while a job runs. The job has its own thief and its own boy, so the gull-heist moment sits out (as the Park's picnic thief does), and so do the boy at the mound,
// the gull on the first post and the villager beside it. jobQuiet(false) puts it all back; the job's finish already puts back the boy, the gull and the villager (area.jobFlags.restoreFolk()).
export function jobLife(area, life, ctx) {
  let heist = /** @type {unknown} */ (null);
  let vill = /** @type {{ hidden?: boolean, group: { visible: boolean } } | null} */ (null);
  const back = () => { life.restoreFolk(); if (vill) { vill.hidden = false; vill.group.visible = true; vill = null; } };
  area.jobFlags = { restoreFolk: back, borrowFolk: () => life.borrowFolk() }; // borrowFolk: a finished job's own people are still there
  return {
    ...life,
    restoreFolk: back,
    jobQuiet(/** @type {boolean} */ on) {
      if (on) {
        life.borrowFolk();
        const at = area.moments.findIndex((m) => m.id === 'gull-heist');
        if (at >= 0) heist = area.moments.splice(at, 1)[0];
        // the world's villager who stands on the pier beside the first post would read as part of the job: out of sight for it
        vill ??= (ctx?.critters?.list ?? []).find((c) => c?.type === 'villager' && c.def?.x === JOB_BORROWS.villager.x && c.def?.z === JOB_BORROWS.villager.z && !c.hidden) ?? null;
        if (vill) { vill.hidden = true; vill.group.visible = false; }
        return;
      }
      back();
      if (heist && !area.moments.includes(heist)) area.moments.splice(0, 0, heist);
    },
  };
}
