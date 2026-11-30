// Place jobs, the Market (area-jobs): on a job walk the six missions, the stallholders' treats and the cheese stall's own keeper sit out (world/marketlife.js, marketlive.js); restoreErrand() brings them back.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { marketRig } from './helpers/marketrig.js';

const { createPeopleKit } = await import('../src/people/index.js');
const { stallById, fromStall } = await import('../src/world/marketplan.js');
const D = await import('../src/jobs/places/marketdata.js');

const DT = 1 / 30;
const lifeOf = (r, jobActive) => r.area.life({ scene: r.scene, people: createPeopleKit, critters: null, ...(jobActive === undefined ? {} : { jobActive }) });
const missionProps = (scene) => { let n = 0; scene.traverse((o) => { if (o.userData?.errand) n++; }); return n; };

describe('the Market on a job walk', () => {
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
  it('a job walk: the missions are not made, the treats are not offered, and the cheese stall\'s keeper is out of sight', () => {
    const r = marketRig();
    r.setPhase('fish', 'away', 0.2);
    const life = lifeOf(r, true);
    expect(r.area.jobFlags).toEqual({ quiet: true, keeperAway: true });
    expect(missionProps(r.scene)).toBe(0);
    life.update(DT, 0, new THREE.Vector3(0, 0, 20), null, r.session);
    expect(r.area.keepers[D.KEEPER_ID].live.group.visible).toBe(false);
    expect(r.area.keepers.fish.live.group.visible).toBe(true); // only the cheese stall's
    // beside the fish stall's treat, with its keeper turned away: no prompt on a job walk
    const p = r.local('fish', 1.2, 1.4);
    r.place(p.x, p.z).step(DT);
    expect(r.live.actionFor(r.session)).toBeNull();
    r.area.jobFlags.quiet = false;
    expect(r.live.actionFor(r.session), 'it is the flag that keeps it quiet').not.toBeNull();
    life.dispose();
  });
  it('a job that ended mid-walk: restoreErrand({ midWalk: true }) shows the keeper again and brings the missions back', () => {
    const r = marketRig();
    const life = lifeOf(r, true);
    const keeper = r.area.keepers[D.KEEPER_ID].live.group;
    life.update(DT, 0, new THREE.Vector3(0, 0, 20), null, r.session);
    expect(keeper.visible).toBe(false);
    life.restoreErrand({ midWalk: true });
    life.update(DT, 0, new THREE.Vector3(0, 0, 20), null, r.session);
    expect(keeper.visible).toBe(true);
    expect(r.area.jobFlags).toEqual({ quiet: false, keeperAway: false });
    expect(missionProps(r.scene)).toBeGreaterThan(0);
    life.dispose();
  });
  it('the job\'s ending lets the keeper back; restoreErrand puts everything back at once (the job did not start)', () => {
    const r = marketRig();
    const life = lifeOf(r, true);
    const keeper = r.area.keepers[D.KEEPER_ID].live.group;
    life.update(DT, 0, new THREE.Vector3(0, 0, 20), null, r.session);
    expect(keeper.visible).toBe(false);
    r.area.jobFlags.keeperAway = false; // the ending
    life.update(DT, 0, new THREE.Vector3(0, 0, 20), null, r.session);
    expect(keeper.visible).toBe(true);
    expect(r.area.jobFlags.quiet).toBe(true); // the walk stays quiet to its end
    life.restoreErrand();
    expect(r.area.jobFlags).toEqual({ quiet: false, keeperAway: false });
    expect(missionProps(r.scene)).toBeGreaterThan(0);
    life.restoreErrand(); // twice is harmless
    life.dispose();
  });
  it('the keeper\'s place is the cheese stall\'s (the stall the job\'s seller stands in front of)', () => {
    const s = stallById('cheese');
    expect(fromStall(s, 0, -s.d / 2 + 0.45)).toMatchObject({ x: s.keeper.x, z: s.keeper.z });
  });
});
