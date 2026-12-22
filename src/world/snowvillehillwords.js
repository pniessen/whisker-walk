// The ski hill's lines (cat ski area, slice 1): what to press at the trail board, the lodge and the summit hut, and the one warm line each answers with. A lazy file, imported by the hill's live
// (snowvillehilllive.js, so by the hill's stage chunk, never start-up). The same plain lines in both word sets; no series word and no banned word (dark, lost forever, trapped, stuck, collapse,
// scary, fall, crash, lost) in either; test/catskiarea.contract.test.js checks both.
import { addPhrases } from '../clanphrases.js';

export const HILL_LINES = Object.freeze({
  'snowville.hill.board': 'Read the trail board',
  'snowville.hill.board.said': 'Four trails! The Bunny Run is open by the sled hill. More are coming soon!',
  'snowville.hill.lodge': 'Knock on the lodge door',
  'snowville.hill.lodge.said': 'Knock, knock! The lodge is warm and cosy. Cocoa is coming soon!',
  'snowville.hill.hut': 'Peek into the hut',
  'snowville.hill.hut.said': 'A tiny stove and a big view. You can see the whole village from up here!',
});

addPhrases(HILL_LINES);
