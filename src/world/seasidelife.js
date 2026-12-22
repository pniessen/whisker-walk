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
// lodNear, critters }. Without the people factory (the picture pages, the plain tests)
// there are no people; the gulls need only the scene.
// =============================================================================
import { createSeasideFolk, NO_FOLK } from './seasidefolk.js';
import * as THREE from 'three';
import { createSeasideGulls, NO_GULLS } from './seasidegulls.js';
import { createUndergrowth } from './seasideundergrowth.js';
import { createSeasideFirstView } from './seasidefirstview.js';
import { gullPieces, gullGeometry } from './gullshape.js';
import { litMaterial } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';
import { addSeasideWind } from './seasidewind.js';
import { makeSeasideCorners } from './seasidecorners.js';

// THE WALK'S OWN GULLS (critters.js 'seagull', the ones she can chase) wear the same gull here as the rest of the beach: wings folded, one mesh in place of the
// two plain ones. Their group still moves and turns as it did. (critters.js rides in start-up, so the better model is put on here, from the Seaside's chunk.)
const CRITTER_GULL = 0.7; // about as tall as the plain one it replaces
function critterGullGeometry() {
  const pieces = gullPieces().map((p) => (p.shut ? { ...p, pos: p.shut.pos, nor: p.shut.nor } : p));
  const parts = { BufferGeometry: THREE.BufferGeometry, BufferAttribute: THREE.BufferAttribute, Color: THREE.Color };
  return gullGeometry(parts, pieces, { turn: true }).scale(CRITTER_GULL, CRITTER_GULL, CRITTER_GULL);
}
export function dressCritterGulls(/** @type {{ list?: { type?: string, group: import('three').Group }[] } | null | undefined} */ critters) {
  const gulls = (critters?.list ?? []).filter((c) => c.type === 'seagull');
  if (!gulls.length) return () => {};
  return withLocalUuids('seaside-critter-gulls', () => {
    const geo = critterGullGeometry();
    const mat = litMaterial(0xffffff, { vertexColors: true });
    for (const { group } of gulls) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = group.children.some((o) => o.castShadow); // the plain one's shadow, if it had one
      for (const old of /** @type {import('three').Mesh[]} */ ([...group.children])) { group.remove(old); old.geometry?.dispose(); /** @type {import('three').Material} */ (old.material)?.dispose(); }
      mesh.name = 'seasideCritterGull';
      group.add(mesh);
    }
    return () => { geo.dispose(); mat.dispose(); };
  });
}

// PLACE JOBS (src/jobs/places/seaside.js): WHILE a job runs the boy at the mound castle and the gull on the pier's first post are the job's own characters (in the Seaside's plan: SEASIDE_FOLK 'kneel-kid',
// SEASIDE_GULLS 'post-1'), so these two sit out; his grown-up and the other gulls stay. restoreFolk() puts them back (the job's finish, or the job gone).
export const JOB_BORROWS = Object.freeze({ folk: Object.freeze(['kneel-kid']), gulls: Object.freeze(['post-1']), villager: Object.freeze({ x: 32, z: -10 }) });

export function createSeasideLife(ctx = {}) {
  const scene = ctx.scene ?? null;
  const rung = Number.isFinite(ctx.tier?.rung) ? ctx.tier.rung : 0;
  const reducedMotion = ctx.reducedMotion ?? false;
  const folk = scene && ctx.people ? createSeasideFolk({ people: ctx.people, lodNear: ctx.lodNear, reducedMotion, rung }) : NO_FOLK;
  const gulls = scene ? createSeasideGulls({ reducedMotion, rung }) : NO_GULLS;
  const corners = gulls.mesh ? makeSeasideCorners({ scene: gulls.mesh, tier: /** @type {{ tier?: { rung?: number } }} */ (ctx).tier, reducedMotion }) : null; // the nature corners (seasidecorners.js): static wood and nest, the kit's marram; hung on the gulls' mesh (it stands at the origin), so the walk's scene gains no child of its own
  if (folk.group) scene.add(folk.group);
  if (gulls.mesh) scene.add(gulls.mesh);
  const undress = dressCritterGulls(/** @type {{ critters?: Parameters<typeof dressCritterGulls>[0] }} */ (ctx).critters);
  const own = /** @type {{ noUndergrowth?: boolean, tier?: unknown }} */ (ctx);
  const plants = createUndergrowth({ scene: own.noUndergrowth ? null : scene, tier: own.tier, reducedMotion }); // the dune plants by the kerb (seasideundergrowth.js)
  const firstview = createSeasideFirstView({ scene: own.noUndergrowth ? null : scene, tier: own.tier, reducedMotion }); // the first view's dune grass on the open sand (seasidefirstview.js)
  const wind = addSeasideWind({ .../** @type {Parameters<typeof addSeasideWind>[0]} */ (ctx), scene, reducedMotion }); // the breeze: marram, boats, sails, canopies and a few blown blades (seasidewind.js)
  let gone = false;
  /** @type {{ update: (dt: number, cat?: { x: number, z: number } | null) => void, dispose: () => void } | null} */ let wild = null;
  if (scene) import('./seasidewild.js').then((/** @type {typeof import('./seasidewild.js')} */ m) => { if (gone) return; const w = m.createSeasideWild({ reducedMotion, tier: { rung } }); if (w.object) scene.add(w.object); wild = w; }, () => {}); // the nature kit's crabs (a lazy file)
  return {
    folk, gulls,
    borrowFolk() { for (const id of JOB_BORROWS.folk) folk.hide(id); gulls.hide(JOB_BORROWS.gulls); },
    restoreFolk() { for (const id of JOB_BORROWS.folk) folk.hide(id, false); gulls.show(); },
    update(dt, t, catPos) {
      if (gone) return;
      wind.update(dt);
      if (!catPos) return;
      folk.update(dt, t, catPos);
      gulls.update(dt, t, catPos);
      plants.update(t, catPos);
      firstview.update(t, catPos);
      corners?.update(t, catPos);
      wild?.update(dt, catPos);
    },
    dispose() {
      if (gone) return;
      gone = true;
      plants.dispose();
      firstview.dispose();
      wild?.dispose();
      folk.dispose();
      gulls.dispose();
      wind.dispose();
      corners?.dispose();
      undress();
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
