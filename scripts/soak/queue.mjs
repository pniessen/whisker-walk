// The overnight queue, version 2. Pure: soak-night.mjs does the files and the Chrome.
//
// A night is a list of jobs. Each job carries
//   { id, class S|L|X|M, lane, gpu, angle, browser, build, profile, rung, faults[], places[], place, cat,
//     tv, throttle, couch, hiddenTab, audio, split, seed, minutes, cycle, mirrorOf? }
// Lanes and their shares come from scripts/soak/boxes.json (soak-plan-v2-gpu-rev2). Each lane gets a
// minutes budget of share x night, fills it with classes (M, X, L, then S), and the lanes are then
// interleaved so every prefix of the night is close to the shares too.
// The same (box, night key) always builds the same list, so a restart resumes it.
import { ALL_PLACES, PRESET_CATS } from './save.mjs';
import { PROFILES } from './profiles.mjs';
import { mulberry32 } from './rng.mjs';
import { TRANSIENT_HARNESS_KINDS } from './classify.mjs';
import { clampThrottle } from './box.mjs';

export const QUEUE_VERSION = 2;
export const CLASS_MINUTES = Object.freeze({ S: 4, L: 45, X: 60, M: 180 });
export const FAULT_IDS = Object.freeze(['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12']);
export const FAULT_PLACES = Object.freeze(['reef', 'moon', 'house', 'park', 'greenhouse']);
export const LEAK_SET = Object.freeze(['reef', 'moon', 'house']); // the X run's fixed set
export const LEAK_CYCLE_SECONDS = 240; // 60 minutes / at least 14 cycles
export const MAX_ATTEMPTS = 2;
export const HEAVY = Object.freeze({ reef: 3, moon: 3 }); // Reef and Moon weigh x3
export const RUNGS = Object.freeze([null, 0, 3, 5, 7]);
const CATS = Object.freeze([...PRESET_CATS, 'custom']);

// What each lane does with its minutes. Caps are per night; whatever is left is filled with S runs.
//   profiles: [name, weight]; faultPool: faults a run may carry; faultCount: how many per run
export const RECIPES = Object.freeze({
  A: { caps: { M: 1, X: 1, L: 3 }, profiles: [['ipad7', 6], ['desk', 4]], faultPool: ['F3', 'F10'], faultCount: 1, heavyOnly: ['L'], sFromHeavy: true },
  I: { caps: { X: 1, L: 2 }, profiles: [['desk', 5], ['ipad7', 3], ['phone', 1], ['tv', 1]], faultPool: FAULT_IDS, faultCount: 3, faultPlaces: true },
  C: { caps: {}, profiles: [['desk', 1]], faultPool: [], faultCount: 0, mirror: true, sFromHeavy: true },
  V: { caps: {}, profiles: [['desk', 1]], faultPool: [], faultCount: 0, sFromHeavy: true, onlyHeavy: true },
  R: { caps: { L: 3 }, profiles: [['desk', 6], ['tv', 2], ['ipad7', 2]], faultPool: [], faultCount: 0 },
  W: { caps: { L: 2 }, profiles: [['desk', 1]], faultPool: [], faultCount: 0, sFromHeavy: true },
});

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const pickWeighted = (rng, pairs) => {
  const total = pairs.reduce((n, [, w]) => n + w, 0);
  let x = rng() * total;
  for (const [v, w] of pairs) { x -= w; if (x < 0) return v; }
  return pairs[pairs.length - 1][0];
};
const pick = (rng, list) => list[Math.floor(rng() * list.length) % list.length];

export function placeWeights(places = ALL_PLACES) { return places.map((p) => [p, HEAVY[p] ?? 1]); }
const sample = (rng, pairs, n) => {
  const left = pairs.slice();
  const out = [];
  while (out.length < n && left.length) { const v = pickWeighted(rng, left); out.push(v); left.splice(left.findIndex(([p]) => p === v), 1); }
  return out;
};
const shuffled = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// One job for a lane. Everything random comes from `rng`, so the list is a pure function of the night.
function makeJob({ lane, def, cls, minutes, n, rng, builds, places, limits = null, fixedPlace = null }) {
  const recipe = RECIPES[lane.lane] ?? RECIPES.R;
  const profile = pickWeighted(rng, recipe.profiles);
  const heavy = cls === 'S' ? !!(recipe.onlyHeavy || (recipe.sFromHeavy && rng() < 0.85)) : cls === 'L' && (recipe.heavyOnly ?? []).includes('L');
  const pool = places ?? ALL_PLACES;
  const heavyPool = ['reef', 'moon'].filter((p) => pool.includes(p));
  let list;
  if (fixedPlace) list = [fixedPlace];
  else if (cls === 'X') list = LEAK_SET.filter((p) => pool.includes(p));
  else if (cls === 'M') list = shuffled(rng, pool);
  else if (cls === 'L') {
    const first = heavy && heavyPool.length ? heavyPool : sample(rng, placeWeights(pool), 1);
    list = [...new Set([pick(rng, first), ...sample(rng, placeWeights(pool), 3)])].slice(0, 3);
    if (list.length < 3 && pool.length >= 3) list = [...list, ...pool.filter((p) => !list.includes(p))].slice(0, 3);
  } else if (heavy && heavyPool.length) list = [pick(rng, heavyPool)];
  else if (recipe.faultPlaces && rng() < 0.5) list = [pick(rng, FAULT_PLACES.filter((p) => pool.includes(p)).length ? FAULT_PLACES.filter((p) => pool.includes(p)) : pool)];
  else list = sample(rng, placeWeights(pool), 1);
  if (!list.length) list = [pool[0]];

  const prof = PROFILES[profile];
  let rung = profile === 'ipad7' && lane.lane === 'A' ? 7 : pick(rng, RUNGS);
  if (profile === 'ipad7' && rung === null) rung = 7; // the bridge picks rung 7 itself; say it
  const throttle = clampThrottle(profile === 'ipad7' ? 6 : pickWeighted(rng, [[1, 6], [4, 2], [6, 1]]), limits); // the pick is drawn first, so the rest of the night's rng stream is the same with or without a ceiling
  void prof;
  let faults = [];
  // the leak-cycle runs (X) carry no faults, so a reload cannot muddy the slopes
  if (recipe.faultCount && cls !== 'X' && (cls !== 'S' || recipe.faultPlaces || lane.lane === 'A')) {
    const pool2 = recipe.faultPool.filter((f) => f !== 'F8' || builds.stub);
    const count = cls === 'M' || cls === 'L' ? Math.max(recipe.faultCount, Math.min(2, pool2.length)) : recipe.faultCount;
    faults = sample(rng, pool2.map((f) => [f, 1]), Math.min(count, pool2.length)).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  }
  if (faults.includes('F8') && faults.includes('F11')) faults = faults.filter((f) => f !== 'F11'); // different builds
  let build = builds.ios && (!builds.web || rng() < 0.4) ? 'ios' : 'web';
  if (faults.includes('F8') && builds.stub) build = 'stub';
  if (faults.includes('F11') && builds.web) build = 'web'; // the service worker swap only exists in the web build
  const seed = 1000 + Math.floor(rng() * 4e9) % 4e9;
  const job = {
    id: `${lane.lane}${String(n).padStart(2, '0')}-${cls}-${list[0]}-s${seed}`,
    class: cls, lane: lane.lane, gpu: lane.gpu, angle: lane.angle ?? null, browser: lane.browser ?? 'chrome', build, profile, rung, faults,
    places: list, place: list[0], cat: pick(rng, CATS), tv: profile === 'tv' ? 1 : 0, throttle, couch: rng() < 0.2 ? 1 : 0, hiddenTab: rng() < 0.25 ? 1 : 0,
    audio: rng() < 0.9 ? 'on' : 'off', split: rng() < 0.1 ? 1 : 0, seed, minutes, cycle: cls === 'X' ? LEAK_CYCLE_SECONDS : 0,
  };
  void def;
  return job;
}

// A lane's jobs for `budget` minutes. Classes in order M, X, L (within the caps and what is left), then S.
// first: places this lane soaks before anything else, one S run each (never-soaked worlds), as far as the budget goes.
export function laneJobs({ lane, budget, rng, builds, places, perRunS = CLASS_MINUTES.S, start = 0, limits = null, first = [] }) {
  const recipe = RECIPES[lane.lane] ?? RECIPES.R;
  const jobs = [];
  let left = budget;
  let n = start;
  const caps = { ...(recipe.caps ?? {}) };
  for (const fixedPlace of first) {
    if (left < perRunS) break;
    jobs.push(makeJob({ lane, cls: 'S', minutes: perRunS, n: ++n, rng, builds, places, limits, fixedPlace }));
    left -= perRunS;
  }
  for (const cls of ['M', 'X', 'L']) {
    let count = 0;
    while (count < (caps[cls] ?? 0) && left >= CLASS_MINUTES[cls] && !(cls === 'M' && left < CLASS_MINUTES.M + 60)) {
      jobs.push(makeJob({ lane, cls, minutes: CLASS_MINUTES[cls], n: ++n, rng, builds, places, limits }));
      left -= CLASS_MINUTES[cls]; count += 1;
    }
  }
  while (left >= 2) {
    const m = Math.min(perRunS, Math.round(left * 100) / 100);
    jobs.push(makeJob({ lane, cls: 'S', minutes: m, n: ++n, rng, builds, places, limits }));
    left -= m;
  }
  return jobs;
}

// Deals the never-soaked places to the lanes that walk on their own (not the mirror lane), in turn, each as far as its
// share of the night allows; a box with one lane gives that lane all of them. Pure.
export function dealFirst(firstPlaces, lanes, totalMin, perRunS) {
  const own = lanes.filter((l) => !(l.lane === 'C' || RECIPES[l.lane]?.mirror));
  const shareSum = lanes.reduce((n, l) => n + l.share, 0) || 1;
  const room = Object.fromEntries(own.map((l) => [l.lane, Math.floor((totalMin * l.share) / shareSum / perRunS)]));
  const out = Object.fromEntries(own.map((l) => [l.lane, []]));
  let i = 0;
  for (const p of firstPlaces) {
    for (let k = 0; k < own.length; k++) {
      const l = own[(i + k) % own.length].lane;
      if (out[l].length < room[l]) { out[l].push(p); i = (i + k + 1) % own.length; break; }
    }
  }
  return out;
}

// The whole night for one box. lanes: from adaptLanes. hours: the night's length; selfTestMinutes comes off the front.
// firstPlaces: never-soaked worlds, each soaked once (S class, perRunS minutes) before the night's other runs.
export function buildNight({ box, lanes, key, hours = 10, builds = { web: 'dist' }, places = null, perRunS = CLASS_MINUTES.S, selfTestMinutes = 0, limits = null, firstPlaces = [] }) {
  const totalMin = Math.max(0, hours * 60 - selfTestMinutes);
  const mine = dealFirst(firstPlaces, lanes, totalMin, perRunS);
  const shareSum = lanes.reduce((n, l) => n + l.share, 0) || 1;
  const byLane = {};
  let seq = 0;
  const order = ['A', 'I', 'R', 'W', 'V', 'C']; // C last: it mirrors A and I
  const sorted = lanes.slice().sort((a, b) => order.indexOf(a.lane) - order.indexOf(b.lane));
  for (const lane of sorted) {
    const rng = mulberry32(hashSeed(`${box}|${key}|${lane.lane}`));
    const budget = (totalMin * lane.share) / shareSum;
    if (lane.lane === 'C' || (RECIPES[lane.lane]?.mirror)) {
      byLane[lane.lane] = mirrorJobs({ lane, budget, rng, builds, places, perRunS, limits, sources: [...(byLane.A ?? []), ...(byLane.I ?? [])] });
    } else byLane[lane.lane] = laneJobs({ lane, budget, rng, builds, places, perRunS, limits, first: mine[lane.lane] ?? [] });
    seq += byLane[lane.lane].length;
  }
  void seq;
  return interleave(byLane, lanes);
}

// Lane C: a copy of the Reef and Moon S runs of the hardware lanes (same seed, place, cat, profile), on SwiftShader.
// What the mirrors do not fill is made up with S runs of its own.
export function mirrorJobs({ lane, budget, rng, builds, places, perRunS, sources, limits = null }) {
  const out = [];
  let left = budget;
  let n = 0;
  for (const s of sources) {
    if (left < 2) break;
    if (s.class !== 'S' || !HEAVY[s.place]) continue;
    const m = Math.min(s.minutes, left);
    out.push({ ...s, id: `${lane.lane}${String(++n).padStart(2, '0')}-S-${s.place}-s${s.seed}`, lane: lane.lane, gpu: lane.gpu, angle: lane.angle ?? null, browser: lane.browser ?? 'chrome', faults: [], build: s.build === 'stub' ? 'web' : s.build, minutes: m, mirrorOf: s.id });
    left -= m;
  }
  if (left >= 2) out.push(...laneJobs({ lane, budget: left, rng, builds, places, perRunS, start: n, limits }));
  return out;
}

// Smooth weighted round-robin: always the lane that is furthest behind its share (given minutes / share).
export function interleave(byLane, lanes) {
  const queues = Object.fromEntries(Object.entries(byLane).map(([k, v]) => [k, v.slice()]));
  const given = Object.fromEntries(lanes.map((l) => [l.lane, 0]));
  const share = Object.fromEntries(lanes.map((l) => [l.lane, l.share]));
  const out = [];
  for (;;) {
    const open = Object.keys(queues).filter((k) => queues[k].length);
    if (!open.length) break;
    open.sort((a, b) => given[a] / share[a] - given[b] / share[b] || a.localeCompare(b));
    const lane = open[0];
    const job = queues[lane].shift();
    given[lane] += job.minutes;
    out.push(job);
  }
  return out;
}

export const laneMinutes = (jobs) => jobs.reduce((m, j) => { m[j.lane] = (m[j.lane] ?? 0) + j.minutes; return m; }, {});

// ---- the queue file --------------------------------------------------------------------------------------
// { version, night, box, endAt, jobs, done: [ids], attempts: {id: n}, results: [...], skipped: [...], degraded: {lane: {...}} }
export function newQueue({ jobs, night, box, endAt }) {
  return { version: QUEUE_VERSION, night, box, endAt, jobs, done: [], attempts: {}, results: [], skipped: [], degraded: {} };
}

// A saved queue is reused only for the same box and night, with the same job ids; otherwise start over.
export function reuseQueue(saved, fresh) {
  if (!saved || saved.version !== QUEUE_VERSION || saved.night !== fresh.night || saved.box !== fresh.box || !Array.isArray(saved.jobs) || !Array.isArray(saved.done)) return fresh;
  const ids = new Set(fresh.jobs.map((j) => j.id));
  const same = saved.jobs.length === fresh.jobs.length && saved.jobs.every((j) => ids.has(j.id));
  return same ? { ...fresh, ...saved, endAt: saved.endAt ?? fresh.endAt } : fresh;
}

export function nextJob(queue) {
  const done = new Set(queue.done);
  return queue.jobs.find((j) => !done.has(j.id)) ?? null;
}

export function markDone(queue, id) {
  return { ...queue, done: queue.done.includes(id) ? queue.done : [...queue.done, id] };
}

// How many minutes the next run gets: the lesser of its slot and what is left of the night.
export function runMinutes({ perRun, msLeft }) {
  return Math.max(0, Math.min(perRun, msLeft / 60000));
}

// What to do after a soak.mjs child exits (exit codes: 0 clean, 3 fatal crash, 4 harness GL problem, 1 the soak itself failed).
//   0            done
//   3            repeat once with the same seed (repro 1/2, then 2/2); both are kept, the job is then done
//   4            retry once; the second time the lane's remaining jobs move to C (or are skipped) and the report shows red
//   1 or other   retry once; the second time the job is skipped and reported
// Returns { queue, action: 'done'|'repro'|'retry'|'skip'|'degrade', repro }
//   4 + display-asleep   no retry (the screen stays locked): the job counts as done-with-a-harness-problem; three of those in a row on a
//                        lane (any other result on that lane resets the count) move the lane's remaining jobs to software ('degrade-asleep')
export const ASLEEP_STREAK = 3;
export function recordResult(queue, job, { code, run = null, minutes = 0, harnessKind = null }) {
  const n = (queue.attempts[job.id] ?? 0) + 1;
  const attempts = { ...queue.attempts, [job.id]: n };
  const base = { id: job.id, lane: job.lane, attempt: n, code, run, minutes };
  let q = { ...queue, attempts };
  const asleep = { ...(queue.asleep ?? {}) };
  if (code === 4 && harnessKind === 'display-asleep') {
    asleep[job.lane] = (asleep[job.lane] ?? 0) + 1;
    q = { ...q, asleep, results: [...q.results, { ...base, harness: true, harnessKind }] };
    return { queue: markDone(q, job.id), action: asleep[job.lane] >= ASLEEP_STREAK && job.gpu !== 'software' ? 'degrade-asleep' : 'asleep', repro: null };
  }
  if (asleep[job.lane]) { delete asleep[job.lane]; q = { ...q, asleep }; } // a different result: the streak is broken
  if (code === 0) return { queue: markDone({ ...q, results: [...q.results, base] }, job.id), action: 'done', repro: null };
  if (code === 3) {
    const repro = `${n}/${MAX_ATTEMPTS}`;
    q = { ...q, results: [...q.results, { ...base, repro }] };
    return n < MAX_ATTEMPTS ? { queue: q, action: 'repro', repro } : { queue: markDone(q, job.id), action: 'done', repro };
  }
  if (code === 4 && !(harnessKind === null || TRANSIENT_HARNESS_KINDS.includes(harnessKind))) {
    // a harness kind that is not about the game and not a known transient: the same seed would only fail the same way. Next job, reported.
    q = { ...q, results: [...q.results, { ...base, harness: true, harnessKind }] };
    return { queue: markDone({ ...q, skipped: [...q.skipped, { id: job.id, lane: job.lane, reason: `harness problem ${harnessKind} (not retried)` }] }, job.id), action: 'skip-harness', repro: null };
  }
  if (code === 4) {
    q = { ...q, results: [...q.results, { ...base, harness: true, ...(harnessKind ? { harnessKind } : {}) }] };
    if (n < MAX_ATTEMPTS) return { queue: q, action: 'retry', repro: null };
    return { queue: markDone(q, job.id), action: 'degrade', repro: null };
  }
  q = { ...q, results: [...q.results, { ...base, harness: true }] };
  if (n < MAX_ATTEMPTS) return { queue: q, action: 'retry', repro: null };
  return { queue: markDone({ ...q, skipped: [...q.skipped, { id: job.id, lane: job.lane, reason: `harness error twice (exit ${code})` }] }, job.id), action: 'skip', repro: null };
}

// After a lane failed its GL check twice: its remaining jobs run on the software lane (C) when the box has one, else are skipped.
export function degradeLane(queue, lane, { reason, hasSoftware }) {
  const done = new Set(queue.done);
  const skipped = [...queue.skipped];
  const jobs = queue.jobs.map((j) => {
    if (j.lane !== lane || done.has(j.id)) return j;
    if (!hasSoftware) { done.add(j.id); skipped.push({ id: j.id, lane, reason: `lane ${lane} lost its GPU: ${reason}` }); return j; }
    return { ...j, lane: 'C', gpu: 'software', angle: null, movedFrom: lane };
  });
  return { ...queue, jobs, done: [...done], skipped, degraded: { ...queue.degraded, [lane]: { reason, to: hasSoftware ? 'C' : null } } };
}
