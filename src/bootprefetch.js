// F6: what the home screen fetches ahead of time (main.js calls this once). Her own place and the den, so
// Explore and the den button usually find them already here. A developer shortcut in the address (?reef=1
// and the like: walk.js sends Explore there) fetches that place too. Nothing else: every other place waits
// for her to pick it or walk to its gate. A failure here is quiet (areaload.js): the start itself tries
// again, and says so if it cannot. Offline play does not rest on this: public/sw.js precaches every file.
// Ask a place's *Shortcut (the switch is IN the address), never its *On: the Moon, the Reef, the Crystal Cave
// and the Greenhouse are on for everyone, and asking *On downloaded all four on every home screen.
import { effectiveArea } from './edition.js';
import { roofsOn } from './roofsflag.js';
import { marketOn } from './marketflag.js';
import { housePrefetch } from './houseflag.js';
import { lighthouseOn } from './lighthouseflag.js';
import { greenhouseShortcut } from './greenhouseflag.js';
import { moonShortcut } from './moonflag.js';
import { skyreachShortcut } from './skyreachflag.js';
import { reefShortcut } from './reefflag.js';
import { crystalShortcut } from './crystalflag.js';
import { shopPrefetch } from './shophook.js';

/**
 * @param {{ prefetch: (id: string) => void }} areas the area loader (game/areaload.js)
 * @param {Parameters<typeof effectiveArea>[0]} state
 * @param {Parameters<typeof effectiveArea>[1]} catalog
 */
export function bootPrefetch(areas, state, catalog) {
  areas.prefetch(effectiveArea(state, catalog));
  areas.prefetch('den');
  if (roofsOn()) areas.prefetch('roofs');
  if (marketOn()) areas.prefetch('market');
  if (lighthouseOn()) areas.prefetch('lighthouse');
  if (greenhouseShortcut()) areas.prefetch('greenhouse');
  if (moonShortcut()) areas.prefetch('moon');
  if (skyreachShortcut()) areas.prefetch('skyreach');
  if (reefShortcut()) areas.prefetch('reef');
  if (crystalShortcut()) areas.prefetch('crystal');
  if (housePrefetch()) areas.prefetch('house');
  shopPrefetch(state); // the bigger shop's kit, when it is on or she owns a piece of it (src/shophook.js)
}
