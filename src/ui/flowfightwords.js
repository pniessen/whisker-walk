// The words of the ?flow=1 fight (the play-fight dance trial). A lazy file: the lines join the phrase table
// (src/clanphrases.js, addPhrases) with the walk's fight chunk, so start-up does not carry them. They name no group,
// rank or outsider, so they read the same in both word sets. The three move names are the panel's (fightui.js).
import { addPhrases } from '../clanphrases.js';

export const FLOW_LINES = Object.freeze({
  'flow.watch': 'Watch the other cat!',
  'flow.panel': 'Show buttons',
  'flow.two': 'Two players',
  'flow.combo': 'Combo! Watch again!',
  'flow.comboAway': 'It slipped away. Nothing lost!',
  'flow.team': 'Tag team! Either of you can answer',
  'flow.tried': 'Good try! Your partner can still get it',
  'flow.tap': 'Tap', // the badge over the other cat, on touch: "Tap <picture> dodge!"
  'flow.padSpecial': 'Y / △ picks · R1 uses',
});

addPhrases(FLOW_LINES);
