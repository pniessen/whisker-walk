// The cue language's camera beat (docs/superpowers/specs/2026-12-08-cue-language-design.md): where the camera stands to show the goal when a step opens.
// Pure: no THREE, no DOM. The caller moves its camera to `pos`, looks at `look`, and holds a few seconds. Shared by every system, so a goal is framed the same way everywhere.
//   frameBeat(goal, cat, { blocked(from, to) }) -> { pos, look, clear }
// The camera stands BACK from the goal on the cat's side and HIGH (never a close-up of the nearest rock): BEAT.back metres away, BEAT.up above the goal. If something blocks the
// line from the camera to the goal (blocked() says so), it walks round the goal in 30-degree steps (nearest to the cat's side first) and goes higher, and falls back to straight overhead.
export const BEAT = Object.freeze({ back: 14, up: 7, lift: 4, eye: 1.5, turns: 6, step: Math.PI / 6 });

export function frameBeat(/** @type {{ x: number, y?: number, z: number }} */ goal, /** @type {{ x: number, z: number }} */ cat, { blocked = /** @type {(a: { x: number, y: number, z: number }, b: { x: number, y: number, z: number }) => boolean} */ (() => false) } = {}) {
  const gy = goal.y ?? 0;
  const look = { x: goal.x, y: gy + BEAT.eye, z: goal.z };
  const base = Math.atan2(cat.x - goal.x, cat.z - goal.z); // from the goal toward the cat
  for (let i = 0; i <= BEAT.turns * 2; i++) {
    const turn = Math.ceil(i / 2) * BEAT.step * (i % 2 ? 1 : -1); // 0, +30, -30, +60, -60, ... degrees
    const a = base + turn, up = BEAT.up + Math.floor((i + 1) / 2) * BEAT.lift * 0.5;
    const pos = { x: goal.x + Math.sin(a) * BEAT.back, y: gy + up, z: goal.z + Math.cos(a) * BEAT.back };
    if (!blocked(pos, look)) return { pos, look, clear: true };
  }
  return { pos: { x: goal.x + Math.sin(base) * 2, y: gy + BEAT.up + BEAT.lift * 3, z: goal.z + Math.cos(base) * 2 }, look, clear: false }; // nothing clear: nearly overhead
}
