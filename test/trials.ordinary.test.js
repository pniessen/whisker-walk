import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { roofsArea } from '../src/world/roofsplan.js';
import { planHop, hopAt } from '../src/traversal.js';
import { wantsTrialChunk, startTrials } from '../src/game/trialhook.js';
import { coop } from '../src/coopseam.js';
import { createTrialRunner } from '../src/trials/index.js';
import { coursesFor } from '../src/trials/courses.js';
import { fakeTrialPage } from './helpers/trialpage.js';
import { readSource } from './helpers/readsrc.js';

// Ordinary walks are unchanged (plan Task 9): with no trial running, a leap over each Rooftops return gap lands exactly;
// Not now leaves no hazard in the scene; a co-walk loads nothing; and no world file knows about trials.
describe('ordinary walks', () => {
  it('a Rooftops leap over every return-k gap lands exactly on the hop\'s end', () => {
    const area = roofsArea();
    const gaps = area.traversal.hops.filter((h) => h.id.startsWith('return-'));
    expect(gaps.length).toBeGreaterThan(0);
    for (const h of gaps) {
      const plan = planHop(h, h.x0, h.z0, false, {});
      const at = hopAt(plan, plan.total + 1, {});
      expect(at.phase).toBe('done');
      expect([at.x, at.y, at.z]).toEqual([h.x1, h.y1, h.z1]);
    }
  });

  it('with 15 leaps and Not now chosen, no hazard or hoop exists in the scene', () => {
    const course = coursesFor('roofs')[0];
    const page = fakeTrialPage();
    const scene = new THREE.Group();
    const cat = new THREE.Group();
    cat.position.set(course.start.x, course.start.y, course.start.z);
    const runner = createTrialRunner({
      scene, cat, traversal: { busy: false }, areaId: 'roofs', state: { feats: { leap: 15 }, skills: [] }, ground: { y: () => 0 }, reducedMotion: false,
      input: { doc: page.doc, nav: page.nav }, onPass() {}, offerDue: 'long-leap', now: () => 0, quiet: () => true,
    });
    runner.update(0.1);
    page.button('Not now').on.click();
    for (let i = 0; i < 20; i++) runner.update(0.1);
    expect(scene.children.length).toBe(1); // the start marker only
    expect(runner.busy).toBe(false);
    runner.dispose();
  });

  it('on a co-walk (not solo) no trial chunk is wanted and none is loaded', () => {
    const ready = { feats: { leap: 15 }, skills: [] };
    expect(wantsTrialChunk(ready, 'roofs', { solo: false })).toBe(false);
    const load = vi.fn();
    const session = /** @type {any} */ ({});
    const was = coop.two;
    try {
      coop.two = true;
      startTrials(session, { sessionStore: { isCurrent: () => true }, progression: { state: ready }, areaId: 'roofs', note() {}, onPass() {}, hud: null, load });
      startTrials(session, { sessionStore: { isCurrent: () => true }, progression: { state: ready }, areaId: 'roofs', roomSeed: 7, note() {}, onPass() {}, hud: null, load });
    } finally { coop.two = was; }
    expect(load).not.toHaveBeenCalled();
  });

  it('no world file imports the trial chunk', () => {
    for (const f of ['src/world/roofs.js', 'src/world/roofsstreet.js', 'src/world/roofskit.js', 'src/world/roofsplan.js', 'src/world/lighthouse.js', 'src/world/lighthouseplan.js']) {
      expect(readSource(f)).not.toMatch(/trials\//);
    }
  });
});
