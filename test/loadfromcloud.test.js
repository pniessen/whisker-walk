// Review 2026-12-05, #4: Load from cloud has the same safety as the other restores. A save
// this build cannot read is refused before anything is written, and the load does not go
// ahead without its undo copy. Nothing here reaches a network.
import { describe, it, expect } from 'vitest';
import { createProgression, sanitizeSave, SAVE_VERSION } from '../src/progression.js';
import { createCloudSync } from '../src/game/cloudsync.js';
import { memoryStorage } from './helpers/storage.js';

const SAVE_KEY = 'whisker-walk-save';
const CLOUD_BACKUP = 'whisker-walk-save.before-cloud';

function local() {
  const storage = memoryStorage({}, { removeItem: true, expose: 'm' });
  const progression = createProgression(storage);
  progression.setPetName('Pickle');
  progression.addPoints(40); // and saves
  expect(storage.getItem(SAVE_KEY)).not.toBe(null);
  return { storage, progression };
}
const cloudSave = (extra = {}) => ({ ...JSON.parse(JSON.stringify(sanitizeSave({ lifetimePoints: 900, petName: 'Biscuit' }))), ...extra });

describe('replaceFromPayload', () => {
  it('loads a readable save and keeps the undo copy', () => {
    const { storage, progression } = local();
    expect(progression.replaceFromPayload(cloudSave())).toBe(true);
    expect(progression.state.lifetimePoints).toBe(900);
    expect(storage.getItem(CLOUD_BACKUP)).not.toBe(null);
  });
  it('refuses a newer build\'s save and changes nothing', () => {
    const { storage, progression } = local();
    const before = storage.getItem(SAVE_KEY);
    expect(progression.replaceFromPayload(cloudSave({ version: SAVE_VERSION + 1 }))).toBe(false);
    expect(storage.getItem(SAVE_KEY)).toBe(before);
    expect(storage.getItem(CLOUD_BACKUP)).toBe(null);
    expect(progression.state.lifetimePoints).toBe(40);
    expect(progression.state.petName).toBe('Pickle');
  });
  it('refuses something that is not a save', () => {
    const { progression } = local();
    for (const bad of [null, 'x', [], { version: 1 }]) expect(progression.replaceFromPayload(bad)).toBe(false);
    expect(progression.state.lifetimePoints).toBe(40);
  });
  it('does not load when the undo copy cannot be kept (a full device)', () => {
    const { storage, progression } = local();
    const before = storage.getItem(SAVE_KEY);
    const set = storage.setItem;
    storage.setItem = (k, v) => { if (k === CLOUD_BACKUP) throw new Error('QuotaExceededError'); set(k, v); };
    expect(progression.replaceFromPayload(cloudSave())).toBe(false);
    expect(storage.getItem(SAVE_KEY)).toBe(before);
    expect(progression.state.lifetimePoints).toBe(40);
  });
});

describe('Load from cloud, the preview', () => {
  function sync(payload) {
    const { storage, progression } = local();
    const cloud = { loadFromCloud: async () => ({ payload, secret: 's', lifetime: 0 }) };
    return createCloudSync({
      MP: true, supabaseUrl: 'u', supabaseAnonKey: 'k', storage, progression,
      album: { serialize: () => ({ version: 1, photos: [] }), replaceFromPayload() {} },
      cloudToast: () => {}, makeCloud: () => cloud,
    }).sync;
  }
  it('says a newer build\'s save needs an update, before the confirm card', async () => {
    const r = await sync({ save: cloudSave({ version: SAVE_VERSION + 1 }) }).previewLoad('PLUM-OTTER-CROW-42');
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/newer Whisker Walk/);
  });
  it('shows the card for a readable save', async () => {
    const r = await sync({ save: cloudSave() }).previewLoad('PLUM-OTTER-CROW-42');
    expect(r.ok).toBe(true);
  });
});
