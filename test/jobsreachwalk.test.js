// Played through a REAL walk at Lighthouse Point (the owner's report, 2026-12-10): the job's own glasses, the walk's own E prompt and E handler, the walk's own frame.
// Picked up with E, put down on the way with E, picked up again with E, put down beside the keeper's house with E: delivered.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { makeFrameRunner } from './helpers/crashhunt.js';
import { makeDom } from './helpers/joblive.js';

let prevDoc, dom;
beforeAll(async () => { prevDoc = globalThis.document; globalThis.location = { search: '?jobs=1&jobdev=lighthouse-glasses' }; await areas.ensureAll(['lighthouse']); }, 120000);
afterAll(() => { delete globalThis.location; globalThis.document = prevDoc; });

describe('the Lighthouse glasses in a real walk', () => {
  it('are put down with E, picked up again with E, and delivered when put down beside the house', async () => {
    dom = makeDom();
    globalThis.document = fakeDocument();
    globalThis.document.getElementById = (id) => (id === 'hud' ? dom.hudRoot : null);
    const D = await import('../src/jobs/places/lighthousedata.js');
    const { w, getSession, progression } = walkHarness({ save: (p) => { p.state.tutorial = { ...(p.state.tutorial ?? {}), first: 'done', camp: 'done' }; } });
    await w.startWalkWhenReady({ areaOverride: 'lighthouse' });
    const s = getSession();
    const player = { perchY: 0, speed: 0, engaged: true, inWater: false, halt() {}, forward: () => ({ x: 0, y: 0, z: -1, dot: () => 0 }), viewYaw: () => 0 };
    const { inter } = makeFrameRunner({ session: s, player, progression }, Math.random);
    let t = 0;
    const frames = (n) => { for (let i = 0; i < n; i++) { t += 0.1; s.job.update(0.1, t, s.cat.position, w.camera, s); s.carry.items.update(0.1); s.prompt = null; inter.updateInteractions(s); } };
    const to = (x, z) => { s.cat.position.set(x, s.ground.y(x, z), z); };
    const pressE = (kind) => { expect(s.prompt?.kind, 'the prompt').toBe(kind); inter.handleInteract(s); };
    to(D.SPAWN.x, D.SPAWN.z);
    for (let i = 0; i < 80; i++) { t += 0.1; s.job.update(0.1, t, s.cat.position, w.camera, s); s.job.afterCamera(0.1); } // past the opening glimpse
    for (const step of [0, 1, 2]) { s.job.credit({ job: 'lighthouse-glasses', step }); frames(3); }
    expect(s.job.run.index).toBe(3);
    const lies = () => s.carry.items.list.find((it) => it.id === 'light-glasses').mesh.position;
    frames(30);
    to(lies().x, lies().z); frames(2);
    pressE('carry'); frames(3);
    expect(s.carry.mouth.held?.id).toBe('light-glasses');
    to(-25, 8); frames(2);
    pressE('drop'); frames(40);
    expect(s.job.done).toBe(false);
    expect(Math.hypot(lies().x + 25, lies().z - 8), 'they stay where she put them').toBeLessThan(1);
    to(lies().x, lies().z);
    const nosy = s.strayCats.strays[0];
    nosy.group.position.copy(s.cat.position); // a stray right beside them does not take the button from the pick-up
    frames(2);
    pressE('carry'); frames(3);
    expect(s.carry.mouth.held?.id).toBe('light-glasses');
    to(-27, -2.5); frames(2); // beside the house, outside the circle she would have to carry them into
    expect(Math.hypot(-27 - D.DELIVER.x, -2.5 - D.DELIVER.z)).toBeGreaterThan(D.DELIVER.r);
    pressE('drop'); frames(3);
    expect(s.job.run.done).toBe(true);
    w.endWalk();
  }, 120000);
});
