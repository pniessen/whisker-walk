// THE REGISTER of the new place stories that are built (docs/story-host.md): one row per place. Start-up code, data only, and
// it imports nothing but the rank ids (scripts/buildjson.mjs reads it in node). A story's own code is reached through its row's import() alone,
// so each story is a lazy chunk of its own.
//
//   market: {
//     module: 'src/placestory/market/index.js',
//     load: () => import('./market/index.js'),
//     quiet: ['market-cheese'],
//     wear: [{ id: 'brasscollar', name: 'Brass-button Collar', slot: 'collar', bit: 0 }],
//     journal: { emoji: '⛵', title: 'A Button for a Key', line: (rec) => (rec.done ? 'The boat sails.' : null) },
//   },
import { RANK_KEYS } from '../wordset.js';
// The Long Dry (longdry/): five territories, ONE saved record, `longdry`; off unless ?longdry=1 (hook.js storyRow).
const longDry = (/** @type {string} */ place, /** @type {() => Promise<{ story: import('../types/placestory.js').PlaceStory }>} */ load) => ({ module: `src/placestory/longdry/${place}.js`, load, record: 'longdry' });
/** @type {Record<string, import('../types/placestory.js').StoryRow>} */
export const PLACE_STORIES = {
  neighborhood: {
    module: 'src/placestory/neighborhood/index.js',
    load: () => import('./neighborhood/index.js'),
    quiet: ['neighborhood-glasses'], // (it borrows the yard dog)
    wear: [{ id: 'detectivecap', name: 'Detective Cap', slot: 'head', bit: 0 }],
    journal: { emoji: '🧦', title: 'The Odd Sock Mystery', line: (rec) => (rec.done ? 'The mouse under the porch is your friend now.' : rec.step ? 'Socks keep vanishing from a washing line.' : null) },
  },
  fair: {
    module: 'src/placestory/fair/index.js',
    load: () => import('./fair/index.js'),
    wear: [{ id: 'spangledcollar', name: 'Spangled Show Collar', slot: 'collar', bit: 0 }],
    journal: { emoji: '🎪', title: 'The Ginger Show-off', line: (rec) => (rec.done ? `Marmalade is your friend. Your best ribbons: bell ${rec.best[0]}, star ${rec.best[1]}.` : rec.step ? 'A ginger cat at the fair wants a show against you.' : null) },
  },
  house: {
    module: 'src/placestory/house/index.js',
    load: () => import('./house/index.js'),
    wear: [{ id: 'blueribbon', name: 'Blue Ribbon', slot: 'collar', bit: 0 }],
    journal: {
      emoji: '🖍️',
      title: 'Drawings from Strange Corners',
      line: (rec) => (rec.done ? 'The little artist’s friend was Old Thimble, the old house cat.' : rec.step ? `Corners found: ${rec.step}.` : null),
    },
  },
  lighthouse: {
    module: 'src/placestory/lighthouse/index.js',
    load: () => import('./lighthouse/index.js'),
    journal: { emoji: '🧺', title: 'Gull Rock', line: (rec) => (rec.done ? 'Pebble rode home in the basket.' : null) },
  },
  docks: {
    module: 'src/placestory/docks/index.js',
    load: () => import('./docks/index.js'),
    wear: [{ id: 'sailorneckscarf', name: 'Sailor’s Neck Scarf', slot: 'neck', bit: 0 }],
    journal: { emoji: '🛶', title: 'Where Does the Supper Go?', line: (rec) => (rec.done ? 'The supper was for the old cat by the upturned boat. Her punt is yours.' : rec.step ? 'Someone quiet takes the supper to the far end of the docks.' : null) },
  },
  roofs: {
    module: 'src/placestory/roofs/index.js',
    load: () => import('./roofs/index.js'),
    journal: { emoji: '🔔', title: 'The Magpie’s Stash', line: (rec) => (rec.done ? 'The bell is home and the weathercock is back on the tower.' : rec.step ? 'A magpie stole the pigeons’ bell.' : null) },
  },
  market: {
    module: 'src/placestory/market/index.js',
    load: () => import('./market/index.js'),
    quiet: ['market-cheese'],
    wear: [{ id: 'brassbuttoncollar', name: 'Brass-button Collar', slot: 'collar', bit: 0 }],
    journal: { emoji: '⛵', title: 'A Button for a Key', line: (rec) => (rec.done ? 'The boy’s boat sails round the fountain with its flag again.' : rec.step ? 'A boy by the fountain is waiting for his boat.' : null) },
  },
  woods: {
    ...longDry('woods', () => import('./longdry/woods.js')),
    quiet: ['woods-kitten', 'woods-elders'], bit: 1, // (the kitten waits by the chapter's spring; the elders are its cast)
    // (the one page of the five: the clue pictures she has, how many clans trust her, and after the ceremony the title and stick)
    journal: { emoji: '💧', title: 'The Long Dry', line: (rec, group) => `${['🪵 ', '🐾 ', '〰️ ', '🌊 ', '🏞️ '].filter((_, i) => rec.flags & (32 << i)).join('')}${[1, 2, 4, 8, 16].filter((b) => rec.flags & b).length} of 5 ${group}s trust you.${rec.keeps & 1 ? ' You are Riverbringer! Keepsake: a beaver-gnawed stick 🪵' : ''}` },
  },
  river: { ...longDry('river', () => import('./longdry/river.js')), quiet: ['river-dragonfly'], bit: 2 }, // (its stepping stones and low rock)
  moor: { ...longDry('moor', () => import('./longdry/moor.js')), quiet: [`moor-${RANK_KEYS.apprentice}`], bit: 4 }, // (its warrior stands on the race's way)
  pines: longDry('pines', () => import('./longdry/pines.js')),
  gorge: { ...longDry('gorge', () => import('./longdry/gorge.js')), quiet: ['gorge-echo', 'gorge-glitter'], bit: 16 }, // (both climb the chapter's way)
};
