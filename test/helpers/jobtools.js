// The jobs chunk gets its start-up tools by injection (src/jobs/tools.js); the tests hand it the real ones.
// Import this file from a jobs test (it installs once on import); installJobTools() puts them back after a test cleared them.
import * as THREE from 'three';
import { useJobTools } from '../../src/jobs/tools.js';
import { phrase, addPhrases } from '../../src/clanphrases.js';
import { buildCat } from '../../src/cat/model.js';
import { animateCat } from '../../src/cat/animator.js';
import { aimHead } from '../../src/cat/headaim.js';
import { buildCritter } from '../../src/critters.js';
import { recordJobDone } from '../../src/jobs/jobsave.js';

export function installJobTools() {
  useJobTools({ THREE, phrase, addPhrases, buildCat, animateCat, aimHead, buildCritter, recordJobDone });
}
installJobTools();
