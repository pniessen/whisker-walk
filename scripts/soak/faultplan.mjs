// Fault injection, the pure part (soak plan section 2 "Faults"): the list parser, the seeded scheduler, the
// expected-versus-unexpected outcome rules and a small ring for the last faults. No browser here; the runner
// (faults.mjs) and the page module (bot/faults.js) do the acting, test/soakfaults.test.js pins this file.
import { mulberry32 } from './rng.mjs';

export const FAULT_IDS = Object.freeze(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12']);
export const FAULT_NAMES = Object.freeze({
  F1: 'visibility', F2: 'resize', F3: 'context-loss', F4: 'reload-or-kill', F5: 'offline', F6: 'slow-network', F7: 'storage-full',
  F8: 'cloud-fails', F9: 'audio', F10: 'memory-pressure', F11: 'service-worker-update', F12: 'pad-disconnect',
});
// F11 runs from scripts/soak/swswap.mjs (it needs a server that deletes files); F8 needs the stub cloud.
export const SCHEDULED = Object.freeze(FAULT_IDS.filter((id) => id !== 'F11'));
export const NEEDS_STUB = Object.freeze(['F8']);
export const RESUME_WAIT_MS = 60e3;   // "Welcome back" within this after a reopen
export const RESUME_NOTES_MS = 10e3;  // no frame notes within this after the walk is back
export const GL_RELOAD_GAP_MS = 60e3; // recovery.js RELOAD_GAP_MS: a second loss inside it gives the stuck notice
export const FAULT_RING = 20;
export const MIN_LOSS_GAP_MS = 90e3; // marathon profile: never two injected context losses closer than this (the game's stuck notice comes inside 60 s)

// "all" | "none" | "F1,F3,f4" -> ['F1','F3','F4'] in id order. hasStub: the run has a stub cloud (F8 allowed).
export function parseFaults(text, { hasStub = false } = {}) {
  const t = String(text ?? '').trim().toLowerCase();
  if (t === '' || t === 'none') return [];
  if (t === 'all') return SCHEDULED.filter((id) => hasStub || !NEEDS_STUB.includes(id));
  const out = new Set();
  for (const part of t.split(',')) {
    const id = part.trim().toUpperCase();
    if (!FAULT_IDS.includes(id)) throw new Error(`--faults is all, none or a list of ${FAULT_IDS.join(',')}, not "${part.trim()}"`);
    if (id === 'F11') throw new Error('F11 (service-worker update) runs on its own: node scripts/soak/swswap.mjs');
    if (NEEDS_STUB.includes(id) && !hasStub) throw new Error(`${id} needs the stub cloud: add --stub-port <port>`);
    out.add(id);
  }
  return FAULT_IDS.filter((id) => out.has(id));
}

const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
const tenth = (n) => Math.round(n * 10) / 10;

// The knobs of one fault, drawn from the stream. Always draws the same count per id, so a schedule never depends
// on what the game did. Durations are in seconds, scaled by `scale` (a smoke run uses 0.2).
export function drawParams(id, rnd, scale = 1) {
  const s = (lo, span) => tenth((lo + rnd() * span) * scale);
  switch (id) {
    case 'F1': return { holdS: s(5, 55), inPage: rnd() < 0.3 };
    case 'F2': return { kind: pick(rnd, ['burst', 'rotate']), n: 5, holdS: s(3, 12) };
    case 'F3': return { when: pick(rnd, ['walk', 'load', 'seated', 'home']), restoreS: tenth(0.5 + rnd() * 2.5) };
    case 'F4': return { mode: pick(rnd, ['reload', 'crash']), seated: rnd() < 0.5 };
    case 'F5': return { holdS: s(30, 90), across: rnd() < 0.5 };
    case 'F6': return { holdS: s(45, 75), kbps: 400, rttMs: 400 };
    case 'F7': return { holdS: s(10, 50) };
    case 'F8': return { holdS: s(20, 40), mode: pick(rnd, ['503', '401', 'stall']) };
    case 'F9': return { flips: 3 + Math.floor(rnd() * 6), spanS: s(5, 15) };
    case 'F10': return { which: pick(rnd, ['pressure', 'device', 'both']) };
    case 'F12': return { gapS: tenth(0.5 + rnd() * 4) };
    default: throw new Error(`no schedule for ${id}`);
  }
}

// The whole timetable for a run, from the seed alone: [{ n, atMs, id, params }]. atMs counts from the walk's start.
// rate: faults per minute on average (gaps are 0.5-1.5 times the mean). The same seed, list, rate and length give
// the same table, which is what a replay line relies on.
export function buildSchedule({ seed, faults, ratePerMin = 1, minutes = 5, scale = 1, firstAtS = 15, minLossGapMs = MIN_LOSS_GAP_MS }) {
  if (!faults?.length) return [];
  if (!(ratePerMin > 0)) throw new Error('the fault rate must be above 0');
  const rnd = mulberry32((seed ^ 0xfa17) >>> 0);
  const mean = 60e3 / ratePerMin;
  const end = minutes * 60e3;
  const out = [];
  let at = firstAtS * 1000 * scale + mean * rnd() * 0.5;
  let lastLossAt = -Infinity;
  while (at < end && out.length < 5000) {
    let id = pick(rnd, faults);
    if (id === 'F3' && at - lastLossAt < minLossGapMs) {
      const others = faults.filter((x) => x !== 'F3');
      if (others.length) id = others[Math.floor(rnd() * others.length)];
      else { at = lastLossAt + minLossGapMs; if (at >= end) break; } // only F3 listed: push it out to the gap
    }
    if (id === 'F3') lastLossAt = at;
    out.push({ n: out.length + 1, atMs: Math.round(at), id, params: drawParams(id, rnd, scale) });
    at += mean * (0.5 + rnd());
  }
  return out;
}

// ---- expected outcomes (plan section 3E) ------------------------------------------------------------
export const FATAL_AFTER_FAULT = Object.freeze(['walk-ended', 'stuck-error', 'stuck-gl-unexpected', 'resume-failed']);

// What a page shows after a fault, as a record, or null when all is well.
//   o: { walkEnded, stuck: null|'gl'|'error', lastLossAgoMs: ms since the previous F3 (null: none) }
// A stuck notice about the pictures right after a context loss is the designed answer to a SECOND loss inside
// the reload gap; the same notice with no loss just before is a build problem. The Oops card is never excused.
export function classifyOutcome(o) {
  if (o.walkEnded) return { kind: 'walk-ended', fatal: true, message: 'the Oops card showed after a fault' };
  if (o.stuck === 'gl') {
    if (o.lastLossAgoMs !== null && o.lastLossAgoMs !== undefined && o.lastLossAgoMs <= GL_RELOAD_GAP_MS) {
      return { kind: 'expected-stuck', fatal: false, message: 'a second context loss within 60 s gave the stuck notice (designed)' };
    }
    return { kind: 'stuck-gl-unexpected', fatal: true, message: 'the pictures-stopped notice showed with no context loss just before' };
  }
  if (o.stuck === 'error') return { kind: 'stuck-error', fatal: true, message: 'the "Something went wrong" notice showed (the loop stopped)' };
  return null;
}

// After a reopen (F4, the emulated kill): was the walk picked up?
//   r: { expected: a resume note existed, welcomeMs: ms until "Welcome back" or null, frameNotes: frame notes inside RESUME_NOTES_MS }
export function judgeResume(r) {
  if (!r.expected) return null;
  if (r.welcomeMs === null || r.welcomeMs === undefined || r.welcomeMs > RESUME_WAIT_MS) {
    return { kind: 'resume-failed', fatal: true, message: `no "Welcome back" within ${RESUME_WAIT_MS / 1000} s of the reopen` };
  }
  if (r.frameNotes > 0) return { kind: 'resume-failed', fatal: true, message: `${r.frameNotes} frame note(s) within ${RESUME_NOTES_MS / 1000} s of the resumed walk` };
  return null;
}

// A page navigation the harness did not ask for. windows: [untilMs] of reloads that are expected.
export const isExpectedReload = (now, windows) => windows.some((until) => now <= until);

// The last n entries (oldest first); the ring a crash record carries.
export function createRing(n = FAULT_RING) {
  const items = [];
  return { push(x) { items.push(x); if (items.length > n) items.shift(); }, list: () => items.slice(), get size() { return items.length; } };
}
