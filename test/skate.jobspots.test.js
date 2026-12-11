// A found board's offer outranks "pick up", so every board spot (src/skate/spots.js) waits more than both reaches (board 1.4 m + a job's thing 1.2 m) from every spot a job's
// thing is picked up at in its place: the place jobs' own items (and where a hunted one can be caught), and the older errands'.
import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import { stubCanvasDocument } from './helpers/canvas.js';
import { jobPoints } from './helpers/errandjobspots.js';

stubCanvasDocument();
const { SKATE_SPOTS } = await import('../src/skate/spots.js');
const { REACH } = await import('../src/skate/boardlive.js');

const PICK_REACH = 1.2; // m: a job's thing lying on the ground

async function pickups(place) {
  const { RECIPES } = await import(`../src/jobs/places/${place}.js`);
  const out = await jobPoints(place, {});
  for (const r of RECIPES) {
    r.steps.forEach((s, i) => {
      const at = [...(s.kind === 'search' ? s.items : []), ...(s.itemAt ? [s.itemAt] : []), ...(s.kind === 'hunt' && r.steps[i + 1]?.kind === 'carry' ? s.mover.spots : [])];
      for (const p of at) out.push({ name: `${r.id} step ${i + 1}`, x: p.x, z: p.z });
    });
  }
  return out;
}

describe('the found boards leave the jobs\' things free to pick up', () => {
  it.each(Object.keys(SKATE_SPOTS))('%s', async (place) => {
    const all = await pickups(place);
    expect(all.length).toBeGreaterThan(3);
    const close = SKATE_SPOTS[place].flatMap((b) => all.filter((p) => Math.hypot(b.x - p.x, b.z - p.z) <= REACH + PICK_REACH).map((p) => `board ${b.x}, ${b.z}: ${p.name} at ${p.x}, ${p.z}`));
    expect(close).toEqual([]);
  });
});
