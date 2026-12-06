// The guided first walk's follow step on the real thing: the real street, the real camera rig, the real cats and the real guide code,
// with a walker standing still, walking toward the leader, and walking the wrong way. The leader must be in the picture and near.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { createPlayer } from '../src/player.js';
import { createStrayCats } from '../src/straycats.js';
import { createProgression } from '../src/progression.js';
import { createGuideWalk, lessonFor, buildFirstLesson } from '../src/game/guidewalk.js';
import { guideInView } from '../src/game/guideview.js';
import { STEP } from '../src/tutorial.js';
import { mulberry32 } from '../src/rng.js';
import { bus } from '../src/events.js';
import { memoryStorage } from './helpers/storage.js';
import { cues } from '../src/game/guidewalkkit.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument();
const realDocument = globalThis.document;
const { build } = await import('../src/world/neighborhood.js');

// The follow step, from the fed guide on: `walker(t, cat, leader)` moves the child's cat (seconds since the step began).
async function follow(walker, secs = 40, { noTreasure = false } = {}) {
  vi.stubGlobal('document', realDocument);
  const scene = new THREE.Scene();
  const area = build(scene);
  vi.stubGlobal('document', { addEventListener() {}, pointerLockElement: null, exitPointerLock() {} });
  const camera = new THREE.PerspectiveCamera(70, 390 / 844, 0.1, 300); // a phone held upright
  const player = createPlayer(camera, { addEventListener() {} });
  const cat = new THREE.Group();
  player.setAvatar(cat, 1); player.enable();
  vi.stubGlobal('document', undefined);
  const progression = createProgression(memoryStorage({}, { removeItem: true }));
  const strayCats = createStrayCats(scene, area, 8, mulberry32(21), { roomSeed: 5 });
  const lesson = buildFirstLesson(lessonFor(progression.state, { areaId: 'neighborhood' }), { strayCats, areaData: area, goals: { goals: [] }, resume: null });
  const marks = [];
  const session = {
    lesson, scene, goals: null, areaData: area, ground: player.ground, strayCats, reducedMotion: false, cat, prompt: null,
    collectibleMeshes: new Map(area.collectibles.map((c) => [c.id, {}])), walk: { carried: 0, carryCap: 2 }, scent: { trailTo() {} }, hints: { setBlocked() {} }, fx: { burst() {}, popup() {} },
  };
  const hud = { setToastCap() {}, setGoals() {}, setPoints() {}, setObjective() {}, setLesson() {}, setToastHold() {} };
  const gw = createGuideWalk({ player, progression, settings: { get: () => false }, hud, bubble: { guide: (v) => marks.push(v), update() {}, clear() {} }, touchUI: { restAgain() {} }, camera, audio: { trill() {}, unlockFanfare() {}, chime() {} }, getIsTouch: () => true, canFeedStray: () => true });
  gw.begin(session);
  await vi.waitFor(() => expect(cues.treasureCue).toBeTruthy()); // (the world cues are a lazy module)
  const guide = lesson.stray;
  cat.position.set(guide.group.position.x, 0, guide.group.position.z + 1.6); // she has walked up to her, said hello and fed her
  player.update(0.1, area.colliders, area.bounds, area.waters);
  bus.emit('guide:did', { what: 'greet', stray: guide });
  if (noTreasure) session.collectibleMeshes.clear(); // nothing left on the ground to lead to
  bus.emit('guide:did', { what: 'feed', stray: guide });
  if (!noTreasure) expect(lesson.tutorial.step).toBe(STEP.follow);
  const samples = [];
  for (let t = 0; t < secs; t += 0.1) {
    walker(t, cat, guide.group.position, player, session);
    player.update(0.1, area.colliders, area.bounds, area.waters);
    strayCats.update(0.1, t, cat.position, { stalking: false, catSpeed: 0, toy: null });
    gw.update(session, 0.1);
    samples.push({ t, dist: Math.hypot(guide.group.position.x - cat.position.x, guide.group.position.z - cat.position.z), seen: guideInView(camera, guide.group.position) });
  }
  return { samples, step: lesson.tutorial.step, guide, cat, marks, scene, session, gw, lesson };
}

// The longest run of seconds the leader was out of the picture.
const longestOut = (list) => { let run = 0, best = 0; for (const s of list) { run = s.seen ? 0 : run + 0.1; best = Math.max(best, run); } return best; };
const after = (r, from, to = Infinity) => r.samples.filter((s) => s.t >= from && s.t <= to);

describe('the follow step on the real walk: the leader stays in the picture and close', () => {
  it('a walker who stands still: in view and within 6 m for the whole step, once she has stopped', async () => {
    const r = await follow(() => {}, 60);
    expect(r.step).toBe(STEP.follow);
    for (const s of after(r, 4)) { expect(s.dist).toBeLessThan(6); expect(s.seen).toBe(true); }
  });

  it('a walker who walks toward her: she is in view and close all the way', async () => {
    const r = await follow((t, cat, lead) => {
      if (t < 2) return;
      const dx = lead.x - cat.position.x, dz = lead.z - cat.position.z, d = Math.hypot(dx, dz);
      if (d > 3) { cat.position.x += (dx / d) * 0.2; cat.position.z += (dz / d) * 0.2; }
    }, 20);
    for (const s of after(r, 4)) expect(s.dist).toBeLessThan(6.5);
    expect(longestOut(after(r, 2))).toBeLessThan(1); // (a flicker as she turns round to lead on, never a stretch)
  });

  it('a walker who walks the wrong way, then stops: she walks back to within 5 m and the view is turned to her', async () => {
    const r = await follow((t, cat) => { if (t >= 1 && t < 7) cat.position.x += 0.2; }, 40);
    for (const s of after(r, 30)) { expect(s.dist).toBeLessThan(5.5); expect(s.seen).toBe(true); }
  });
});

describe('the follow step in the world: the cues', () => {
  it('the stick ring is bright for the first 8 s of the step, then goes', async () => {
    const r = await follow(() => {}, 12);
    const rings = r.marks.filter((m) => m && m.text?.startsWith('Follow')).map((m) => m.ring);
    expect(rings[0]).toBe('move');
    expect(rings.at(-1)).toBe(null);
  });
});

describe('the follow step is wired to the real camera', () => {
  it('main.js hands the camera to the guide walk (the session has none: the view turn needs it)', async () => {
    const src = readSource('src/main.js');
    const at = src.indexOf('createGuideWalk({');
    expect(at).toBeGreaterThan(0);
    expect(src.slice(at, src.indexOf('});', at))).toMatch(/\bcamera\b/);
  });

  it('with no treasure left to lead to, the step ends by itself and the walk goes on to the pounce', async () => {
    const r = await follow(() => {}, 3, { noTreasure: true });
    expect(r.step).toBe(STEP.pounce);
  });
});

// Step 4's goal in the world: she sits by the treasure and looks at it, it wears the goal ring, the pick-up line stays a moment.
describe('the follow step: the treasure is the goal', () => {
  const rings = (scene) => scene.children.filter((o) => o.isMesh && o.geometry?.type === 'RingGeometry');
  const away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // The child's cat walks after the leader, as a child who follows her.
  const follower = (t, cat, lead) => {
    const dx = lead.x - cat.position.x, dz = lead.z - cat.position.z, d = Math.hypot(dx, dz);
    if (t > 1 && d > 3) { cat.position.x += (dx / d) * 0.2; cat.position.z += (dz / d) * 0.2; }
  };
  const treasureAt = (r) => rings(r.scene)[0]?.position;

  it('she reaches the treasure and sits by it; the treasure wears the ring, and the ring is on a real treasure', async () => {
    const r = await follow(follower, 120);
    expect(r.step).toBe(STEP.follow);
    const ring = treasureAt(r);
    expect(ring).toBeTruthy();
    expect(r.session.areaData.collectibles.some((c) => r.session.collectibleMeshes.has(c.id) && away(c, ring) < 0.01)).toBe(true);
    expect(away(r.guide.group.position, ring)).toBeLessThan(1.7);
  });

  it('she does not walk on from the treasure, whatever the child does (idling far off, the nudges)', async () => {
    const r = await follow(follower, 120);
    const p0 = { x: r.guide.group.position.x, z: r.guide.group.position.z };
    r.cat.position.x += 15; // the child wanders off and idles
    for (let t = 0; t < 60; t += 0.1) { r.session.strayCats.update(0.1, t, r.cat.position, { stalking: false, catSpeed: 0, toy: null }); r.gw.update(r.session, 0.1); }
    expect(away(r.guide.group.position, p0)).toBeLessThan(0.3);
    expect(rings(r.scene).length).toBe(1);
  });

  it('the pick-up line stays up while she sits there and the child is at the treasure; the ring goes once it is picked up', async () => {
    const r = await follow(follower, 120);
    const ring = treasureAt(r);
    const collect = r.session.areaData.collectibles.find((c) => away(c, ring) < 0.01);
    r.session.prompt = { kind: 'collect', data: collect };
    for (let i = 0; i < 40; i += 1) r.gw.update(r.session, 0.25);
    expect(r.marks.at(-1).text).toMatch(/pick/i);
    expect(away(r.guide.group.position, ring)).toBeLessThan(1.7); // she has not moved on
    r.session.collectibleMeshes.delete(collect.id);
    bus.emit('guide:did', { what: 'collect' });
    r.gw.update(r.session, 0.25);
    expect(r.lesson.tutorial.step).toBeGreaterThan(STEP.follow);
    expect(rings(r.scene).length).toBe(0);
  });
});
