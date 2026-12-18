// =============================================================================
// PLACE JOBS: THE RECIPE SCHEMA AND ITS CHECKER (pure core, task 1). No THREE, no DOM, no imports from the rest of the game.
// A job is plain data: a premise, 3 to 5 steps, an ending. The kids never read a step; every step shows itself with a picture, a sound or a cat.
// validateJob(job) returns one plain sentence per problem, each naming its field; an empty list means the recipe is good.
// Only the options a step could never finish without are checked here (search items, repeat order, carry item); the rest belong to the step machines.
// =============================================================================

export const STEP_KINDS = ['listen', 'reach', 'sneak', 'follow', 'lead', 'carry', 'search', 'repeat', 'hunt', 'wade'];
// Kinds that can fail, so they must say where the cat is put back (retry).
export const RETRY_KINDS = ['reach', 'sneak', 'follow', 'hunt'];
// Metres: how far away a handoff may be seen, or heard when it has a sound.
export const SIGHT_RANGE = 30;
export const HEAR_RANGE = 45;
// No words on a step: the pictures do the talking.
export const BANNED_STEP_KEYS = ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption'];
// One source for the job id shape (the save sanitiser imports this too).
// (a copy of jobid.js's pattern: that file is start-up code, and this lazy chunk must not import it)
export const JOB_ID_RE = /^[a-z]+-[a-z0-9-]{1,20}$/;

// The things a carry step can carry (src/jobs/itemmeshes.js draws each and names it in jobwords).
export const ITEM_KINDS = ['sardine', 'key', 'kitten', 'mouse', 'fish', 'sea-glass', 'camera',
  'seedbag', 'sandwich', 'pin', 'chick', 'cheese', 'toymouse', 'flag', 'glasses', 'kite', 'hat', 'egg', 'gingerbread', 'parrotchick', 'batpup', 'duckling', 'frog', 'lamp', 'parcel'];

const ACTS = ['look', 'call', 'stand', 'pace', 'walkTo', 'peek', 'flee', 'show', 'sit'];

/** @typedef {Record<string, unknown>} Loose */
const num = /** @type {(n: unknown) => n is number} */ ((n) => typeof n === 'number' && Number.isFinite(n));
const str = /** @type {(s: unknown) => s is string} */ ((s) => typeof s === 'string' && s.trim().length > 0);
const isObj = /** @type {(o: unknown) => o is Loose} */ ((o) => o !== null && typeof o === 'object' && !Array.isArray(o));

function oneGrapheme(/** @type {unknown} */ s) {
  if (typeof s !== 'string' || !s) return false;
  return [...new Intl.Segmenter().segment(s)].length === 1;
}

function checkCue(/** @type {unknown} */ cue, /** @type {string} */ name, /** @type {string[]} */ out) {
  if (!isObj(cue)) { out.push(`${name} must be an object with a sight part`); return; }
  if (!str(cue.sight)) out.push(`${name}.sight must be a non-empty string`);
  if (!isObj(cue.at) || !num(cue.at.x) || !num(cue.at.z) || (cue.at.y !== undefined && !num(cue.at.y))) out.push(`${name}.at needs a finite x and z`);
  if (cue.sound !== undefined && !str(cue.sound)) out.push(`${name}.sound must be a non-empty string when present`);
  if (cue.soundAt !== undefined && !(isObj(cue.soundAt) && num(cue.soundAt.x) && num(cue.soundAt.z))) out.push(`${name}.soundAt needs a finite x and z when present`);
  if (cue.actor !== undefined) {
    const a = cue.actor;
    if (!isObj(a) || !str(a.who)) out.push(`${name}.actor.who must be a non-empty string`);
    else {
      if (!ACTS.includes(/** @type {string} */ (a.act))) out.push(`${name}.actor.act must be one of ${ACTS.join(', ')}`);
      if (a.to !== undefined && (!isObj(a.to) || !num(a.to.x) || !num(a.to.z))) out.push(`${name}.actor.to needs a finite x and z`);
    }
  }
}

// step.fx, handoff.fx and beacon.fx: lists of step-effect names (registerStepFx in kindslive.js; a name nobody registered is skipped at run time).
function checkFx(/** @type {unknown} */ list, /** @type {string} */ name, /** @type {string[]} */ out) {
  if (list !== undefined && !(Array.isArray(list) && list.every(str))) out.push(`${name} must be a list of non-empty strings when present`);
}

function checkStep(/** @type {unknown} */ s, /** @type {number} */ i, /** @type {{ where?: unknown } | null} */ prev, /** @type {string[]} */ out) {
  const n = `steps[${i}]`;
  if (!isObj(s)) { out.push(`${n} must be an object`); return; }
  for (const k of BANNED_STEP_KEYS) if (Object.prototype.hasOwnProperty.call(s, k)) out.push(`${n} may not carry a "${k}" key (pictures only, no words)`);
  if (!STEP_KINDS.includes(/** @type {string} */ (s.kind))) out.push(`${n}.kind must be one of ${STEP_KINDS.join(', ')}`);
  for (const part of ['handoff', 'beacon']) {
    const cue = s[part];
    if (!isObj(cue)) continue;
    for (const k of BANNED_STEP_KEYS) {
      if (Object.prototype.hasOwnProperty.call(cue, k)) out.push(`${n}.${part} may not carry a "${k}" key (pictures only, no words)`);
      if (isObj(cue.actor) && Object.prototype.hasOwnProperty.call(cue.actor, k)) out.push(`${n}.${part}.actor may not carry a "${k}" key (pictures only, no words)`);
    }
  }
  const w = s.where;
  if (!isObj(w) || !num(w.x) || !num(w.z) || !num(w.r) || w.r <= 0 || (w.y !== undefined && !num(w.y))) out.push(`${n}.where needs finite x, z and r above 0`);
  checkCue(s.handoff, `${n}.handoff`, out);
  checkCue(s.beacon, `${n}.beacon`, out);
  checkFx(s.fx, `${n}.fx`, out);
  if (isObj(s.handoff)) checkFx(s.handoff.fx, `${n}.handoff.fx`, out);
  if (isObj(s.beacon)) checkFx(s.beacon.fx, `${n}.beacon.fx`, out);
  const t = s.notice;
  if (!isObj(t) || !num(t.x) || !num(t.y) || !num(t.z)) out.push(`${n}.notice needs finite x, y and z`);
  if (!str(s.state)) out.push(`${n}.state must be a non-empty string`);
  if (!oneGrapheme(s.stamp) || !/** @type {string} */ (s.stamp).trim()) out.push(`${n}.stamp must be exactly one picture`);
  if (!str(s.kidSays)) out.push(`${n}.kidSays must be a non-empty string`);
  if (RETRY_KINDS.includes(/** @type {string} */ (s.kind)) && !(isObj(s.retry) && num(s.retry.x) && num(s.retry.z))) out.push(`${n}.retry (x, z) is required for a ${s.kind} step`);
  else if (s.retry !== undefined && !(isObj(s.retry) && num(s.retry.x) && num(s.retry.z))) out.push(`${n}.retry needs a finite x and z`);
  if (s.kind === 'search' && !(Array.isArray(s.items) && s.items.length > 0 && s.items.every((/** @type {unknown} */ p) => isObj(p) && num(p.x) && num(p.z)))) out.push(`${n}.items must be a non-empty list of {x, z} for a search step`);
  if (s.kind === 'repeat' && !(Array.isArray(s.order) && s.order.length > 0 && s.order.every((/** @type {number} */ v) => Number.isInteger(v) && v >= 0))) out.push(`${n}.order must be a non-empty list of whole numbers (0 or more) for a repeat step`);
  if (s.kind === 'carry' && !str(s.item)) out.push(`${n}.item must be a non-empty string for a carry step`);
  if (s.holding !== undefined && (s.kind !== 'reach' || !str(s.holding))) out.push(`${n}.holding must be a non-empty item id, on a reach step only`);
  if (s.grab !== undefined && (s.kind !== 'carry' || typeof s.grab !== 'boolean')) out.push(`${n}.grab must be true or false, on a carry step only`);
  if (s.kind === 'carry' || (s.kind === 'reach' && s.holding !== undefined)) {
    if (!(isObj(s.itemAt) && num(s.itemAt.x) && num(s.itemAt.z))) out.push(`${n}.itemAt needs a finite x and z (where the item lies)`);
    if (!ITEM_KINDS.includes(/** @type {string} */ (s.itemKind))) out.push(`${n}.itemKind must be one of ${ITEM_KINDS.join(', ')}`);
  }
  // The next handoff must be seen (or heard) from where the last step ended.
  if (prev && isObj(prev.where) && isObj(s.handoff) && isObj(s.handoff.at) && num(prev.where.x) && num(prev.where.z) && num(s.handoff.at.x) && num(s.handoff.at.z)) {
    const range = str(s.handoff.sound) ? HEAR_RANGE : SIGHT_RANGE;
    const d = Math.hypot(s.handoff.at.x - prev.where.x, s.handoff.at.z - prev.where.z);
    if (d > range) out.push(`${n}.handoff is ${d.toFixed(1)} m from the end of the last step (limit ${range} m)`);
  }
}

export function validateJob(/** @type {unknown} */ job) {
  /** @type {string[]} */ const out = [];
  if (!isObj(job)) return ['job must be an object'];
  if (typeof job.id !== 'string' || !JOB_ID_RE.test(job.id)) out.push('id must be lower-case, like "docks-lost-kitten" (place, a dash, up to 20 more characters)');
  else if (!str(job.place) || !job.id.startsWith(`${job.place}-`)) out.push(`id must start with the place and a dash ("${job.place}-")`);
  if (!str(job.place)) out.push('place must be a non-empty string');
  if (!str(job.icon)) out.push('icon must be a non-empty string');
  if (!str(job.premise)) out.push('premise must be a non-empty string');
  if (!str(job.finish)) out.push('finish must be a non-empty string');
  if (!str(job.ending)) out.push('ending must be a non-empty string');
  if (!Array.isArray(job.glimpse) || job.glimpse.length < 1 || job.glimpse.length > 3) out.push('glimpse needs 1 to 3 stops');
  else job.glimpse.forEach((/** @type {unknown} */ g, /** @type {number} */ i) => {
    if (!isObj(g) || !['x', 'y', 'z', 'lookX', 'lookY', 'lookZ'].every((k) => num(g[k]))) out.push(`glimpse[${i}] needs finite x, y, z, lookX, lookY, lookZ`);
  });
  if (job.cast !== undefined && !(Array.isArray(job.cast) && job.cast.every((/** @type {unknown} */ a) => isObj(a) && str(a.who)))) out.push('cast must be a list of actor specs, each with a who, when present');
  if (job.needs !== undefined && !(Array.isArray(job.needs) && job.needs.every(str))) out.push('needs must be a list of non-empty strings when present');
  if (!Array.isArray(job.steps) || job.steps.length < 3 || job.steps.length > 5) out.push('steps needs 3 to 5 steps');
  else job.steps.forEach((/** @type {unknown} */ s, /** @type {number} */ i) => checkStep(s, i, i > 0 ? /** @type {Loose[]} */ (job.steps)[i - 1] : null, out));
  return out;
}
