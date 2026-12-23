// The words of the walkable world map (Change place). A lazy file: they join the phrase table (src/clanphrases.js,
// addPhrases) when the map's chunk (src/worldwalk/index.js) arrives, so the start-up download does not carry them. They name
// no clan, place or series word (a place's name comes from the word tables), so they are the same in every word set.
export const LINES = Object.freeze({
  'wwm.title': 'Choose a place',
  'wwm.hint.touch': 'Tap a place or a path to walk there. Drag to look around. Two fingers zoom and tilt.',
  'wwm.hint.keys': 'Click a place or path, or use the arrows. + - zoom, [ ] tilt, Space-drag looks around.',
  'wwm.hint.padodd': 'This browser cannot read your controller here. Try another browser, or use the keys.',
  'wwm.list': 'List',
  'wwm.list.title': 'All places',
  'wwm.list.back': 'Back to the map',
  'wwm.map': 'Map',
  'wwm.lastplace': 'Back to the last place',
  'wwm.whole': 'Whole map',
  'wwm.near': 'Close up',
  'wwm.back': 'Back to my cat',
  'wwm.zoomin': 'Zoom in',
  'wwm.zoomout': 'Zoom out',
  'wwm.higher': 'Look from higher',
  'wwm.lower': 'Look from lower',
  'wwm.locked': 'Locked',
  'wwm.today': 'You are going here',
  'wwm.nopicture': 'The map picture could not start. The list works the same.',
});
