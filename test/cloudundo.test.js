// Undo after Load from cloud keeps the device's ORIGINAL save and cat key, not just the last load's (audit 2026-12-09):
// load code A, then code B, then Undo gives back what the device had before A: its save and its cloud link.
// A load never changes the device's player id or secret (2026-12-09), only the link.
// The first (pre-load) pair is kept until it is used or is 30 days old. Fake storage only; nothing reaches a network.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { applyCloudLoad } from '../src/game/cloudpayload.js';
import { createProgression } from '../src/progression.js';
import { KEY_BACKUP_KEY, keepsFirstPair, UNDO_KEEP_MS } from '../src/catkey.js';
import { memoryStorage } from './helpers/storage.js';

const ID_A = 'aaaaaaaa-0000-4000-8000-00000000000a';
const ID_B = 'bbbbbbbb-0000-4000-8000-00000000000b';
const ID_O = 'dddddddd-0000-4000-8000-00000000000d'; // the device's own, never-uploaded cat
const CLOUD = 'whisker-walk-save.before-cloud';
const DAY = 24 * 3600 * 1000;

function device() {
  const storage = memoryStorage({}, { removeItem: true });
  storage.setItem('whisker-walk-player', ID_O);
  storage.setItem('whisker-walk-secret', 'own-secret');
  const progression = createProgression(storage);
  progression.setPetName('Pickle');
  const album = { replaceFromPayload: () => {} };
  return { storage, progression, album, met: null, blocked: null };
}
function preview(id, name, code) {
  const src = createProgression(memoryStorage({}, { removeItem: true }));
  src.setPetName(name);
  return { code, secret: `row-${name}`, payload: { save: JSON.parse(JSON.stringify(src.state)), cat: { id } } };
}
const key = (s) => ['player', 'secret', 'cloudcode', 'cloudsecret'].map((k) => s.getItem(`whisker-walk-${k}`));

afterEach(() => { vi.useRealTimers(); });

describe('Undo after two Loads from cloud', () => {
  it('gives back the original save and link, not the first load, and the id and secret stay the device’s own', () => {
    const d = device();
    expect(applyCloudLoad(preview(ID_A, 'Alpha', 'CODE-A'), d).ok).toBe(true);
    expect(applyCloudLoad(preview(ID_B, 'Bravo', 'CODE-B'), d).ok).toBe(true);
    expect(d.progression.state.petName).toBe('Bravo');
    expect(key(d.storage)).toEqual([ID_O, 'own-secret', 'CODE-B', 'row-Bravo']);
    expect(d.progression.restoreBackup('cloud')).toBe(true);
    expect(d.progression.state.petName).toBe('Pickle');
    expect(key(d.storage)).toEqual([ID_O, 'own-secret', null, null]);
    expect(d.storage.getItem(CLOUD)).toBe(null);
    expect(d.storage.getItem(KEY_BACKUP_KEY)).toBe(null);
  });

  it('once the original is used, the next load keeps a new copy', () => {
    const d = device();
    applyCloudLoad(preview(ID_A, 'Alpha', 'CODE-A'), d);
    d.progression.restoreBackup('cloud');
    applyCloudLoad(preview(ID_B, 'Bravo', 'CODE-B'), d);
    expect(d.progression.restoreBackup('cloud')).toBe(true);
    expect(d.progression.state.petName).toBe('Pickle');
    expect(key(d.storage)).toEqual([ID_O, 'own-secret', null, null]);
  });

  it('a copy 30 days old gives way to the save the newer load replaced', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00Z'));
    const d = device();
    applyCloudLoad(preview(ID_A, 'Alpha', 'CODE-A'), d);
    vi.setSystemTime(new Date(Date.parse('2026-12-01T10:00:00Z') + 30 * DAY + 1000));
    applyCloudLoad(preview(ID_B, 'Bravo', 'CODE-B'), d);
    expect(d.progression.restoreBackup('cloud')).toBe(true);
    expect(d.progression.state.petName).toBe('Alpha');
    expect(key(d.storage)).toEqual([ID_O, 'own-secret', 'CODE-A', 'row-Alpha']);
  });

  it('a copy 29 days old is still kept', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T10:00:00Z'));
    const d = device();
    applyCloudLoad(preview(ID_A, 'Alpha', 'CODE-A'), d);
    vi.setSystemTime(new Date(Date.parse('2026-12-01T10:00:00Z') + 29 * DAY));
    applyCloudLoad(preview(ID_B, 'Bravo', 'CODE-B'), d);
    d.progression.restoreBackup('cloud');
    expect(d.progression.state.petName).toBe('Pickle');
    expect(key(d.storage)).toEqual([ID_O, 'own-secret', null, null]);
  });

  it('a device that had no save keeps save and key together: Undo gives the first load back whole', () => {
    const storage = memoryStorage({}, { removeItem: true });
    storage.setItem('whisker-walk-player', ID_O);
    const d = { storage, progression: createProgression(storage), album: { replaceFromPayload: () => {} }, met: null, blocked: null };
    storage.removeItem('whisker-walk-save'); // nothing saved on this device yet
    applyCloudLoad(preview(ID_A, 'Alpha', 'CODE-A'), d);
    applyCloudLoad(preview(ID_B, 'Bravo', 'CODE-B'), d);
    expect(d.progression.restoreBackup('cloud')).toBe(true);
    expect(d.progression.state.petName).toBe('Alpha');
    expect(key(storage)).toEqual([ID_O, null, 'CODE-A', 'row-Alpha']);
  });

  it('a key copy left without its save copy is not paired with a later one', () => {
    const d = device();
    applyCloudLoad(preview(ID_A, 'Alpha', 'CODE-A'), d);
    d.storage.removeItem(CLOUD); // the save copy is gone, the key copy stayed
    applyCloudLoad(preview(ID_B, 'Bravo', 'CODE-B'), d);
    d.progression.restoreBackup('cloud');
    expect(d.progression.state.petName).toBe('Alpha');
    expect(key(d.storage)).toEqual([ID_O, 'own-secret', 'CODE-A', 'row-Alpha']);
  });
});

describe('keepsFirstPair', () => {
  const now = Date.parse('2026-12-09T00:00:00Z');
  it('keeps a pair written together and younger than 30 days', () => {
    expect(keepsFirstPair(now - DAY, now - DAY + 5, now)).toBe(true);
  });
  it('drops a pair with a side missing, written apart, too old, or from the future', () => {
    expect(keepsFirstPair(null, now, now)).toBe(false);
    expect(keepsFirstPair(now, null, now)).toBe(false);
    expect(keepsFirstPair(now - 2 * DAY, now - DAY, now)).toBe(false);
    expect(keepsFirstPair(now - UNDO_KEEP_MS, now - UNDO_KEEP_MS, now)).toBe(false);
    expect(keepsFirstPair(now + DAY, now + DAY, now)).toBe(false);
  });
});
