// The Secret Garden's first-visit hint (src/hints.js `garden`): one quiet line,
// counted on this device (src/hintdevice.js), never on the save, never over a card.
import { describe, it, expect } from 'vitest';
import { createHints, HINTS, HINT_IDS, DEVICE_HINT_IDS, HINT_COUNT_MAX } from '../src/hints.js';
import { createDeviceHints, DEVICE_HINTS_KEY } from '../src/hintdevice.js';
import { line } from '../src/tutorialwords.js';

const fakeStorage = () => {
  const data = new Map();
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); },
  };
};

const garden = (over = {}) => ({
  place: 'garden', t: 5, walkNo: 2, room: false, looked: true, stalking: false, canJump: false, perched: false,
  critterNear: false, camera: false, idleOpen: 0, toy: false, bats: 0, strayFar: false, nearBox: false, inBox: false,
  helpInView: false, inWater: false, carrying: false, challenge: false, findNear: false, card: false, ...over,
});

// One walk: a fresh engine, counting on the given device store (as tips.js does).
function walk(store) {
  const device = createDeviceHints(() => store);
  const shown = [];
  const h = createHints({
    count: (id) => (DEVICE_HINT_IDS.includes(id) ? device.count(id) : 0),
    countUp: (id) => (DEVICE_HINT_IDS.includes(id) ? device.countUp(id) : 0),
    enabled: () => true,
    show: (s) => { shown.push(s.id); },
    hide: () => {},
  });
  return { h, shown };
}

describe('the garden hint row', () => {
  it('is a device-only row: in DEVICE_HINT_IDS, never in the save list', () => {
    const row = HINTS.find((h) => h.id === 'garden');
    expect(row).toBeDefined();
    expect(row.device).toBe(true);
    expect(row.max).toBe(1);
    expect(DEVICE_HINT_IDS).toContain('garden');
    expect(HINT_IDS).not.toContain('garden');
  });

  it('the words are the design\'s, through the text table', () => {
    expect(line('hint.garden', { touch: false })).toBe('Your other cats rest here.');
    expect(line('hint.garden', { touch: true })).toBe('Your other cats rest here.');
  });
});

describe('device memory (src/hintdevice.js)', () => {
  it('counts up, stops at the limit, and keeps the count across calls', () => {
    const store = fakeStorage();
    const d = createDeviceHints(() => store);
    expect(d.count('garden')).toBe(0);
    expect(d.countUp('garden')).toBe(1);
    expect(d.count('garden')).toBe(1);
    for (let i = 0; i < HINT_COUNT_MAX + 2; i++) d.countUp('garden');
    expect(d.count('garden')).toBe(HINT_COUNT_MAX);
    expect(JSON.parse(store.data.get(DEVICE_HINTS_KEY)).garden).toBe(HINT_COUNT_MAX);
  });

  it('falls back to memory when storage refuses to work', () => {
    const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
    const d = createDeviceHints(() => broken);
    expect(d.countUp('garden')).toBe(1);
    expect(d.count('garden')).toBe(1);
  });
});

describe('the garden hint on a walk', () => {
  it('shows once a few seconds into the garden, not before', () => {
    const store = fakeStorage();
    const a = walk(store);
    a.h.update(0.25, garden({ t: 2 }));
    expect(a.shown).toEqual([]);
    a.h.update(0.25, garden({ t: 3 }));
    expect(a.shown).toEqual(['garden']);
  });

  it('is not shown a second time on the same device, on a later walk', () => {
    const store = fakeStorage();
    const first = walk(store);
    first.h.update(0.25, garden({ t: 3 }));
    expect(first.shown).toEqual(['garden']);
    const later = walk(store);
    later.h.update(0.25, garden({ t: 30 }));
    later.h.update(0.25, garden({ t: 90 }));
    expect(later.shown).not.toContain('garden');
  });

  it('is not shown over a story or job card', () => {
    const store = fakeStorage();
    const a = walk(store);
    a.h.update(0.25, garden({ t: 10, card: true }));
    expect(a.shown).toEqual([]);
    a.h.update(0.25, garden({ t: 11, card: false }));
    expect(a.shown).toEqual(['garden']);
  });

  it('is not shown anywhere but the garden', () => {
    const a = walk(fakeStorage());
    a.h.update(0.25, garden({ place: 'meadow', t: 10 }));
    expect(a.shown).toEqual([]);
  });
});
