// "What do I do next?" (the owner's play notes on the Docks sardine job, 2026-12-10): one "go here" signal at a time, rings never on a bystander,
// route marks over the bridges, a job character met out of order answers, and the first goal is open from every side.
import './helpers/jobtools.js';
import { describe, it, expect, afterEach, vi } from 'vitest';
import * as THREE from 'three';

const fx = vi.hoisted(() => /** @type {Record<string, any>} */ ({}));
vi.mock('../src/jobs/kindslive.js', async (importOriginal) => {
  const actual = /** @type {typeof import('../src/jobs/kindslive.js')} */ (await importOriginal());
  return { ...actual, registerStepFx: (name, f) => { fx[name] = f; actual.registerStepFx(name, f); } }; // (keeps hold of the effects to try one)
});

import { pawTrail } from '../src/cuemarks.js';
import { trailVia, trailRoute } from '../src/trailroute.js';
import { openStep } from '../src/cueladder.js';
import { setCuesForced } from '../src/cues.js';
import { createStoryCues } from '../src/placestory/cuestory.js';
import { buildCarryMesh } from '../src/carryables.js';
import { createGreeter, MEET } from '../src/jobs/greet.js';
import { createInteractSenses } from '../src/game/interactsenses.js';
import { stubCanvasDocument } from './helpers/canvas.js';
import '../src/jobs/fx.js';

stubCanvasDocument();
const { build } = await import('../src/world/docks.js');
const { RECIPES } = await import('../src/jobs/places/docks.js');
const D = await import('../src/jobs/places/docksdata.js');

afterEach(() => setCuesForced(null));
const sardine = RECIPES.find((r) => r.id === 'docks-sardine');

describe('the sardine job\'s first goal', () => {
  const area = build(new THREE.Scene());
  const solid = [...area.colliders, ...D.YARD_COLLIDERS];
  it('is entered walking at the beam from every side: no box holds the cat outside the circle', () => {
    const { where } = sardine.steps[0];
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      let x = where.x + Math.cos(a) * 4, z = where.z + Math.sin(a) * 4;
      for (let n = 0; n < 200 && Math.hypot(x - where.x, z - where.z) > where.r - 0.2; n++) { // the walk's own rule: a step ahead, then pushed out of what is solid
        const d = Math.hypot(where.x - x, where.z - z);
        x += ((where.x - x) / d) * 0.1;
        z += ((where.z - z) / d) * 0.1;
        for (const c of solid) {
          const off = Math.hypot(x - c.x, z - c.z), min = c.r + 0.35;
          if (off < min) { x = c.x + ((x - c.x) / off) * min; z = c.z + ((z - c.z) / off) * min; }
        }
      }
      expect(Math.hypot(x - where.x, z - where.z), `from side ${i}`).toBeLessThan(where.r);
    }
  });
});

describe('the paw trail goes over a bridge', () => {
  const wet = (p) => Math.abs(p.z) < 3.5 && Math.abs(p.x) > 2.5 && Math.abs(p.x + 24) > 1.1;
  it('has no print in the canal, whichever bank she starts on', () => {
    for (const from of [{ x: 12, z: 12 }, { x: -20, z: 8 }, { x: 25, z: 5 }]) {
      for (const to of [{ x: 11, z: -31.5 }, { x: -16, z: -12 }]) {
        const t = pawTrail(from, to, trailRoute('docks', from, to));
        for (const m of t.obj.children) expect(wet(m.position), `${m.position.x}, ${m.position.z}`).toBe(false);
        t.dispose();
      }
    }
  });
  it('turns no corners on one bank, or anywhere else', () => {
    expect(trailVia('docks', { x: 0, z: -10 }, { x: 11, z: -31 })).toEqual([]);
    expect(trailVia('park', { x: 0, z: 10 }, { x: 0, z: -10 })).toEqual([]);
  });
});

describe('asking for help always shows something', () => {
  it('with the Pillar already up, the first meow brings the paw trail', () => {
    const log = [];
    const h = openStep({ kind: 'job', target: { x: 30, z: 0 }, hooks: { head: () => {}, pillar: (on) => log.push(on ? 'pillar' : 'off'), trail: () => log.push('trail'), line: () => {} } });
    for (let i = 0; i < 460; i++) h.update(0.1, { x: 0, z: 0 }, {});
    h.ask();
    expect(log).toEqual(['pillar', 'trail']);
    h.close();
  });
});

describe('one "go here" at a time', () => {
  it('a place story marks drop to tier 2-3 while a job is open (job beacon is the only full "go here")', () => {
    const session = { fx: { burst: () => {} }, cuePin: null, cueAsk: null, notice: null, job: /** @type {any} */ (null) };
    const scene = new THREE.Scene();
    const eng = createStoryCues({ place: 'docks', session, scene, ground: { y: () => 0 }, cat: { position: { x: 0, y: 0, z: 0 } }, reducedMotion: true, walk: {} });
    const wanted = { key: 'a', goal: { x: 20, z: 0 }, take: [{ x: 5, z: 5 }] };
    eng.update(0.1, { x: 0, z: 0 }, wanted);
    expect(session.cuePin).toBeTruthy();
    session.job = { active: true };
    eng.update(0.1, { x: 0, z: 0 }, wanted);
    expect(session.cuePin).toBeTruthy();
    expect(session.cuePin).toMatchObject({ x: 20, z: 0, place: 'docks' });
    const marksInScene = scene.getObjectByName('cue:twinkle') || scene.getObjectByName('cue:pillar');
    expect(marksInScene).toBeTruthy();
    session.job = { active: false };
    eng.update(0.1, { x: 0, z: 0 }, wanted);
    expect(session.cuePin).toBeTruthy();
    eng.dispose();
  });

  it('someone who only watches from far off gets no call rings; beside the place to go they do', () => {
    setCuesForced(true);
    const rings = (step, at) => {
      const scene = new THREE.Scene(), group = new THREE.Group();
      group.position.set(at.x, at.y, at.z);
      const f = fx.callring.enter({ scene, cue: true, reduced: true }, step, { actors: new Map([['salty', { group }]]) });
      fx.callring.update(f, 0.1);
      let shown = 0;
      scene.traverse((o) => { if (o instanceof THREE.Mesh && o.visible && o.parent?.visible) shown++; });
      fx.callring.exit(f);
      return shown;
    };
    const [, , grab, climb] = sardine.steps;
    expect(rings(grab, D.SALTY), 'on the crane, the sardine across the yard').toBe(0);
    expect(rings(climb, D.SALTY), 'at the cab, where she is going').toBeGreaterThan(0);
  });
});

describe('a job character met out of order answers', () => {
  const actor = (x, z) => {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    return { group, call: vi.fn(), faceTo: vi.fn(), lookAt: vi.fn(), walkTo: vi.fn() };
  };
  const meet = (/** @type {ReturnType<typeof actor>} */ salty, /** @type {{ x: number, z: number }} */ goal) => {
    const cat = { position: { x: 1, y: 0, z: 0 } };
    const session = { cat, notice: /** @type {any} */ (null) };
    const cues = { play: vi.fn() }, point = vi.fn();
    const greet = createGreeter({ session, cues, now: () => 100, point });
    const handle = /** @type {any} */ ({ step: { where: goal }, actors: new Map([['salty', salty]]), pacers: [], lookers: [], moverActor: null });
    for (let t = 0; t < MEET.after + MEET.end + 0.5; t += 0.1) greet(0.1, handle, goal, t);
    return { session, cues, point };
  };
  it('turns to her, calls once, then looks to what is wanted and asks for help', () => {
    const salty = actor(0, 0);
    const { session, cues, point } = meet(salty, { x: 20, z: -20 });
    expect(salty.faceTo).toHaveBeenCalledTimes(2);
    expect(salty.faceTo.mock.calls[1][0]).toMatchObject({ x: 20, z: -20 });
    expect(salty.call).toHaveBeenCalledTimes(1);
    expect(cues.play).toHaveBeenCalledTimes(1);
    expect(point).toHaveBeenCalledTimes(1);
    expect(session.notice.at).toMatchObject({ x: 20, z: -20 });
  });
  it('says nothing when they are the one to go to', () => {
    const salty = actor(0, 0);
    const { point } = meet(salty, { x: 2, z: 1 });
    expect(salty.call).not.toHaveBeenCalled();
    expect(point).not.toHaveBeenCalled();
  });
});

describe('the quest\'s tall column while a job is open', () => {
  it('is put away, and is back when the job is done', () => {
    const column = new THREE.Object3D(), questObject = new THREE.Object3D();
    questObject.userData.beacon = column;
    const senses = createInteractSenses(/** @type {any} */ ({ progression: { state: { abilities: [] } }, player: {}, getSession: () => null }));
    const session = /** @type {any} */ ({ questObject, job: { active: true }, areaData: { collectibles: [] }, collectibleMeshes: new Map() });
    senses.updateSenses(session, new THREE.Vector3());
    expect(column.visible).toBe(false);
    session.job.active = false;
    senses.updateSenses(session, new THREE.Vector3());
    expect(column.visible).toBe(true);
  });
});

describe('the work glove in her mouth', () => {
  it('is a glove: a cuff, a palm, four fingers and a thumb', () => {
    let parts = 0;
    buildCarryMesh('glove').traverse((o) => { if (o instanceof THREE.Mesh) parts++; });
    expect(parts).toBeGreaterThanOrEqual(7);
  });
});
