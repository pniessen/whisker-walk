// Static rules on source (docs/test-diet.md, step 6): things a running test cannot see, such as "this file draws no random
// number", "this chunk stays lazy", "nothing allocates here", or two hand-kept tables staying in step.
import { describe, expect } from 'vitest';
import { readFileSync, globSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';
import { pinsTable } from './helpers/pins.js';
import { LINES } from '../src/world/cavelifewords.js';
import * as housedata from '../src/jobs/places/housedata.js';
import { PILLION_RIDES } from '../src/coop/seatpillion.js';

const code = (f) => readSource(f).replace(/\/\/.*$/gm, ''); // the code, not the comments that name the rules
const raw = (f) => readFileSync(f, 'utf8');
const startupFiles = () => globSync('src/**/*.js').map((f) => f.split('\\').join('/'));
const CLOCK_OR_DICE = /Math\.random|Date\.now|performance\.now|new Date/;
const world = (f) => `src/world/${f}.js`;

describe('no clock, no dice, no allocation (source pins)', () => {
  pinsTable('the files stay pure', [
    ['clancast.js imports only the pure leaves', () => {
      const specs = [...readSource('src/clancast.js').matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]);
      expect(specs.length).toBeGreaterThan(0);
      const allowed = ['./clanhomes.js', './wordset.js', './clanphrases.js', './rivalclans.js', './rng.js', './straynames.js'];
      for (const s of specs) expect(allowed, s).toContain(s);
    }],
    ['applyFold allocates nothing', () => {
      const src = readSource('src/cat/limbs.js');
      const start = src.indexOf('export function applyFold');
      expect(start).toBeGreaterThan(-1);
      let depth = 0, end = src.indexOf('{', start);
      for (let i = end; i < src.length; i++) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}' && --depth === 0) { end = i; break; }
      }
      const fn = src.slice(start, end + 1).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      expect(fn).not.toMatch(/\bnew\s/);
      expect(fn).not.toMatch(/\.clone\(|\[\.\.\.|\.slice\(|\.map\(/);
    }],
    ['cave life: no random number, no clock, the plan imports no THREE, no real light', () => {
      for (const f of ['cavelife', 'cavelifeparts', 'cavelifelive', 'cavelifewords']) expect(code(world(f)), f).not.toMatch(CLOCK_OR_DICE);
      expect(readSource(world('cavelife'))).not.toMatch(/from 'three'/);
      for (const f of ['cavelifeparts', 'cavelifelive', 'crystaldecorparts']) expect(readSource(world(f))).not.toMatch(/PointLight|SpotLight|DirectionalLight|AmbientLight/);
    }],
    ['cave life: no gold mouse, award or save key', () => {
      const src = ['cavelife', 'cavelifeparts', 'cavelifelive', 'cavelifewords'].map((f) => readSource(world(f))).join('\n');
      expect(src).not.toMatch(/goldmice|recordGolden|AWARDS|localStorage|saveKey/);
    }],
    ['cave life: every phrase() call is a literal id in the table, and every label is used', () => {
      const ids = Object.keys(LINES);
      for (const f of ['cavelifelive', 'cavelifeparts', 'cavelife']) {
        for (const m of code(world(f)).matchAll(/\bphrase\(([^)]*)\)/g)) { expect(m[1]).toMatch(/^'[a-z0-9.]+'$/); expect(ids).toContain(m[1].slice(1, -1)); }
      }
      const used = [...readSource(world('cavelifelive')).matchAll(/phrase\('([a-z.]+)'\)/g)].map((m) => m[1]);
      expect([...new Set(used)].sort()).toEqual([...ids].sort());
    }],
    ['crystal glint: no clock or dice, brightness only (never a shape change)', () => {
      const src = readSource(world('crystalglint'));
      expect(src).not.toMatch(/Math\.random|Date\.now|new Date|performance\.now/);
      expect(src).not.toMatch(/cuesOn|\.scale|setScalar/);
    }],
    ["the cactus house's mesh has no cone: nothing sharper than a capsule, an octahedron tuft and a box", () => {
      const src = readSource(world('greenhouseroomparts'));
      expect(src.slice(src.indexOf('export function cactusHouseDecor'), src.indexOf('export function butterflyRoomDecor'))).not.toMatch(/ConeGeometry/);
    }],
    ['greenhouse rooms and butterflies: no random number, no clock', () => {
      for (const f of ['greenhousebutterflies', 'greenhouserooms', 'greenhouseroomparts']) expect(code(world(f)), f).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    }],
    ['market voice, street and rhythm: no clock, no dice, and the guarded stall is only read', () => {
      for (const f of ['marketvoice', 'marketstreet']) expect(readSource(world(f)), f).not.toMatch(CLOCK_OR_DICE);
      const psst = readSource(world('marketrhythm')).match(/function psstTo[\s\S]*?\n  }\n/)[0];
      expect(psst).not.toMatch(/st\.(treatOut|facing|cooing|shooT|watching|bubble)\s*=[^=]/);
    }],
    ['reef wreck: no random number, clock, point light or banned word', () => {
      const banned = /\b(dark|lost forever|trapped|stuck|collapse|cave-in|scary|Zissou|Belafonte|Aquatic|cap|beanie)\b/i;
      for (const f of ['reefwreckplan', 'reefwreckparts', 'reefwreckdress', 'reefwrecklife', 'reefwreckwords', 'reefstagewreck', 'reefwreck', 'reefhuntlive', 'reefhuntwords']) {
        expect(code(world(f)), f).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|PointLight|SpotLight/);
        expect(code(world(f)), f).not.toMatch(banned);
      }
    }],
    ['treehouse finds: the rule reads no skill, and no file draws a random number or reads a clock', () => {
      for (const f of globSync('src/world/treehousefind*.js')) {
        const src = raw(f).replace(/\/\/.*$/gm, '');
        expect(src, f).not.toMatch(/\b(floatY|requires|skill)/i);
        expect(src, f).not.toMatch(CLOCK_OR_DICE);
      }
    }],
    ['treehouse words: every phrase() id is a literal, no literal Clan, the plan file names no gold id', () => {
      for (const f of globSync('src/world/treehouse*.js')) {
        for (const [, arg] of raw(f).matchAll(/\bphrase\(\s*(`[^`]*`|[^,)]+)/g)) expect(arg.trim(), `${f}: phrase(${arg})`).toMatch(/^'[a-z][a-z0-9.]*'$/);
      }
      for (const f of globSync('src/world/treehousefind*.js')) expect(raw(f).replace(/\/\/.*$/gm, ''), f).not.toMatch(/\bClan\b/);
      expect(readSource(world('treehouseplan'))).not.toMatch(/gm-treehouse/);
    }],
  ]);
});

describe('lazy chunks and job files (source pins)', () => {
  pinsTable('the import boundaries are as pinned', [
    ["the holiday decor chunk stays lazy: no decor file imports three, the new module only the table", () => {
      for (const f of ['holidaydecor', 'holidayspots', 'holidaytrees']) expect(readSource(world(f))).not.toMatch(/from\s+['"]three['"]/);
      expect(readSource(world('holidaytrees')).match(/^import .*$/gm)).toEqual(["import { TREE_LIGHTS, FAIR_RIDES, MOON_RIGS, REEF_RIGS, LINE_LIGHTS } from './holidayspots.js';"]);
    }],
    ["the reef wreck stage's files import nothing of the base chunk", () => {
      for (const f of ['reefwreckplan', 'reefwreckparts', 'reefwreckdress', 'reefwrecklife', 'reefwreckwords', 'reefstagewreck', 'reefwreck', 'reefhuntlive', 'reefhuntwords', 'reefchestlive', 'reefchestwords']) {
        for (const [, spec] of readSource(world(f)).matchAll(/^import .*?from '(.+?)';/gm)) expect(spec, `${f} imports ${spec}`).toMatch(/^(\.\/reefwreck\w*\.js|\.\/reefhunt\w+\.js|\.\/reefchest\w+\.js|\.\/reefstages\.js|\.\.\/clanphrases\.js|\.\.\/wordset\.js)$/);
      }
    }],
    ["no start-up file names the Moon's job or jump files, and each imports only the Moon's own and the shared two", () => {
      const files = startupFiles();
      for (const f of files) {
        if (/^src\/world\/moon[a-z]*\.js$/.test(f)) continue;
        const text = raw(f);
        for (const m of ['moonjob', 'moonjoblive', 'moonjump', 'moonjumpparts', 'moonjumplive']) expect(text, `${f} names ${m}`).not.toMatch(new RegExp(`\\b${m}\\.js`));
      }
      for (const m of ['moonjob', 'moonjoblive', 'moonjump', 'moonjumpparts', 'moonjumplive']) expect(files, m).toContain(world(m));
      for (const f of ['moonjob', 'moonjoblive']) {
        for (const m of readSource(world(f)).matchAll(/^import .*?from '(.+?)';/gm)) expect(m[1], `${f} imports ${m[1]}`).toMatch(/^(three|three\/examples\/jsm\/utils\/BufferGeometryUtils\.js|\.\/(builder|localuuids|moon[a-z]*)\.js|\.\.\/(clanphrases|events)\.js)$/);
      }
      // NOT progression.js: importing it from the Moon's chunk moved two modules into start-up chunks of their own (+718 B)
      for (const f of ['moonjump', 'moonjumpparts', 'moonjumplive']) {
        for (const m of readSource(world(f)).matchAll(/from '([^']+)'/g)) expect(m[1], `${f}: ${m[1]}`).toMatch(/^(three|\.\/moon[a-z]*\.js|\.\.\/(clanphrases|events)\.js)$/);
      }
    }],
    ["the Moon rover leaves the other walks alone and imports nothing of the cat's", () => {
      for (const f of ['src/game/walk.js', 'src/main.js', 'src/fairlive.js', 'src/game/interactions.js', 'src/game/avatar.js']) expect(raw(f), f).not.toMatch(/moonrover/);
      for (const f of ['moonrover', 'moonroverlive', 'moonroverparts']) {
        for (const m of readSource(world(f)).matchAll(/^import .*?from '(.+?)';/gm)) expect(m[1], `${f} imports ${m[1]}`).not.toMatch(/cat\//);
      }
    }],
    ['the Gorge world and life know nothing of the jobs or of an errand', () => {
      for (const f of ['src/world/gorge.js', 'src/gorgelife.js']) expect(raw(f), f).not.toMatch(/jobActive|restoreErrand|jobFlags/);
      expect(raw('src/gorgelife.js')).not.toMatch(/errand|promptAt|toast|setHint/i);
    }],
    ["the Gorge's job files never spell the family-only word", () => {
      for (const f of ['gorge', 'gorgeacts', 'gorgedata', 'gorgeprops']) expect(raw(`src/jobs/places/${f}.js`)).not.toMatch(/\bkits?\b/i);
    }],
    ['the sheet kit is reached only through import()', () => {
      expect(readSource('src/ui/sheetseam.js')).not.toMatch(/^import[^\n]*sheetkit\.js/m);
      const home = readSource('src/ui/homebase.js');
      for (const f of ['journal.js', 'foundwear/journal.js', 'redeem.js', 'mappan.js']) expect(home, f).not.toMatch(new RegExp(`^import[^\\n]*${f.replace('.', '\\.')}'`, 'm'));
    }],
  ]);
});

describe('hand-kept tables stay in step (source pins)', () => {
  pinsTable('each table matches its source', [
    ['every pillion ride id is one a ride file really sets', () => {
      const src = ['crystalriverlive', 'crystalcartlive', 'snowvillesledlive', 'snowvilleskislive', 'snowvillemobilelive', 'moonsledlive', 'venicegondola', 'snowvilleliftlive'].map((f) => readSource(world(f))).join('\n');
      for (const id of PILLION_RIDES) expect(src, id).toContain(`'${id}'`);
    }],
    ["the House jobs' old-dog spot is where the House draws the dog", () => {
      const src = readSource(world('housealive'));
      const m = /const DX = ([\d.]+), DZ = ([\d.]+);/.exec(src.slice(src.indexOf('the old dog asleep')));
      expect(m, 'the dog block in housealive.js').not.toBeNull();
      expect(Math.hypot(housedata.DOG_AT.x - Number(m[1]), housedata.DOG_AT.z - Number(m[2]))).toBeLessThan(0.01);
    }],
    ['the streams wear a quiet foam rim in their water ramp (foamStrength <= 0.1)', () => {
      const STREAMS = {
        woods: ['river-west', 'river-north'],
        river: ['river-west', 'river-bend', 'river-east'],
        moor: ['river-south', 'river-west', 'river-mouth'],
        pines: ['mire-north', 'mire-west'],
      };
      for (const [id, wids] of Object.entries(STREAMS)) {
        const look = readSource(world(id)).slice(readSource(world(id)).indexOf('const WATER_LOOK'));
        for (const wid of wids) {
          const m = look.match(new RegExp(`'${wid}': \\{[^}]*foamStrength: ([0-9.]+)`));
          expect(m, `${id} ${wid}`).toBeTruthy();
          expect(Number(m[1]), `${id} ${wid}`).toBeLessThanOrEqual(0.1);
        }
      }
    }],
  ]);
});
