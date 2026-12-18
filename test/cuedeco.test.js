// THE DECORATION RULE (?cues=1; docs/superpowers/specs/2026-12-08-cue-language-design.md): what is only for looks never wears the cue gold or the Twinkle star.
// DECORATIONS below is the list of decoration materials the rule covers. Each names the file and how many colour switches (`deco(off, on)`) it holds; the test reads
// every `on` colour from the source and fails if one is a CUE colour or near enough to the cue gold to be taken for it. A new gold sparkle: add it here.
import { describe, it, expect, afterEach, vi, beforeEach } from 'vitest';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import { Scene, Vector3 } from 'three';
import { readSource } from './helpers/readsrc.js';
import { CUE, setCuesForced, deco, decoHex, decoRgb, isCueGold, rgbHex } from '../src/cues.js';
import { createFx } from '../src/fx.js';
import { planShow } from '../src/world/birthdaygathering.js';
import { goalPillar } from '../src/cuegoal.js';
import { GOAL_TAG } from '../src/cuegoallive.js';
import { createRace } from '../src/race.js';
import { readdirSync } from 'node:fs';

afterEach(() => setCuesForced(null));

// [file, the decoration, deco() switches in it]
const DECORATIONS = [
  ['secrets.js', "the Unicorn's halo", 2],
  ['fairpals.js', 'the Fair: moths and the wheel sparkles', 2],
  ['fairvista.js', "the Fair: the golden moment's sparkles", 1],
  ['fairalive.js', 'the Fair: kicked paper', 1],
  ['fairwx.js', 'the Fair: fireflies, calliope sparks', 2],
  ['fairfest.js', 'the Fair: the ticket bell ring', 1],
  ['placestory/fair/things.js', "the Fair's starred flag and landing rings", 7],
  ['critters.js', 'fireflies', 1],
  ['world/junglesparkle.js', 'the Jungle fireflies', 1],
  ['world/treehousecritters.js', 'the Treehouse fireflies', 1],
  ['world/treehousenight.js', 'the Treehouse night fireflies', 2],
  ['world/treehousefest.js', 'the Treehouse summer fireflies and bell', 2],
  ['world/treehousevista.js', "the Treehouse golden moment", 2],
  ['world/cavelifeparts.js', 'the cave fireflies', 1],
  ['world/garden.js', 'the garden sparkles and fireflies', 2],
  ['world/lighthousealive.js', 'sun glints on the Lighthouse sea', 1],
  ['world/lighthousebeauty2.js', 'sun glitter on the Lighthouse sea', 3],
  ['world/marketfest.js', 'the Market sparkle sprite', 1],
  ['world/junglebeauty13.js', 'the Jungle glow sprite', 2],
  ['world/reefbeauty4.js', 'a painted star on a Reef stone', 1],
  ['world/birthdaygathering.js', 'birthday fireworks', 1],
  ['world/housevoice.js', 'the House specks', 1],
  ['world/housefest.js', 'the House festive specks', 2],
  ['world/snowvillefestival.js', "Snowville's festival burst", 1],
  ['world/crystalfest.js', 'the Crystal Cave festive tree star and puffs', 3],
  ['world/holidaydecor.js', 'the holiday star on a stake', 1],
  ['ui/party.js', 'home party confetti', 1],
  ['ui/visitcelebration.js', 'visit confetti', 1],
  ['trials/hoops.js', 'a skill trial start marker', 2],
  ['race.js', "the race's pennant", 2],
];
// sprites and shapes that were a four-point star or a cross: with the flag on, each takes a round branch
const ROUNDED = ['world/crystalecho.js', 'world/crystaldecorparts.js', 'world/lighthousebeauty2.js', 'world/marketfest.js', 'world/junglebeauty13.js', 'world/reefbeauty6.js', 'world/snowvillemark.js', 'placestory/fair/things.js'];

/** The second argument of every deco( call in a source text, as values. */
function onColours(text) {
  const out = [];
  for (let at = text.indexOf('deco('); at >= 0; at = text.indexOf('deco(', at + 5)) {
    if (/[\w.]/.test(text[at - 1] ?? '')) continue;
    let depth = 0, quote = '', from = -1, i = at + 5;
    for (; i < text.length; i++) {
      const c = text[i];
      if (quote) { if (c === quote) quote = ''; continue; }
      if (c === "'" || c === '"') quote = c;
      else if (c === '(' || c === '[') depth++;
      else if (c === ']') depth--;
      else if (c === ')') { if (!depth) break; depth--; }
      else if (c === ',' && !depth && from < 0) from = i + 1;
    }
    out.push(Function(`return (${text.slice(from, i)});`)());
  }
  return out;
}
/** Every colour an `on` value holds, as hex numbers (sizes under 1 are not colours). */
function hexes(v) {
  if (typeof v === 'number') return v > 0xff ? [v] : [];
  if (typeof v === 'string') {
    const m = v.match(/(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (v.startsWith('#')) return [parseInt(v.slice(1), 16)];
    return m ? [rgbHex([+m[1] / 255, +m[2] / 255, +m[3] / 255])] : [];
  }
  if (v.length === 3 && v.every((n) => typeof n === 'number' && n <= 2)) return [rgbHex(v)];
  return v.flatMap(hexes);
}

describe('the decoration rule', () => {
  it('the cue gold itself, and the golds decoration used to wear, count as gold', () => {
    for (const c of [CUE.take, CUE.go, 0xfff2a0, 0xf2c14e, 0xffd23a, 0xfff2c0]) expect(isCueGold(c), c.toString(16)).toBe(true);
    for (const c of [0xffffff, 0xff9fc8, 0xe4f2ff, 0x6ab8ff, 0xf08a30, 0xd8cdb8]) expect(isCueGold(c), c.toString(16)).toBe(false);
  });

  it.each(DECORATIONS)('%s (%s) takes no cue colour', (file, _what, count) => {
    const text = readSource(`src/${file}`);
    const on = onColours(text);
    expect(on.length).toBe(count);
    for (const c of on.flatMap(hexes)) {
      expect(Object.values(CUE)).not.toContain(c);
      expect(isCueGold(c), `${file}: 0x${c.toString(16)}`).toBe(false);
    }
    expect(text).not.toMatch(/\bCUE\./);
  });

  it.each(ROUNDED)('%s draws its star round with the flag on', (file) => {
    expect(readSource(`src/${file}`)).toMatch(/cuesOn\(\)/);
  });

  it('the palette helpers change only gold, and only with the flag on', () => {
    expect(deco(1, 2)).toBe(1);
    expect(decoHex(0xf7c93b)).toBe(0xf7c93b);
    setCuesForced(true);
    expect(deco(1, 2)).toBe(2);
    expect(isCueGold(decoHex(0xf7c93b))).toBe(false);
    expect(decoHex(0x3b8de0)).toBe(0x3b8de0);
    expect(isCueGold(rgbHex(decoRgb([1, 0.8, 0.28])))).toBe(false);
  });

  it('a gold burst is confetti of many colours with the flag on, and as before with it off', () => {
    const material = () => {
      const scene = new Scene();
      createFx(scene).burst(new Vector3(), 0xf2c14e, 10);
      return scene.children.at(-1);
    };
    expect(material().material.vertexColors).toBe(false);
    setCuesForced(true);
    const p = material();
    expect(p.material.vertexColors).toBe(true);
    const col = p.geometry.getAttribute('color');
    for (let i = 0; i < col.count; i++) expect(isCueGold(rgbHex([col.getX(i), col.getY(i), col.getZ(i)]))).toBe(false);
  });

  it('birthday fireworks hold no gold with the flag on', () => {
    setCuesForced(true);
    for (const b of planShow().bursts) for (const c of [b.colour, b.colour2]) expect(isCueGold(c)).toBe(false);
  });
});

describe("the goal places' Pillar", () => {
  const pillars = (scene) => scene.children.filter((o) => o.name === 'cue:pillar' && o.visible);
  const far = { x: 40, z: 0 };
  const fetched = () => vi.dynamicImportSettled(); // the mark's code is fetched with the first ask

  it('is nothing with the flag off', () => {
    expect(goalPillar(new Scene())).toBe(null);
  });
  it('is tagged as a go mark of its own task: errand-level, the next target', () => {
    expect(GOAL_TAG).toEqual({ cls: 2, task: 'goal', next: true });
  });
  it('at most one is in view; a higher rank takes it over, and it is handed back', async () => {
    setCuesForced(true);
    const scene = new Scene();
    const a = goalPillar(scene), b = goalPillar(scene), c = goalPillar(scene, { rank: 1 });
    await fetched();
    a.update(0.1, { x: 0, z: 0 }, far); b.update(0.1, { x: 5, z: 0 }, far);
    expect(pillars(scene)).toHaveLength(1);
    expect([a.shown, b.shown]).toEqual([true, false]);
    c.update(0.1, { x: 9, z: 0 }, far); a.update(0.1, { x: 0, z: 0 }, far);
    expect([a.shown, c.shown]).toEqual([false, true]);
    c.update(0.1, null); a.update(0.1, { x: 0, z: 0 }, far);
    expect([a.shown, c.shown]).toEqual([true, false]);
    for (const g of [a, b, c]) g.dispose();
    expect(scene.children).toHaveLength(0);
  });
  it('steps aside for an open job or story step, and for another Pillar', async () => {
    setCuesForced(true);
    const scene = new Scene();
    const a = goalPillar(scene);
    await fetched();
    a.update(0.1, { x: 0, z: 0 }, far, { x: 1, z: 1 });
    expect(a.shown).toBe(false);
    const ladders = new Scene().add(); ladders.name = 'cue:pillar'; scene.add(ladders);
    a.update(0.1, { x: 0, z: 0 }, far);
    expect(a.shown).toBe(false);
    ladders.visible = false;
    a.update(0.1, { x: 0, z: 0 }, far);
    expect(a.shown).toBe(true);
    a.dispose();
  });
  it('stands on the next hoop of a running race, and nowhere before or with the flag off', async () => {
    const course = [10, 20, 30, 40, 50].map((x) => ({ x, z: 0 }));
    const run = async () => {
      const scene = new Scene();
      const race = createRace(scene, course, { x: 0, z: 0 });
      await fetched();
      race.update(0.1, { x: -20, z: 0 });
      const before = pillars(scene).length;
      race.begin(); race.update(0.1, { x: -20, z: 0 });
      const at = pillars(scene).map((p) => p.position.x);
      race.dispose();
      return { before, at };
    };
    expect(await run()).toEqual({ before: 0, at: [] });
    setCuesForced(true);
    expect(await run()).toEqual({ before: 0, at: [10] });
  });
});

// THE ONE FOUR-POINT STAR (docs/superpowers/specs/2026-12-12-quiet-hints-design.md, the decoration rule and slice 4): a four-point star is eight vertices at quarter
// turns, the radii alternating. The mark files may build one (the Twinkle is in cuemarks.js). Anything else that does is an exception with a written reason, and
// the list may only shrink: a new four-point star in any other module fails here. Exception: the job sparkle, kept until slice 3 moves the job beacons onto cuemarks.js.
const STAR_OWNERS = ['cuemarks.js', 'cuesigns.js', 'cuetier.js'];
const STAR_EXCEPTIONS = ['jobs/sparkle.js'];
// (a loop of eight steps of a quarter turn whose radius alternates on i % 2: a wheel of eight posts or eight headings does not alternate)
const buildsFourPointStar = (/** @type {string} */ text) => [...text.matchAll(/for \(let i = 0; i < 8; i\+\+\)/g)].some((m) => {
  const body = text.slice(m.index, m.index + 300);
  return /\(i \* Math\.PI\) \/ 4/.test(body) && /i % 2/.test(body);
});
describe('the one four-point star', () => {
  const sources = readdirSync(new URL('../src/', import.meta.url), { recursive: true }).filter((f) => f.endsWith('.js')).sort();
  const builders = sources.filter((f) => buildsFourPointStar(readSource(`src/${f}`)));
  it('the Twinkle is still found by the check (so it cannot pass by matching nothing)', () => {
    expect(builders).toContain('cuemarks.js');
  });
  it('no module outside the mark files builds one, except a listed exception', () => {
    expect(builders.filter((f) => !STAR_OWNERS.includes(f) && !STAR_EXCEPTIONS.includes(f))).toEqual([]);
  });
  it('an exception still builds one (the list only shrinks)', () => {
    expect(STAR_EXCEPTIONS.filter((f) => !builders.includes(f))).toEqual([]);
  });
});
