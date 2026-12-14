// AN ERRAND THAT CANNOT START ANSWERS IN THE WORLD (2026-12-04): a place job was running, she touched the race flag and nothing at all happened. Each errand now answers a touch it
// cannot take: its flag (or mark, or marker) shakes, a low "not now" sounds and a little hourglass floats up. Once a visit, never a word on the HUD, and nothing else changes.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });

const { createRaceErrand } = await import('../src/errands/race.js');
const { createHopErrand } = await import('../src/errands/hop.js');
const { createBraveErrand } = await import('../src/errands/brave.js');
const { createLendErrand } = await import('../src/errands/lendpaw.js');
const { FLAT_GROUND } = await import('../src/ground.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const { createProgression } = await import('../src/progression.js');
const { memStorage } = await import('./helpers/walkharness.js');

const COURSE = [{ x: 10, z: 0 }, { x: 20, z: 0 }, { x: 20, z: 10 }, { x: 10, z: 10 }, { x: 0, z: 10 }];
const hopCourse = COURSE.map((p) => ({ ...p, y: 0 }));

function answers() {
  const popups = [], sounds = [];
  return { popups, sounds, fx: () => ({ popup: (p, t) => popups.push(t), burst() {} }), audio: { trill: (v, p) => sounds.push([v, p]) } };
}
const log = () => createDiscoveryLog(createProgression(memStorage()));

// each errand with its start at the origin, the thing that must move, and a step of her walking
const MAKE = {
  race(o) {
    const scene = new THREE.Scene(), cat = new THREE.Vector3(30, 0, 30);
    const e = createRaceErrand({ scene, spot: { x: 0, z: 0 }, course: COURSE, ground: FLAT_GROUND, ...o });
    return { e, thing: () => e.group.getObjectByName('racePennant'), step: (x, z) => { cat.set(x, 0, z); e.update(0.1, cat); } };
  },
  hop: (o) => mark(createHopErrand, { x: 0, z: 0, look: 'chalk', course: hopCourse }, 'errand:mark:hop', o),
  brave: (o) => mark(createBraveErrand, { x: 0, z: 0, look: 'dog', to: { x: 10, z: 0 } }, 'errand:mark:brave', o),
  lend: (o) => mark(createLendErrand, { x: 0, z: 0, look: 'parcel', deeds: ['deliver'], who: 'cat', to: { x: 20, z: 0 } }, 'errand:marker', { seed: 1, ...o }),
};
function mark(create, spot, name, o) {
  const scene = new THREE.Scene(), cat = new THREE.Object3D();
  cat.position.set(-30, 0, 30);
  const e = create({ scene, spot, ground: FLAT_GROUND, cat, log: log(), ...o });
  return { e, thing: () => scene.getObjectByName(name), step: (x, z) => { cat.position.set(x, 0, z); e.update(0.1); } };
}

describe.each(Object.keys(MAKE))('%s, while a job runs', (kind) => {
  it('answers her touch in the world: a shake, a low sound and an hourglass, and does not start', () => {
    const a = answers();
    const r = MAKE[kind]({ blocked: () => true, fx: a.fx, audio: a.audio });
    r.step(5, 0);
    expect(a.sounds).toEqual([]);
    r.step(0.3, 0);
    expect(r.e.state).toBe('idle');
    expect(a.sounds).toHaveLength(1);
    expect(a.sounds[0][1], 'a low note').toBeLessThan(1);
    expect(a.popups).toEqual(['⏳']);
    let shook = 0;
    for (let i = 0; i < 5; i++) { r.step(0.3, 0); shook = Math.max(shook, Math.abs(r.thing().rotation.z)); }
    expect(shook).toBeGreaterThan(0.05);
    for (let i = 0; i < 30; i++) r.step(0.3, 0);
    expect(r.thing().rotation.z, 'still again').toBe(0);
    expect(a.sounds, 'once a visit').toHaveLength(1);
    r.step(8, 0); // (a parcel's start re-arms from further off than a flag)
    r.step(0.3, 0);
    expect(a.sounds, 'again on the next visit').toHaveLength(2);
  });
  it('under reduced motion it does not shake, but still sounds and shows', () => {
    const a = answers();
    const r = MAKE[kind]({ blocked: () => true, fx: a.fx, audio: a.audio, reducedMotion: true });
    r.step(5, 0);
    r.step(0.3, 0);
    r.step(0.3, 0);
    expect(r.thing().rotation.z).toBe(0);
    expect(a.popups).toEqual(['⏳']);
    expect(a.sounds).toHaveLength(1);
  });
  it('says nothing when it can start', () => {
    const a = answers();
    const r = MAKE[kind]({ blocked: () => false, fx: a.fx, audio: a.audio });
    r.step(5, 0);
    r.step(0.3, 0);
    expect(r.e.state).toBe('running');
    expect(a.popups).not.toContain('⏳');
  });
});

describe('a walk\'s errands are handed what they need to answer with', () => {
  it('the race gets the walk\'s sound and effects too', async () => {
    const { createWalkErrands } = await import('../src/errands/index.js');
    const a = answers();
    const trill = vi.fn();
    const session = { job: { active: true }, race: { dispose() {}, rings: COURSE }, cat: new THREE.Object3D(), fx: a.fx(), areaData: {}, carry: null, toy: null, critters: null };
    const made = createWalkErrands(session, { scene: new THREE.Scene(), areaId: 'neighborhood', ground: FLAT_GROUND, seed: 1, log: log(), hud: { setObjective() {} }, audio: { trill } });
    const pad = session.race.pad;
    session.race.update(0.1, new THREE.Vector3(pad.x, 0, pad.z));
    expect(session.race.state).toBe('idle');
    expect(trill).toHaveBeenCalledTimes(1);
    expect(a.popups).toEqual(['⏳']);
    made.dispose();
  });
});
