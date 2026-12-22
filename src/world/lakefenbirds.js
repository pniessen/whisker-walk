// Lake and Fen at Dusk, beauty pass: birds and insects. Builds the nature kit's groups for this world (one bird draw: the mallard drake and the heron; one insect draw: two dragonflies)
// from lakefenbirdsplan.js. Part of the lazy stage (lakefenlife.js creates it); the kit is imported here so it stays out of start-up. No collider, no light, no random number, no clock:
// the life's own T drives it, and reduced motion holds the kit's still frame. LOW draws about half, LITE (bare) none.
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import * as B from './lakefenbirdsplan.js';

/** @param {{ scene: { add(o: object): void, remove(o: object): void }, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} ctx */
export function createLakefenBirds(ctx) {
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0), still = !!ctx.reducedMotion;
  const birds = makeBirds({
    birds: [
      { kind: 'duck', x: B.DRAKE.x, z: B.DRAKE.z, y: B.WATER_Y, yaw: B.DRAKE.yaw, scale: B.DRAKE.scale, look: { ...B.DRAKE_LOOK, colours: [...B.DRAKE_LOOK.colours] } },
      { kind: 'wader', x: B.HERON.x, z: B.HERON.z, y: 0, yaw: B.HERON.yaw, scale: B.HERON.scale, look: { ...B.HERON_LOOK, colours: [...B.HERON_LOOK.colours] } },
    ],
    seed: 11, quality, reducedMotion: still, water: B.WATER_Y, ground: () => 0, ok: (x, z) => B.openWater(x, z) || B.poolWater(x, z), name: 'lakefen:birds',
  });
  const plan = B.dragonflyPlan();
  const insects = makeInsects({
    insects: plan.map((d) => ({ kind: /** @type {'dragonfly'} */ ('dragonfly'), x: d.x, z: d.z, y: d.y, scale: 3 })),
    sites: plan.flatMap((d) => d.sites.map((s) => [...s])), seed: 7, quality, reducedMotion: still, name: 'lakefen:insects',
  });
  ctx.scene.add(birds.object);
  ctx.scene.add(insects.object);
  return {
    birds, insects,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { birds.update(t, cat ?? null); insects.update(t, cat); },
    info: () => ({ triangles: birds.info.triangles + insects.info.triangles, drawCalls: birds.info.drawCalls + insects.info.drawCalls }),
    dispose() { ctx.scene.remove(birds.object); ctx.scene.remove(insects.object); birds.dispose(); insects.dispose(); },
  };
}
