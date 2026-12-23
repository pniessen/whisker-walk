// Every land of the bigger map opens, even with no places (src/landsflag.js, ?lands=0 undoes it).
import { describe, it, expect, afterEach } from 'vitest';
import { badgesHtml } from '../src/ui/mapbadges.js';
import { setLands, landsOn } from '../src/landsflag.js';
import { setLandscape } from '../src/landscapeflag.js';
import { barHtml } from '../src/worldwalk/views.js';
import { landsListHtml, landCardHtml, landKeys } from '../src/worldwalk/lands.js';

afterEach(() => setLands(null));

describe('lands on', () => {
  it('draws a plate with the name and a calm line for each empty land, none for the Home Land or the virtual atlas', () => {
    setLands(true);
    const html = badgesHtml();
    for (const k of ['wilds', 'sky', 'sunlands', 'eastSea', 'coldNorth']) expect(html).toContain(`data-land-plate="${k}"`);
    expect(html).not.toContain('data-land-plate="homeLand"');
    expect(html).not.toContain('data-land-plate="atlas"');
    expect(html).toContain('No places here yet');
    expect(html).not.toContain('NaN');
  });
  it('keeps the badges alone when switched off (?lands=0)', () => {
    setLands(false);
    expect(landsOn()).toBe(false);
    expect(badgesHtml()).not.toContain('wm-landplate');
    expect(barHtml({ hasScene: true })).not.toContain('data-wwm-lands');
  });
  it('puts a Lands button on the walkable map bar, and a list and a card for every land but the Home Land and the atlas', () => {
    setLands(true);
    expect(barHtml({ hasScene: true })).toContain('data-wwm-lands');
    setLandscape(true); // (the landscape map's own List groups every place by region: the old lands' button would count only a few)
    try { expect(barHtml({ hasScene: true })).not.toContain('data-wwm-lands'); } finally { setLandscape(null); }
    expect(landKeys()).not.toContain('atlas');
    expect(landKeys()).not.toContain('homeLand');
    for (const k of landKeys()) {
      expect(landsListHtml()).toContain(`data-wwm-land="${k}"`);
      expect(landCardHtml(k)).toContain('data-wwm-land-close');
    }
    expect(landCardHtml('atlas')).toBe('');
    expect(landCardHtml('<b>')).toBe('');
  });
});
