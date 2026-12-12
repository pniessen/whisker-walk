// Custom cats: the palette, the sanitisers and the bridge to the preset rows.
// DOM-free and THREE-free. Everything read from a save or the wire is repaired
// here, so the rest of the game can trust a Look.

/** @typedef {import('./types/save.js').State} State */
/** @typedef {import('./types/save.js').CatLook} CatLook */
/** @typedef {import('./types/save.js').CustomCat} CustomCat */
/** @typedef {import('./types/save.js').CatRole} CatRole */
/** @typedef {import('./types/save.js').Equipped} Equipped */
/** @typedef {import('./types/save.js').Swatch} Swatch */
/** @typedef {import('./types/save.js').ActiveCat} ActiveCat */
/** @typedef {import('./types/save.js').OwnRecord} OwnRecord */
/** @typedef {import('./types/save.js').OwnRole} OwnRole */
/** @typedef {import('./types/save.js').RoleFacts} RoleFacts */
/** @typedef {import('./types/save.js').CatProfileFields} CatProfileFields */
/** @typedef {import('./types/save.js').RenderedScar} RenderedScar */
import { validPetName } from './net.js';
import { PERSONALITIES } from './cat/brain.js';
import { walkedCatId } from './walkedcat.js';
import { roleOn } from './catroles.js';
import { sanitizeCatRole, isDefaultRole, effectiveRole, catWalks, totalWalks, roleScale, shownName, stepDue, pickableRoles } from './catrole.js';
import { rankStep, unseenRank } from './catranks.js';
import { longDryOn } from './longdryflag.js';

export const CUSTOM_IDS = Object.freeze(['mine1', 'mine2', 'mine3', 'mine4', 'mine5']);
export const CUSTOM_MAX = 5;
// Three slots are hers from the start; slots 4 and 5 are bought together,
// once, for MORE_SLOTS_PRICE paw points (state.moreCatSlots).
export const CUSTOM_BASE = 3;
export const MORE_SLOTS_PRICE = 30;
export const FALLBACK_NAME = 'My Cat';
export const DEFAULT_PERSONALITY = 'keenNose';

/** @param {Record<string, Swatch>} o @returns {Readonly<Record<string, Readonly<Swatch>>>} */
const table = (o) => Object.freeze(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Object.freeze(v)])));

export const COATS = table({
  ginger: { hex: 0xc8743a, belly: 0xeac39a, label: 'Ginger' },
  black: { hex: 0x2a2a30, belly: 0x3a3a42, label: 'Black' },
  cream: { hex: 0xf0ead8, belly: 0xf8f4e8, label: 'Cream' },
  brown: { hex: 0x9c7a4f, belly: 0xd8c39a, label: 'Brown tabby' },
  silver: { hex: 0xcfcfd4, belly: 0xe8e8ec, label: 'Silver' },
  seal: { hex: 0xe8dcc8, belly: 0xf2ead9, label: 'Seal cream' },
  bluegrey: { hex: 0x6b6f7a, belly: 0xa9adb6, label: 'Blue-grey' },
  apricot: { hex: 0xe3a86b, belly: 0xf4d4ac, label: 'Apricot' },
});
export const MARKS = table({
  chocolate: { hex: 0x7a3f1c, label: 'Chocolate' },
  black: { hex: 0x1c1c22, label: 'Black' },
  white: { hex: 0xf8f4e8, label: 'White' },
  seal: { hex: 0x4a3b32, label: 'Seal' },
  orange: { hex: 0xd88030, label: 'Orange' },
  grey: { hex: 0x8a8f9a, label: 'Grey' },
});
export const EYES = table({
  green: { hex: 0x4e9440, label: 'Green' },
  gold: { hex: 0xd8b830, label: 'Gold' },
  blue: { hex: 0x68a8d8, label: 'Blue' },
  copper: { hex: 0xc97a2a, label: 'Copper' },
});

/** @param {string[][]} a @returns {readonly (readonly string[])[]} */
const pairs = (a) => Object.freeze(a.map((p) => Object.freeze(p)));
/** @type {readonly (readonly string[])[]} */
export const PATTERNS = pairs([['solid', 'Solid'], ['stripes', 'Tabby stripes'], ['points', 'Pointed'], ['patches', 'Patches'], ['socks', 'White socks']]);
// Scars a child can give her cat (builder-scars, 2026-11-27): one small healed
// mark, always on the cat's right. 'none' is the default and is never saved.
/** @type {readonly (readonly string[])[]} */
export const SCARS = pairs([['none', 'No scar'], ['nose', 'Nose scratch'], ['brow', 'Over the eye'], ['cheek', 'Cheek scratch'], ['nick', 'Nicked ear'], ['tip', 'Torn ear tip']]);
/** @type {readonly (readonly string[])[]} */
export const FURS = pairs([['short', 'Short'], ['fluffy', 'Fluffy'], ['long', 'Long-haired']]);
/** @type {readonly (readonly string[])[]} */
export const PERSONALITY_CHOICES = pairs([['keenNose', 'Keen nose'], ['chaser', 'Chaser'], ['pouncer', 'Pouncer'], ['napper', 'Napper'], ['fearless', 'Fearless'], ['steady', 'Steady']]);
/** @type {Readonly<Record<string, string>>} */
export const CUSTOM_PERSONALITIES = Object.freeze({
  keenNose: 'tabby', chaser: 'siamese', napper: 'persian', fearless: 'black', pouncer: 'calico', steady: 'mainecoon',
});
export const SIZE = Object.freeze({ MIN: 0.85, MAX: 1.15, STEP: 0.05 });
export const TAIL_FLUFF = 1.3;
/** @type {Readonly<CatLook>} */
export const DEFAULT_LOOK = Object.freeze({ coat: 'ginger', marks: 'chocolate', pattern: 'stripes', fur: 'short', eyes: 'green', size: 1 });

/** @param {unknown} x @returns {x is Record<string, unknown>} */
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
/** @param {unknown} o @param {string} k @returns {unknown} */
const own = (o, k) => isObj(o) && Object.hasOwn(o, k) ? o[k] : undefined;
/** @template {string | null} F @param {unknown} v @param {(v: string) => boolean} has @param {F} fallback @returns {string | F} */
const pick = (v, has, fallback) => (typeof v === 'string' && has(v) ? v : fallback);

// Up to three scars (multi-scars, 2026-12-06): `scar` is the first, `moreScars` the other one or two.
export const SCARS_MAX = 3;
/** The two ear scars share one edge, so they never go together. @param {string} a @param {string} b */
const sameEdge = (a, b) => (a === 'nick' && b === 'tip') || (a === 'tip' && b === 'nick');
/** Can `id` join `have` (known, new, no clash, room)? @param {string} id @param {readonly string[]} have */
export const scarFits = (id, have) => have.length < SCARS_MAX && id !== 'none' && SCARS.some((p) => p[0] === id) && !have.includes(id) && !have.some((h) => sameEdge(h, id));
/** The extra scars after the first, cleaned in order: a later repeat, clash, stranger or fourth is dropped. @param {unknown} raw @param {string} first @returns {string[]} */
function cleanMoreScars(raw, first) {
  if (!Array.isArray(raw)) return [];
  const have = [first];
  for (let i = 0; i < Math.min(raw.length, 8); i++) if (typeof raw[i] === 'string' && scarFits(raw[i], have)) have.push(raw[i]);
  return have.slice(1);
}
/** Every scar of a look, first to last. @param {{ scar?: string, moreScars?: readonly string[] } | null | undefined} look @returns {string[]} */
export const lookScars = (look) => (look?.scar ? [look.scar, ...(look.moreScars ?? [])] : []);

/** @param {unknown} raw @returns {CatLook} */
export function sanitizeLook(raw) {
  const coat = pick(own(raw, 'coat'), (v) => Object.hasOwn(COATS, v), DEFAULT_LOOK.coat);
  const marks = pick(own(raw, 'marks'), (v) => Object.hasOwn(MARKS, v), DEFAULT_LOOK.marks);
  const eyes = pick(own(raw, 'eyes'), (v) => Object.hasOwn(EYES, v), DEFAULT_LOOK.eyes);
  const pattern = pick(own(raw, 'pattern'), (v) => PATTERNS.some((p) => p[0] === v), DEFAULT_LOOK.pattern);
  const fur = pick(own(raw, 'fur'), (v) => FURS.some((p) => p[0] === v), DEFAULT_LOOK.fur);
  const scar = pick(own(raw, 'scar'), (v) => v !== 'none' && SCARS.some((p) => p[0] === v), null);
  const more = scar ? cleanMoreScars(own(raw, 'moreScars'), scar) : [];
  const s = own(raw, 'size');
  const size = typeof s === 'number' && Number.isFinite(s)
    ? Math.round(Math.min(SIZE.MAX, Math.max(SIZE.MIN, s)) * 20) / 20
    : DEFAULT_LOOK.size;
  // additive: an unscarred look stays exactly the six keys it always was, a one-scar look the seven
  if (!scar) return { coat, marks, pattern, fur, eyes, size };
  return more.length ? { coat, marks, pattern, fur, eyes, size, scar, moreScars: more } : { coat, marks, pattern, fur, eyes, size, scar };
}

/** @param {unknown} raw @returns {CustomCat[]} */
export function sanitizeCustomCats(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  const n = Math.min(raw.length, 32);
  for (let i = 0; i < n && out.length < CUSTOM_MAX; i++) {
    const c = raw[i];
    if (!isObj(c)) continue;
    const id = own(c, 'id');
    if (typeof id !== 'string' || !CUSTOM_IDS.includes(id) || seen.has(id)) continue;
    seen.add(id);
    const name = own(c, 'name');
    const personality = own(c, 'personality');
    const cat = {
      id,
      name: validPetName(name) ? name : FALLBACK_NAME,
      personality: typeof personality === 'string' && Object.hasOwn(CUSTOM_PERSONALITIES, personality) ? personality : DEFAULT_PERSONALITY,
      look: sanitizeLook(own(c, 'look')),
    };
    // additive (catrole.js): a cat at the default role carries no field, so an old save is unchanged
    const role = sanitizeCatRole(own(c, 'catRole'));
    if (!isDefaultRole(role)) cat.catRole = role;
    out.push(cat);
  }
  return out;
}


export { walkedCatId };

/** @param {unknown} personality @returns {string} */
export function presetFor(personality) {
  return typeof personality === 'string' && Object.hasOwn(CUSTOM_PERSONALITIES, personality) ? CUSTOM_PERSONALITIES[personality] : 'tabby';
}

/** @param {unknown} look @returns {Readonly<Record<string, any>>} */
export function lookToStyle(look) {
  const l = sanitizeLook(look);
  const accent = MARKS[l.marks].hex;
  const s = { base: COATS[l.coat].hex, belly: COATS[l.coat].belly, accent, scale: l.size, eyeColor: EYES[l.eyes].hex };
  // A striped cat wears the tabby's letter M on her forehead (model.js, polish-faces).
  if (l.pattern === 'stripes') { s.stripes = true; s.headStripes = 'M'; }
  else if (l.pattern === 'points') s.points = true;
  else if (l.pattern === 'patches') { s.patches = true; s.patch2 = accent; s.headPatch = accent; }
  else if (l.pattern === 'socks') { s.socks = true; s.chin = true; s.bib = true; }
  if (l.scar) { s.scarMark = l.scar; if (l.moreScars) s.scarMarks = lookScars(l); }
  if (l.fur === 'fluffy') s.fluffy = true;
  else if (l.fur === 'long') { s.fluffy = true; s.tufts = true; s.tailFluff = TAIL_FLUFF; }
  return Object.freeze(s);
}

/** @param {unknown} look @returns {string} */
export function lookKey(look) {
  const l = sanitizeLook(look);
  return JSON.stringify({ coat: l.coat, marks: l.marks, pattern: l.pattern, fur: l.fur, eyes: l.eyes, size: l.size, ...(l.scar && { scar: l.scar }), ...(l.moreScars && { moreScars: l.moreScars }) });
}

/** @param {Partial<State> | null | undefined} state @returns {ActiveCat} */
export function activeCat(state) {
  const eq = state?.equipped;
  const cat = eq?.cat;
  const customId = eq?.custom;
  if (typeof customId === 'string') {
    const c = sanitizeCustomCats(state?.customCats).find((x) => x.id === customId);
    if (c) return { breed: presetFor(c.personality), look: c.look, name: c.name, custom: c.id };
  }
  const breed = typeof cat === 'string' && Object.hasOwn(PERSONALITIES, cat) ? cat : 'tabby';
  return { breed, look: null, name: state?.petName ?? '', custom: null };
}

// The name on her own walk tag: null for a ready-made cat (no tag), else the
// custom cat's name re-checked and clamped.
/** @param {Partial<State> | null | undefined} state @returns {string | null} */
export function ownTagName(state) {
  const a = activeCat(state);
  if (!a.custom) return null;
  return (validPetName(a.name) ? a.name : FALLBACK_NAME).slice(0, 16);
}

// Her made cat's record in the save with its cleaned role: { cat, stored, walks, step } or null for a
// ready-made cat. `walks` = this cat's own walks (the save's total less the total when she was made),
// `step` = her earned step, 0 kit to 2 warrior (catranks.js).
/** @param {Partial<State> | null | undefined} state @returns {OwnRecord | null} */
export function ownRecord(state) {
  const a = activeCat(state);
  if (!a.custom) return null;
  const cat = sanitizeCustomCats(state?.customCats).find((x) => x.id === a.custom);
  if (!cat) return null;
  const stored = sanitizeCatRole(cat.catRole);
  const walks = catWalks(totalWalks(state?.walks), stored);
  return { cat, stored, walks, step: rankStep(state, cat.id, walks) };
}

// What the special roles ask of her game: this cat's walks, a home group picked, her colony adopted.
/** @param {Partial<State> | null | undefined} state @param {number} walks @returns {RoleFacts} */
export function roleFacts(state, walks) {
  return { walks, homeGroup: typeof state?.clanPick?.mine === 'string', adopted: state?.clan?.adopted === true };
}

// The ready-made cat she walks, once ranks come from deeds (every owned cat has one then); else null.
/** @param {Partial<State> | null | undefined} state @returns {ActiveCat | null} */
function readyMade(state) {
  if (!longDryOn() || !state?.equipped) return null;
  const a = activeCat(state);
  return a.custom ? null : a;
}

// Her cat's role for this walk (catrole.js): { id, role, scale, name, stem }, or null for a ready-made
// cat while the Long Dry is off. A ready-made cat has a rank only: never a special role or a name
// ending, and she is never drawn smaller for it. Read-only.
/** @param {Partial<State> | null | undefined} state @returns {OwnRole | null} */
export function ownRole(state) {
  const rec = ownRecord(state);
  if (!rec) {
    const a = readyMade(state);
    return a ? { id: a.breed, role: effectiveRole(roleOn(state, a.breed), rankStep(state, a.breed)), scale: 1, name: a.name, stem: null } : null;
  }
  const { cat, stored, step } = rec;
  const role = effectiveRole(roleOn(state, cat.id), step);
  return { id: cat.id, role, scale: roleScale(role), name: shownName(/** @type {string} */ (ownTagName(state)), role, stored.stem), stem: stored.stem };
}

// The earned step whose card she has not seen: { id, step } (step 1 apprentice, 2 warrior) or null.
/** @param {Partial<State> | null | undefined} state @returns {{ id: string, step: number } | null} */
export function ownRoleStep(state) {
  const rec = ownRecord(state);
  const ready = rec ? null : readyMade(state);
  const id = rec ? rec.cat.id : ready?.breed;
  if (!id) return null;
  const step = rec ? stepDue(rec.stored, rec.step) : unseenRank(state, id);
  return step ? { id, step } : null;
}

// The special roles her made cat may be offered now (for the picker and for refusing a pick).
/** @param {Partial<State> | null | undefined} state @returns {string[]} */
export function ownPickable(state) {
  const rec = ownRecord(state);
  return rec ? pickableRoles(roleFacts(state, rec.walks)) : [];
}

// The one optional field her role adds to the room's profile: { role: <RANK_KEYS id> } for a cat
// with a role (ownRole), else {} (as any build before roles, which sends nothing).
/** @param {Partial<State> | null | undefined} state @returns {{ role?: string | null }} */
export function roleField(state) {
  const me = ownRole(state);
  return me ? { role: me.role } : {};
}

/** @param {unknown} accessories @returns {CatLook | null} */
export function wireLook(accessories) {
  const l = own(accessories, 'look');
  return isObj(l) ? sanitizeLook(l) : null;
}

// The key her cat's scars are filed under: the active custom cat's id, else the
// preset breed. Hagrid never scars, so he has no key.
/** @param {Partial<State> | null | undefined} state @returns {string | null} */
export function scarKey(state) {
  const a = activeCat(state);
  if (a.custom) return a.custom;
  return a.breed === 'hagrid' ? null : a.breed;
}

// `scars` are render entries [{ site, stage, side }]; they ride the wire only
// when there is one, so an unscarred profile is byte-identical to before.
/** @param {Partial<State> | null | undefined} state @param {RenderedScar[]} [scars] @returns {CatProfileFields} */
export function catProfileFields(state, scars = []) {
  const a = activeCat(state);
  const eq = state?.equipped ?? /** @type {Partial<Equipped>} */ ({});
  const accessories = {
    collar: eq.collar ?? null, head: eq.head ?? null, face: eq.face ?? null, neck: eq.neck ?? null,
    body: eq.body ?? null, back: eq.back ?? null, feet: eq.feet ?? null,
  };
  if (a.look) accessories.look = a.look;
  if (Array.isArray(scars) && scars.length > 0) accessories.scars = scars;
  return { breed: a.breed, accessories };
}
