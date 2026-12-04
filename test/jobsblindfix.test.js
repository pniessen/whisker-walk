import './helpers/jobtools.js';
// The fixes from the blind test of the 20 newest place jobs (2026-12-04; docs/jobs-blindtest.md). Each of these fails without its fix.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { createPeopleKit } from '../src/people/index.js';
import { createInteractions } from '../src/game/interactions.js';
import { createDiscoveryLog } from '../src/discoveries.js';
import { createProgression } from '../src/progression.js';
import { createEnemyWalkLog } from '../src/enemies.js';
import { memoryStorage } from './helpers/storage.js';

stubCanvasDocument();
const { loadPlace, RECIPES_BY_PLACE, PLACE_LOADERS } = await import('../src/jobs/places/registry.js');
for (const place of Object.keys(PLACE_LOADERS)) expect(await loadPlace(place), place).toBe(true);
const { enterKind, updateKind, exitKind, makeCast, REPEAT } = await import('../src/jobs/kindslive.js');
const { jobHush, HUSH } = await import('../src/jobs/live.js');
const { createJobSet, createTroubleCue, troubleAnchor, NOTICE_R } = await import('../src/jobs/notice.js');
const { followMover } = await import('../src/jobs/movers.js');
const { createCueSounds } = await import('../src/jobs/cuesound.js');
const Cues = await import('../src/jobs/showcues.js');

const ALL = Object.values(RECIPES_BY_PLACE).flat();
const job = (id) => ALL.find((r) => r.id === id);
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// a bare step rig: kindslive on a real THREE scene, with the sounds written down
function rig({ session = {}, people = null } = {}) {
  const scene = new THREE.Scene();
  const played = [];
  const cues = { play: (voice, at, o = {}) => { played.push({ voice, at, ...o }); return { stop() {}, setLoud() {} }; } };
  const sparkle = { show() {}, hide() {}, pulse() {} };
  const s = { cat: { position: new THREE.Vector3() }, carry: { mouth: { held: null }, items: null }, ...session };
  const k = { session: s, cues, sparkle, scene, reduced: false, groundY: () => 0, actorCtx: { scene, people, groundY: () => 0 }, note: (_w, e) => { throw e; }, now: () => 0, seed: 1, saved: () => ({}), camera: null };
  return { k, scene, played, session: s, named: (name) => scene.children.filter((o) => o.name === name) };
}

describe('bystanders keep quiet while a job is at hand (a friend cat\'s "touch noses" stole three steps)', () => {
  function harness(job_) {
    const progression = createProgression(memoryStorage());
    const log = createDiscoveryLog(progression);
    log.startWalk();
    const stray = { name: 'Pickles', greeted: false, cross: false, group: { position: new THREE.Vector3(0, 0, 1), visible: true } };
    const strayCats = { strays: [], nearest: (_p, _r, o = {}) => (o.promptable ? stray : null), update() {} };
    const prompts = [];
    const mate = { id: 'm', name: 'Soot', rank: 'x', group: { position: new THREE.Vector3(0, 0, 1.2) }, greeted: false };
    const session = {
      areaId: 'woods', walkStamp: 'w', colonyWalk: false, playerId: 'player-me-000001', net: null,
      cat: { position: new THREE.Vector3(), userData: { breed: 'tabby' } },
      areaData: { collectibles: [], scenics: [] }, collectibleMeshes: new Map(), critters: { list: [], dismayNear() {} },
      strayCats, enemies: createEnemyWalkLog(), ghosts: { list: [], nearest: () => ({ petName: 'Ghost' }) },
      remotes: { nearest: () => ({ petName: 'Sister' }) }, secrets: { list: [] }, tippables: { nearest: () => null, list: [] },
      scent: { nearestMound: () => null }, goldMice: null, clanCats: { list: [mate], nearest: () => mate },
      race: { promptAt: () => null }, kittenEnc: null, quest: null, questGiver: null, job: job_, walk: { carried: 0, carryCap: 3 },
      fight: null, pounceTime: 0, freezeTime: 0,
    };
    const api = createInteractions({
      MP: 1, pid: 'player-me-000001', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false,
      player: { forward: () => new THREE.Vector3(0, 0, -1), perchY: 0, halt() {} }, progression, log,
      hud: { toast() {}, setPrompt: (t) => prompts.push(t), setPoints() {} }, audio: { trill() {}, purr() {}, meow() {}, hiss() {}, fanfare() {} },
      catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
    });
    api.updateInteractions(session);
    return session;
  }
  it('offers the nose touch on a plain walk, and nothing of the kind while session.job says hush', () => {
    expect(harness(null).prompt?.kind).toBe('stray');
    expect(harness({ active: true, hush: () => false }).prompt?.kind).toBe('stray');
    expect(harness({ active: true, hush: () => true }).prompt).toBeNull(); // not the stray, the clanmate, the ghost or the co-walker either
  });
  it('a running job hushes near its current step and while its item is carried; far from both it does not', () => {
    const step = job('pines-frog').steps[0];
    expect(jobHush(step, step.where)).toBe(true);
    expect(jobHush(step, { x: step.where.x + 60, z: step.where.z })).toBe(false);
    expect(jobHush(step, { x: step.where.x + 60, z: step.where.z }, { job: true, id: 'x' })).toBe(true);
  });
  it('a trouble that only waits hushes around itself', () => {
    const R = job('pines-frog');
    const set = createJobSet({ session: {}, scene: new THREE.Scene(), audio: null }, [R], () => null, null, () => ({ update: () => 'idle', dispose() {} }));
    const at = troubleAnchor(R);
    expect(set.hush({ x: at.x + HUSH - 1, z: at.z })).toBe(true);
    expect(set.hush({ x: at.x + HUSH + 5, z: at.z })).toBe(false);
  });
});

describe('copy the order: each target its own note, shown by sight, and shown again', () => {
  const JOBS = ['fair-tune', 'river-dragonfly', 'roofs-chimneys', 'gorge-glitter'];
  const repeatStep = (id) => job(id).steps.find((s) => s.kind === 'repeat');
  const frames = (h, at, seconds, each = () => {}, speed = 0) => { for (let t = 0; t < seconds; t += 0.1) { const r = updateKind(h, 0.1, { x: at.x, y: 0, z: at.z, speed }, {}); each(r.repeat); } };
  it.each(JOBS)('%s: a column for every target, one lit at a time in the order, with a different note for each', (id) => {
    const step = repeatStep(id);
    const r = rig();
    const h = enterKind(r.k, step, 1);
    const cols = r.named('job-show');
    expect(cols).toHaveLength(step.points.length);
    expect(new Set(cols.map((c) => c.material.color.getHex())).size).toBe(step.points.length);
    const seen = [], far = { x: 999, z: 999 };
    frames(h, far, step.order.length * 1.1 + 0.2, () => {
      const lit = cols.filter((c) => c.material.opacity >= Cues.SHOW.lit - 0.01);
      expect(lit.length).toBeLessThanOrEqual(1);
      if (lit[0] && seen.at(-1) !== lit[0].userData.target) seen.push(lit[0].userData.target);
    });
    expect(seen).toEqual([...step.order]);
    const notes = r.played.filter((p) => p.voice === 'chime' && p.pitch);
    expect(new Set(notes.map((p) => p.pitch)).size).toBe(new Set(step.order).size);
    exitKind(h, 'left');
    expect(r.named('job-show')).toHaveLength(0);
  });
  it('shows it again after she stands about, but never while she is on her way; a wrong touch thumps', () => {
    const step = repeatStep('fair-tune');
    const r = rig();
    const h = enterKind(r.k, step, 1);
    const far = { x: 999, z: 999 };
    frames(h, far, 5);
    expect(h.r.phase).toBe('play');
    frames(h, far, REPEAT.REPLAY * 2, () => {}, 2); // walking
    expect(h.r.phase).toBe('play');
    frames(h, far, REPEAT.REPLAY + 0.2);
    expect(h.r.phase).toBe('show');
    frames(h, far, 5);
    const wrong = step.points.findIndex((_, i) => i !== step.order[0]);
    frames(h, step.points[wrong], 1);
    expect(r.played.some((p) => p.voice === 'thump')).toBe(true);
  });
  it('the chime really is higher or lower with the pitch', () => {
    const freqs = [];
    const node = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }, pan: { value: 0, setTargetAtTime() {} }, frequency: { setValueAtTime: (f) => freqs.push(f), linearRampToValueAtTime() {} } });
    const ac = { currentTime: 0, createStereoPanner: node, createGain: node, createOscillator: node };
    const cues = createCueSounds({ getContext: () => ac, getMaster: node });
    cues.update({ x: 0, z: 0 }, 0);
    cues.play('chime', { x: 0, z: 0 });
    cues.play('chime', { x: 0, z: 0 }, { pitch: 1.5 });
    expect(freqs).toEqual([880, 2350, 1320, 3525]);
  });
});

describe('small things are seen and the one to bring it to calls', () => {
  it.each([['neighborhood-glasses', 3], ['neighborhood-gate', 3], ['park-feathers', 3], ['park-butterfly', 3], ['roofs-kite', 3]])('%s: the carry-back step beckons', (id, i) => {
    expect(job(id).steps[i].fx).toContain('beckon');
  });
  it('beckon: she faces the cat, then waves and calls, again and again', () => {
    const r = rig();
    const log = [];
    const actor = { group: { position: new THREE.Vector3(1, 0, 1) }, faceTo: () => log.push('face'), call: () => log.push('call') };
    r.k.cast = { actors: new Map([['girl', actor]]) };
    const step = { kind: 'reach', where: { x: 0, z: 0, r: 1 }, notice: { x: 0, y: 0, z: 0 }, handoff: { at: { x: 0, z: 0 } }, beacon: { at: { x: 1, z: 1 }, actor: { who: 'girl' } }, fx: ['beckon'] };
    const h = enterKind(r.k, step, 0);
    for (let t = 0; t < 8; t += 0.1) updateKind(h, 0.1, { x: 0, y: 0, z: 0 }, {});
    expect(log.filter((x) => x === 'call').length).toBeGreaterThanOrEqual(2);
    expect(log[0]).toBe('face');
    expect(r.played.filter((p) => p.voice === 'call').length).toBeGreaterThanOrEqual(2);
    expect(r.named('job-shaft')).toHaveLength(1);
    exitKind(h, 'done');
    expect(r.named('job-shaft')).toHaveLength(0);
  });
  it('the small things the players never saw now stand under a column', () => {
    const want = { 'neighborhood-gate': [2], 'park-feathers': [1, 2], 'park-butterfly': [1, 2], 'seaside-lunch': [0, 1, 2], 'house-robin': [0, 1, 2, 3], 'moor-skylark': [3], 'pines-owl': [0, 1], 'pines-frog': [0, 1], 'gorge-glitter': [0, 2], 'river-dragonfly': [2], 'roofs-kite': [0], 'roofs-chimneys': [0] };
    for (const [id, steps] of Object.entries(want)) {
      const recipe = job(id).resolve?.(1) ?? job(id);
      for (const i of steps) expect(recipe.steps[i].fx, `${id} step ${i + 1}`).toContain('spot');
    }
    expect(job('moor-warren').steps[2].fx).toContain('sitspot');
    expect(job('river-kingfisher').steps[0].fx).toContain('perches');
    expect(job('river-kingfisher').also).toMatchObject({ type: 'job-perch' });
  });
  it('a search item that is found loses its column, and the carried item lies bigger until she has it', () => {
    const r = rig();
    const search = job('park-feathers').steps[1];
    const h = enterKind(r.k, { ...search, handoff: { at: search.handoff.at }, beacon: { at: search.beacon.at }, fx: ['spot'] }, 1);
    expect(r.named('job-shaft')).toHaveLength(2);
    updateKind(h, 0.1, { x: search.items[0].x, y: 0, z: search.items[0].z, speed: 0 }, { interacted: true });
    updateKind(h, 0.1, { x: 99, y: 0, z: 99 }, {});
    expect(r.named('job-shaft').map((o) => o.visible)).toEqual([false, true]);
    exitKind(h, 'done');
    const item = { id: 'k', mesh: new THREE.Group(), holder: null };
    const b = rig({ session: { carry: { mouth: { held: null }, items: { list: [item] } } } });
    const h2 = enterKind(b.k, { kind: 'wade', item: 'k', where: { x: 0, z: 0, r: 1 }, notice: { x: 0, y: 0, z: 0 }, handoff: { at: { x: 0, z: 0 } }, beacon: { at: { x: 0, z: 0 } }, fx: ['big'] }, 0);
    updateKind(h2, 0.1, { x: 0, y: 0, z: 0 }, {});
    expect(item.mesh.scale.x).toBeCloseTo(Cues.BIG, 5);
    item.holder = {};
    updateKind(h2, 0.1, { x: 0, y: 0, z: 0 }, {});
    expect(item.mesh.scale.x).toBe(1);
    exitKind(h2, 'done');
  });
});

describe('capture bugs', () => {
  // INDEX 1 and 2: a follow step must not finish by itself
  const follows = ALL.flatMap((r) => (r.resolve?.(1) ?? r).steps.map((s, i, all) => ({ id: r.id, i, s, prev: all[i - 1] }))).filter((x) => x.s.kind === 'follow' && x.prev);
  it.each(follows.map((f) => [f.id, f.i + 1, f]))('%s step %i: the cat standing still where the last step ended does not finish it', (_id, _n, { s, prev }) => {
    // (after a repeat step she stands by the last target, as near the next creature as a touch allows: on the side she came from)
    const leftAt = () => {
      const p = prev.points[prev.order.at(-1)], q = prev.points[prev.order.at(-2)], d = d2(p, q);
      return { x: p.x + ((q.x - p.x) / d) * REPEAT.TOUCH, z: p.z + ((q.z - p.z) / d) * REPEAT.TOUCH };
    };
    const cat = prev.kind === 'repeat' ? leftAt() : prev.where;
    const m = followMover(s.mover);
    let state = m.init();
    for (let t = 0; t < 60; t += 0.1) state = m.step(state, { x: cat.x, z: cat.z }, 0.1);
    expect(state.done).toBe(false);
  });

  // INDEX 4: nothing starts the moment she arrives
  const SPAWNS = { 'roofs-pigeon': { x: 4, z: 41 }, 'lighthouse-glasses': { x: 14, z: 36 }, 'snowville-ginger': { x: 0, z: 30 } };
  it.each(Object.entries(SPAWNS))('%s is not noticed from the spawn: she has to walk to it', (id, spawn) => {
    const R = job(id), at = troubleAnchor(R);
    expect(d2(spawn, R.noticeAt ?? at)).toBeGreaterThan((R.noticeR ?? NOTICE_R) + 0.75);
    const cue = createTroubleCue(R, at, {});
    const stand = (p) => { let r = 'idle'; for (let t = 0; t < 2 && r === 'idle'; t += 0.1) r = cue.update(0.1, { ...p, y: 0 }); return r; };
    expect(stand(spawn)).toBe('idle');
    expect(stand(R.noticeAt ?? at)).toBe('noticed');
    cue.dispose();
  });
  it('house-toymouse (2 m from the spawn) does not start at the spawn or as she walks past, only when she stops by Mochi', () => {
    const R = job('house-toymouse'), at = troubleAnchor(R), cue = createTroubleCue(R, at, {});
    for (let t = 0; t < 3; t += 0.1) expect(cue.update(0.1, { x: 0, z: 9.5 })).toBe('idle');
    for (let z = 9.5; z > 3; z -= 0.26) expect(cue.update(0.1, { x: 0, z })).toBe('idle');
    let r = 'idle';
    for (let t = 0; t < 2 && r === 'idle'; t += 0.1) r = cue.update(0.1, { x: at.x, z: at.z + 0.8 });
    expect(r).toBe('noticed');
    cue.dispose();
  });
  it('and the Old House\'s three troubles do not stand in one another\'s way', () => {
    const list = RECIPES_BY_PLACE.house.map((R) => ({ at: R.noticeAt ?? troubleAnchor(R), r: R.noticeR ?? NOTICE_R }));
    for (const a of list) for (const b of list) if (a !== b) expect(d2(a.at, b.at)).toBeGreaterThan(a.r + b.r);
  });
  it('house-cheese is only noticed, and only finished, on the kitchen side of its wall (z 2)', () => {
    const R = job('house-cheese');
    expect(R.noticeAt.z + R.noticeR).toBeLessThanOrEqual(2);
    expect(R.steps[0].where.z + R.steps[0].where.r).toBeLessThanOrEqual(2);
  });
  it('house-robin step 1 is not already done at the moment it is noticed', () => {
    const R = job('house-robin');
    expect(d2(R.noticeAt, R.steps[0].where)).toBeGreaterThan(R.noticeR + R.steps[0].where.r);
  });
  it('gorge-toy step 1 needs a walk from where she notices it', () => {
    const w = job('gorge-toy').steps[0].where;
    expect(d2({ x: -4.85, z: -35.45 }, w) - w.r).toBeGreaterThan(1);
  });
  it.each(['roofs-kite', 'roofs-chimneys'])('%s is not noticed from the roofs below, where a wall hides it', (id) => {
    const R = job(id), cue = createTroubleCue(R, troubleAnchor(R), {});
    expect(cue.update(0.1, { x: R.noticeAt.x, y: 3.6, z: R.noticeAt.z })).toBe('idle');
    // (it lies on her way to a story spot, so she has to stop by it: R.noticeStill)
    const up = { x: R.noticeAt.x, y: 6.6, z: R.noticeAt.z };
    let said = 'idle';
    for (let s = 0; said === 'idle' && s < 2; s += 0.1) said = cue.update(0.1, up);
    expect(said).toBe('noticed');
    cue.dispose();
  });
  it('the gate\'s boy is dressed by hand, not left to chance (a long coat read as a dress)', () => {
    const boy = job('neighborhood-gate').cast.find((a) => a.who === 'boy');
    expect(boy.dress).toMatchObject({ sex: 'm', top: { kind: 'tshirt' }, bottom: { kind: 'shorts' } });
  });
  it('seaside-ball\'s two kids are children, and child-sized', () => {
    const kids = job('seaside-ball').cast.filter((a) => a.type === 'seaside-kid');
    expect(kids).toHaveLength(2);
    for (const k of kids) { expect(k.kind).toBe('child'); expect(k.scale).toBeLessThanOrEqual(1.15); }
  });
  it('the old woman waits rather than walk through the cat', () => {
    const camera = new THREE.PerspectiveCamera();
    const r = rig({ people: () => createPeopleKit({ camera }) });
    const R = job('park-butterfly');
    const spec = R.cast.find((a) => a.who === 'woman');
    const via = R.steps[1].handoff.actor.to;
    const first = via.via[0];
    const mid = { x: (spec.at.x + first.x) / 2, z: (spec.at.z + first.z) / 2 };
    r.session.cat.position.set(mid.x, 0, mid.z); // right in her way
    const cast = makeCast(r.k, [spec]);
    const woman = cast.actors.get('woman');
    woman.walkTo(via, 1.4);
    let nearest = Infinity;
    for (let t = 0; t < 12; t += 0.05) { woman.update(0.05); nearest = Math.min(nearest, d2(woman.group.position, mid)); }
    expect(nearest).toBeGreaterThan(1.2);
    r.session.cat.position.set(40, 0, 40);
    for (let t = 0; t < 40; t += 0.05) woman.update(0.05);
    expect(d2(woman.group.position, via), 'and goes on once the way is clear').toBeLessThan(0.3);
    cast.dispose();
  });
  it('a walk picked up again: the yard dog made after the job is still held', () => {
    const r = rig();
    const cast = makeCast(r.k, [job('neighborhood-glasses').cast.find((a) => a.who === 'dog')]);
    const chase = () => {};
    const world = { group: new THREE.Group(), update: chase };
    r.session.dog = world; // walk.js makes it after the job
    cast.actors.get('dog').update(0.1);
    expect(world.update).not.toBe(chase);
    cast.dispose();
    expect(world.update).toBe(chase);
  });
});
