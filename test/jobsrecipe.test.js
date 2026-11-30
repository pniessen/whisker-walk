import { describe, it, expect } from 'vitest';
import { validateJob, ITEM_KINDS, STEP_KINDS, BANNED_STEP_KEYS, JOB_ID_RE } from '../src/jobs/recipe.js';

const step = (o = {}) => ({ kind: 'listen', where: { x: 0, z: 0, r: 2 },
  handoff: { sight: 'puff', at: { x: 0, z: 0 } }, beacon: { sight: 'sparkle', at: { x: 0, z: 0 } },
  notice: { x: 0, y: 0.5, z: 0 }, state: 'arrived', stamp: '🐾', kidSays: 'I hear something!', ...o });
const job = (o = {}) => ({ id: 'docks-test', place: 'docks', icon: 'x', premise: 'p.id', finish: 'f.id',
  glimpse: [{ x: 0, y: 3, z: 0, lookX: 1, lookY: 0, lookZ: 1 }], ending: 'e', steps: [step(), step(), step()], ...o });

describe('job recipe validation', () => {
  it('accepts a well-formed job', () => expect(validateJob(job())).toEqual([]));
  it('needs 3 to 5 steps', () => {
    expect(validateJob(job({ steps: [step(), step()] })).length).toBeGreaterThan(0);
    expect(validateJob(job({ steps: Array(6).fill(0).map(() => step()) })).length).toBeGreaterThan(0);
  });
  it('refuses any text-like key on a step', () => {
    for (const k of BANNED_STEP_KEYS) expect(validateJob(job({ steps: [step({ [k]: 'go here' }), step(), step()] })).join()).toMatch(k);
  });
  it('needs a sight part on every handoff and beacon', () => {
    expect(validateJob(job({ steps: [step(), step({ handoff: { sound: 'mew', at: { x: 0, z: 0 } } }), step()] })).join()).toMatch(/sight/);
    expect(validateJob(job({ steps: [step({ beacon: { at: { x: 0, z: 0 } } }), step(), step()] })).join()).toMatch(/beacon/);
  });
  it('needs retry on reach, sneak, follow and hunt', () => {
    expect(validateJob(job({ steps: [step({ kind: 'sneak' }), step(), step()] })).join()).toMatch(/retry/);
    expect(validateJob(job({ steps: [step({ kind: 'sneak', retry: { x: 1, z: 1 } }), step(), step()] }))).toEqual([]);
  });
  it('needs kidSays and a one-picture stamp', () => {
    expect(validateJob(job({ steps: [step({ kidSays: '' }), step(), step()] })).join()).toMatch(/kidSays/);
    expect(validateJob(job({ steps: [step({ stamp: 'paw' }), step(), step()] })).join()).toMatch(/stamp/);
  });
  it('checks each handoff is perceivable from where the last step ended', () => {
    const far = step({ handoff: { sight: 'puff', at: { x: 31, z: 0 } } });
    expect(validateJob(job({ steps: [step(), far, step()] })).join()).toMatch(/handoff/);
    const heard = step({ handoff: { sight: 'puff', sound: 'mew', at: { x: 40, z: 0 } } });
    expect(validateJob(job({ steps: [step(), heard, step()] }))).toEqual([]);
  });
  it('job ids are lower-case place-prefixed and at most 24 chars', () => {
    expect(validateJob(job({ id: 'Docks Test' })).length).toBeGreaterThan(0);
    expect(validateJob(job({ id: 'reef-x' })).join()).toMatch(/place/);
    expect(JOB_ID_RE.test('docks-test')).toBe(true);
    expect(JOB_ID_RE.test('docks-' + 'a'.repeat(21))).toBe(false);
  });
  it('rejects unknown kinds, bad where, bad notice, empty premise, bad glimpse', () => {
    expect(validateJob(job({ steps: [step({ kind: 'dance' }), step(), step()] })).join()).toMatch(/kind/);
    expect(validateJob(job({ steps: [step({ where: { x: 0, z: 0, r: 0 } }), step(), step()] })).join()).toMatch(/where/);
    expect(validateJob(job({ steps: [step({ notice: { x: 0, z: 0 } }), step(), step()] })).join()).toMatch(/notice/);
    expect(validateJob(job({ premise: '' })).join()).toMatch(/premise/);
    expect(validateJob(job({ glimpse: [] })).join()).toMatch(/glimpse/);
    expect(validateJob(job({ glimpse: Array(4).fill(job().glimpse[0]) })).join()).toMatch(/glimpse/);
    expect(STEP_KINDS).toContain('wade');
  });
  it('needs is optional but must be an array of non-empty strings', () => {
    expect(validateJob(job({ needs: ['boat'] }))).toEqual([]);
    expect(validateJob(job({ needs: 'boat' })).join()).toMatch(/needs/);
    expect(validateJob(job({ needs: [''] })).join()).toMatch(/needs/);
  });
  it('does not throw on junk', () => {
    expect(validateJob(null).length).toBeGreaterThan(0);
    expect(validateJob(job({ steps: [null, step(), step()] })).length).toBeGreaterThan(0);
  });
  it('refuses text-like keys on cues and their actors', () => {
    const h = { sight: 'puff', at: { x: 0, z: 0 }, caption: 'go left' };
    expect(validateJob(job({ steps: [step(), step({ handoff: h }), step()] })).join()).toMatch(/caption/);
    const b = { sight: 'sparkle', at: { x: 0, z: 0 }, actor: { who: 'cat', act: 'look', say: 'hi' } };
    expect(validateJob(job({ steps: [step({ beacon: b }), step(), step()] })).join()).toMatch(/say/);
  });
  it('refuses a blank stamp', () => {
    expect(validateJob(job({ steps: [step({ stamp: ' ' }), step(), step()] })).join()).toMatch(/stamp/);
  });
  it('accepts 5 steps; a sound handoff at 46 m fails', () => {
    expect(validateJob(job({ steps: Array(5).fill(0).map(() => step()) }))).toEqual([]);
    const far = step({ handoff: { sight: 'puff', sound: 'mew', at: { x: 46, z: 0 } } });
    expect(validateJob(job({ steps: [step(), far, step()] })).join()).toMatch(/handoff/);
  });
  it('refuses kind options a step could never finish without', () => {
    const bad = (o) => validateJob(job({ steps: [step(o), step(), step()] })).join();
    expect(bad({ kind: 'search' })).toMatch(/items/);
    expect(bad({ kind: 'search', items: [] })).toMatch(/items/);
    expect(bad({ kind: 'search', items: [{ x: 1 }] })).toMatch(/items/);
    expect(bad({ kind: 'search', items: [{ x: 1, z: 2 }] })).toBe('');
    expect(bad({ kind: 'repeat' })).toMatch(/order/);
    expect(bad({ kind: 'repeat', order: [] })).toMatch(/order/);
    expect(bad({ kind: 'repeat', order: [0, -1] })).toMatch(/order/);
    expect(bad({ kind: 'repeat', order: [0, 1.5] })).toMatch(/order/);
    expect(bad({ kind: 'repeat', order: [2, 0, 7] })).toBe('');
    expect(bad({ kind: 'carry' })).toMatch(/item/);
    expect(bad({ kind: 'carry', item: '' })).toMatch(/item/);
    expect(bad({ kind: 'carry', item: 'fish' })).toMatch(/itemAt/);
    expect(bad({ kind: 'carry', item: 'fish', itemAt: { x: 1, z: 2 } })).toMatch(/itemKind/);
    expect(bad({ kind: 'carry', item: 'fish', itemAt: { x: 1 }, itemKind: 'fish' })).toMatch(/itemAt/);
    expect(bad({ kind: 'carry', item: 'fish', itemAt: { x: 1, z: NaN }, itemKind: 'fish' })).toMatch(/itemAt/);
    expect(bad({ kind: 'carry', item: 'fish', itemAt: { x: 1, z: 2 }, itemKind: '' })).toMatch(/itemKind/);
    expect(bad({ kind: 'carry', item: 'fish', itemAt: { x: 1, z: 2 }, itemKind: 'ball' })).toMatch(/itemKind/);
    for (const k of ITEM_KINDS) expect(bad({ kind: 'carry', item: 'fish', itemAt: { x: 1, z: 2 }, itemKind: k })).toBe('');
    expect(bad({ kind: 'carry', item: 'fish', itemAt: { x: 1, z: 2 }, itemKind: 'fish', grab: true })).toBe('');
    expect(bad({ kind: 'carry', item: 'fish', itemAt: { x: 1, z: 2 }, itemKind: 'fish', grab: 'yes' })).toMatch(/grab/);
  });
  it('a reach with holding needs the item\'s place and kind too; holding and grab belong to their own kinds', () => {
    const bad = (o) => validateJob(job({ steps: [step({ retry: { x: 1, z: 1 }, ...o }), step(), step()] })).join();
    expect(bad({ kind: 'reach' })).toBe('');
    expect(bad({ kind: 'reach', holding: 'fish' })).toMatch(/itemAt/);
    expect(bad({ kind: 'reach', holding: 'fish', itemAt: { x: 1, z: 2 } })).toMatch(/itemKind/);
    expect(bad({ kind: 'reach', holding: 'fish', itemAt: { x: 1, z: 2 }, itemKind: 'fish' })).toBe('');
    expect(bad({ kind: 'reach', holding: '', itemAt: { x: 1, z: 2 }, itemKind: 'fish' })).toMatch(/holding/);
    expect(bad({ kind: 'listen', holding: 'fish' })).toMatch(/holding/);
    expect(bad({ kind: 'listen', grab: true })).toMatch(/grab/);
  });
});
