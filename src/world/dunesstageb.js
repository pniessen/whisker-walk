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
import { drawDress, trimDress, CLOTH } from './dunesdress.js';
import { drawArrival, trimArrival, createFirstGrass } from './dunesfirst.js'; // the first view (tussock beside the tracks, the pennant rope)
import { drawLight, trimLight } from './duneslight.js'; // the soft shade and sun patches (the light-and-color pass)
import { createShrubs } from './dunesshrubs.js'; // the oasis shrubs (the big-plants pass: the nature kit's makeShrub)
import { ST } from './dunesstages.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/dunes.js'; // the small things, finds, animals and strays
import { paintDunesGround, withDunesGround } from './dunesgroundkit.js';

/** @type {WeakMap<THREE.Scene, NonNullable<ReturnType<typeof paintDunesGround>>>} */ const painted = new WeakMap(); // each build's painted sand (dunesgroundkit.js), made with the build, tiered and dressed by that scene's life

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {THREE.Scene} */ scene) {
    const paint = paintDunesGround(scene);
    if (paint) painted.set(scene, paint);
    const M = K.hollowMaterials();
    const kit = K.createKit('dunes');
    drawStage(kit, M);
    drawSlide(kit, M); drawDress(kit, M); drawArrival(kit, M); // (the dressing goes in last: the end of the 'solid' bucket, so the life can trim it by a draw range, dunesdress.js)
    drawPrints(kit); drawLight(scene); // the camels' round prints (dunesprints.js; the life trims them on the lower rungs)
    const meshes = kit.meshes();
    /** @type {import('./dunessway.js').Wind | null} */ let wind = null;
    for (const m of meshes) { if (m.name === 'dunes:track' || m.name === 'dunes:prints') m.userData.noCast = true; if (m.name === 'dunes:soft') wind = addSway(m); scene.add(m); } // (the slide's ribbons are flat on the sand: the shadow pass skips them; the soft bucket leans in the wind, dunessway.js)
    const solid = meshes.find((m) => m.name === 'dunes:solid'); // (and the valances at the end of the solid bucket hang in the same wind)
    if (solid && wind) { const n = solid.geometry.attributes.position.count; const w = new Float32Array(n); w.set(CLOTH.weights, n - CLOTH.weights.length); addSway(solid, w, wind); }
  },
  colliders: (/** @type {string | undefined} */ rung) => boardColliders(rung).map((c) => ({ ...c })),
  /** The place's life: the board and the dig, and the one arbiter for the action button. */
  life(/** @type {import('./dunesboardlive.js').BoardCtx} */ ctx) {
    const board = createBoardLive({ scene: ctx.scene, reducedMotion: ctx.reducedMotion, tier: ctx.tier });
    const prompts = createDunesPrompts(board); trimPrints(ctx.scene, lifeRung(ctx.tier)); trimDress(ctx.scene, lifeRung(ctx.tier)); trimArrival(ctx.scene, lifeRung(ctx.tier)); trimLight(ctx.scene, lifeRung(ctx.tier));
    const life = createDunesLife(ctx); const shrubs = createShrubs(ctx); ctx.scene.add(shrubs.object); const tussock = createFirstGrass(ctx); ctx.scene.add(tussock.object);
    /** @type {{ object: THREE.Object3D, update(t: number, cat: { x: number, z: number } | null | undefined): void, dispose(): void } | null} */ let under = null; let gone = false;
    import('./dunesundergrowth.js').then((m) => { if (!gone) { under = m.createUndergrowth(ctx); shrubs.object.add(under.object); } }); // (the green banks: their own lazy chunk, joined when it arrives) // slice 3's camels, wind and glints (nothing to press); the oasis shrubs
    /** @type {{ object: THREE.Object3D, update(t: number, cat: { x: number, z: number } | null | undefined): void, dispose(): void } | null} */ let corners = null;
    import('./dunescorners.js').then((m) => { if (!gone) { corners = m.createCorners(ctx); ctx.scene.add(corners.object); } }); // (the nature corners: their own small chunk, so this stage stays under its size ceiling)
    return withDunesGround({
      board,
      life,
      promptAt: (/** @type {{ x: number, y?: number, z: number }} */ catPos) => prompts.promptAt(catPos),
      interact: () => prompts.interact(),
      update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, y?: number, z: number }} */ catPos, /** @type {THREE.Camera} */ camera, /** @type {import('./dunesboardlive.js').BoardSession | null} */ session) { board.frame(dt, t, catPos, camera, session); life.update(dt, t, catPos); shrubs.update(t, catPos); tussock.update(t, catPos); under?.update(t, catPos); corners?.update(t, catPos); },
      dispose() { ctx.scene.remove(shrubs.object); shrubs.dispose(); gone = true; under?.dispose(); if (corners) { ctx.scene.remove(corners.object); corners.dispose(); } ctx.scene.remove(tussock.object); tussock.dispose(); life.dispose(); board.dispose(); },
    }, ctx, painted.get(ctx.scene) ?? null); // (plus the painted ground's tier and its stones and tufts, dunesgroundkit.js)
  },
});
