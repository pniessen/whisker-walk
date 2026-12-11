// The Seaside's gold stars and its yarn ball, on a real walk (the owner, playing, 2026-12-10): during the flag job two errand starts (the parcel, the
// long grass) kept their star although the job refused them, walking in did nothing but an hourglass and E did nothing at all; the grass star had
// nothing under it; and walking up to the ball by the big boulder started the hop course, which switched the ball's pick-up off.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { walkHarness, areas, anything } from './helpers/walkharness.js';
import { jobPage } from './helpers/jobpage.js';
import { createInteractions } from '../src/game/interactions.js';
import { starPress } from '../src/game/starpress.js';
import { ERRAND_SPOTS } from '../src/errands/spots.js';
import { yarnSpotsFor } from '../src/propsets.js';

const WALK_MS = 60_000;
const SPOTS = ERRAND_SPOTS.seaside;
const BOY = { x: 16.8, z: 27.5 }; // walking up to him begins the flag job

beforeAll(async () => { globalThis.location = { search: '' }; globalThis.document = jobPage(); await areas.ensureAll(['seaside']); }, 120_000);

async function seaside({ flagJob }) {
  globalThis.document = jobPage();
  const toasts = [];
  const h = walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.state.unlocked.areas.push('seaside'); p.setArea('seaside'); } });
  await h.w.startWalkWhenReady({ areaOverride: 'seaside' });
  const s = h.getSession();
  const player = anything({ swimming: false, inWater: false, perchY: 0, forward: () => new THREE.Vector3(0, 0, -1) });
  const play = createInteractions({
    MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => s, getIsTouch: () => false, player, progression: h.progression,
    log: anything({ count: () => 0 }), hud: anything({ toast: (t) => toasts.push(t) }), audio: anything(), catVoice: () => {}, snapPhoto() {}, petNameFor: () => '', completeBoop() {},
  });
  if (!flagJob) { s.job?.dispose?.(); s.job = null; }
  // A solo walk rolls its strays anywhere, and one beside a spot below would take E: all are sent off the map; a case that wants one puts it back.
  for (const stray of s.strayCats.strays) stray.group.position.set(500, 0, 500);
  const stand = (x, z, frames = 3) => {
    for (let i = 0; i < frames; i++) {
      s.cat.position.set(x, 0, z);
      s.job?.update(0.05, i * 0.05, s.cat.position, h.camera, s);
      s.errands.update(0.05, i * 0.05);
      s.toy.update(0.05, s.areaData.bounds);
    }
  };
  const look = () => { play.updateInteractions(s); return s.prompt?.kind ?? null; };
  const press = () => { look(); play.handleInteract(s); };
  if (flagJob) {
    stand(BOY.x, BOY.z, 80);
    expect(s.job.recipe?.id).toBe('seaside-flag');
  }
  return { h, s, stand, look, press, toasts };
}

describe('the stars of the Seaside', () => {
  it('during the flag job neither start wears a star, and E by each answers in words', async () => {
    const w = await seaside({ flagJob: true });
    for (const kind of ['lend', 'stalk']) {
      const at = SPOTS[kind];
      w.stand(at.x, at.z + 1.8);
      expect(w.s.errands[kind].cue().take, kind).toBeFalsy();
      expect(w.look(), kind).toBe('star');
      const before = w.toasts.length;
      w.press();
      expect(w.toasts.slice(before), kind).toEqual(['After the job you are doing. ⏳']);
      expect(w.s.errands[kind].state, kind).toBe('idle');
    }
    w.h.w.endWalk();
  }, WALK_MS);

  it('with no job: each star has its thing under it, and E takes it', async () => {
    const w = await seaside({ flagJob: false });
    for (const [kind, name] of [['lend', 'errand:item:parcel'], ['stalk', 'errand:mark:stalk']]) {
      const at = SPOTS[kind];
      w.stand(at.x, at.z + 1.8);
      expect(w.s.errands[kind].cue().take, kind).toBeTruthy();
      const thing = w.s.scene.getObjectByName(name);
      expect(thing && [thing.position.x, thing.position.z, thing.visible], `${kind}: a thing under its star`).toEqual([at.x, at.z, true]);
      expect(w.look(), kind).toBe('star');
      w.press();
      expect(w.s.errands[kind].state, kind).toBe('running');
    }
    w.h.w.endWalk();
  }, WALK_MS);

  it('a stray right by a star does not take E from it, and is offered again once the star is gone', async () => {
    for (const flagJob of [false, true]) {
      const w = await seaside({ flagJob });
      const stray = w.s.strayCats.strays[0];
      for (const kind of ['lend', 'stalk']) {
        const at = SPOTS[kind];
        stray.group.position.set(at.x, 0, at.z + 1.5); // nearer to her than the star is
        w.stand(at.x, at.z + 1.8);
        expect(w.look(), kind).toBe('star');
        const before = w.toasts.length;
        w.press();
        expect(stray.greeted, kind).toBe(false);
        if (flagJob) expect(w.toasts.slice(before), kind).toEqual(['After the job you are doing. ⏳']);
        else {
          expect(w.s.errands[kind].state, kind).toBe('running');
          expect(w.look(), kind).toBe('stray'); // (the star is hers now: the button is the stray's again)
        }
      }
      w.h.w.endWalk();
    }
  }, WALK_MS);

  it('the ball by the big boulder is picked up although walking to it started the hop course', async () => {
    const w = await seaside({ flagJob: false });
    const ball = yarnSpotsFor('seaside').find((p) => p.where === 'by the big boulder');
    w.stand(SPOTS.hop.x - 0.4, SPOTS.hop.z + 0.4, 6);
    expect(w.s.errands.hop.state).toBe('running');
    w.s.toy.placeAt(ball);
    w.stand(ball.x, ball.z + 0.9, 10);
    expect(w.look()).toBe('yarn-pick');
    w.press();
    expect(w.s.carry.mouth.held?.id).toBe('yarn');
    w.h.w.endWalk();
  }, WALK_MS);

  it('at a hunt of the Seaside (the gull, the beach ball) E pounces', () => {
    const lines = [];
    const job = { active: true, near: () => true, recipe: { place: 'seaside', steps: [{ kind: 'listen' }, { kind: 'hunt' }] }, run: { index: 1 } };
    const s = { job, prompt: null };
    starPress(s, { x: 0, z: 0 }, (t) => lines.push(t));
    expect(lines).toEqual(['E — pounce!']);
    expect(s.prompt).toEqual({ kind: 'star', data: { line: 'E — pounce!' } });
  });
});
