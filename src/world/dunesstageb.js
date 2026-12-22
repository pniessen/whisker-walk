// Dune Oasis, stage b: the drawn pieces (palms, the caravan camp, the ruined gate, the rocks and cairns, the tufts and reeds, the far buttes, and slice 2's fork sign, board rack and dig mounds), merged into two meshes,
// and the place's life (slice 2: the sand board and the dig, with the action button's arbiter). Fills ST.b when it loads (dunesstages.js). The landing's colliders are in dunesplan.js (dunesColliders); the mounds' and the sign's are here.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { drawStage } from './dunesparts.js';
import { drawSlide } from './dunesboardparts.js';
import { boardColliders } from './dunesboardplan.js';
import { createBoardLive, createDunesPrompts } from './dunesboardlive.js';
import { createDunesLife, lifeRung } from './duneslife.js';
import { drawPrints, trimPrints } from './dunesprints.js';
import { addSway } from './dunessway.js';
import { drawDress, trimDress } from './dunesdress.js';
import { createShrubs } from './dunesshrubs.js'; // the oasis shrubs (the big-plants pass: the nature kit's makeShrub)
import { ST } from './dunesstages.js';
import { paintDunesGround, withDunesGround } from './dunesgroundkit.js';

/** @type {WeakMap<THREE.Scene, NonNullable<ReturnType<typeof paintDunesGround>>>} */ const painted = new WeakMap(); // each build's painted sand (dunesgroundkit.js), made with the build, tiered and dressed by that scene's life

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene) {
    const paint = paintDunesGround(scene);
    if (paint) painted.set(scene, paint);
    const M = K.hollowMaterials();
    const kit = K.createKit('dunes');
    drawStage(kit, M);
    drawSlide(kit, M); drawDress(kit, M); // (the dressing goes in last: the end of the 'solid' bucket, so the life can trim it by a draw range, dunesdress.js)
    drawPrints(kit); // the camels' round prints (dunesprints.js; the life trims them on the lower rungs)
    for (const m of kit.meshes()) { if (m.name === 'dunes:track' || m.name === 'dunes:prints') m.userData.noCast = true; if (m.name === 'dunes:soft') addSway(m); scene.add(m); } // (the slide's ribbons are flat on the sand: the shadow pass skips them; the soft bucket leans in the wind, dunessway.js)
  },
  colliders: () => boardColliders().map((c) => ({ ...c })),
  /** The place's life: the board and the dig, and the one arbiter for the action button. */
  life(/** @type {import('./dunesboardlive.js').BoardCtx} */ ctx) {
    const board = createBoardLive({ scene: ctx.scene, reducedMotion: ctx.reducedMotion, tier: ctx.tier });
    const prompts = createDunesPrompts(board); trimPrints(ctx.scene, lifeRung(ctx.tier)); trimDress(ctx.scene, lifeRung(ctx.tier));
    const life = createDunesLife(ctx); const shrubs = createShrubs(ctx); ctx.scene.add(shrubs.object); let corners = /** @type {{ object: THREE.Object3D, update(t: number, cat: { x: number, z: number } | null | undefined): void, dispose(): void } | null} */ (null); let gone = false; import('./dunescorners.js').then((m) => { if (!gone) { corners = m.createCorners(ctx); ctx.scene.add(corners.object); } }); // (the nature corners: their own small chunk, so this stage stays under its size ceiling) slice 3's camels, wind and glints (nothing to press); the oasis shrubs
    return withDunesGround({
      board,
      life,
      promptAt: (/** @type {{ x: number, y?: number, z: number }} */ catPos) => prompts.promptAt(catPos),
      interact: () => prompts.interact(),
      update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, y?: number, z: number }} */ catPos, /** @type {THREE.Camera} */ camera, /** @type {import('./dunesboardlive.js').BoardSession | null} */ session) { board.frame(dt, t, catPos, camera, session); life.update(dt, t, catPos); shrubs.update(t, catPos); corners?.update(t, catPos); },
      dispose() { ctx.scene.remove(shrubs.object); shrubs.dispose(); gone = true; if (corners) { ctx.scene.remove(corners.object); corners.dispose(); } life.dispose(); board.dispose(); },
    }, ctx, painted.get(ctx.scene) ?? null); // (plus the painted ground's tier and its stones and tufts, dunesgroundkit.js)
  },
});
