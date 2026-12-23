// One full parachute journey for one cat, by pad (or keyboard) only: Skyreach's start -> pad C -> the spiral up -> the rack -> the step -> jump ->
// steer the drift at the target -> land -> walk off; then back to A by the glide pad and once more. Records what each press did.
import { sleep, B, steerTo, track, SPEED } from './drive.mjs';

export const PAD_C = { x: 8, z: -8 }, RACK = { x: 21.5, z: -11.2 }, STEP = { x: 24.3, z: -8 }, TARGET = { x: 35.5, z: -3.5 }, PAD_B = { x: 30.6, z: 0 };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * @param {*} p the page  @param {{ i: number, pos: () => Promise<any>, press: (what: 'interact' | 'hop') => Promise<void>, shot: (n: string) => Promise<unknown>, tag: string, check: Function, swoopTest?: boolean }} o
 */
export async function journey(p, o) {
  const { i, pos, press, shot, tag, check } = o;
  const steer = (t, extra = {}) => steerTo(p, t.x, t.z, { i, getPos: pos, ...extra });
  // 1. to the swirly updraft on A
  let w = await steer(PAD_C, { tol: 0.7, ms: 60000 });
  check(`${tag}: reaches pad C by stick`, dist(w, PAD_C) < 1.6, { x: w.x, z: w.z });
  w = await pos();
  check(`${tag}: pad C prompt shows pad words`, w.prompt && !/^E\s*—/.test(w.prompt) && /updraft/i.test(w.prompt), w.prompt);
  await shot(`${tag}-1-padC`);
  await press('interact');
  let path = await track(p, (q) => q.phase === 'up', 4000, pos);
  check(`${tag}: interact starts the spiral`, path.some((q) => q.phase === 'up'), path.at(-1));
  await sleep(1800); await shot(`${tag}-2-spiral`);
  path = await track(p, (q) => q.phase === 'done' || (q.phase === null && q.y > 20), 30000, pos);
  w = await pos();
  check(`${tag}: arrives on the third cloud`, w.y > 25, { y: w.y, x: w.x, z: w.z });
  // 2. the rack
  w = await steer(RACK, { tol: 0.6 });
  w = await pos();
  check(`${tag}: rack prompt`, /parachute/i.test(w.prompt || ''), w.prompt);
  await shot(`${tag}-3-rack`);
  await press('interact'); await sleep(600);
  w = await pos();
  check(`${tag}: a parachute is on`, !!w.worn, w.worn);
  // 3. the step
  w = await steer(STEP, { tol: 0.5 });
  w = await pos();
  check(`${tag}: step prompt says jump`, /jump/i.test(w.prompt || ''), w.prompt);
  await shot(`${tag}-4-step`);
  await press('interact');
  path = await track(p, (q) => q.phase === 'drift', 20000, pos);
  check(`${tag}: the jump pops the canopy`, path.some((q) => q.phase === 'drift'), path.at(-1)?.phase);
  await sleep(500); await shot(`${tag}-5-drift`);
  // 4. steer the drift at the target, try a swoop with each button
  const swoops0 = (await pos()).swoops ?? 0;
  if (o.swoopTest) { await press('interact'); await sleep(400); }
  const sq = (await pos()).swoops ?? 0;
  const end = Date.now() + 40000 * SPEED.slow;
  let shotMid = false, lowest = Infinity;
  while (Date.now() < end) {
    w = await pos();
    lowest = Math.min(lowest, w.y);
    if (w.phase !== 'drift') break;
    const want = Math.atan2(TARGET.z - w.z, TARGET.x - w.x);
    // the stick in the drift: learn its turn the same way (a small step, then correct)
    await p.axis(i, 0, +Math.cos(want).toFixed(3)); await p.axis(i, 1, +Math.sin(want).toFixed(3));
    await sleep(300);
    if (!shotMid && w.y < 15) { shotMid = true; await shot(`${tag}-6-mid-drift`); }
  }
  await p.axis(i, 0, 0); await p.axis(i, 1, 0);
  if (o.swoopTest) check(`${tag}: the prompt button swoops in the drift (the pop line says so)`, sq > swoops0, { before: swoops0, after: sq });
  path = await track(p, (q) => q.phase === 'done' || q.phase === null, 60000, pos);
  await sleep(1500);
  w = await pos();
  check(`${tag}: lands on the ground, not in the air`, w.y < 3 && w.y > -3, { x: w.x, y: w.y, z: w.z, phase: w.phase });
  check(`${tag}: lands on the target cushion`, dist(w, TARGET) < 2.1, { d: +dist(w, TARGET).toFixed(2) });
  await shot(`${tag}-7-landed`);
  // 5. she can leave the landing
  const from = { ...w };
  w = await steer({ x: from.x - 3, z: from.z + 3 }, { tol: 0.6, ms: 8000 });
  check(`${tag}: walks off the landing`, dist(w, from) > 1.5, { moved: +dist(w, from).toFixed(2) });
  return w;
}

/** Back to island A by the glide pad on B, then pad C again (do it again). */
export async function backToA(p, o) {
  const { i, pos, press, check, tag } = o;
  if (o.hop) { // cat two: Skyreach's glide is cat one's (coop/acts.js), so she leaves B the couch way, holding the d-pad down to hop to her friend
    await p.ev(`window.__padTap(${i}, ${B.down}, 6000)`);
    await track(p, (q) => q.x < 14, 30000, pos); await sleep(2500);
    const h = await pos();
    check(`${tag}: hopped back to her friend on A`, h.x < 16, { x: h.x, z: h.z });
    return h;
  }
  let w = await steerTo(p, PAD_B.x, PAD_B.z, { i, getPos: pos, tol: 0.8 });
  w = await pos();
  check(`${tag}: glide pad prompt on B`, !!w.prompt, w.prompt);
  await press('interact');
  await track(p, (q) => q.x < 14, 25000, pos);
  await sleep(2500);
  w = await pos();
  check(`${tag}: glided back to A`, w.x < 16, { x: w.x, z: w.z });
  return w;
}
