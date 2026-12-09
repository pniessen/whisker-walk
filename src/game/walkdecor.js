// Holiday decor loading (lifted out of walk.js's createWalkLifecycle).
import { BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, TorusGeometry } from 'three';
import { activeHolidays } from '../holidays.js';
import { monthlyEvent } from '../monthly.js';


// the classes the holiday decor chunk draws with (it imports no three.js itself: see world/holidaydecor.js)
const DECOR_THREE = [BufferGeometry, BufferAttribute, BoxGeometry, ConeGeometry, CylinderGeometry, OctahedronGeometry, TorusGeometry, Mesh, MeshStandardMaterial, MeshBasicMaterial, Group];

export function createHolidayDecor(c) {
  const { settings } = c;
  // Holiday decor (src/world/holidaydecor.js, a lazy chunk): fetched only inside a window while the Settings choice is not Off,
  // and only once. A walk waits for it (a 5 kB file) for at most 4 s; if it fails (offline)
  // or hangs, the walk starts without it (a later walk finds the chunk bound, if it came by then).
  let decorMod = /** @type {typeof import('../world/holidayfinds.js') | null} */ (null);
  let decorLoad = /** @type {Promise<void> | null} */ (null);
  function loadHolidayDecor() {
    if (decorMod || (!monthlyEvent() && (!/^(auto|christmas|hanukkah)$/.test(settings.get('holidayDecor')) || !activeHolidays().length))) return null;
    decorLoad ??= import('../world/holidayfinds.js').then((m) => { m.bind(DECOR_THREE); decorMod = m; }, () => { decorLoad = null; });
    return decorLoad;
  }
  return { load: loadHolidayDecor, get mod() { return decorMod; } };
}
