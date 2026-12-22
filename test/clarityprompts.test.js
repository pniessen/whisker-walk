// The clarity pass: one thing on the E button while a step's target is in reach (game/stepnear.js), and what is carried can be seen (carrylook.js).
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createInteractions } from '../src/game/interactions.js';
import { createTippables } from '../src/tippables.js';
import { createCarryables, buildCarryMesh } from '../src/carryables.js';
import { createMouth } from '../src/carry.js';
import { createDiscoveryLog } from '../src/discoveries.js';
import { createProgression } from '../src/progression.js';
import { stepNear, STEP_NEAR } from '../src/game/stepnear.js';
import { placeInMouth, leaveMouth } from '../src/carrylook.js';
import { CARRY_SPAN } from '../src/carryfit.js';
import { tickAutoSniff, keySniff } from '../src/game/autosniff.js';
import { memoryStorage } from './helpers/storage.js';

function fakeCat(scene) {
  const cat = new THREE.Group();
  const head = new THREE.Group();
  head.position.set(0, 0.5, -0.35);
  cat.add(head);
  cat.userData = { breed: 'tabby', parts: { head } };
  scene.add(cat);
  return cat;
}

// A stray in reach, an acorn at her paws, and (optionally) a step's own thing beside them.
function walk({ step = null, collectibles = [], areaLife = null } = {}) {
  const scene = new THREE.Scene();
  const progression = createProgression(memoryStorage());
  const log = createDiscoveryLog(progression);
  log.startWalk();
  const prompts = [];
  const cat = fakeCat(scene);
  const items = createCarryables(scene, [{ id: 'sock', kind: 'sock', x: 0.6, z: 0 }]);
  items.addHidden({ id: 'story-park-wool', kind: 'ribbon', label: 'tuft of wool' });
  if (step) items.placeAt('story-park-wool', step.x, step.z);
  const session = {
    areaId: 'park', cat, areaData: { collectibles, scenics: [] },
    collectibleMeshes: new Map(collectibles.map((c) => [c.id, new THREE.Object3D()])),
    critters: { list: [], dismayNear() {} },
    strayCats: { strays: [], nearest: () => ({ name: 'Pickles', greeted: false }) },
    ghosts: { list: [], nearest: () => null }, remotes: { nearest: () => null }, secrets: { list: [] },
    tippables: createTippables(scene, [], { getState: () => progression.state }),
    scent: { nearestMound: () => null, trailTo: () => null }, race: { promptAt: () => null },
    quest: null, perched: null, weather: { isRaining: () => false }, walk: { carried: 0, carryCap: 2 },
    carry: { mouth: createMouth(), items }, rest: null, fx: { burst() {} }, prompt: null, lastPromptKind: null,
    areaLife,
    story: step ? { near: (p) => Math.hypot(p.x - step.x, p.z - step.z) <= STEP_NEAR, offer() {} } : null,
  };
  const audio = { trill() {}, meow() {}, purr() {}, findChime: vi.fn() };
  const api = createInteractions({
    MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false,
    player: { forward: () => new THREE.Vector3(0, 0, 1), perchY: 0, swimming: false, inWater: false },
    progression, log, hud: { toast() {}, setPrompt: (t) => prompts.push(t) }, audio, catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
  });
  const press = () => { api.updateInteractions(session); api.handleInteract(session); };
  return { session, prompts, press, audio, scan: () => api.updateInteractions(session) };
}

describe('one thing on the E button', () => {
  it('with no step open, the stray has the button as before', () => {
    const w = walk();
    w.scan();
    expect(w.session.prompt.kind).toBe('stray');
  });

  it("a step's thing and a stray both in reach: E does the step", () => {
    const w = walk({ step: { x: 0.5, z: 0.5 } });
    w.press();
    expect(w.session.carry.mouth.held?.id).toBe('story-park-wool');
    expect(w.audio.findChime).toHaveBeenCalledTimes(1); // the pick-up is heard
  });

  it('an acorn and an ordinary sock keep quiet too, and are back when she walks away', () => {
    const acorn = { id: 'a1', x: 0, z: 0, label: 'a glossy acorn' };
    const w = walk({ step: { x: STEP_NEAR - 0.5, z: 0 }, collectibles: [acorn] });
    w.scan();
    expect(w.session.prompt).toBe(null); // the target is near, not yet under her paws: nothing else takes the button
    w.session.story.near = () => false;
    w.scan();
    expect(w.session.prompt.kind).toBe('collect'); // the acorn first, as always
    w.session.areaData.collectibles.length = 0;
    w.session.collectibleMeshes.clear();
    w.scan();
    expect(w.session.prompt.kind).toBe('stray');
  });

  it("a place's own mission offer outranks the stray", () => {
    const w = walk({ areaLife: { promptAt: () => 'E — take the shell' } });
    w.scan();
    expect(w.session.prompt.kind).toBe('area-life');
  });

  it("a job's thing to pick up, in reach, outranks the place's own gadget offer (the jar beside the pump)", () => {
    const w = walk({ step: { x: 0.5, z: 0.5 }, areaLife: { promptAt: () => 'E — Squeeze the pump' } });
    w.scan();
    expect(w.session.prompt.kind).toBe('carry');
    expect(w.prompts.at(-1)).toMatch(/pick up/);
    w.session.story.near = () => false; w.session.carry.items.take('story-park-wool');
    w.scan();
    expect(w.session.prompt.kind).toBe('area-life'); // no job thing at hand: the gadget has the button as before
  });

  it("an active neighbour's quest target in reach is a step; an offered one is not", () => {
    const quest = { state: 'active', target: { x: 2, z: 0 } };
    expect(stepNear({ quest }, { x: 0, z: 0 }, null)).toBe(true);
    expect(stepNear({ quest }, { x: 20, z: 0 }, null)).toBe(false);
    expect(stepNear({ quest: { ...quest, state: 'offered' } }, { x: 0, z: 0 }, null)).toBe(false);
  });

  it("no paw prints of another system by a step's target", () => {
    const sniff = vi.fn(() => true), toast = vi.fn();
    const session = { stepNear: true, idleTime: 5, scent: { standSniff: sniff, sniff }, cat: { position: {}, userData: {} } };
    expect(tickAutoSniff(session, 0.1)).toBe(null);
    expect(keySniff(session, toast)).toBe(null);
    expect(sniff).not.toHaveBeenCalled();
    expect(toast).not.toHaveBeenCalled();
  });
});

describe('what she carries can be seen', () => {
  const span = (o) => { o.updateMatrixWorld(true); const s = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); return s; };

  it('a small thing is drawn wider than her head, crosswise, and gets its own size back', () => {
    const scene = new THREE.Scene();
    const cat = fakeCat(scene);
    for (const kind of ['sock', 'stick', 'ribbon', 'shell', 'toymouse']) {
      const mesh = buildCarryMesh(kind);
      scene.add(mesh);
      const before = mesh.scale.clone();
      placeInMouth(mesh, cat);
      expect(span(mesh).x, kind).toBeGreaterThan(CARRY_SPAN * 0.9);
      const held = mesh.scale.clone();
      placeInMouth(mesh, cat);
      expect(mesh.scale.equals(held), kind).toBe(true); // it does not grow again each frame
      leaveMouth(mesh);
      expect(mesh.scale.equals(before), kind).toBe(true);
      expect(mesh.quaternion.equals(new THREE.Quaternion()), kind).toBe(true);
    }
  });

  it('it bobs as she walks and rests when she does', () => {
    const scene = new THREE.Scene();
    const cat = fakeCat(scene);
    const mesh = buildCarryMesh('stick');
    placeInMouth(mesh, cat);
    const rest = mesh.position.y;
    cat.position.x += 0.2;
    placeInMouth(mesh, cat);
    expect(mesh.position.y).toBeGreaterThan(rest + 0.01);
  });
});
