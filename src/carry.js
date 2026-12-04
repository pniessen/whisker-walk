// =============================================================================
// The mouth — carry rules (v21 Stream 3b). Pure: no THREE, no DOM, no storage.
//
// A cat holds ONE thing at a time. Carrying is the stream's one required verb,
// and it pays nothing and records no feat: it only leaves traces. At the end of
// a walk, whatever is still held goes to the den as a keepsake, and anything the
// cat set down somewhere new (at least MOVED_MIN from where it started) leaves a
// private 'drop' mark in the area. The caller turns the result into marks via
// progression.js; this module only says which marks.
//
// Rain: carrying in falling rain loosens the grip. After RAIN_GRIP seconds of
// it the item slips (tickRain returns true once; the caller drops it). Dry
// spells do not reset the grip, so a cat dashing between shelters still loses
// the item eventually. Funny, recoverable, never a penalty.
// =============================================================================

export const RAIN_GRIP = 6; // seconds of carrying in falling rain before the item slips
export const MOVED_MIN = 1.5; // metres an item must move from its home to count as left somewhere

export function createMouth() {
  return { held: null, grip: 0, dropped: new Map() };
}

// pick(mouth, item) → true when the item is now held. Refuses (false) when the
// mouth is already full. Picking an item up again cancels its pending drop.
export function pick(mouth, item) {
  if (mouth.held) return false;
  if (!item || typeof item.id !== 'string') return false;
  // `job`: a job's own item (the Farm's straw hat). It is carried like any
  // other and leaves no mark: not in the den, not where it was put down.
  // `toy`: the found yarn ball (controls review, 2026-11-19), the same: a
  // plaything, never a keepsake, and nothing on the save.
  // `treat`: a Market stall's treat (ruling M6). Eaten, not kept: never a den
  // keepsake, never slips in rain, no put-it-down prompt, no drop mark.
  // `story`: a story's own thing (Pebble by the scruff, the pigeons' bell; src/stories/): a job item that also never
  // slips in rain and has no put-it-down prompt. The story takes it from her where it belongs.
  mouth.held = item.job ? { id: item.id, kind: item.kind, job: true, ...(item.story ? { story: true } : {}), label: item.label }
    : item.toy ? { id: item.id, kind: item.kind, toy: true }
      : item.treat ? { id: item.id, kind: item.kind, treat: true }
        : { id: item.id, kind: item.kind };
  mouth.grip = 0;
  mouth.dropped.delete(item.id);
  return true;
}

// drop(mouth, x, z, home) → the {id, kind} that was released, or null when
// nothing was held. `home` is {x, z}, where the item started; without one the
// item counts as unmoved.
export function drop(mouth, x, z, home) {
  const item = mouth.held;
  if (!item) return null;
  if (item.job || item.toy || item.treat) {
    mouth.held = null;
    mouth.grip = 0;
    return item.job ? { id: item.id, kind: item.kind, job: true, label: item.label }
      : item.toy ? { id: item.id, kind: item.kind, toy: true }
        : { id: item.id, kind: item.kind, treat: true };
  }
  const homeX = Number.isFinite(home?.x) ? home.x : x;
  const homeZ = Number.isFinite(home?.z) ? home.z : z;
  mouth.dropped.set(item.id, { kind: item.kind, x, z, homeX, homeZ });
  mouth.held = null;
  mouth.grip = 0;
  return { id: item.id, kind: item.kind };
}

// tickRain(mouth, dt, raining) → true exactly once, on the tick the grip
// reaches RAIN_GRIP. Only a held item in falling rain loosens it.
export function tickRain(mouth, dt, raining) {
  if (!mouth.held || mouth.held.treat || mouth.held.story || !raining) return false;
  if (!(dt > 0)) return false;
  const before = mouth.grip;
  mouth.grip = Math.min(RAIN_GRIP, before + dt);
  return before < RAIN_GRIP && mouth.grip >= RAIN_GRIP;
}

// eatHeld(mouth) → the {id, kind} eaten, or null. Clears a held treat (and only
// a treat): the munch, a moment after the grab.
export function eatHeld(mouth) {
  const item = mouth.held;
  if (!item || !item.treat) return null;
  mouth.held = null;
  mouth.grip = 0;
  return { id: item.id, kind: item.kind };
}

// walkEndMarks(mouth, area, now) → [{ area, mark }]. A held item becomes a
// 'den' mark (target area 'den', at the den's origin); each dropped item that
// moved at least MOVED_MIN from its home becomes a 'drop' mark in `area`.
export function walkEndMarks(mouth, area, now) {
  const out = [];
  if (mouth.held && !mouth.held.job && !mouth.held.toy && !mouth.held.treat) {
    out.push({
      area: 'den',
      mark: { kind: 'den', id: mouth.held.id, x: 0, z: 0, at: now, contested: false, item: mouth.held.kind },
    });
  }
  for (const [id, d] of mouth.dropped) {
    if (Math.hypot(d.x - d.homeX, d.z - d.homeZ) < MOVED_MIN) continue;
    out.push({
      area,
      mark: { kind: 'drop', id, x: d.x, z: d.z, at: now, contested: false, item: d.kind },
    });
  }
  return out;
}

// carryLabel(kind) → a plain-English name for a carry kind, for prompts and
// toasts ("E — pick up the toy mouse"). Anything unknown is a "thing".
const LABELS = Object.freeze({
  sock: 'sock',
  toymouse: 'toy mouse',
  leaf: 'leaf',
  stick: 'stick',
  pinecone: 'pine cone',
  acorn: 'acorn',
  shell: 'shell',
  driftwood: 'bit of driftwood',
  cap: "sailor's cap",
  rope: 'bit of rope',
  glove: 'glove',
  ribbon: 'ribbon',
  yarn: 'yarn ball',
  fishhead: 'fish head',
});

export function carryLabel(kind) {
  return typeof kind === 'string' && Object.hasOwn(LABELS, kind) ? LABELS[kind] : 'thing';
}
