// =============================================================================
// PLACE JOBS: A MOTHER AND HER LITTLE ONE, CATS (lazy jobs chunk only). Every cat reunion plays it: she comes up beside it, licks it (her head goes down and up), nuzzles
// it while it wriggles and purrs, and curls round it; then they rest there for the rest of the walk, breathing, and now and then she washes it again.
// It drives the two cat GROUPS (position, turn and pose), after whatever actor they belong to, so it works for every kind of job cat. Reduced motion: curled, still.
// =============================================================================
import { animateCat, aimHead } from './tools.js';
import { stayWith } from './staylive.js';

const COME = 0.8, LICK_END = 3.2, NUZZLE_END = 4.2, CYCLE = 11, WASH = 3;
const smooth = (/** @type {number} */ u) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
const turn = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ u) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;
const facing = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat models face -z

/**
 * mother, kit: the two cat groups. at: where the little one sits ({ x, y, z }). view: the unit direction from there to the camera (stay.js), so they are seen from the side.
 * stayPut: the mother is already where she belongs (a nest); the little one comes to her. -> tick(dt): call once a frame, after the actors' own updates.
 * @param {import('three').Object3D} mother @param {import('three').Object3D} kit
 * @param {{ at: { x: number, y: number, z: number }, view: { x: number, z: number }, reduced?: boolean, stayPut?: boolean, purr?: () => void }} o
 */
export function cuddle(mother, kit, { at, view, reduced = false, stayPut = false, purr }) {
  const from = { m: { x: mother.position.x, y: mother.position.y, z: mother.position.z, yaw: mother.rotation.y }, k: { x: kit.position.x, y: kit.position.y, z: kit.position.z, yaw: kit.rotation.y } };
  const size = mother.scale.y || 1;
  // beside it, across the camera's line, on the side she comes from
  const sign = (from.m.x - at.x) * -view.z + (from.m.z - at.z) * view.x < 0 ? -1 : 1;
  let dir = { x: -view.z * sign, z: view.x * sign };
  if (stayPut) { const d = Math.hypot(from.m.x - at.x, from.m.z - at.z); if (d > 0.05) dir = { x: (from.m.x - at.x) / d, z: (from.m.z - at.z) / d }; }
  const beside = (/** @type {number} */ r) => ({ x: at.x + dir.x * r * size, y: at.y, z: at.z + dir.z * r * size });
  const big = Math.max(0, (kit.scale.y || 1) / size - 0.65) * 0.65; // a young cat nearly her size needs more room than a kitten
  const sit = beside(0.45 + big), curl = beside(0.36 + big * 0.8);
  // the little one sits a little to the camera's side of her, so her chest never hides it (not in a nest or a meeting place it already has)
  const out = stayPut ? 0 : 0.2 * size, kitAt = { x: at.x + view.x * out, y: at.y, z: at.z + view.z * out };
  const yaw = facing(sit, kitAt), kitYaw = facing(kitAt, sit);
  const far = Math.hypot(from.m.x - sit.x, from.m.z - sit.z) > 6;
  let t = reduced ? NUZZLE_END + COME : 0, purred = 0;
  const put = (/** @type {import('three').Object3D} */ g, /** @type {{ x: number, y: number, z: number, yaw: number }} */ a, /** @type {{ x: number, y: number, z: number }} */ b, /** @type {number} */ toYaw, /** @type {number} */ u) => {
    g.position.set(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u);
    g.rotation.y = turn(a.yaw, toYaw, u);
  };
  const head = (/** @type {import('three').Object3D} */ g, /** @type {string} */ pose, /** @type {number} */ dip, /** @type {number} */ roll, /** @type {number} */ dt) => {
    const h = g.userData.parts?.head;
    if (!h) return;
    h.rotation.x -= dip; h.rotation.z += roll; h.position.y -= dip * 0.16; h.position.z -= dip * 0.1;
    aimHead(g, kitAt, dt, pose === 'nap' ? 'follow' : pose, 0); // (refits the neck to the moved head)
  };
  return (/** @type {number} */ dt) => {
    if (!reduced) t += dt;
    const u = far || reduced ? 1 : smooth(t / COME);
    const after = t - NUZZLE_END;
    const washing = !reduced && after > 0 && after % CYCLE > CYCLE - WASH;
    const lick = !reduced && t > COME && (t < LICK_END || washing), nuzzle = !reduced && t >= LICK_END && t < NUZZLE_END;
    const curled = reduced || (t >= NUZZLE_END && !washing);
    const pose = u < 1 ? 'follow' : curled ? 'nap' : 'requestPet';
    const spot = curled ? curl : sit;
    if (u < 1) put(mother, from.m, sit, yaw, u); else { mother.position.set(spot.x, spot.y, spot.z); mother.rotation.y = yaw; }
    put(kit, from.k, kitAt, kitYaw, u);
    const clock = reduced ? 0 : t;
    animateCat(mother, pose, clock, u < 1 ? 1.2 : 0, reduced);
    const wriggle = reduced || u < 1 ? 0 : nuzzle || washing ? 1 : curled && after % 4 > 3 ? 0.5 : t < LICK_END ? 0.25 : 0;
    animateCat(kit, curled && !wriggle ? 'nap' : 'requestPet', clock + 2, 0, reduced);
    kit.rotation.z = wriggle * 0.22 * Math.sin(t * 11);
    kit.position.y += wriggle * 0.035 * Math.abs(Math.sin(t * 8));
    if (lick) head(mother, pose, 0.5 + 0.28 * Math.sin(t * 13), 0, dt);
    else if (nuzzle) head(mother, pose, 0.6 + 0.08 * Math.sin(t * 5), 0.4 * Math.sin(t * 7), dt);
    if (wriggle >= 1) head(kit, 'requestPet', -0.3, -0.3 * Math.sin(t * 7), dt);
    const beat = t < LICK_END ? 0 : 1 + Math.floor(Math.max(0, after) / CYCLE);
    if (beat > purred && u >= 1) { purred = beat; purr?.(); }
  };
}

/**
 * A cat reunion that stays: the two actors come to rest (their walks are dropped), the shot holds on them and they cuddle for the rest of the walk.
 * -> the ending's `stay`, with tick(dt) for the ending's own update to call during the shot.
 * @param {import('../types/jobs.js').EndingCtx} ctx
 * @param {{ group: import('three').Object3D, update?: (dt: number) => void, walkTo?: (p: { x: number, z: number }) => void, sit?: () => void }} mother
 * @param {typeof mother} kit
 * @param {{ at: { x: number, y?: number, z: number }, stayPut?: boolean, hold?: () => void, settle?: () => void }} o
 */
export function reunion(ctx, mother, kit, { at, stayPut = false, hold, settle }) {
  for (const a of [mother, kit]) { a.walkTo?.({ x: a.group.position.x, z: a.group.position.z }); a.sit?.(); }
  const y = at.y ?? (ctx.groundY ? ctx.groundY(at.x, at.z) : 0), spot = { x: at.x, y, z: at.z };
  let play = /** @type {((dt: number) => void) | null} */ (null);
  const tick = (/** @type {number} */ dt) => play?.(dt);
  const stay = stayWith(ctx, { at: spot, actors: [mother, kit], cheer: () => {}, every: 4, lift: 0.55, dist: 2.5, height: 1.1, seconds: 6, hold, settle, tick });
  play = cuddle(mother.group, kit.group, { at: spot, view: stay.view, reduced: stay.reduced, stayPut, purr: () => stay.purr() });
  return Object.assign(stay, { tick });
}
