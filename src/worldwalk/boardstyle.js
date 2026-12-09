// The world map's board-game style (?mapstyle=board, kept per device; ui/walkmaphook.js): board.js's board, the cat on a
// pawn's base hopping space to space (boardhop.js), two dice on the table to roll for fun (boarddice.js), the whole board
// framed for the overview (turned a quarter on an upright screen: boardturn.js), and the names at the tokens' feet, the less important giving way when they crowd (declutter.js).
// It plugs into scene.js through createWorldScene's `style` hooks, so today's look is untouched, and it is its own lazy chunk
// (index.js imports it only when the style is chosen; scripts/buildjson.mjs gives it its own ceiling).
import { Color, DoubleSide, Group, Mesh, MeshLambertMaterial, Vector3 } from 'three';
import { createWorldScene } from './scene.js';
import { buildBoard, drawPawnBase, BOARD_TOP, BOARD_BOTTOM, SPACE_TOP } from './board.js';
import { createHopper } from './boardhop.js';
import { createDice, dieSoup, DIE_SIZE } from './boarddice.js';
import { quietCrowded } from './declutter.js';
import { turningScene, turnPoint, pictureGround } from './boardturn.js';
import { Soup } from './scene.js';
import './board.css';

const TABLE_BG = 0x5a3416;
const TAP_R = 34; // px around a die's middle that rolls it

/**
 * @param {{ reduced?: boolean, sound?: ((kind: string) => void) | null, random?: () => number }} [o]
 * @returns {import('./board.js').MapStyle & { turned: boolean, view: { w: number, h: number }, bounds(): { x0: number, x1: number, z0: number, z1: number }, readonly rolls: number, readonly dice: ReturnType<typeof createDice> }}
 */
export function createBoardStyle({ reduced = false, sound = null, random } = {}) {
  const hopper = createHopper({ reduced });
  const dice = createDice({ reduced, random });
  /** @type {{ x0: number, x1: number, z0: number, z1: number }} */ let board = { x0: 0, x1: 196, z0: -8, z1: 104 };
  /** @type {Map<string, { x: number, z: number, h: number, r: number }>} */ let tokens = new Map();
  /** @type {import('three').PerspectiveCamera | null} */ let cam = null;
  /** @type {{ outer: Group, inner: Mesh }[]} */ let dieMeshes = [];
  /** @type {(Mesh)[]} */ const owned = [];
  let pawnTop = 0, rolls = 0;
  const tmp = new Vector3();
  const pose = () => { dice.dice.forEach((d, i) => { const m = dieMeshes[i], p = dice.pose(d); if (!m) return; m.outer.position.set(p.x, p.y, p.z); m.outer.rotation.y = p.ry; m.inner.rotation.set(p.rx, 0, p.rz); }); };
  /** A world point on the screen, in px, or null behind the camera. */
  const toScreen = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h) => { if (!cam) return null; tmp.set(x, y, z).project(cam); return tmp.z > 1 ? null : { x: (tmp.x * 0.5 + 0.5) * w, y: (1 - (tmp.y * 0.5 + 0.5)) * h }; };

  return {
    className: 'wwm-board',
    turned: false, // the picture a quarter round (turningScene sets it from the view's shape, `view`)
    view: { w: 1, h: 1 },
    bounds: () => board,
    declutter(crowd) { quietCrowded(crowd, this.view.w < this.view.h ? this.view : null); },
    ground(x, z) { return pictureGround(this.turned, x, z); },
    get catLift() { return pawnTop; },
    get rolls() { return rolls; },
    dice,
    setup({ scene, sea, land, rig, camera }) {
      cam = camera;
      camera.far = 900; camera.updateProjectionMatrix(); // the table reaches past today's far plane
      scene.background = new Color(TABLE_BG);
      sea.visible = false; // the board has its own printed sea
      /** @type {import('three').Material} */ (land.material).side = DoubleSide; // (the board's cheap pieces are drawn one way round)
      const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
      const pawn = new Soup();
      pawnTop = drawPawnBase(pawn);
      owned.push(new Mesh(pawn.geometry(), mat));
      rig.add(owned[0]);
      const g = dieSoup().geometry();
      dieMeshes = dice.dice.map(() => {
        const outer = new Group(), inner = new Mesh(g, mat);
        inner.scale.setScalar(DIE_SIZE);
        outer.add(inner);
        scene.add(outer);
        return { outer, inner };
      });
      owned.push(dieMeshes[0].inner);
      pose();
    },
    terrain(model) {
      const b = buildBoard(model, this.turned ? turnPoint : undefined);
      board = b.board; tokens = b.tokens;
      hopper.setRoads(b.hops);
      dice.place(board);
      pose();
      return b.soup.geometry();
    },
    catY(x, z, hh) { return hh + SPACE_TOP + hopper.lift(x, z); },
    overview(camera, dir) {
      // the whole board in view: nudge the look point and the distance until its corners fit, centred
      const at = new Vector3((board.x0 + board.x1) / 2, 0, (board.z0 + board.z1) / 2);
      let d = 200;
      const corners = [[board.x0, BOARD_TOP, board.z0], [board.x1, BOARD_TOP, board.z0], [board.x0, BOARD_BOTTOM, board.z1], [board.x1, BOARD_BOTTOM, board.z1]];
      for (let it = 0; it < 30; it++) {
        camera.position.copy(at).addScaledVector(dir, d); camera.lookAt(at); camera.updateMatrixWorld(true);
        let x = 0, y0 = Infinity, y1 = -Infinity;
        for (const c of corners) { tmp.set(c[0], c[1], c[2]).project(camera); x = Math.max(x, Math.abs(tmp.x)); y0 = Math.min(y0, tmp.y); y1 = Math.max(y1, tmp.y); }
        at.z -= ((y0 + y1) / 2) * (board.z1 - board.z0) * 0.4;
        d *= Math.max(x, (y1 - y0) / 2) / 0.97;
      }
      return { at, dist: d, land: [[board.x0, board.z0], [board.x1, board.z0], [board.x1, board.z1], [board.x0, board.z1]] };
    },
    step(dt) {
      const hop = hopper.step(dt);
      const rolling = dice.step(dt);
      if (rolling || hop) pose();
      return rolling || hop;
    },
    anchor(s) { const t = tokens.get(s.id); return t ? { x: t.x, z: t.z + t.r + 0.6, h: t.h } : null; },
    tap(px, py, w, h) {
      for (const d of dice.dice) {
        const p = dice.pose(d), c = toScreen(p.x, p.y, p.z, w, h);
        if (c && Math.hypot(c.x - px, c.y - py) < TAP_R) { dice.roll(); rolls++; sound?.('dice'); pose(); return 'dice'; }
      }
      for (const [id, t] of tokens) { // a tap on a place's token is a tap on the place
        const c = toScreen(t.x, t.h + 3, t.z, w, h), e = toScreen(t.x + t.r, t.h + 3, t.z, w, h);
        if (c && e && Math.hypot(c.x - px, c.y - py) < Math.max(18, Math.abs(e.x - c.x) * 1.2)) return id;
      }
      return null;
    },
    dispose() {
      for (const m of owned) m.geometry.dispose();
      /** @type {MeshLambertMaterial} */ (owned[0]?.material)?.dispose?.();
      for (const m of dieMeshes) m.outer.removeFromParent();
    },
  };
}

/** createWalkMap's createScene for the board style (index.js picks it when the setting says so). */
export const boardScene = (/** @type {((kind: string) => void) | null} */ sound = null) => (/** @type {{ reduced?: boolean, createRenderer?: () => import('three').WebGLRenderer }} */ o = {}) => {
  const style = createBoardStyle({ reduced: o.reduced, sound });
  return turningScene(createWorldScene({ ...o, style }), style);
};
