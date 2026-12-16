// The jobs chunk gets its start-up tools by injection (src/jobs/tools.js); the tests hand it the real ones.
// Import this file from a jobs test (it installs once on import); installJobTools() puts them back after a test cleared them.
import * as THREE_ALL from 'three';
import { readFileSync } from 'node:fs';
import { useJobTools } from '../../src/jobs/tools.js';
import { phrase, addPhrases } from '../../src/clanphrases.js';
import { buildCat } from '../../src/cat/model.js';
import { animateCat } from '../../src/cat/animator.js';
import { aimHead } from '../../src/cat/headaim.js';
import { buildCritter } from '../../src/critters.js';
import '../../src/duckmodel.js'; // the walk brings the duck model (game/walkextras.js)
import { litMaterial } from '../../src/render/materials.js';
import { recordJobDone } from '../../src/jobs/jobsave.js';

// The three.js members the real walk hands the jobs chunk (JOB_THREE in src/game/walk.js), read from its source so a test can never
// draw with a member production does not have.
export function jobThreeMembers() {
  const src = readFileSync(new URL('../../src/game/walk.js', import.meta.url), 'utf8');
  const body = /const JOB_THREE = \{([^}]*)\}/.exec(src)?.[1];
  if (!body) throw new Error('JOB_THREE not found in src/game/walk.js');
  return [...body.matchAll(/(\w+):\s*THREE\.(\w+)/g)].map((m) => m[2]);
}
const THREE = Object.fromEntries(jobThreeMembers().map((k) => [k, THREE_ALL[k]]));

export function installJobTools() {
  useJobTools({ THREE, phrase, addPhrases, buildCat, animateCat, aimHead, buildCritter, litMaterial, recordJobDone });
}
installJobTools();

// The 'duck-follow' step effect loads with the jobs core (src/jobs/index.js), so a test that reaches the runner directly needs it too.
import '../../src/jobs/duckfollow.js';

// The places are lazy chunks in the game (src/jobs/places/registry.js); the tests that deal real recipes want them in, once the tools are.
import { loadPlace } from '../../src/jobs/places/registry.js';
for (const id of ['docks', 'reef', 'woods', 'park', 'farm', 'market', 'roofs', 'seaside', 'house', 'lighthouse', 'treehouse', 'greenhouse', 'jungle', 'crystal', 'moon', 'snowville', 'moor', 'river', 'pines', 'gorge']) await loadPlace(id);
