// Place jobs, the Market: WHILE a job runs the stallholders' treats and the cheese stall's own keeper sit out (world/marketlife.js jobQuiet, marketlive.js), and they are back when it is gone. A dealt
// job's walk (jobActive, ?jobdev=) also has no missions until restoreErrand().
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { marketRig } from './helpers/marketrig.js';

const { createPeopleKit } = await import('../src/people/index.js');
const { stallById, fromStall } = await import('../src/world/marketplan.js');
const D = await import('../src/jobs/places/marketdata.js');

const DT = 1 / 30;
const lifeOf = (r, jobActive) => r.area.life({ scene: r.scene, people: createPeopleKit, critters: null, ...(jobActive === undefined ? {} : { jobActive }) });
const running = (r, jobActive) => { const life = lifeOf(r, jobActive); life.jobQuiet(true); return life; };
const missionProps = (scene) => { let n = 0; scene.traverse((o) => { if (o.userData?.errand) n++; }); return n; };

describe('the Market and its jobs', () => {
  it('a walk with no job: nothing is quiet, there is no restoreErrand, the missions are there and the keeper is seen', () => {
    const r = marketRig();
    const life = lifeOf(r, false);
    expect(r.area.jobFlags).toEqual({ quiet: false, keeperAway: false });
    expect(life.restoreErrand).toBeUndefined();
    expect(missionProps(r.scene)).toBeGreaterThan(0);
    life.update(DT, 0, new THREE.Vector3(0, 0, 20), null, r.session);
    expect(r.area.keepers[D.KEEPER_ID].live.group.visible).toBe(true);
    life.dispose();
  });
  it('while a job runs the treats are not offered and the cheese stall\'s keeper is out of sight; both are back when it is gone, every time, and the missions were there all along', () => {
    const r = marketRig();
    r.setPhase('fish', 'away', 0.2);
    const life = lifeOf(r);
    const missions = missionProps(r.scene);
    expect(missions).toBeGreaterThan(0);
    const keeper = r.area.keepers[D.KEEPER_ID].live.group;
    const p = r.local('fish', 1.2, 1.4); // beside the fish stall's treat, with its keeper turned away
    for (let again = 0; again < 2; again++) {
      life.jobQuiet(true);
      expect(r.area.jobFlags).toEqual({ quiet: true, keeperAway: true });
      expect(missionProps(r.scene)).toBeGreaterThanOrEqual(missions); // nothing of the missions is taken down
      life.update(DT, 0, new THREE.Vector3(0, 0, 20), null, r.session);
      expect(keeper.visible).toBe(false);
      expect(r.area.keepers.fish.live.group.visible).toBe(true); // only the cheese stall's
      r.place(p.x, p.z).step(DT);
      expect(r.live.actionFor(r.session), 'no treat while a job runs').toBeNull();
      life.jobQuiet(false);
      expect(r.area.jobFlags).toEqual({ quiet: false, keeperAway: false });
      life.update(DT, 0, new THREE.Vector3(0, 0, 20), null, r.session);
      expect(keeper.visible).toBe(true);
      r.place(p.x, p.z).step(DT);
      expect(r.live.actionFor(r.session), 'the treat is offered again').not.toBeNull();
    }
    life.dispose();
  });
  it('a dealt job\'s walk has no missions until restoreErrand(); twice is harmless', () => {
    const r = marketRig();
    const life = running(r, true);
    expect(missionProps(r.scene)).toBe(0);
    life.jobQuiet(false);
    life.restoreErrand();
    expect(missionProps(r.scene)).toBeGreaterThan(0);
    const n = missionProps(r.scene);
    life.restoreErrand();
    expect(missionProps(r.scene)).toBe(n);
    life.dispose();
  });
  it('the job\'s ending lets the keeper back before the job is gone; the treats wait for that', () => {
    const r = marketRig();
    const life = running(r);
    const keeper = r.area.keepers[D.KEEPER_ID].live.group;
    life.update(DT, 0, new THREE.Vector3(0, 0, 20), null, r.session);
    expect(keeper.visible).toBe(false);
    r.area.jobFlags.keeperAway = false; // the ending
    life.update(DT, 0, new THREE.Vector3(0, 0, 20), null, r.session);
    expect(keeper.visible).toBe(true);
    expect(r.area.jobFlags.quiet).toBe(true);
    life.jobQuiet(false);
    expect(r.area.jobFlags).toEqual({ quiet: false, keeperAway: false });
    life.dispose();
  });
  it('the keeper\'s place is the cheese stall\'s (the stall the job\'s seller stands in front of)', () => {
    const s = stallById('cheese');
    expect(fromStall(s, 0, -s.d / 2 + 0.45)).toMatchObject({ x: s.keeper.x, z: s.keeper.z });
  });
});
