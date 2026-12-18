// Dune Oasis's board and dig lines (slice 2): the offers at the top of the big dune (one for each side of the sign she stands on), "Hop off" while she rides, the landing's cheer, "Dig" at a mound
// and the three finds. A lazy file, imported by the board's live (dunesboardlive.js, so by the place's stage chunk, never start-up). The same plain lines in both word sets; no series word and no
// banned word (dark, lost forever, trapped, stuck, collapse, scary) in either; test/dunes.contract.test.js checks both.
import { addPhrases } from '../clanphrases.js';

export const BOARD_LINES = Object.freeze({
  'dunes.board.west': 'Slide down the west bank',
  'dunes.board.mid': 'Slide down the middle',
  'dunes.board.east': 'Slide down the east bank',
  'dunes.board.off': 'Hop off',
  'dunes.board.land': 'Swoosh! Sand everywhere!',
  'dunes.dig': 'Dig',
  'dunes.dig.find.a': 'A piece of an old clay jar!',
  'dunes.dig.find.b': 'Another piece of the clay jar!',
  'dunes.dig.find.c': 'The last piece of the clay jar!',
});

addPhrases(BOARD_LINES);
