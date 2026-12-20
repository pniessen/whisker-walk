// The world cards and the world registry (docs/new-world.md, "One world, its own files"). Every line a world used to add to a shared list
// is in a file of its own, so two world pull requests never touch the same line:
//   features/worlds/<id>.json   the world's card: its manifest row, and (for a world in the registry) its editions line, the manifest
//                               test's known gaps, its couch-play answer, whether its build hands the walk a life, its staged ceilings
//                               (scripts/buildjson.mjs) and its build-count ceilings (test/budget.test.js)
//   src/world/registry/<id>.js  the loader of a world in the registry (src/world/areas.js finds it; it also makes ?<id>=1 a dev switch, src/devworlds.js)
//   src/world/winter/<id>.js    its Winter Lights strings (src/world/holidayspots.js finds it)
// The game reads only the two src/ folders, through Vite's glob. Build scripts and tests read the cards here. Nothing in this file is hand-edited per world.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CARD_DIR = 'features/worlds';
export const REGISTRY_DIR = 'src/world/registry';
export const WINTER_DIR = 'src/world/winter';
/** A card's keys, in the order its file lists them. Only `row` is on every card; the rest only on a world in the registry. */
export const CARD_KEYS = Object.freeze(['row', 'edition', 'gaps', 'coop', 'life', 'staged', 'budget']);
/** The words a card's `gaps` may use instead of a reason (test/worldmanifest.test.js spells them out). */
export const GAP_WORDS = Object.freeze(['devswitch', 'mapstep']);
const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** A card's file text: one key per line, each value on one line, so a change to one field is a one-line diff. */
export function cardText(/** @type {Record<string, unknown>} */ card) {
  const odd = Object.keys(card).filter((k) => !CARD_KEYS.includes(k));
  if (odd.length) throw new Error(`a world card has no key ${odd.map((k) => `'${k}'`).join(', ')} (keys: ${CARD_KEYS.join(', ')})`);
  return `{\n${CARD_KEYS.filter((k) => card[k] !== undefined).map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(card[k])}`).join(',\n')}\n}\n`;
}

const cap = (/** @type {string} */ id) => id[0].toUpperCase() + id.slice(1);
/** A registry file: the world's loader (src/world/areas.js wraps it with the walk's extras). `said`: comment lines to keep above it. */
export function registryText(/** @type {string} */ id, said = '') {
  return `${said ? `${said}\n` : ''}// In the world registry (docs/new-world.md): src/world/areas.js loads the world with this file, and ?${id}=1 starts a solo walk there (src/devworlds.js).
export default () => Promise.all([import('../${id}.js'), import('../${id}stages.js').then((s) => s.load${cap(id)}Stages())]).then(([w]) => w);
`;
}
/** A winter file: `lines` are its comment and export lines (STRINGS, TREE_LIGHTS_NONE). */
export const winterText = (/** @type {string} */ id, /** @type {string[]} */ lines) => `// '${id}' at Winter Lights (src/world/holidayspots.js reads this folder; the FORMAT of a string is written there).\n${lines.join('\n')}\n`;

/** The .js names in a folder, without the extension, sorted ([] when the folder is not there). */
function names(/** @type {string} */ dir, /** @type {string} */ ext) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length)).sort();
}

/** Every world's card, sorted by id: [{ id, card, text }]. */
export function readCards(root = ROOT) {
  return names(join(root, CARD_DIR), '.json').map((id) => {
    const text = readFileSync(join(root, CARD_DIR, `${id}.json`), 'utf8');
    return { id, card: JSON.parse(text), text };
  });
}
/** One world's card, or null. */
export function readCard(/** @type {string} */ id, root = ROOT) {
  const p = join(root, CARD_DIR, `${id}.json`);
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
}
/** The manifest: every card's row, sorted by id. */
export const worldRows = (root = ROOT) => readCards(root).map((c) => c.card.row);
/** The ids of the worlds in the registry (src/world/registry/<id>.js), sorted. */
export const registryIds = (root = ROOT) => names(join(root, REGISTRY_DIR), '.js');
/** AREA_ENTRY_MODULES' lines for the registry's worlds (one download each: the builder module). src/world/areas.js makes the same in the game. */
export const registryEntryModules = (root = ROOT) => Object.fromEntries(registryIds(root).map((id) => [id, Object.freeze([`src/world/${id}.js`])]));
/** The cards' editions lines (features/editions.json keeps the rest). */
export const cardEditions = (root = ROOT) => readCards(root).filter((c) => c.card.edition).map((c) => c.card.edition);
/** The cards' STAGED_AREAS rows (scripts/buildjson.mjs), each { id, label, stageCeiling, totalCeiling, stages: [entry, label, files][] } (a stage's note stays on the card). */
export const cardStagedAreas = (root = ROOT) => readCards(root).filter((c) => c.card.staged).map(({ id, card: { staged } }) => ({
  id, label: staged.label, stageCeiling: staged.stageCeiling, totalCeiling: staged.totalCeiling,
  stages: staged.stages.map((/** @type {[string, string, string[], string?]} */ [entry, label, files]) => [entry, label, files]),
}));
/** The cards' build-count rows (test/fixtures/area-budgets.json keeps the rest), as { name, meshes, casters, triangles, note }. */
export const cardBudgets = (root = ROOT) => readCards(root).filter((c) => c.card.budget).map(({ id, card: { budget } }) => ({ name: id, ...budget }));
