// Source pins on raised ground (docs/test-diet.md, step 6): every system the walk builds on the ground is handed the walk's
// ground, and no ground actor writes a literal world height. The behaviour is tested by running it in groundsystems.test.js.
import { describe, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { neutralise, readSource } from './helpers/readsrc.js';
import { pinsTable } from './helpers/pins.js';

const SRC = new URL('../src/', import.meta.url);
const read = (rel) => neutralise(readFileSync(new URL(rel, SRC), 'utf8'));
const walk = () => readSource('src/game/walk.js');

// Every call of `name(` in src, as the balanced text from `name(` to its `)`.
function callsOf(src, name) {
  const out = [];
  let at = src.indexOf(name + '(');
  while (at !== -1) {
    let depth = 0;
    let i = at + name.length;
    for (; i < src.length; i++) {
      if (src[i] === '(') depth++;
      else if (src[i] === ')' && --depth === 0) break;
    }
    out.push(src.slice(at, i + 1));
    at = src.indexOf(name + '(', i);
  }
  return out;
}

// Files that may write a literal world height, each with its reason.
const EXEMPT = [
  [/^ground\.js$/, 'the ground engine itself'],
  [/^(den|dencats)\.js$|^game\/denlive\.js$|^world\/den\.js$/, 'the den keeps absolute heights (R14)'],
  [/^(skylife|weather)\.js$|^render\/clouds\.js$/, 'sky modules keep absolute heights (R14)'],
  [/^cat\//, 'the cat model: rig offsets and the water look, all relative to the cat'],
  [/^world\//, 'static scenery builders, built at y 0; plan 2 seats them with seatOnGround after each builder call'],
  [/^thumbnails\.js$|^ui\/catstage\.js$/, 'off-world stages (album thumbnails, the cat builder), not in a walk'],
  [/^tour\/view\/(basket|below)\.js$/, 'the World Tour balloon view\'s own scenes (the basket, the land below), drawn on their own canvas, not in a walk'],
];
// Remaining literal heights in scanned files: local child offsets inside a
// group (the group itself is placed on the ground), a measuring pose, or a
// sky object. Per file: the receivers allowed to take a literal, and why.
const ALLOWED = {
  'critters.js': [['ear', 'snout', 'tail', 'body', 'head', 'eye', 'leg', 'claw'], 'mesh parts of a critter group; the group is placed on ground.y'],
  'gifts.js': [['body', 'bandA', 'bandB', 'bow'], 'gift box parts; the gift group is placed on ground.y'],
  'goldmice.js': [['nose', 'tail'], 'golden mouse parts; the mouse group sits at worldY'],
  'tippables.js': [['pot', 'plant', 'bloom', 'canBody', 'spout', 'bin', 'lid'], 'tippable parts; the group sits at gy'],
  'yarddog.js': [['head', 'tail', 'leg'], 'dog parts; the dog group is placed on ground.y'],
  'farmmodels.js': [['head', 'leg', 'tail', 'mouth', 'skull', 'jaw', 'ears', 'e', 'beak'], 'parts of a farm animal (its neck, skull, jaw, ears, beak); its group is placed on ground.y (farmanimals.js)'],
  'placestory/park/birds.js': [['head', 'w'], 'blackbird parts (head, wing) inside the bird group, which is placed on the ground by the scene'],
  'placestory/floatingmarket/props.js': [['w'], 'the blue bird\'s wing inside its body group; the bird group is placed at gy by the story (floatingmarket/index.js)'],
  'placestory/kettlequay/props.js': [['head', 'tail'], 'the ferry kitten\'s head and tail inside its body group; the kitten group is placed on ground.y (kettlequay/index.js)'],
  'farmpose.js': [['m'], 'a duckling\'s body inside its group (placed on ground.y): its bob on the water, at rest under reduced motion'],
  'straylegend.js': [['glow'], 'the legendary glow, a child decal under the stray group'],
  'render/playermarks.js': [['d'], 'flatDisc: a disc inside a mark group whose origin is placed on ground.y'],
  'knockables.js': [['group'], 'liftFor measures a pose with the group at the origin, before it joins the scene'],
  'intruders.js': [['g'], 'measure() poses the visitor at the origin to read its fight dims (catDims), then puts it back where it stood'],
  'rivalcats.js': [['mesh'], 'the border patrol foe\'s measure() poses the warrior at the origin to read its fight dims (catDims), then puts it back where it stood'],
  'game/walkcritters.js': [['questObject'], 'the quest object gets ground.y(t) added after its relative y (the quest marker, a child of the giver\'s figure, takes questMarkerY now)'],
  'fairshowpieces.js': [['built.wisp'], 'the wisp of candyfloss is a child of her head: an offset in the head\'s own frame'],
  'rolequest/meshes.js': [['bud', 'bag', 'flap', 'cord', 'tip', 'ear', 'tail'], 'parts of a sprig, of the herb pouch and of the small mouse (its ears and tail): offsets inside their own group (the sprig is placed on ground.y; the pouch hangs in the head\'s frame)'],
  'trials/hoops.js': [['sprite'], 'the emoji badge floats above its hoop marker: a child offset inside the marker group (placed at the hoop)'],
  'trials/props.js': [['arm'], 'the sprinkler arm is a child of its prop group (placed on the ground by the course)'],
  'placestory/paris/zinccat.js': [['card', 'nick'], 'Zinc\'s postcard and ear nick: child offsets inside his own neckerchief and ear, on a cat the story host places on the ground'],
  'secrets.js': [['body', 'leg', 'neck', 'head', 'horn', 'tail', 'hat', 'dome', 'ufoState.group'], 'unicorn and gnome parts are local to their group (placed on ground.y); the UFO is a sky object (R14)'],
};
const LITERAL_SET = /position\.set\([^,()]+, *-?[0-9.]+(e-?[0-9]+)?, *[^,()]+\)/;
const LITERAL_Y = /position\.y *= *-?[0-9.]+ *;/;

function srcFiles(dir = SRC, rel = '') {
  const out = [];
  for (const name of readdirSync(dir)) {
    const url = new URL(name, dir);
    if (statSync(url).isDirectory()) out.push(...srcFiles(new URL(name + '/', dir), rel + name + '/'));
    else if (name.endsWith('.js')) out.push(rel + name);
  }
  return out;
}

describe('the whole branch stands on the ground (source pins)', () => {
  pinsTable('the ground wiring is as pinned', [
    ['a spawn on raised ground puts the cat and the camera on it', () => {
      const w = walk();
      expect(w).toMatch(/const ground = groundOf\(areaData\)/);
      expect(w).toMatch(/player\.setGround\(ground\)/);
      expect(w).toMatch(/cat\.position\.set\(areaData\.spawn\.x, ground\.y\(areaData\.spawn\.x, areaData\.spawn\.z\), areaData\.spawn\.z\)/);
      expect(w).toMatch(/camera\.lookAt\(cat\.position\.x, cat\.position\.y \+ CAT_LOOK_Y, cat\.position\.z\)/);
      expect(w).not.toMatch(/camera\.lookAt\(cat\.position\.x, CAT_LOOK_Y, cat\.position\.z\)/);
      expect(w).toMatch(/const session = createSession\(\{\n\s+scene, areaData, ground,/); // for every later system
    }],
    ['golden mice and collectibles sit on the ground under them', () => {
      expect(walk()).toContain('m.position.set(c.x, ground.y(c.x, c.z) + (c.y ?? 0) + 0.2, c.z);');
      expect(walk()).toMatch(/createGoldMice\(scene, areaId, new Set\(progression\.state\.golden\), \{\s*ground, rng: /);
    }],
    ['the perched collectible and knock prompts compare world heights', () => {
      const src = readSource('src/game/interactprompts.js'); // the prompt ladder, lifted out of interactions.js
      expect(src).toMatch(/s\.knockables\.nearest\(catP, perchWorldY, KNOCK_REACH\)/);
      expect(src).toMatch(/Math\.abs\(perchWorldY - \(g\.flat \? \(c\.y \?\? 0\) : g\.y\(c\.x, c\.z\) \+ \(c\.y \?\? 0\)\)\) < 0\.9/);
    }],
    ['the toy ghost and the handed-over yarn sit on the ground', () => {
      expect(readSource('src/boot/walkframe.js')).toContain('session.toyGhost.position.set(rx, session.ground.y(rx, rz) + 0.13, rz);');
    }],
    ["walk.js hands the fight and its camera the walk's ground", () => {
      expect(walk()).toMatch(/createClanFight\(\{[\s\S]*?terrain: ground,[\s\S]*?\}\) : NO_CLAN_FIGHT/);
      expect(walk()).toMatch(/createFightCam\(\{[^}]*\bground\b[^}]*\}\)/);
    }],
    ["updateAvatar hands its eased slope tilt to applyWaterLook (after the fight's tilt, which wins)", () => {
      expect(readSource('src/game/avatar.js')).toMatch(/applyWaterLook\(cat, ws, t, dt, reducedMotion, avatarBaseY\(s\.ground, cat, player, s\), amount,\s*s\.fight \? fightTilt : null, avatarSlopeTilt\(s\.ground, cat, player, s, dt\)\);/);
    }],
    ['every system that stands on the ground was handed the ground', () => {
      const w = walk();
      expect(w).toMatch(/const session = createSession\(\{\s*scene, areaData, ground,/);
      // Factories that take the ground in an options object: every call names `ground` (the walk's groundOf(areaData)).
      const takesGround = [
        'createContactShadows', 'addBorderDressing', 'createCritters', 'createStrayCats',
        'createClanCats', 'createRemoteCats', 'createGifts', 'createToy', 'createTippables',
        'createCarryables', 'createKnockables', 'createPlayerMarks', 'createPushThroughs',
        'createRests', 'createGoldMice', 'createIntruders', 'createFightCam',
        'createBorderMarks', 'createRivalPatrol', 'createYardDog', 'createKittenEncounter',
        'createRace',
      ];
      for (const name of takesGround) {
        const calls = callsOf(w, name);
        expect(calls.length, name).toBeGreaterThan(0);
        for (const call of calls) expect(call, name).toMatch(/\bground\b/);
      }
      // createBorderMarks has two option objects (low tier and the rest).
      for (const call of callsOf(w, 'createBorderMarks')) expect(call.match(/\bground\b/g)?.length, call).toBe(2);
      // The fight takes it as `terrain` (its own `ground` is the clan-ground test).
      const fights = callsOf(w, 'createClanFight');
      expect(fights.length).toBe(1);
      expect(fights[0]).toMatch(/\bterrain: ground,/);
      // Ghosts are built from the session (the late remote join).
      const ghosts = callsOf(read('game/walkghosts.js'), 'createGhosts'); // spawnGhosts lives in game/walkghosts.js (review F)
      expect(ghosts.length).toBe(1);
      expect(ghosts[0]).toMatch(/ground: mySession\.ground/);
      // Weather has no options object: ground is its 6th positional arg.
      const weather = callsOf(w, 'createWeather');
      expect(weather.length).toBe(1);
      expect(weather[0]).toMatch(/reducedMotion, ground(, \{[^}]*\})?\)$/);
      expect(read('weather.js')).toMatch(/export function createWeather\(scene, sun, condition, rng, reducedMotion = false, ground = FLAT_GROUND, opts = \{\}\)/);
      // Exempt from the call pin: these read the ground off the area they are given. Pinned in their own source.
      expect(read('straycats.js')).toMatch(/ground = groundOf\(area\),/);
      expect(read('ghosts.js')).toMatch(/const ground = opts\?\.ground \?\? groundOf\(area\);/);
      expect(read('clancats.js')).toMatch(/ground = area\?\.ground \?\? null,/);
      expect(read('scent.js')).toMatch(/const ground = groundOf\(area\);/);
      expect(read('secrets.js')).toMatch(/const ground = groundOf\(area\);/);
      for (const f of ['render/pawprints.js', 'render/grass.js', 'render/ambient.js']) expect(read(f), f).toMatch(/const ground = groundOf\(areaData\);/);
      for (const [name, f] of [['createScent', 'scene, areaData, walkRng'], ['createSecrets', 'scene, areaData, '],
        ['createPawPrints', 'areaData'], ['createGrass', 'areaData'], ['createAmbient', 'areaData']]) {
        const calls = callsOf(w, name);
        expect(calls.length, name).toBe(1);
        expect(calls[0], name).toContain(f);
      }
    }],
    ['no ground actor in src writes a literal height', () => {
      const unexpected = [];
      const used = new Set();
      for (const f of srcFiles()) {
        if (EXEMPT.some(([re]) => re.test(f))) continue;
        read(f).split('\n').forEach((line, i) => {
          const t = line.trim();
          if (t.startsWith('//')) return;
          if (!LITERAL_SET.test(t) && !LITERAL_Y.test(t)) return;
          const receiver = t.match(/^([\w.]+?)\.position\./)?.[1];
          if (receiver && ALLOWED[f]?.[0].includes(receiver)) used.add(f + ':' + receiver);
          else unexpected.push(`${f}:${i + 1}: ${t}`);
        });
      }
      expect(unexpected, unexpected.join(' | ')).toEqual([]);
      // No stale allow-list entry: every receiver still names a real hit.
      const listed = Object.entries(ALLOWED).flatMap(([f, [rs]]) => rs.map((r) => f + ':' + r));
      expect([...used].sort()).toEqual(listed.sort());
      // The exempt list is not hiding the actors: these files are scanned.
      for (const f of ['player.js', 'rivalcats.js', 'intruders.js', 'remotecats.js', 'kitten.js', 'ghosts.js', 'toy.js', 'race.js', 'critters.js', 'straycats.js', 'straycast.js', 'strayupdate.js', 'straylegend.js']) {
        expect(EXEMPT.some(([re]) => re.test(f)), f).toBe(false);
      }
    }],
  ]);
});
