// Dune Oasis, stage b: the drawn pieces (palms, the caravan camp, the ruined gate, the rocks and cairns, the tufts and reeds, the far buttes, and slice 2's fork sign, board rack and dig mounds), merged into two meshes,
// and the place's life (slice 2: the sand board and the dig, with the action button's arbiter). Fills ST.b when it loads (dunesstages.js). The landing's colliders are in dunesplan.js (dunesColliders); the mounds' and the sign's are here.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { drawStage } from './dunesparts.js';
import { drawSlide } from './dunesboardparts.js';
import { boardColliders } from './dunesboardplan.js';
import { createBoardLive, createDunesPrompts } from './dunesboardlive.js';
import { ST } from './dunesstages.js';

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene) {
    const M = K.hollowMaterials();
    const kit = K.createKit('dunes');
    drawStage(kit, M);
    drawSlide(kit, M);
    for (const m of kit.meshes()) { if (m.name === 'dunes:track') m.userData.noCast = true; scene.add(m); } // (the slide's ribbons are flat on the sand: the shadow pass skips them)
  },
  colliders: () => boardColliders().map((c) => ({ ...c })),
  /** The place's life: the board and the dig, and the one arbiter for the action button. */
  life(/** @type {import('./dunesboardlive.js').BoardCtx} */ ctx) {
    const board = createBoardLive({ scene: ctx.scene, reducedMotion: ctx.reducedMotion, tier: ctx.tier });
    const prompts = createDunesPrompts(board);
    return {
      board,
      promptAt: (/** @type {{ x: number, y?: number, z: number }} */ catPos) => prompts.promptAt(catPos),
      interact: () => prompts.interact(),
      update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, y?: number, z: number }} */ catPos, /** @type {THREE.Camera} */ camera, /** @type {import('./dunesboardlive.js').BoardSession | null} */ session) { board.frame(dt, t, catPos, camera, session); },
      dispose() { board.dispose(); },
    };
  },
});
