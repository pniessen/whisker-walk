// Writes dist/build.json ({ commit, date }) after `vite build`, so the
// post-deploy smoke check can tell which commit is actually live, and fails
// the build if start-up (the entry plus its static imports) or any place's
// own download has grown past its ceiling. Runs as
// the npm `postbuild` hook, which fires for `npm run build` only: the iOS
// build (`build:ios`) is untouched. GITHUB_SHA wins in CI; otherwise git HEAD.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { AREA_ENTRY_MODULES } from '../src/world/areas.js';
import { scanDir } from './bundlewords.mjs';
import { JOB_PLACES } from '../src/jobs/jobflag.js';
import { PLACE_STORIES } from '../src/placestory/list.js';

export function buildInfo(env = process.env, now = new Date()) {
  let commit = env.GITHUB_SHA || '';
  if (!commit) {
    try {
      commit = execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    } catch {
      commit = 'dev';
    }
  }
  return { commit, date: now.toISOString() };
}

// The most the start-up scripts may weigh gzipped, in kB (1 kB = 1000 bytes,
// as Vite prints it; Node's gzip here comes out a few kB under Vite's
// figure). Start-up is the entry plus every chunk it imports statically: what
// a child's phone downloads before the game can start. It grew from 632 kB to
// 801 kB in nine days (Nov 2026) with nothing watching. Owner's choice
// 2026-11-20: lowered from 900 to 700 once lazy loading landed, with each
// place its own download under AREA_GZIP_CEILING_KB (100; raised to 110 on 2026-11-28, owner said "raise the cap", for the Fairground and its Viking boat). Owner's choice
// 2026-11-21: raised to 720 for Market Square and the Old House (start-up
// reached 697 with the Market). Raise either on purpose, in the same change,
// rather than to make a build pass.
export const MAIN_GZIP_CEILING_KB = 720;

/** The main script's path from the built index.html (its module entry). */
export function mainScript(html) {
  const tag = html.match(/<script\b[^>]*\btype="module"[^>]*>/)?.[0] ?? '';
  return tag.match(/\bsrc="([^"]+)"/)?.[1] ?? null;
}

/** Why the main script is too big, or null if it fits under the ceiling. */
export function sizeProblem(gzipBytes, ceilingKb = MAIN_GZIP_CEILING_KB) {
  const kb = gzipBytes / 1000;
  if (kb <= ceilingKb) return null;
  return `The start-up scripts are ${kb.toFixed(1)} kB gzipped, over its ceiling of ${ceilingKb} kB. ` +
    'Make it smaller, or raise MAIN_GZIP_CEILING_KB in scripts/buildjson.mjs on purpose (for example when a new area lands).';
}

export const AREA_GZIP_CEILING_KB = 110;
// The Secret Garden (behind the den's hidden cat flap, 2026-12-06) is a small place of its own: its own, tighter ceiling.
export const GARDEN_GZIP_CEILING_KB = 40;

/** The entry file plus every file reached through static `imports`, each once. */
export function startupFiles(manifest) {
  const seen = new Set();
  const files = [];
  const walk = (key) => {
    if (seen.has(key) || !manifest[key]) return;
    seen.add(key);
    files.push(manifest[key].file);
    for (const k of manifest[key].imports ?? []) walk(k);
  };
  for (const [key, c] of Object.entries(manifest)) if (c.isEntry) walk(key);
  return [...new Set(files)];
}

// The shared world kit (start-up diet 3): src/world/builder.js, the tree, rock and interior builders it re-exports and what
// they import. Every place's chunk imports it, so it is fetched once, with the first place's build, not in start-up. It has
// its own ceiling here; each place's own ceiling counts what the place adds on top of it.
export const WORLD_KIT_GZIP_CEILING_KB = 65;
/** The kit's files: the shared chunk that holds builder.js and every file it reaches statically, less start-up. */
export function worldKitFiles(manifest) {
  const start = new Set(startupFiles(manifest));
  const seen = new Set();
  const files = new Set();
  const walk = (key) => {
    if (seen.has(key) || !manifest[key]) return;
    seen.add(key);
    if (!start.has(manifest[key].file)) files.add(manifest[key].file);
    for (const k of manifest[key].imports ?? []) walk(k);
  };
  for (const [key, c] of Object.entries(manifest)) if (/^assets\/builder-[^/]*\.js$/.test(c.file)) walk(key);
  return [...files];
}

/** { areaId: files } a place downloads on top of start-up and the world kit (its modules' chunks and what they import). */
export function areaDownloads(manifest, entryModules = AREA_ENTRY_MODULES) {
  const start = new Set([...startupFiles(manifest), ...worldKitFiles(manifest)]);
  const out = {};
  for (const [id, mods] of Object.entries(entryModules)) {
    const seen = new Set();
    const files = new Set();
    const walk = (key) => {
      if (seen.has(key) || !manifest[key]) return;
      seen.add(key);
      if (!start.has(manifest[key].file)) files.add(manifest[key].file);
      for (const k of manifest[key].imports ?? []) walk(k);
    };
    for (const m of mods) walk(m);
    out[id] = [...files];
  }
  return out;
}

// The staged places (one row each, in the order the build log prints them): stage A is the place's own entry in AREA_ENTRY_MODULES (the only download the walk waits for); `stages` are the
// later chunks, each [entry name, log label, source files], fetched in the background right after the landing is built. Each stage is held under `stageCeiling` kB gzipped on its own files (what the
// others do not already bring); all of the place's downloads together under `totalCeiling`. `label` is the build log's line prefix.
//   Moon (src/world/moonstages.js): four stage chunks (the Old Relay Station last) and the late arrivals' code. The total was 135 until the Old Relay Station: its stage adds about 20 kB.
//   Reef (reefstages.js), Crystal Cave (crystalstages.js), Treehouse (treehousestages.js), Snowville (snowvillestages.js: B the pond, the hill and Lantern Night; C the sled run, still empty),
//   Jungle lodge (junglestages.js: B the river's far bank, the canopy walk and the Rain Supper; C the raft): the same shape.
//   Market Square (marketstages.js) and the Fairground (fairstages.js): the life side as stages; their landing (stage A) is held under 80 kB, not 65, because each landing still carries the people figure and its whole drawing.
//   Old House (housestages.js): two stages, the east wing and the wonder room, and the ambient story (glow, surprises, sound, air).
export const STAGED_AREAS = Object.freeze([
  { id: 'house', label: 'house stages  ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['housewing', 'wing', ['src/world/housestagewing.js']], // the east wing's drawing, far look and discoveries (housestages.js); there is no stage c
    ['housestory', 'story', ['src/world/housestagestory.js']], // the glow, the seasons' surprises, the sound and the air: the walk's ambient side, out of the landing
  ] },
  { id: 'lighthouse', label: 'lighthouse stages ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['lighthousestory', 'story', ['src/world/lighthousestagestory.js']], // the sound, the weather, the vistas, the alive creatures, the find looks and the keeper's cats: the headland's life side, out of the landing
  ] },
  { id: 'reef', label: 'reef stages   ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['reeflab', 'lab', ['src/world/reefstagelab.js']],
    ['reefwreck', 'wreck', ['src/world/reefstagewreck.js']],
    ['reefride', 'ride', ['src/world/reefstageride.js']],
    ['reefstory', 'story', ['src/world/reefstagestory.js']], // Marlo, the errand, the light, the critters and the guide: the walk's life side, out of the landing
  ] },
  { id: 'market', label: 'market stages  ', stageCeiling: 80, totalCeiling: 150, stages: [
    ['marketlive', 'live', ['src/marketlive.js']], // the stallholders' sneak game: out of the landing (the loader awaits it with the landing, marketstages.js)
    ['marketstory', 'story', ['src/world/marketstagelife.js']], // the square's life: apples, petals, musician, sounds, errands, seasons, creatures
  ] },
  { id: 'fair', label: 'fair stages    ', stageCeiling: 80, totalCeiling: 150, stages: [
    ['fairlive', 'live', ['src/fairlive.js']], // the rides' clock, the crowd and the beauty pass's small life: out of the landing (fairstages.js)
    ['fairshow', 'show', ['src/fairshow.js']], // the games, the visitors and the stall show
  ] },
  { id: 'canallock', label: 'canallock stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['canallockb', 'b', ['src/world/canallockstageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'canyon', label: 'canyon stages ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['canyonb', 'b', ['src/world/canyonstageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'castlehill', label: 'castlehill stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['castlehillb', 'b', ['src/world/castlehillstageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'clockbend', label: 'clockbend stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['clockbendb', 'b', ['src/world/clockbendstageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'crystal', label: 'crystal stages ', stageCeiling: 65, totalCeiling: 123, stages: [ // 122 until the deeper errand cues (Twinkles and Pillars for tuning errands); 120 before leap/rideleap
    ['crystalwingc', 'wingc', ['src/world/crystalstagewingc.js']],
    ['crystalplay', 'play', ['src/world/crystalstageplay.js']],
    ['crystaldeep', 'deep', ['src/world/crystalstagedeep.js']], // the second story (the Echo Deep): empty until C1 to C7
    ['crystalstory', 'story', ['src/world/crystalstagestory.js']], // the cave's life side (alive creatures, cave life, Lumi's errand): out of the landing
  ] },
  { id: 'treehouse', label: 'treehouse     ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['treehousebranches', 'branches', ['src/world/treehousestagebranches.js']],
    ['treehouselift', 'lift', ['src/world/treehousestagelift.js']],
    ['treehousestory', 'story', ['src/world/treehousestagestory.js']], // the critters and the tree's cats: the walk's life side, out of the branches stage
  ] },
  { id: 'snowville', label: 'snowville stages ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['snowvilleb', 'b', ['src/world/snowvillestageb.js']],
    ['snowvillec', 'c', ['src/world/snowvillestagec.js']],
    ['snowvillestory', 'story', ['src/world/snowvillestagestory.js']], // the village's life side (wonder, living, weather, vista, reactions, alive, sound): out of the landing
  ] },
  { id: 'jungle', label: 'jungle stages ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['jungleb', 'b', ['src/world/junglestageb.js']],
    ['junglec', 'c', ['src/world/junglestagec.js']],
    ['junglestory', 'story', ['src/world/junglestagestory.js']], // the critters and Mossy's errand: the walk's life side, out of stage b
  ] },
  { id: 'moon', label: 'moon stages   ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['moonhill', 'hill', ['src/world/moonstagehill.js']],
    ['moonlaunch', 'launch', ['src/world/moonstagelaunch.js']],
    ['moonrover', 'rover', ['src/world/moonstagerover.js']],
    ['moonstation', 'station', ['src/world/moonstagestation.js']], // the Old Relay Station (wing E): fetched last, in the background; the landing never waits for it
    ['moonlate', 'late', ['src/world/moonlate.js']], // the late arrivals' own code (draw, fade, wake): fetched with the walk's start, only while a stage is still on its way
  ] },
  { id: 'hollow', label: 'hollow stages ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['hollowb', 'b', ['src/world/hollowstageb.js']], // the orchard, the pumpkin patch, the scarecrow and the burrow (the landing holds the ground, the paths and the tree ring)
  ] },
  { id: 'savanna', label: 'savanna stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['savannab', 'b', ['src/world/savannastageb.js']], // the herds: three species in three levels of detail, the drinkers, the butterflies (the landing holds the ground, the hole, the kopje and the trail)
  ] },
  { id: 'lakefen', label: 'lakefen stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['lakefenb', 'b', ['src/world/lakefenstageb.js']], // the camp, the canoe and the fen's things (the landing holds the ground, the water, the paths, the jetty and the trees)
  ] },
  { id: 'arches', label: 'arches stages ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['archesb', 'b', ['src/world/archesstageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'aurora', label: 'aurora stages ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['aurorab', 'b', ['src/world/aurorastageb.js']], // the drawn pieces: out of the landing
    ['aurorac', 'c', ['src/world/aurorastagec.js']], // the slide ride and her belly pose (slice 2)
  ] },
  { id: 'venice', label: 'venice stages ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['veniceb', 'b', ['src/world/venicestageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'bonebrook', label: 'bonebrook stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['bonebrookb', 'b', ['src/world/bonebrookstageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'dunes', label: 'dunes stages  ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['dunesb', 'b', ['src/world/dunesstageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'floatingmarket', label: 'floatingmarket stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['floatingmarketb', 'b', ['src/world/floatingmarketstageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'granite', label: 'granite stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['graniteb', 'b', ['src/world/granitestageb.js']], // the drawn pieces: out of the landing
    ['granitelife', 'life', ['src/world/granitestagelife.js']], // the life (slice 2): the cast, the gags, the float
  ] },
  { id: 'greatwall', label: 'greatwall stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['greatwallb', 'b', ['src/world/greatwallstageb.js']], // the drawn pieces: out of the landing
    ['greatwalllife', 'life', ['src/world/greatwallstagelife.js']], // the life (slice 2): the beacons, the lamps, the scroll, the magpie, the hares
  ] },
  { id: 'terraces', label: 'terraces stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['terracesb', 'b', ['src/world/terracesstageb.js']], // the drawn pieces: out of the landing
    ['terracesl', 'life', ['src/world/terracesstagelife.js']], // the life (slice 2): the llama family, the vizcacha, the condors, the sun-stone's shadow
  ] },
  { id: 'nightmarket', label: 'nightmarket stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['nightmarketb', 'b', ['src/world/nightmarketstageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'fjord', label: 'fjord stages  ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['fjordb', 'b', ['src/world/fjordstageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'sunreed', label: 'sunreed stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['sunreedb', 'b', ['src/world/sunreedstageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'windisle', label: 'windisle stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['windisleb', 'b', ['src/world/windislestageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'alpine', label: 'alpine stages ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['alpineb', 'b', ['src/world/alpinestageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'polder', label: 'polder stages ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['polderb', 'b', ['src/world/polderstageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'kettle', label: 'kettle stages ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['kettleb', 'b', ['src/world/kettlestageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'cenote', label: 'cenote stages ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['cenoteb', 'b', ['src/world/cenotestageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'chimneyvale', label: 'chimneyvale stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['chimneyvaleb', 'b', ['src/world/chimneyvalestageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'bamboo', label: 'bamboo stages ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['bamboob', 'b', ['src/world/bamboostageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'lavender', label: 'lavender stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['lavenderb', 'b', ['src/world/lavenderstageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'silverleaf', label: 'silverleaf stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['silverleafb', 'b', ['src/world/silverleafstageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'wattle', label: 'wattle stages ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['wattleb', 'b', ['src/world/wattlestageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'kettlequay', label: 'kettlequay stages', stageCeiling: 65, totalCeiling: 150, stages: [
    ['kettlequayb', 'b', ['src/world/kettlequaystageb.js']], // the drawn pieces: out of the landing
  ] },
  { id: 'souk', label: 'souk stages   ', stageCeiling: 65, totalCeiling: 150, stages: [
    ['soukb', 'b', ['src/world/soukstageb.js']], // the drawn pieces: out of the landing
  ] },
]);
/** A staged place's stage entry modules, { [stage name]: [files] }, in the shape areaDownloads and lazyProblems take. */
export const stageEntryModules = (area) => Object.fromEntries(area.stages.map(([name, , files]) => [name, Object.freeze([...files])]));

/** The staged-downloads helper: { [id], ...stage ids, total }: stage A (the place's own files), each stage's own files beyond stage A, and every file the place downloads. */
export function stagedDownloads(manifest, id, stageEntries) {
  const a = new Set(areaDownloads(manifest)[id]);
  const st = areaDownloads(manifest, stageEntries);
  const out = { [id]: [...a] };
  const all = new Set(a);
  for (const [sid, fs] of Object.entries(st)) { out[sid] = fs.filter((f) => !a.has(f)); for (const f of fs) all.add(f); }
  out.total = [...all];
  return out;
}
/** The staged-downloads helper for one STAGED_AREAS row. */
export const stagedAreaDownloads = (manifest, area) => stagedDownloads(manifest, area.id, stageEntryModules(area));

/** One line per place over its ceiling; kbById is gzipped kB per place. */
export function areaSizeProblems(kbById, ceilingKb = AREA_GZIP_CEILING_KB) {
  return Object.entries(kbById)
    .filter(([, kb]) => kb > ceilingKb)
    .map(([id, kb]) => `The ${id} place is ${kb.toFixed(1)} kB gzipped, over its ceiling of ${ceilingKb} kB. ` +
      'Make it smaller, or raise AREA_GZIP_CEILING_KB in scripts/buildjson.mjs on purpose.');
}

/** One line per listed module that is missing, not a dynamic entry, or loaded by start-up. */
export function lazyProblems(manifest, entryModules = AREA_ENTRY_MODULES) {
  const start = new Set(startupFiles(manifest));
  const out = [];
  for (const mods of Object.values(entryModules)) {
    for (const m of mods) {
      const c = manifest[m];
      if (!c) out.push(`${m} is missing from the build manifest, so it is not its own chunk.`);
      else if (!c.isDynamicEntry) out.push(`${m} is not a lazy chunk: an area is being imported from start-up code.`);
      else if (start.has(c.file)) out.push(`${m} is in the start-up download: an area is being imported from start-up code.`);
    }
  }
  return out;
}

// TV mode (src/tv/) is one lazy chunk, loaded only when the TV switch is on.
// It must never fold into start-up, and has its own ceiling.
export const TV_ENTRY_MODULES = { tv: ['src/tv/index.js'] };
export const TV_GZIP_CEILING_KB = 30;

/** Files the TV chunk downloads on top of start-up: its scripts and its stylesheet. */
export function tvDownloads(manifest) {
  const files = new Set(areaDownloads(manifest, TV_ENTRY_MODULES).tv ?? []);
  for (const m of TV_ENTRY_MODULES.tv) for (const c of manifest[m]?.css ?? []) files.add(c);
  return [...files];
}

// The walkable world map (src/worldwalk/, the default Change place; docs/research/walkable-world-map-2026-12.md) is one lazy chunk, loaded
// only when the sheet opens. It must never fold into start-up, and has its own ceiling (its scripts and its stylesheet; three.js is start-up's).
export const WALKMAP_ENTRY_MODULES = { walkmap: ['src/worldwalk/index.js'] };
// Raised from 30 to 34 on 2026-12-07: the owner asked for twice the detail and a living-diorama look (start-up unchanged).
export const WALKMAP_GZIP_CEILING_KB = 34;

/** Files the world map's chunk downloads on top of start-up: its scripts and its stylesheet. */
export function walkmapDownloads(manifest) {
  const files = new Set(areaDownloads(manifest, WALKMAP_ENTRY_MODULES).walkmap ?? []);
  for (const m of WALKMAP_ENTRY_MODULES.walkmap) for (const c of manifest[m]?.css ?? []) files.add(c);
  return [...files];
}

// The map's places as miniatures (src/worldwalk/landmarks.js and landmarks2.js; 2026-12-10, to make room for new places): their own
// lazy chunk, fetched by the map's door before the first picture. Without it the map opens with bare plazas. A new place's miniature goes here.
export const MAPLANDMARK_ENTRY_MODULES = { maplandmarks: ['src/worldwalk/places.js'] };
export const MAPLANDMARK_GZIP_CEILING_KB = 14;

// The world map's board-game style (src/worldwalk/boardstyle.js, ?mapstyle=board) is its own lazy chunk on top of the map's,
// fetched only when that style is chosen, so the default map does not carry it. Its own small ceiling.
export const BOARDMAP_ENTRY_MODULES = { boardmap: ['src/worldwalk/boardstyle.js'] };
export const BOARDMAP_GZIP_CEILING_KB = 12;

/** Files the board style downloads on top of start-up and the world map's chunk: its scripts and its stylesheet. */
export function boardmapDownloads(manifest) {
  const map = new Set([...walkmapDownloads(manifest), ...mapExtraDownloads(manifest, MAPLANDMARK_ENTRY_MODULES)]); // (the miniatures have their own budget)
  const files = new Set((areaDownloads(manifest, BOARDMAP_ENTRY_MODULES).boardmap ?? []).filter((f) => !map.has(f)));
  for (const m of BOARDMAP_ENTRY_MODULES.boardmap) for (const c of manifest[m]?.css ?? []) if (!map.has(c)) files.add(c);
  return [...files];
}

// The living world map (wave 2; src/worldwalk/features.js fetches them, each its own lazy chunk on top of the map's): the extras
// fetched after the map's first picture, the gate reveal, and the Board's table map. Their own ceilings.
export const MAPLIFE_ENTRY_MODULES = { maplife: ['src/worldwalk/life/index.js'] };
export const MAPLIFE_GZIP_CEILING_KB = 14;
export const MAPREVEAL_ENTRY_MODULES = { mapreveal: ['src/worldwalk/reveal.js'] };
export const MAPREVEAL_GZIP_CEILING_KB = 4;
export const MAPTABLE_ENTRY_MODULES = { maptable: ['src/worldwalk/table/index.js'] };
export const MAPTABLE_GZIP_CEILING_KB = 8;

// The map's picture card and the flags' state (src/worldwalk/card.js): asked for as the map is first shown, its own lazy chunk so the
// map's own stays under its ceiling. About 4 kB: the card and its stylesheet (2 kB) and the list of jobs it reads "all done" from (2 kB).
export const MAPCARD_ENTRY_MODULES = { mapcard: ['src/worldwalk/card.js'] };
export const MAPCARD_GZIP_CEILING_KB = 6;
// The round buttons on the map (src/worldwalk/controls.js and its stylesheet): asked for with the card, its own lazy chunk for the same reason.
export const MAPCONTROLS_ENTRY_MODULES = { mapcontrols: ['src/worldwalk/controls.js'] };
export const MAPCONTROLS_GZIP_CEILING_KB = 3;

/** The files an extra of the world map downloads on top of start-up and the map's chunk (and of `has`): scripts and stylesheet. */
export function mapExtraDownloads(manifest, entryModules, has = []) {
  const there = new Set([...walkmapDownloads(manifest), ...has]);
  const files = new Set(Object.values(areaDownloads(manifest, entryModules)).flat().filter((f) => !there.has(f)));
  for (const m of Object.values(entryModules).flat()) for (const c of manifest[m]?.css ?? []) if (!there.has(c)) files.add(c);
  return [...files];
}

// The cat login's catch-up (src/game/catsync.js and the merge it loads) is one
// lazy chunk, fetched only by a device that has a cloud link. It must never
// fold into start-up.
export const CAT_ENTRY_MODULES = { catsync: ['src/game/catsync.js'], savecode: ['src/savecode.js'], catcodes: ['src/catcodes.js'], catlogin: ['src/ui/catlogin.js'], hop: ['src/game/hop.js'] };
export const CAT_GZIP_CEILING_KB = 30;

// "Start a fresh cat" (src/ui/freshcat.js, with its words): one lazy chunk, fetched only by a tap on the Settings button.
// It must never fold into start-up, and has its own ceiling.
export const FRESH_ENTRY_MODULES = { fresh: ['src/ui/freshcat.js'] };
export const FRESH_GZIP_CEILING_KB = 30;

// Couch play (src/coop/, docs/superpowers/specs/2026-11-22-couch-coop-design.md)
// is one lazy chunk, loaded only by ?coop=1. It must never fold into start-up,
// and it has its own ceiling.
export const COOP_ENTRY_MODULES = { coop: ['src/coop/index.js'] };
export const COOP_GZIP_CEILING_KB = 25;

// Place jobs (src/jobs/index.js): the core is one lazy chunk, fetched beside a place's own chunk when jobs are on and the walk gets one. Never in start-up.
// Each place's recipes (src/jobs/places/<place>.js, listed in places/registry.js) are a lazy chunk of their own, fetched after the core for that walk's area.
export const JOBS_ENTRY_MODULES = { jobs: ['src/jobs/index.js'] };
export const JOBS_GZIP_CEILING_KB = 40;
export const JOBS_PLACES = [...JOB_PLACES];
export const JOBS_PLACE_ENTRY_MODULES = Object.fromEntries(JOBS_PLACES.map((p) => [p, [`src/jobs/places/${p}.js`]]));
// (13, not the plan's 12: a place's download counts the props chunk the three pilot places share, about 3 kB, which the plan's figure did not)
// Raised 13 -> 14.5 on 2026-12-09 for the Rooftops' fourth job (the Long Leap job: 14.1 kB), on purpose: it is a lazy download fetched only on a Rooftops job walk; start-up is untouched.
export const JOBS_PLACE_GZIP_CEILING_KB = 14.5;
// The second set of job sight cues (src/jobs/showcues.js: blind test 2026-12-04): a chunk of its own, fetched beside a place's recipes, because the core
// is near its 40 kB. Counted apart from the core and from every place (a dynamic import from the registry).
export const JOBS_CUES_ENTRY_MODULES = { jobscues: ['src/jobs/showcues.js'] };
export const JOBS_CUES_GZIP_CEILING_KB = 5;
// The job runner (src/jobs/live.js and what only it uses: the steps, the help ladder, the glimpse, the job box, the finish): a chunk of its own,
// fetched with a place's recipes and not with the core. Counted apart from the core and from every place (a dynamic import from the registry).
export const JOBS_RUN_ENTRY_MODULES = { jobsrun: ['src/jobs/live.js'] };
// Raised from 15 to 16 kB on 2026-12-12 for scene player support: per-stop durations in glimpse.js
export const JOBS_RUN_GZIP_CEILING_KB = 16;
// The finish scene (src/jobs/scenekit.js: whoever was helped stays; the held shot, the hearts, a mother with her little one): its own chunk too, fetched with a place.
export const JOBS_SCENE_ENTRY_MODULES = { jobsscene: ['src/jobs/scenekit.js'] };
export const JOBS_SCENE_GZIP_CEILING_KB = 6;
/** Each place's own job files: what its entry downloads beyond start-up and beyond the core (which every place chunk imports). */
export function jobsPlaceDownloads(manifest) {
  const core = new Set(areaDownloads(manifest, JOBS_ENTRY_MODULES).jobs ?? []);
  return Object.fromEntries(Object.entries(areaDownloads(manifest, JOBS_PLACE_ENTRY_MODULES)).map(([p, fs]) => [p, fs.filter((f) => !core.has(f))]));
}

// The walk's extras (src/game/walkextras.js: weather, ghosts, the yard dog, the kitten, the race; walkscene.js:
// the scene's dressing; walklive.js: the live systems; walkcombat.js: the fights; walkscenery.js: the ground's dressing, goals and critters; walksocial.js: the chat; walkrival.js: the rival cats, intruders and fight camera; walkcore.js: what startWalk builds with, and the teardown) are eight lazy chunks fetched beside each place's own.
// None may fold into start-up, and each has its own ceiling.
export const WALK_ENTRY_MODULES = { walk: ['src/game/walkextras.js'], scene: ['src/game/walkscene.js'], live: ['src/game/walklive.js'], combat: ['src/game/walkcombat.js'], scenery: ['src/game/walkscenery.js'], social: ['src/game/walksocial.js'], rival: ['src/game/walkrival.js'], core: ['src/game/walkcore.js'] };
export const WALK_GZIP_CEILING_KB = 30;

// The teleport gates (src/teleport.js, with src/teleui.js and src/world/telegate.js in it) are one lazy chunk, fetched only
// behind ?gates=1 (src/telehook.js). It must never fold into start-up, and has its own ceiling (the plan: lazy chunks 30 kB).
// (milestone 2: the suit kit, src/cat/suitkit.js, is its own lazy chunk too, fetched with the place beyond a suit gate)
export const TELE_ENTRY_MODULES = { tele: ['src/teleport.js'], suit: ['src/cat/suitkit.js'] };
export const TELE_GZIP_CEILING_KB = 30;

// Skill trials (src/trials/index.js: the runner, the courses, the hazards and props; docs/superpowers/specs/2026-12-03-skill-trials-design.md §5)
// are one lazy chunk, fetched by src/game/trialhook.js only on a walk that wants a trial. Never in start-up; its own ceiling.
export const TRIAL_ENTRY_MODULES = { trials: ['src/trials/index.js'], wants: ['src/trials/keywants.js'] }; // the keyed spots' wants: a lazy file per place (src/trials/wants/), loaded by game/trialhook.js on a solo walk
export const TRIAL_GZIP_CEILING_KB = 25;
export const WANTS_GZIP_CEILING_KB = 8; // the wants entry and what only it pulls (src/trials/wantkit.js, wants/<area>.js); the shared hoops and badge code is in the trial chunk

// The new place stories (docs/story-host.md): the host and each story are lazy chunks of their own, fetched by src/placestory/hook.js
// only on a walk in a story's place. Never in start-up; each story's download (with the host) has the ceiling below.
export const STORY_ENTRY_MODULES = { storyhost: ['src/placestory/host.js'], 'story-mochi': ['src/placestory/mochi/index.js'], // (Mochi Grows Up, behind ?mochi=1: fetched on a solo walk in the Neighbourhood or the Park)
  'story-rolequest': ['src/rolequest/index.js'], // (the role quests, behind ?rolequests=1: fetched on a solo walk in a clan's territory)
  'story-rolequest-senior': ['src/rolequest/seniordeeds.js'], // (the deputy's and leader's deeds: fetched beside the role quests' runner, counted beyond it)
  'story-beavers': ['src/placestory/longdry/beavers.js'], // (the Long Dry's own: fetched by the dam walk and by a Pines walk after it)
  ...Object.fromEntries(Object.entries(PLACE_STORIES).map(([place, row]) => [`story-${place}`, [row.module, 'src/placestory/host.js']])) };
export const STORY_GZIP_CEILING_KB = 30;
/** Each story's files; the role quests' second download counts only what it adds to their runner, which is always fetched with it. */
export function storyDownloads(manifest) {
  const out = areaDownloads(manifest, STORY_ENTRY_MODULES);
  const runner = new Set(out['story-rolequest']);
  out['story-rolequest-senior'] = out['story-rolequest-senior'].filter((f) => !runner.has(f));
  return out;
}

/** One line per word in the built files that only the family's set may say (scripts/bundlewords.mjs), at most `limit`. */
export function wordProblems(dir, limit = 20) {
  const found = scanDir(dir);
  if (!found.length) return [];
  const shown = found.slice(0, limit).map((f) => `  ${f}`).join('\n');
  return [`The built files say ${found.length} thing(s) only the family's word set may say (the family's words are sealed in src/seriesvault.js, never in a public file):\n${shown}${found.length > limit ? '\n  ...' : ''}`];
}

const gzipOf = (dir, file) => gzipSync(readFileSync(join(dir, file))).length;

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const dir = process.argv[2] || 'dist';
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'build.json'), JSON.stringify(buildInfo()) + '\n');
  console.log(`wrote ${dir}/build.json`);
  const manifest = JSON.parse(readFileSync(join(dir, '.vite', 'manifest.json'), 'utf8'));
  const problems = [...lazyProblems(manifest), ...lazyProblems(manifest, TV_ENTRY_MODULES), ...lazyProblems(manifest, WALKMAP_ENTRY_MODULES), ...lazyProblems(manifest, MAPLIFE_ENTRY_MODULES), ...lazyProblems(manifest, MAPCARD_ENTRY_MODULES), ...lazyProblems(manifest, MAPCONTROLS_ENTRY_MODULES), ...lazyProblems(manifest, MAPLANDMARK_ENTRY_MODULES), ...lazyProblems(manifest, MAPREVEAL_ENTRY_MODULES), ...lazyProblems(manifest, MAPTABLE_ENTRY_MODULES), ...lazyProblems(manifest, CAT_ENTRY_MODULES), ...lazyProblems(manifest, FRESH_ENTRY_MODULES), ...lazyProblems(manifest, COOP_ENTRY_MODULES), ...lazyProblems(manifest, JOBS_ENTRY_MODULES), ...lazyProblems(manifest, JOBS_PLACE_ENTRY_MODULES), ...lazyProblems(manifest, JOBS_CUES_ENTRY_MODULES), ...lazyProblems(manifest, JOBS_RUN_ENTRY_MODULES), ...lazyProblems(manifest, WALK_ENTRY_MODULES), ...lazyProblems(manifest, TELE_ENTRY_MODULES), ...lazyProblems(manifest, TRIAL_ENTRY_MODULES), ...lazyProblems(manifest, STORY_ENTRY_MODULES)];
  problems.push(...wordProblems(dir));
  const start = startupFiles(manifest);
  const startBytes = start.reduce((n, f) => n + gzipOf(dir, f), 0);
  const startProblem = sizeProblem(startBytes);
  if (startProblem) problems.push(`${startProblem}\n  (${start.join(', ')})`);
  const kitKb = worldKitFiles(manifest).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000;
  problems.push(...areaSizeProblems({ 'world kit': kitKb }, WORLD_KIT_GZIP_CEILING_KB));
  console.log(`  world kit     ${kitKb.toFixed(1)} kB gzipped (ceiling ${WORLD_KIT_GZIP_CEILING_KB} kB), fetched once with the first place`);
  const kb = Object.fromEntries(Object.entries(areaDownloads(manifest))
    .map(([id, fs]) => [id, fs.reduce((n, f) => n + gzipOf(dir, f), 0) / 1000]));
  problems.push(...areaSizeProblems(kb));
  if (kb.garden !== undefined) problems.push(...areaSizeProblems({ garden: kb.garden }, GARDEN_GZIP_CEILING_KB));
  const stagedKb = {};
  for (const area of STAGED_AREAS) {
    const kbs = Object.fromEntries(Object.entries(stagedAreaDownloads(manifest, area)).map(([id, fs]) => [id, fs.reduce((n, f) => n + gzipOf(dir, f), 0) / 1000]));
    const { total, ...parts } = kbs;
    stagedKb[area.id] = { kbs, total };
    problems.push(...areaSizeProblems(parts, area.stageCeiling), ...areaSizeProblems({ [`${area.id} (all stages)`]: total }, area.totalCeiling));
    problems.push(...lazyProblems(manifest, stageEntryModules(area)));
  }
  const tvKb = tvDownloads(manifest).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000;
  problems.push(...areaSizeProblems({ tv: tvKb }, TV_GZIP_CEILING_KB));
  console.log(`start-up ${(startBytes / 1000).toFixed(1)} kB gzipped (ceiling ${MAIN_GZIP_CEILING_KB} kB), ${start.length} files`);
  for (const [id, v] of Object.entries(kb)) console.log(`  ${id.padEnd(13)} ${v.toFixed(1)} kB gzipped (ceiling ${id === 'garden' ? GARDEN_GZIP_CEILING_KB : AREA_GZIP_CEILING_KB} kB)`);
  for (const area of STAGED_AREAS) {
    const { kbs, total } = stagedKb[area.id];
    const parts = [`A ${kbs[area.id].toFixed(1)}`, ...area.stages.map(([name, short]) => `${short} ${kbs[name].toFixed(1)}`), `all ${total.toFixed(1)}`];
    console.log(`  ${area.label}${parts.join(', ')} kB gzipped (ceiling ${area.stageCeiling} each, ${area.totalCeiling} all)`);
  }
  console.log(`  tv chunk      ${tvKb.toFixed(1)} kB gzipped (ceiling ${TV_GZIP_CEILING_KB} kB)`);
  const walkmapKb = walkmapDownloads(manifest).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000;
  problems.push(...areaSizeProblems({ 'world map': walkmapKb }, WALKMAP_GZIP_CEILING_KB));
  console.log(`  world map     ${walkmapKb.toFixed(1)} kB gzipped (ceiling ${WALKMAP_GZIP_CEILING_KB} kB)`);
  const boardmapKb = boardmapDownloads(manifest).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000;
  problems.push(...areaSizeProblems({ 'board map': boardmapKb }, BOARDMAP_GZIP_CEILING_KB));
  console.log(`  board map     ${boardmapKb.toFixed(1)} kB gzipped (ceiling ${BOARDMAP_GZIP_CEILING_KB} kB)`);
  const lifeFiles = mapExtraDownloads(manifest, MAPLIFE_ENTRY_MODULES);
  for (const [label, files, ceiling] of ([
    ['map life', lifeFiles, MAPLIFE_GZIP_CEILING_KB],
    ['map reveal', mapExtraDownloads(manifest, MAPREVEAL_ENTRY_MODULES, lifeFiles), MAPREVEAL_GZIP_CEILING_KB], // (it is fetched by the living map)
    ['map table', mapExtraDownloads(manifest, MAPTABLE_ENTRY_MODULES), MAPTABLE_GZIP_CEILING_KB],
    ['map places', mapExtraDownloads(manifest, MAPLANDMARK_ENTRY_MODULES), MAPLANDMARK_GZIP_CEILING_KB],
    ['map card', mapExtraDownloads(manifest, MAPCARD_ENTRY_MODULES), MAPCARD_GZIP_CEILING_KB],
    ['map buttons', mapExtraDownloads(manifest, MAPCONTROLS_ENTRY_MODULES), MAPCONTROLS_GZIP_CEILING_KB],
  ])) {
    const v = files.reduce((n, f) => n + gzipOf(dir, f), 0) / 1000;
    problems.push(...areaSizeProblems({ [label]: v }, ceiling));
    console.log(`  ${label.padEnd(13)} ${v.toFixed(1)} kB gzipped (ceiling ${ceiling} kB)`);
  }
  const coopKb = (areaDownloads(manifest, COOP_ENTRY_MODULES).coop ?? []).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000;
  problems.push(...areaSizeProblems({ coop: coopKb }, COOP_GZIP_CEILING_KB));
  console.log(`  coop chunk    ${coopKb.toFixed(1)} kB gzipped (ceiling ${COOP_GZIP_CEILING_KB} kB)`);
  const jobsKb = (areaDownloads(manifest, JOBS_ENTRY_MODULES).jobs ?? []).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000;
  problems.push(...areaSizeProblems({ jobs: jobsKb }, JOBS_GZIP_CEILING_KB));
  console.log(`  jobs chunk    ${jobsKb.toFixed(1)} kB gzipped (ceiling ${JOBS_GZIP_CEILING_KB} kB)`);
  const jobsCore = new Set(areaDownloads(manifest, JOBS_ENTRY_MODULES).jobs ?? []);
  const cuesKb = (areaDownloads(manifest, JOBS_CUES_ENTRY_MODULES).jobscues ?? []).filter((f) => !jobsCore.has(f)).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000;
  problems.push(...areaSizeProblems({ 'jobs cues': cuesKb }, JOBS_CUES_GZIP_CEILING_KB));
  console.log(`  jobs cues     ${cuesKb.toFixed(1)} kB gzipped (ceiling ${JOBS_CUES_GZIP_CEILING_KB} kB)`);
  const runKb = (areaDownloads(manifest, JOBS_RUN_ENTRY_MODULES).jobsrun ?? []).filter((f) => !jobsCore.has(f)).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000;
  problems.push(...areaSizeProblems({ 'jobs runner': runKb }, JOBS_RUN_GZIP_CEILING_KB));
  console.log(`  jobs runner   ${runKb.toFixed(1)} kB gzipped (ceiling ${JOBS_RUN_GZIP_CEILING_KB} kB)`);
  const sceneKb = (areaDownloads(manifest, JOBS_SCENE_ENTRY_MODULES).jobsscene ?? []).filter((f) => !jobsCore.has(f)).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000;
  problems.push(...areaSizeProblems({ 'jobs scene': sceneKb }, JOBS_SCENE_GZIP_CEILING_KB));
  console.log(`  jobs scene    ${sceneKb.toFixed(1)} kB gzipped (ceiling ${JOBS_SCENE_GZIP_CEILING_KB} kB)`);
  const jobsPlaceDl = jobsPlaceDownloads(manifest);
  const jobsPlaceKb = Object.fromEntries(JOBS_PLACES.map((p) => [p, (jobsPlaceDl[p] ?? []).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000]));
  problems.push(...areaSizeProblems(Object.fromEntries(Object.entries(jobsPlaceKb).map(([p, v]) => [`jobs place ${p}`, v])), JOBS_PLACE_GZIP_CEILING_KB));
  for (const [p, v] of Object.entries(jobsPlaceKb)) console.log(`  jobs ${p.padEnd(8)} ${v.toFixed(1)} kB gzipped (ceiling ${JOBS_PLACE_GZIP_CEILING_KB} kB)`);
  const teleDl = areaDownloads(manifest, TELE_ENTRY_MODULES);
  const teleKbs = Object.fromEntries(Object.keys(TELE_ENTRY_MODULES).map((k) => [k, (teleDl[k] ?? []).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000]));
  problems.push(...areaSizeProblems(teleKbs, TELE_GZIP_CEILING_KB));
  console.log(`  tele chunk    ${teleKbs.tele.toFixed(1)} kB gzipped, suit kit ${teleKbs.suit.toFixed(1)} kB (ceiling ${TELE_GZIP_CEILING_KB} kB each)`);
  const walkDl = areaDownloads(manifest, WALK_ENTRY_MODULES);
  const walkAll = Object.fromEntries(Object.keys(WALK_ENTRY_MODULES).map((k) => [k, (walkDl[k] ?? []).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000]));
  problems.push(...areaSizeProblems(walkAll, WALK_GZIP_CEILING_KB));
  console.log(`  walk chunks   extras ${walkAll.walk.toFixed(1)} kB gzipped, scene ${walkAll.scene.toFixed(1)} kB, live ${walkAll.live.toFixed(1)} kB, combat ${walkAll.combat.toFixed(1)} kB, scenery ${walkAll.scenery.toFixed(1)} kB, social ${walkAll.social.toFixed(1)} kB, rival ${walkAll.rival.toFixed(1)} kB, core ${walkAll.core.toFixed(1)} kB (ceiling ${WALK_GZIP_CEILING_KB} kB each)`);
  const catDownloads = areaDownloads(manifest, CAT_ENTRY_MODULES);
  const catAll = Object.fromEntries(Object.keys(CAT_ENTRY_MODULES).map((k) => [k, (catDownloads[k] ?? []).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000]));
  problems.push(...areaSizeProblems(catAll, CAT_GZIP_CEILING_KB));
  const catKb = catAll.catsync;
  console.log(`  catch-up      ${catKb.toFixed(1)} kB gzipped (ceiling ${CAT_GZIP_CEILING_KB} kB)`);
  console.log(`  cat codes     ${catAll.catcodes.toFixed(1)} kB gzipped, My cat sheet ${catAll.catlogin.toFixed(1)} kB, old codes ${catAll.savecode.toFixed(1)} kB, hop codes ${catAll.hop.toFixed(1)} kB (ceiling ${CAT_GZIP_CEILING_KB} kB each)`);
  const freshKb = (areaDownloads(manifest, FRESH_ENTRY_MODULES).fresh ?? []).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000;
  problems.push(...areaSizeProblems({ fresh: freshKb }, FRESH_GZIP_CEILING_KB));
  console.log(`  fresh cat     ${freshKb.toFixed(1)} kB gzipped (ceiling ${FRESH_GZIP_CEILING_KB} kB)`);
  const trialKb = (areaDownloads(manifest, { trials: TRIAL_ENTRY_MODULES.trials }).trials ?? []).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000;
  problems.push(...areaSizeProblems({ trials: trialKb }, TRIAL_GZIP_CEILING_KB));
  console.log(`  skill trials  ${trialKb.toFixed(1)} kB gzipped (ceiling ${TRIAL_GZIP_CEILING_KB} kB)`);
  const wantsFiles = areaDownloads(manifest, TRIAL_ENTRY_MODULES).wants ?? []; const trialFiles = new Set(areaDownloads(manifest, TRIAL_ENTRY_MODULES).trials ?? []);
  const wantsKb = wantsFiles.filter((f) => !trialFiles.has(f)).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000;
  problems.push(...areaSizeProblems({ wants: wantsKb }, WANTS_GZIP_CEILING_KB));
  console.log(`  trial wants   ${wantsKb.toFixed(1)} kB gzipped (ceiling ${WANTS_GZIP_CEILING_KB} kB)`);
  const storyDl = storyDownloads(manifest);
  const storyKbs = Object.fromEntries(Object.keys(STORY_ENTRY_MODULES).map((k) => [k, (storyDl[k] ?? []).reduce((n, f) => n + gzipOf(dir, f), 0) / 1000]));
  problems.push(...areaSizeProblems(storyKbs, STORY_GZIP_CEILING_KB));
  console.log(`  place stories ${Object.entries(storyKbs).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')} kB gzipped (ceiling ${STORY_GZIP_CEILING_KB} kB each)`);
  if (problems.length) {
    for (const p of problems) console.error(`\n✗ ${p}`);
    process.exit(1);
  }
}
