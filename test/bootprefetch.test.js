import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { realBuild } from './helpers/realbuild.js';
import { readSource } from './helpers/readsrc.js';
import { AREA_ENTRY_MODULES } from '../src/world/areas.js';
import { STAGED_AREAS, stageEntryModules } from '../scripts/buildjson.mjs';
import { CATALOG } from '../src/progression.js';
import { bootPrefetch } from '../src/bootprefetch.js';

// What the home screen downloads ahead of time: her own place and the den, nothing else. The Moon, the Reef,
// the Crystal Cave and the Greenhouse once came too (their developer switches were turned on for everyone, and
// the boot prefetch still asked the switch), which an older iPad downloaded and parsed before any walk.
const asked = (search, area = 'neighborhood') => {
  vi.stubGlobal('location', { search });
  const ids = [];
  bootPrefetch({ prefetch: (id) => ids.push(id) }, /** @type {any} */ ({ area }), CATALOG);
  return ids;
};
afterEach(() => vi.unstubAllGlobals());

describe('the places fetched on the home screen', () => {
  it('in a browser with no switch in the address: her own place and the den', () => {
    expect(asked('')).toEqual(['neighborhood', 'den']);
    expect(asked('', 'reef')).toEqual(['reef', 'den']);
  });

  it('a developer shortcut in the address fetches its place too', () => {
    for (const id of ['roofs', 'market', 'lighthouse', 'greenhouse', 'moon', 'reef', 'crystal', 'house']) {
      expect(asked(`?${id}=1`), id).toEqual(['neighborhood', 'den', id]);
    }
  });

  it('main.js prefetches through bootPrefetch only', () => {
    const main = readSource('src/main.js');
    expect(main).toMatch(/^import \{ bootPrefetch \} from '\.\/bootprefetch\.js';$/m);
    expect(main).toMatch(/bootPrefetch\(areas, progression\.state, CATALOG\)/);
    expect(main).not.toMatch(/^\s*(if \([^\n]*\) )?areas\.(prefetch|ensure|ensureAll)\(/m); // no boot call of its own
  });
});

describe('in the real website build, the home screen downloads no other place', () => {
  let b;
  beforeAll(async () => { b = await realBuild('production'); }, 600_000);

  // Every module a place asks for: its landing's and, for a staged place, its stages'.
  const modulesOf = (id) => {
    const staged = STAGED_AREAS.find((a) => a.id === id);
    return [...AREA_ENTRY_MODULES[id], ...(staged ? Object.values(stageEntryModules(staged)).flat() : [])];
  };
  // The files of those modules and of everything they import statically.
  const closure = (modules) => {
    const keys = new Set();
    const walk = (key) => {
      if (keys.has(key) || !b.manifest[key]) return;
      keys.add(key);
      for (const k of b.manifest[key].imports ?? []) walk(k);
    };
    modules.forEach(walk);
    return new Set([...keys].map((k) => b.manifest[k].file));
  };

  it('for a new player, no file of another place (the Reef, the Crystal Cave, the Moon, the Greenhouse...)', () => {
    const ids = asked('');
    const fetched = closure(ids.flatMap(modulesOf));
    for (const id of Object.keys(AREA_ENTRY_MODULES).filter((p) => p !== 'neighborhood' && p !== 'den')) {
      for (const m of modulesOf(id)) {
        if (m === 'src/people/index.js' || m === 'src/farmanimals.js') continue; // shared kits, not a place
        expect(b.manifest[m], m).toBeTruthy();
        expect(fetched.has(b.manifest[m].file), `${m} is downloaded by the home screen`).toBe(false);
      }
    }
  });
});
