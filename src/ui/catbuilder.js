// The "make your own cat" screen: a draft reducer, a model and escaped markup.
// DOM-free and THREE-free; the controller wires the data-cb-* hooks.

import {
  COATS, MARKS, EYES, PATTERNS, FURS, SCARS, PERSONALITY_CHOICES, CUSTOM_PERSONALITIES,
  SIZE, DEFAULT_LOOK, DEFAULT_PERSONALITY, SCARS_MAX, sanitizeLook, presetFor, lookKey, lookScars, scarFits,
} from '../customcats.js';
import { validPetName } from '../net.js';
import { CAT_BLURBS } from './catblurbs.js';
import { escapeHtml } from '../game/util.js';

const NAME_MAX = 16;
const TABLES = { coat: COATS, marks: MARKS, eyes: EYES };
const LISTS = { pattern: PATTERNS, fur: FURS, scar: SCARS };

const fields = (/** @type {string} */ name, /** @type {string} */ personality, /** @type {unknown} */ look) => ({ name, personality, look: sanitizeLook(look) });

/** @returns {import('../types/ui-dressing.js').Builder} */
export function newBuilder() {
  const f = fields('', DEFAULT_PERSONALITY, DEFAULT_LOOK);
  return { mode: 'new', id: null, start: f, draft: { ...f }, confirmLeave: false };
}

export function editBuilder(/** @type {{ id?: string, name?: string, personality?: string, look?: unknown } | null | undefined} */ cat) {
  const f = fields(String(cat?.name ?? '').slice(0, NAME_MAX), Object.hasOwn(CUSTOM_PERSONALITIES, /** @type {string} */ (cat?.personality)) ? /** @type {import('../types/save.js').CustomCat} */ (cat).personality : DEFAULT_PERSONALITY, cat?.look);
  return { mode: 'edit', id: cat?.id ?? null, start: f, draft: { ...f }, confirmLeave: false };
}

const withDraft = (/** @type {import('../types/ui-dressing.js').Builder} */ b, /** @type {Partial<import('../types/ui-dressing.js').CatDraft>} */ patch) => ({ ...b, draft: { ...b.draft, ...patch }, scarFull: false });

// The scar row is tick-on / tick-off chips, up to three (multi-scars). 'none' clears all; a fourth is refused
// (b.scarFull, shown as a gentle note) and never bumps the oldest pick; nick and tip (one ear edge) swap.
function toggleScar(/** @type {import('../types/ui-dressing.js').Builder} */ b, /** @type {string} */ id) {
  const { scar, moreScars, ...rest } = b.draft.look;
  const have = lookScars(b.draft.look);
  /** @type {string[]} */
  let next;
  if (id === 'none') next = [];
  else if (have.includes(id)) next = have.filter((x) => x !== id);
  else if (id === 'tip' && have.includes('nick')) next = have.map((x) => (x === 'nick' ? 'tip' : x));
  else if (id === 'nick' && have.includes('tip')) next = have.map((x) => (x === 'tip' ? 'nick' : x));
  else if (have.length >= SCARS_MAX) return b.scarFull ? b : { ...b, scarFull: true };
  else if (scarFits(id, have)) next = [...have, id];
  else return b;
  if (next.length === have.length && next.every((x, i) => x === have[i])) return b;
  const look = next.length ? { ...rest, scar: next[0], ...(next.length > 1 && { moreScars: next.slice(1) }) } : rest;
  return { ...withDraft(b, { look }), scarFull: false };
}

export function reduceBuilder(/** @type {import('../types/ui-dressing.js').Builder} */ b, /** @type {import('../types/ui-dressing.js').BuilderAction | null | undefined} */ action) {
  if (!action || typeof action !== 'object') return b;
  const { draft } = b;
  switch (action.type) {
    case 'pick': {
      const { field, value } = /** @type {{ field: string, value?: unknown }} */ (action);
      if (typeof value !== 'string') return b;
      const ok = Object.hasOwn(TABLES, field) ? Object.hasOwn(TABLES[/** @type {keyof typeof TABLES} */ (field)], value)
        : Object.hasOwn(LISTS, field) ? LISTS[/** @type {keyof typeof LISTS} */ (field)].some((p) => p[0] === value) : false;
      if (field === 'scar') return ok ? toggleScar(b, value) : b;
      if (!ok || (draft.look[/** @type {keyof import('../types/save.js').CatLook} */ (field)] ?? 'none') === value) return b;
      return withDraft(b, { look: { ...draft.look, [field]: value } });
    }
    case 'personality':
      if (typeof action.value !== 'string' || !Object.hasOwn(CUSTOM_PERSONALITIES, action.value) || draft.personality === action.value) return b;
      return withDraft(b, { personality: action.value });
    case 'size': {
      if (typeof action.value !== 'number') return b;
      const size = sanitizeLook({ ...draft.look, size: action.value }).size;
      return size === draft.look.size ? b : withDraft(b, { look: { ...draft.look, size } });
    }
    case 'name': {
      if (typeof action.value !== 'string') return b;
      const name = action.value.slice(0, NAME_MAX);
      return name === draft.name ? b : withDraft(b, { name });
    }
    case 'ask-leave': return b.confirmLeave ? b : { ...b, confirmLeave: true };
    case 'stay': return b.confirmLeave ? { ...b, confirmLeave: false } : b;
    default: return b;
  }
}

export function isDirty(/** @type {import('../types/ui-dressing.js').Builder} */ b) {
  return lookKey(b.draft.look) !== lookKey(b.start.look) || b.draft.name !== b.start.name || b.draft.personality !== b.start.personality;
}

const hexCss = (/** @type {number} */ n) => `#${n.toString(16).padStart(6, '0')}`;
const swatches = (/** @type {string} */ field, /** @type {Readonly<Record<string, Readonly<import('../types/save.js').Swatch>>>} */ table) => Object.entries(table).map(([id, t]) => ({ id, label: t.label, hex: hexCss(t.hex) }));
const pills = (/** @type {readonly (readonly string[])[]} */ list) => list.map(([id, label]) => ({ id, label }));

export function buildBuilderModel(/** @type {import('../types/ui-dressing.js').Builder} */ b) {
  const { draft } = b;
  const look = draft.look;
  const marksNote = look.pattern === 'solid' ? 'Solid cats have no markings' : look.pattern === 'socks' ? 'Socks are always white' : '';
  const breed = presetFor(draft.personality);
  const rows = /** @type {import('../types/ui-dressing.js').BuilderRow[]} */ ([
    { key: 'coat', title: 'Coat colour', kind: 'swatch', options: swatches('coat', COATS), value: look.coat },
    { key: 'marks', title: 'Markings colour', kind: 'swatch', options: swatches('marks', MARKS), value: look.marks, dimmed: !!marksNote, note: marksNote },
    { key: 'pattern', title: 'Pattern', kind: 'pill', options: pills(PATTERNS), value: look.pattern },
    { key: 'fur', title: 'Fur', kind: 'pill', options: pills(FURS), value: look.fur },
    { key: 'scar', title: 'Scars', kind: 'pill', options: pills(SCARS), value: look.scar ?? 'none', values: lookScars(look).length ? lookScars(look) : ['none'], multi: true, note: b.scarFull ? 'Three scars is plenty. Tap one to take it off.' : '' },
    { key: 'eyes', title: 'Eyes', kind: 'swatch', options: swatches('eyes', EYES), value: look.eyes },
    { key: 'size', title: 'Size', kind: 'range', value: look.size },
    { key: 'personality', title: 'Personality', kind: 'personality', options: pills(PERSONALITY_CHOICES), value: draft.personality },
    { key: 'name', title: 'Name', kind: 'name', value: draft.name },
  ]);
  return {
    title: b.mode === 'edit' ? `Change ${b.start.name}` : 'Make your own cat',
    rows,
    marksDimmed: !!marksNote,
    marksNote,
    blurb: CAT_BLURBS[/** @type {keyof typeof CAT_BLURBS} */ (breed)],
    name: draft.name,
    nameValid: validPetName(draft.name),
    canDone: validPetName(draft.name),
    confirmLeave: b.confirmLeave,
    breed,
    look,
  };
}

const e = escapeHtml;

/** The name-idea chips (the names come from the lazy nameideas.js); empty until they are loaded. */
function ideasHtml(/** @type {string[] | undefined} */ ideas) {
  if (!Array.isArray(ideas) || !ideas.length) return '';
  return `<div class="cb-ideas" role="group" aria-label="Name ideas">${ideas.map((n) => `<button type="button" class="cb-idea" data-cb-idea="${e(n)}">${e(n)}</button>`).join('')}`
    + '<button type="button" class="cb-idea cb-idea-more" data-cb-more-ideas>More ideas</button></div>';
}

function rowBody(/** @type {import('../types/ui-dressing.js').BuilderRow} */ row, /** @type {import('../types/ui-dressing.js').BuilderViewModel} */ model) {
  if (row.kind === 'swatch') {
    return `<div class="cb-colours${row.dimmed ? ' dimmed' : ''}">${row.options.map((o) =>
      `<button class="cb-sw" data-cb-pick="${row.key}" data-cb-value="${e(o.id)}" aria-pressed="${o.id === row.value}" aria-label="${e(o.label)}" style="--sw:${e(o.hex)}"></button>`).join('')}</div>`
      + (row.note ? `<p class="cb-note">${e(row.note)}</p>` : '');
  }
  if (row.kind === 'pill') {
    return `<div class="cb-pills">${row.options.map((o) =>
      `<button class="cb-pill" data-cb-pick="${row.key}" data-cb-value="${e(o.id)}" aria-pressed="${(row.values ?? [row.value]).indexOf(o.id) >= 0}">${e(o.label)}</button>`).join('')}</div>`
      + (row.note ? `<p class="cb-note">${e(row.note)}</p>` : '');
  }
  if (row.kind === 'range') {
    return `<div class="cb-size"><span>Small</span><input type="range" data-cb-size min="${SIZE.MIN}" max="${SIZE.MAX}" step="${SIZE.STEP}" value="${row.value}" aria-label="Size"><span>Big</span></div>`;
  }
  if (row.kind === 'personality') {
    return `<div class="cb-pills">${row.options.map((o) =>
      `<button class="cb-pill" data-cb-personality="${e(o.id)}" aria-pressed="${o.id === row.value}">${e(o.label)}</button>`).join('')}</div>`
      + `<p class="cb-blurb">${e(model.blurb)}</p>`;
  }
  // TV mode: the name is a big button that opens the letter picker (a pad cannot type into a box); the box stays for a keyboard.
  const open = model.pickerLabel ? `<button type="button" class="cb-name-open" data-cb-name-open>${e(model.pickerLabel)}</button>` : '';
  return open + `<input type="text" data-cb-name value="${e(row.value)}" maxlength="${NAME_MAX}" autocomplete="off" autocapitalize="words" enterkeyhint="done" aria-label="Cat name">`
    + '<p class="cb-hint">Use 2 to 16 letters.</p>' + ideasHtml(model.ideas);
}

export const DONE_LABEL = 'Done, now dress it up →';
export const NEED_NAME_LABEL = 'Name your cat first ✏️';
export const doneLabel = (/** @type {boolean} */ canDone) => (canDone ? DONE_LABEL : NEED_NAME_LABEL);
// Done is never disabled: without a name it is dimmed (cb-done-wait) and a
// tap takes her to the name box (dressingroomview's pointAtName).
export const DONE_WAIT_CLASS = 'cb-done-wait';

export function renderBuilderHtml(/** @type {import('../types/ui-dressing.js').BuilderViewModel} */ model) {
  const rows = model.rows.map((r) => `<section class="cb-row" data-cb-row="${r.key}"><h3>${e(r.title)}</h3>${rowBody(r, model)}</section>`).join('');
  const leave = model.confirmLeave
    ? '<div class="cb-leave" role="alertdialog" aria-labelledby="cb-leave-q"><span id="cb-leave-q">Leave without saving?</span> <button data-cb-stay>Keep making my cat</button> <button data-cb-leave>Leave, don’t save</button></div>'
    : '';
  // Not now and Done share one solid band stuck to the bottom (.cb-foot)
  return `<div class="cb-head"><h2>${e(model.title)}</h2></div>`
    + rows
    + `<div class="cb-foot"><button data-cb-cancel>✕ Not now</button>`
    + `<button class="cb-done${model.canDone ? '' : ` ${DONE_WAIT_CLASS}`}" data-cb-done>${doneLabel(model.canDone)}</button></div>`
    + leave;
}
