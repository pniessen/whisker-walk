// THE PARTNER'S BOARD (co-walk): a partner who is skating sends `seat: 'skate'` with her spot, heading and height (remotecats.js liftForState); this draws the board under her
// and the riding pose over her cat. Look only: nothing here touches her position or anyone else's, so two cats on two boards never push each other. She takes the found board
// she hopped on from (and leaves it where she gets off, or at the last spot she passed where a board can roll); with none near (we joined mid-ride)
// she gets one of her own. Her speed and lean are read off how her cat moves.
import { createBoardMesh, DECK_TOP } from './boardmesh.js';
import { applyBoardPose } from './boardpose.js';
import { LEAN_ROLL } from './boardframe.js';
import { BOARD } from './boardsim.js';

const CLAIM = 2.5; // m: how near her a board is to count as the one she is on

/** @typedef {{ playerId: string, seatId?: string | null, local?: boolean, h?: number, group: import('three').Object3D }} Guest as remotecats.js keeps them */
/** @typedef {{ x: number, z: number, heading: number, by: string | null, mesh: ReturnType<typeof createBoardMesh> }} Parked */
/** @typedef {{ board: Parked, spare: boolean, group: import('three').Object3D, state: import('./boardsim.js').BoardState, yaw: number, rolled: { x: number, z: number, heading: number } }} Rec */
// `rolled`: the last spot she passed where a board can roll (until then, where the board was taken from)

export function createGuests(/** @type {{ scene: import('three').Scene, gy: (x: number, z: number) => number, near: (p: { x: number, y?: number, z: number }, reach: number) => Parked | null, rideable: (x: number, z: number) => boolean, reducedMotion?: boolean }} */ { scene, gy, near, rideable, reducedMotion = false }) {
  const recs = /** @type {Map<string, Rec>} */ (new Map());
  const opts = { reducedMotion, pushing: false, hold: false };

  function take(/** @type {Guest} */ e) {
    const p = e.group.position;
    let board = near({ x: p.x, y: gy(p.x, p.z), z: p.z }, CLAIM);
    const spare = !board;
    if (!board) {
      const mesh = createBoardMesh();
      scene.add(mesh.group);
      board = { x: p.x, z: p.z, heading: 0, by: null, mesh };
    }
    board.by = e.playerId;
    const heading = e.group.rotation.y - Math.PI;
    const rec = { board, spare, group: e.group, yaw: heading, rolled: { x: board.x, z: board.z, heading: board.heading }, state: { x: p.x, z: p.z, heading, v: 0, lean: 0, mode: /** @type {'ride' | 'air'} */ ('ride'), run: BOARD.run, t: 0, why: null, trick: null, trickT: 0, hop: 0, air: 0, from: null, short: false, fakie: false } };
    recs.set(e.playerId, rec);
    return rec;
  }

  function leave(/** @type {string} */ id, /** @type {Rec} */ rec) {
    const { board, rolled } = rec;
    rec.group.userData.rideDo = undefined;
    rec.group.rotation.z = 0;
    recs.delete(id);
    if (rec.spare) { board.mesh.dispose(); return; }
    board.x = rolled.x; // where she got off, if it can roll there: it stays for the rest of the walk
    board.z = rolled.z;
    board.heading = rolled.heading;
    board.by = null;
    board.mesh.lay(board.x, gy(board.x, board.z), board.z, board.heading);
  }

  function ride(/** @type {number} */ dt, /** @type {number} */ t, /** @type {Guest} */ e) {
    const rec = recs.get(e.playerId) ?? take(e);
    const s = rec.state;
    const p = e.group.position;
    const heading = e.group.rotation.y - Math.PI;
    const k = Math.min(1, dt * 8);
    const turn = Math.atan2(Math.sin(heading - rec.yaw), Math.cos(heading - rec.yaw));
    const top = BOARD.run * BOARD.topSpeedOfRun;
    if (dt > 0) {
      s.v += (Math.min(top, Math.hypot(p.x - s.x, p.z - s.z) / dt) - s.v) * k;
      const lean = Math.max(-1, Math.min(1, ((turn / dt) * s.v) / (BOARD.turnFast * top)));
      s.lean += (lean - s.lean) * k;
    }
    rec.yaw = heading;
    s.x = p.x;
    s.z = p.z;
    s.heading = heading;
    if (rideable(s.x, s.z)) { rec.rolled.x = s.x; rec.rolled.z = s.z; rec.rolled.heading = heading; } // never a puddle, grass or water
    s.hop = Math.max(0, (e.h ?? 0) - DECK_TOP);
    s.mode = s.hop > 0.03 ? 'air' : 'ride';
    if (rec.group !== e.group) { rec.group.userData.rideDo = undefined; rec.group = e.group; } // a new look rebuilt her cat
    e.group.userData.rideDo = (/** @type {import('three').Object3D} */ cat, /** @type {number} */ at) => applyBoardPose(cat, s, at, opts);
    const roll = reducedMotion ? 0 : LEAN_ROLL * s.lean;
    e.group.rotation.z = roll;
    rec.board.mesh.lay(s.x, gy(s.x, s.z) + (reducedMotion ? 0 : s.hop), s.z, heading, -roll);
  }

  return {
    step(/** @type {number} */ dt, /** @type {number} */ t, /** @type {Guest[] | null | undefined} */ list) {
      if (!list?.length && !recs.size) return;
      const on = new Set();
      for (const e of list ?? []) {
        if (e.local || e.seatId !== 'skate' || !e.group.visible) continue;
        on.add(e.playerId);
        ride(dt, t, e);
      }
      for (const [id, rec] of recs) if (!on.has(id)) leave(id, rec);
    },
    dispose() {
      for (const [id, rec] of recs) leave(id, rec);
    },
  };
}
