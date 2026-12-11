// The Reef's action button: what is at her paws (a dig, the hatch) beats Marlo's housewarming replay, which shows only near him.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { createInteractions } from '../src/game/interactions.js';
import { createTippables } from '../src/tippables.js';
import { createCarryables } from '../src/carryables.js';
import { createMouth } from '../src/carry.js';
import { createDiscoveryLog } from '../src/discoveries.js';
import { createProgression } from '../src/progression.js';
import { memoryStorage } from './helpers/storage.js';

stubCanvasDocument();
await (await import('../src/world/reefstages.js')).loadReefStages();
const { build } = await import('../src/world/reef.js');
const L = await import('../src/world/reeflabplan.js');
const S = await import('../src/world/reefstory.js');
const M = await import('../src/reefmission.js');

const reefLife = (sc) => {
  const progression = createProgression(memoryStorage());
  progression.state.reef = { ...(progression.state.reef ?? {}), step: M.STEP.done };
  const player = { floatY: 0, halt() {}, setFloat() {}, clearFloat() {}, setCameraZoom() {}, floatRow: { floatMax: 2.2, rise: 1.2, sink: 0.6 }, cameraZoomStep: 1 };
  const life = build(sc).life({ scene: sc, progression, player, reducedMotion: true, visits: 1, doc: null, jobActive: true }); // (a job walk: the errand is quiet, so this is about the replay)
  return life;
};

describe('the Reef\'s offers, by what is at her paws', () => {
  it('near Marlo with nothing underfoot: the housewarming replay is offered, and it is the weak one', () => {
    const sc = new THREE.Scene(); const life = reefLife(sc); const cam = new THREE.PerspectiveCamera();
    const cat = new THREE.Group(); cat.position.set(S.MARLO.start.x + 1, 0, S.MARLO.start.z);
    life.update(1 / 60, 0, cat.position, cam, { cat });
    expect(life.promptAt(cat.position)).toBe('Watch the housewarming again');
    expect(life.weak).toBe(true);
    life.dispose();
  });
  it('far from Marlo the replay is not offered', () => {
    const sc = new THREE.Scene(); const life = reefLife(sc); const cam = new THREE.PerspectiveCamera();
    const cat = new THREE.Group(); cat.position.set(S.MARLO.start.x + 30, 0, S.MARLO.start.z);
    life.update(1 / 60, 0, cat.position, cam, { cat });
    expect(life.promptAt(cat.position)).toBeNull();
    expect(life.weak).toBe(false);
    life.dispose();
  });
  it('at the hatch with Marlo beside her: the door\'s offer, not the replay', () => {
    const sc = new THREE.Scene(); const life = reefLife(sc); const cam = new THREE.PerspectiveCamera();
    const o = L.HATCH.outside; const cat = new THREE.Group(); cat.position.set(o.x + 0.5, 0, o.z);
    let t = 0;
    for (let i = 0; i < 1500; i++) { t += 0.1; life.update(0.1, t, cat.position, cam, { cat }); } // he walks over to her
    expect(life.promptAt(cat.position)).not.toBe('Watch the housewarming again');
    expect(life.promptAt(cat.position)).toBeTruthy(); // the hatch's own offer
    expect(life.weak).toBe(false);
    life.dispose();
  });
});

// The walk's side: a replay offer never hides the dig at her paws.
function walk(areaLife, mound) {
  const scene = new THREE.Scene();
  const progression = createProgression(memoryStorage());
  const log = createDiscoveryLog(progression); log.startWalk();
  const cat = new THREE.Group(); cat.userData = { breed: 'tabby', parts: {} }; scene.add(cat);
  const dug = vi.fn(() => ({ id: 't1', x: 0, z: 0, kind: 'fish', label: 'fish' }));
  const session = {
    areaId: 'reef', cat, areaData: { collectibles: [], scenics: [] }, collectibleMeshes: new Map(),
    critters: { list: [], dismayNear() {} }, strayCats: { strays: [], nearest: () => null }, ghosts: { list: [], nearest: () => null },
    remotes: { nearest: () => null }, secrets: { list: [] }, tippables: createTippables(scene, [], { getState: () => progression.state }),
    scent: { nearestMound: () => mound, digAt: dug, trailTo: () => null }, race: { promptAt: () => null },
    quest: null, perched: null, weather: { isRaining: () => false }, walk: { carried: 0, carryCap: 2 },
    carry: { mouth: createMouth(), items: createCarryables(scene, []) }, rest: null, fx: { burst() {} }, prompt: null, lastPromptKind: null, areaLife,
  };
  const api = createInteractions({
    MP: 1, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false,
    player: { forward: () => new THREE.Vector3(0, 0, 1), perchY: 0, swimming: false, inWater: false },
    progression, log, hud: { toast() {}, setPrompt() {} }, audio: { trill() {}, meow() {}, purr() {}, findChime: vi.fn() }, catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
  });
  return { session, dug, press: () => { api.updateInteractions(session); api.handleInteract(session); } };
}

describe('the walk\'s dig and an area\'s replay offer', () => {
  const mound = { revealed: true, dug: false, x: 0, z: 0 };
  it('at a sniffed-out dig spot the dig is offered and E digs, even with the replay in reach', () => {
    const interact = vi.fn();
    const w = walk({ promptAt: () => 'Watch the housewarming again', interact, weak: true }, mound);
    w.press();
    expect(w.session.prompt?.kind).toBe('dig');
    expect(w.dug).toHaveBeenCalled();
    expect(interact).not.toHaveBeenCalled();
  });
  it('with nothing underfoot the replay is offered, and E plays it', () => {
    const interact = vi.fn();
    const w = walk({ promptAt: () => 'Watch the housewarming again', interact, weak: true }, null);
    w.press();
    expect(w.session.prompt?.kind).toBe('area-life');
    expect(interact).toHaveBeenCalled();
  });
  it('a real offer (not weak) keeps the button, as before', () => {
    const w = walk({ promptAt: () => 'Say hello', interact: vi.fn(), weak: false }, mound);
    w.press();
    expect(w.session.prompt?.kind).toBe('area-life');
  });
});
