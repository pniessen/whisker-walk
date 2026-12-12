// CAT TWO ON A BOARD (couch play; two kids at one screen, each on their own board). The same pure ride (boardsim.js) as cat one's, over the same world and boards, driven by
// cat two's stick and buttons: X hops on and off, A is the ollie, Circle the kickflip, Triangle the spin, the stick pulled back the tail stop. It is a "seat" of couch play
// (src/coop/seats.js, through src/coop/seatskate.js): while she is on the board the walk's own step does not move her, and her split-screen camera is carried along here.
// She is drawn as every co-walker is (remotecats.js), with the riding pose over it and her lean set after the co-walkers are placed (late). Never pushes cat one.
import { phrase } from '../clanphrases.js';
import { coop } from '../coopseam.js';
import { createRideLeap } from '../game/rideleap.js';
import { paceFor } from '../catstats/effects.js';
import { placePace } from '../placephysics.js';
import { createBoard, stepBoard } from './boardsim.js';
import { DECK_TOP } from './boardmesh.js';
import { applyBoardPose } from './boardpose.js';
import { rideFrame, layRidden, boardInput } from './boardframe.js';

const MOVED = 0.7; // m: further than this from where the board put her, and something else has moved her
const REACH_TWO = 1.4;
const PRESS = Object.freeze({ pounce: 'jump', meow: 'flip', camera: 'spin' });

/** @typedef {{ x: number, z: number, heading: number, by: string | null, mesh: ReturnType<typeof import('./boardmesh.js').createBoardMesh> }} Parked */
/** @typedef {import('../types/coop.js').SeatHost} SecondHost */
/** @typedef {import('../types/coop.js').SeatPlayer & { inputActive?: boolean, inputDirection(): { x: number, z: number } }} Rider */
/** @typedef {{ boards: Parked[], world: import('./boardsim.js').BoardWorld, gy: (x: number, z: number) => number, near: (p: { x: number, y?: number, z: number }, reach: number) => Parked | null,
 *   offSpot: (at: { x: number, z: number, heading: number }) => { x: number, z: number }, areaId: string, edgeLine: () => string, reducedMotion: boolean }} Shared */

export function createSecondRider(/** @type {SecondHost} */ host, /** @type {Shared} */ shared) {
  const { world, gy, near, offSpot, areaId, edgeLine, reducedMotion } = shared;
  const leap = createRideLeap({ floor: gy, reducedMotion });
  const opts = { reducedMotion, pushing: false, hold: false };
  const placed = { x: 0, z: 0 };
  let state = /** @type {ReturnType<typeof createBoard> | null} */ (null);
  let on = /** @type {Parked | null} */ (null);
  let who = /** @type {{ body: import('three').Object3D, player: Rider } | null} */ (null);
  let want = /** @type {Parked | 'off' | null} */ (null); // what the last prompt offered
  let asked = /** @type {Parked | 'off' | null} */ (null); // what was pressed, for the next frame
  let pressed = /** @type {'jump' | 'flip' | 'spin' | null} */ (null);
  let told = false;

  const drawn = () => host.session()?.remotes?.list.find((e) => e.local)?.group;
  const rideDo = (/** @type {import('three').Object3D} */ cat, /** @type {number} */ t) => { if (state) applyBoardPose(cat, state, t, opts); };
  const stop = () => {
    const g = drawn();
    if (g?.userData.rideDo === rideDo) { g.userData.rideDo = undefined; g.rotation.z = 0; }
  };

  function seat(/** @type {number} */ dx, /** @type {number} */ dz) {
    const s = /** @type {NonNullable<typeof state>} */ (state);
    const { body, player } = /** @type {NonNullable<typeof who>} */ (who);
    const { lift, heading, deck } = rideFrame(s, reducedMotion);
    const aside = DECK_TOP * Math.sin(deck);
    placed.x = s.x - Math.cos(heading) * aside;
    placed.z = s.z + Math.sin(heading) * aside;
    body.position.set(placed.x, gy(s.x, s.z) + DECK_TOP + lift, placed.z);
    body.rotation.y = heading + Math.PI;
    player.perchY = DECK_TOP + lift;
    player.halt?.();
    const cam = coop.second?.(); // split screen: her own camera goes with her
    if (cam) { cam.position.x += dx; cam.position.z += dz; }
  }

  function hopOn(/** @type {Parked} */ b) {
    const { body, player } = /** @type {NonNullable<typeof who>} */ (who);
    const facing = body.rotation.y - Math.PI;
    on = b;
    b.by = 'two';
    leap.begin({ cat: body, player }, {
      to: () => ({ x: b.x, y: gy(b.x, b.z) + DECK_TOP, z: b.z }),
      land: () => {
        const ways = [facing, b.heading, b.heading + Math.PI];
        const heading = ways.find((h) => world.rideable(b.x + Math.sin(h) * 1.5, b.z + Math.cos(h) * 1.5)) ?? b.heading;
        const cat = drawn();
        state = createBoard({ x: b.x, z: b.z, heading, run: placePace(paceFor(cat?.userData.breed, cat?.userData.stars), areaId) });
        pressed = null;
        b.mesh.lay(b.x, gy(b.x, b.z), b.z, heading);
        seat(0, 0);
      },
      abort: () => { on = null; b.by = null; },
    });
  }

  /** Off the board, which stays where it is. `now`: set down at once. `moved`: something else has already put her somewhere. */
  function getOff({ now = false, moved = false } = {}) {
    const s = state;
    const b = on;
    if (!s || !b || !who) return;
    const { body, player } = who;
    state = null;
    on = null;
    stop();
    const at = s.from && !world.rideable(s.x, s.z) ? s.from : s;
    b.x = at.x;
    b.z = at.z;
    b.heading = s.heading;
    b.by = null;
    b.mesh.lay(b.x, gy(b.x, b.z), b.z, b.heading);
    if (s.why === 'edge' && !told) { told = true; host.say?.(edgeLine()); }
    player.halt?.();
    if (moved) { player.perchY = 0; return; }
    const to = offSpot({ x: b.x, z: b.z, heading: b.heading });
    const down = { x: to.x, y: gy(to.x, to.z), z: to.z };
    if (now) { player.perchY = 0; body.position.set(down.x, down.y, down.z); return; }
    leap.begin({ cat: body, player }, { to: () => down }, true);
  }

  function ride(/** @type {number} */ dt) {
    const { body, player } = /** @type {NonNullable<typeof who>} */ (who);
    const walk = /** @type {{ fight?: unknown, chasing?: unknown, freezeTime?: number, walkingOn?: unknown, traversal?: { busy?: boolean } | null, fx?: { burst(at: unknown, colour: number, n: number): void } | null } | null} */ (/** @type {unknown} */ (host.session()));
    if (Math.hypot(body.position.x - placed.x, body.position.z - placed.z) > MOVED) { getOff({ moved: true }); return; }
    if (walk?.fight || walk?.chasing || (walk?.freezeTime ?? 0) > 0 || walk?.traversal?.busy || walk?.walkingOn) { getOff({ now: true }); return; }
    const was = /** @type {NonNullable<typeof state>} */ (state);
    let input = boardInput(player, was.heading);
    if (pressed) { input = { ...input, [pressed]: true }; pressed = null; }
    state = stepBoard(was, input, dt, world);
    if (was.mode === 'air' && state.mode === 'ride') walk?.fx?.burst(body.position, 0xcbb8a0, 6);
    opts.hold = !!state.trick;
    opts.pushing = (input.fwd ?? 0) > 0.2;
    layRidden(/** @type {Parked} */ (on).mesh, state, gy(state.x, state.z), reducedMotion);
    seat(state.x - was.x, state.z - was.z);
    if (state.mode === 'off') getOff();
  }

  const source = {
    forCats: 'two',
    promptAt(/** @type {{ x: number, y?: number, z: number } | null | undefined} */ c) {
      want = null;
      if (!c || leap.on) return null;
      if (state) want = 'off';
      else if (!(who?.player.perchY)) want = near(c, REACH_TWO);
      return want ? phrase(want === 'off' ? 'skate.off' : 'skate.on') : null;
    },
    interact() { asked = want; want = null; return asked ? (asked === 'off' ? 'off' : 'on') : null; },
  };

  return {
    sources: [source],
    riding: () => !!state,
    get leaping() { return leap.on; },
    /** The pose couch play sends for her while she is on the board (the riding pose is drawn over it). */
    get stance() { return state ? 'follow' : null; },
    /** True while she is on it: "Hop off" has her button, over a find in reach. */
    get over() { return !!state; },
    /** Her A, Circle and Triangle: true when the board took the press. */
    press(/** @type {string} */ action) {
      if (leap.on) return action in PRESS;
      if (!state || !(action in PRESS)) return false;
      if (state.mode === 'ride') pressed = PRESS[/** @type {keyof typeof PRESS} */ (action)];
      return true;
    },
    carry(/** @type {number} */ dt, /** @type {import('three').Object3D | null | undefined} */ body, /** @type {Rider | null | undefined} */ player) {
      if (!body || !player) return false;
      who = { body, player };
      const w = asked;
      asked = null;
      if (leap.on) { leap.step(dt); return true; }
      if (w && w !== 'off' && !state && !w.by) { hopOn(w); return true; }
      if (!state) return false;
      if (w === 'off') { getOff(); return true; }
      ride(dt);
      return true;
    },
    /** After the co-walkers are placed: her drawn cat takes the riding pose and the deck's lean. A fight, hers or cat one's, puts her down first: this runs after the
     * walk's fight has had its frame, and in her own fight `carry` is not called at all. */
    late() {
      const walk = /** @type {{ fight?: unknown, clanFight?: { uiShowing?: string | null } | null } | null} */ (/** @type {unknown} */ (host.session()));
      if ((state || leap.on) && (walk?.fight || walk?.clanFight?.uiShowing === 'fight')) this.release();
      const g = state && drawn();
      if (!g) return;
      g.userData.rideDo = rideDo;
      g.rotation.z = -rideFrame(/** @type {NonNullable<typeof state>} */ (state), reducedMotion).deck;
    },
    release() { asked = null; want = null; leap.finish(); getOff({ now: true }); leap.finish(); },
  };
}
