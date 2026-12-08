// Secret tunnels (docs/superpowers/specs/2026-12-07-teleport-doors-design.md, owner decisions 2026-12-06): four hidden ways
// between far places, behind ?tunnels=1. LAZY, in the teleport chunk (src/teleport.js imports it), so start-up carries only
// the four journal ids (src/tunnelpairs.js). It reuses the gates' machinery: a tunnel end is a row in a table of its own
// (TUNNEL_ENDS, never TELE_ENDS or GATEWAY_ENDS: nothing that reads the map's gates or the gates' cap of 8 can see one), the
// walk-on, the crossing card, and the room's ask/have/walk-on exchange are the gates' own.
//
// A tunnel is plugged until BOTH its places are hers. Awake, a small animal that lives there pops out of the hole the first
// time she is within CUE_REACH of it on a walk (once per walk, until she has crawled through); "Crawl in", a 1 s dark crawl,
// and she climbs out of the other end. One trip finds both ends: the pair's journal id counts the trips (found is 1 or more).
import { endById, arrivalFor, GATE_REACH, GATE_PREFETCH_REACH } from './gateways.js';
import { phrase } from './clanphrases.js';
import { TUNNEL_PAIRS } from './tunnelpairs.js';
import { tunnelsOn } from './tunnelflag.js';
import * as ui from './tunnelui.js';
import { addTunnelEnds, TUNNEL_SOLIDS, buildCueAnimal, cuePose, CUE_MS } from './world/tunnelend.js';

export const TUNNEL_PAIR_CAP = 6; // pairs, in this table (the gates' own cap of 8 is untouched)
export const CUE_REACH = 10; // m: the animal pops out when she comes this near an awake end
export const TUNNEL_FIRST_PAWS = 12; // the first trip ever pays once (the `secret` award)
export const ARRIVE_OUT = 3.6; // m: she climbs out this far in front of the other end

const INWARD = { north: [0, 1], south: [0, -1], east: [-1, 0], west: [1, 0] };
const FACING_YAW = { north: 0, south: Math.PI, east: -Math.PI / 2, west: Math.PI / 2 };
// where she lands: ARRIVE_OUT metres out in front of the end that faces `faces`, looking at it
export function tunnelArrive(/** @type {import('./types/nia15a').TunnelRow['faces']} */ faces, /** @type {number} */ x, /** @type {number} */ z) {
  const [dx, dz] = INWARD[faces];
  const yaw = FACING_YAW[faces];
  return { x: x + dx * ARRIVE_OUT, z: z + dz * ARRIVE_OUT, yaw: yaw > Math.PI ? yaw - 2 * Math.PI : yaw };
}

// A tunnel end: { id, pair (the journal id), x, z, faces, to, twin, look, animal, foliage?, arrive }. Rules (a test holds them):
// never between neighbours (an edge gateway is already there), never twice in one place, a pair is two ends that name each other.
function endRow(/** @type {import('./types/nia15a').TunnelRow} */ row) {
  const pair = TUNNEL_PAIRS.find((p) => p.id === row.pair);
  if (!pair) throw new Error(`tunnel end ${row.id}: no pair ${row.pair}`);
  return Object.freeze({ ...row, arrive: Object.freeze(tunnelArrive(row.faces, row.x, row.z)) });
}
const end = endRow;
export const TUNNEL_ENDS = Object.freeze({
  river: Object.freeze([end({ id: 'tn-river', pair: 'tnriverseaside', x: 23.5, z: 35.5, faces: 'west', to: 'seaside', twin: 'tn-seaside', look: 'log', animal: 'frog' })]),
  seaside: Object.freeze([end({ id: 'tn-seaside', pair: 'tnriverseaside', x: 3, z: 17, faces: 'north', to: 'river', twin: 'tn-river', look: 'cleft', animal: 'crab' })]),
  pines: Object.freeze([end({ id: 'tn-pines', pair: 'tnpinesfarm', x: -35, z: 31, faces: 'north', to: 'farm', twin: 'tn-farm', look: 'roots', animal: 'squirrel', foliage: 0x3f7a45 })]),
  farm: Object.freeze([end({ id: 'tn-farm', pair: 'tnpinesfarm', x: -11, z: 31, faces: 'north', to: 'pines', twin: 'tn-pines', look: 'roots', animal: 'chick', foliage: 0x7aa84e })]),
  moor: Object.freeze([end({ id: 'tn-moor', pair: 'tnmoorlight', x: 28, z: 31, faces: 'west', to: 'lighthouse', twin: 'tn-lighthouse', look: 'sett', animal: 'rabbit' })]),
  lighthouse: Object.freeze([end({ id: 'tn-lighthouse', pair: 'tnmoorlight', x: -4.5, z: 32.5, faces: 'west', to: 'moor', twin: 'tn-moor', look: 'cleft', animal: 'crab' })]),
  gorge: Object.freeze([end({ id: 'tn-gorge', pair: 'tngorgepark', x: -41, z: 4, faces: 'south', to: 'park', twin: 'tn-park', look: 'cleft', animal: 'rabbit' })]),
  park: Object.freeze([end({ id: 'tn-park', pair: 'tngorgepark', x: -21, z: 38.5, faces: 'west', to: 'gorge', twin: 'tn-gorge', look: 'roots', animal: 'mouse', foliage: 0x5a9a4c })]),
});
export const tunnelEnds = (/** @type {string | null | undefined} */ areaId) => (tunnelsOn() && typeof areaId === 'string' && Object.hasOwn(TUNNEL_ENDS, areaId) ? TUNNEL_ENDS[/** @type {keyof typeof TUNNEL_ENDS} */ (areaId)] : []);
export const allTunnelEnds = () => Object.values(TUNNEL_ENDS).flat();
export const tunnelHit = (/** @type {unknown} */ via) => (typeof via === 'string' ? /** @type {{ areaId: string, end: import('./types/nia15a').TunnelEnd } | null} */ (/** @type {unknown} */ (endById(via, /** @type {Parameters<typeof endById>[1]} */ (/** @type {unknown} */ (TUNNEL_ENDS))))) : null);

/** @type {{ placeName: typeof import('./edition.js').placeName, walkOnMove: typeof import('./gatecross.js').walkOnMove, coopReady: typeof import('./coop/table.js').coopReady, catalog: typeof import('./progression.js').CATALOG, couch: () => boolean, padTag: (tag: string) => string, lower: (s: string) => string, escapeHtml: (s: unknown) => string }} */
let H = /** @type {never} */ (null);
export function setup(/** @type {typeof H} */ host) { H = host; ui.setup(host); }

// Is this place hers (owned, or free and open)? The same reading as a walk-on's: anything but an override.
const hers = (/** @type {import('./types/nia15a').TunnelState | null | undefined} */ state, /** @type {typeof H.catalog} */ catalog, /** @type {string} */ id) => H.walkOnMove(state, catalog, id) !== 'override';
export const foundCount = (/** @type {import('./types/nia15a').TunnelState | null | undefined} */ state, /** @type {string} */ pairId) => { const n = Number(state?.journal?.[pairId]); return Number.isFinite(n) && n > 0 ? n : 0; };

// { kind: 'go' | 'plugged' | 'coop', to, name, known, lineId } for one end. Plugged until both places are hers.
export function tunnelStatus(/** @type {import('./types/nia15a').TunnelEnd} */ e, /** @type {import('./types/nia15a').TunnelState | null | undefined} */ state, /** @type {typeof H.catalog} */ catalog, { couch = false } = {}) {
  const to = e.to;
  const host = endById(e.twin, /** @type {Parameters<typeof endById>[1]} */ (/** @type {unknown} */ (TUNNEL_ENDS)))?.end.to;
  const base = { to, name: H.placeName(to, state && state.edition, catalog) || '', known: foundCount(state, e.pair) > 0, lineId: null };
  if (!host || !hers(state, catalog, to) || !hers(state, catalog, host)) return { ...base, kind: 'plugged' };
  if (couch && !(H.coopReady(to) && H.coopReady(host))) return { ...base, kind: 'coop', lineId: 'tunnel.coop' };
  return { ...base, kind: 'go' };
}

// The walk-on's plan through an end id, as teleport.planFor's: { via, from, to, arrive, tele }, or null.
export function tunnelPlan(/** @type {string} */ via) {
  const hit = tunnelHit(via);
  const arrival = hit && arrivalFor(via, /** @type {Parameters<typeof endById>[1]} */ (/** @type {unknown} */ (TUNNEL_ENDS)));
  if (!arrival) return null;
  return { via, from: hit.areaId, to: hit.end.to, arrive: { x: arrival.x, z: arrival.z, yaw: arrival.yaw }, tele: hit.end };
}

// ---- the walk: the cue, the prompt, the drawing ----
/** @type {Map<string, { group: import('three').Group, cue: import('three').Group | null, end: (typeof TUNNEL_ENDS)[keyof typeof TUNNEL_ENDS][number] }>} */
let drawn = new Map(); // this walk's ends, by id
let drawnCalm = false; // reduced motion: the animal only shows, still
const cueStart = new WeakMap(); // session -> Map<endId, ms the animal came out>

// The tunnel ends of this place, drawn into the walk's scene; returns their colliders. Plugged unless both places are hers.
export function drawTunnels(/** @type {import('three').Scene} */ scene, /** @type {string | null | undefined} */ areaId, /** @type {import('./types/nia15a').TunnelState | null | undefined} */ state, /** @type {Parameters<typeof addTunnelEnds.one>[2]['ground']} */ ground, calm = false) {
  drawn = new Map();
  drawnCalm = calm;
  const colliders = [];
  for (const e of tunnelEnds(areaId)) {
    const awake = tunnelStatus(e, state, H.catalog).kind !== 'plugged';
    const group = addTunnelEnds.one(scene, e, { ground, awake, calm });
    const cue = awake ? buildCueAnimal(e.animal) : null;
    if (cue) { cue.position.z = -0.6; group.add(cue); }
    drawn.set(e.id, { group, cue, end: e });
    const th = { north: 0, south: Math.PI, east: -Math.PI / 2, west: Math.PI / 2 }[e.faces];
    for (const { lx, lz, r } of TUNNEL_SOLIDS[e.look]) colliders.push({ x: e.x + lx * Math.cos(th) + lz * Math.sin(th), z: e.z - lx * Math.sin(th) + lz * Math.cos(th), r });
  }
  return colliders;
}

// The animal's cue, once per walk per end, until she has been through (a found tunnel pops nothing). `nowMs` is the clock.
export function cueFrame(/** @type {{ areaId?: string }} */ s, /** @type {import('./types/render').XZ} */ catP, /** @type {import('./types/nia15a').TunnelState | null | undefined} */ state, nowMs = globalThis.performance?.now?.() ?? 0, calm = drawnCalm) {
  const ends = tunnelEnds(s.areaId);
  if (!ends.length) return;
  let mine = cueStart.get(s);
  for (const e of ends) {
    const d = drawn.get(e.id);
    if (!d?.cue) continue;
    const st = tunnelStatus(e, state, H.catalog);
    if (st.kind !== 'go' || st.known) { d.cue.visible = false; continue; }
    if (!mine?.has(e.id) && Math.hypot(e.x - catP.x, e.z - catP.z) <= CUE_REACH) {
      if (!mine) { mine = new Map(); cueStart.set(s, mine); }
      mine.set(e.id, nowMs);
    }
    const t0 = mine?.get(e.id);
    const pose = t0 === undefined ? null : cuePose(nowMs - t0, calm);
    d.cue.visible = !!pose;
    if (pose) { d.cue.position.z = -0.6 + pose.out * 0.95; d.cue.rotation.y = pose.turn; }
  }
}
export { CUE_MS };

// The pill and the card, as teleport.prompt's: a tunnel she can crawl into is a 'gate' prompt (the crossing card, E, the touch
// pill's tap, the pad's X), a refusal a 'gate-info' sign; a room's guest reads the sign only. Plugged says nothing.
const fetched = new WeakMap();
export function tunnelPrompt(/** @type {{ areaId?: string }} */ s, /** @type {import('./types/render').XZ} */ catP, /** @type {import('./types/nia15a').TunnelState | null | undefined} */ state, /** @type {unknown} */ inRoom, /** @type {(areaId: string) => unknown} */ prefetch, /** @type {unknown} */ free, isHost = true) {
  const ends = tunnelEnds(s.areaId);
  if (!ends.length) return null;
  cueFrame(s, catP, state);
  const opts = { couch: H.couch() };
  let done = fetched.get(s);
  for (const e of ends) {
    if (done?.has(e.id) || Math.hypot(e.x - catP.x, e.z - catP.z) > GATE_PREFETCH_REACH) continue;
    if (tunnelStatus(e, state, H.catalog, opts).kind !== 'go') continue;
    if (!done) { done = new Set(); fetched.set(s, done); }
    done.add(e.id);
    prefetch(e.to);
  }
  if (!free) return null;
  let /** @type {import('./types/nia15a').TunnelEnd | null} */ near = null; let bestD = Infinity;
  for (const e of ends) { const d = Math.hypot(e.x - catP.x, e.z - catP.z); if (d <= GATE_REACH && d < bestD) { near = e; bestD = d; } }
  if (!near) return null;
  const status = tunnelStatus(near, state, H.catalog, opts);
  if (status.kind === 'plugged') return null;
  if (status.kind === 'go' && inRoom && !isHost) return { text: phrase('tunnel.guest', status.name), prompt: { kind: 'gate-info', data: { end: near, status } } };
  if (status.kind === 'go') return { text: `E — ${phrase('tunnel.pill')}`, prompt: { kind: 'gate', data: { end: near, status, card: (/** @type {Parameters<typeof ui.cardHtml>[0]['extras']} */ extras) => ui.cardHtml({ extras, name: status.name, known: status.known }) } } };
  return { text: phrase('tunnel.coop'), prompt: { kind: 'gate-info', data: { end: near, status } } };
}

// ---- the trip ----
// What teleport.walkOn returns for a tunnel end: the crawl as the moment, no toast on arrival (she is standing in another
// place, and that is the message), and `opened(progression)` the dark circle opening, which also writes the find: the trip
// counts on the pair's journal page when both places are hers, and the first trip ever pays 12 paws once.
export function tunnelWalkOn(/** @type {string} */ via, /** @type {unknown} */ state, calm = false) {
  const plan = tunnelPlan(via);
  if (!plan) return null;
  return {
    plan, twin: plan.tele.twin, suit: null,
    kitReady: () => true,
    loadKit: () => Promise.resolve(true),
    suitLine: null,
    montage: false,
    html: ui.crawlHtml({ calm }),
    ms: ui.crawlMs(calm),
    line: null,
    slowMs: 1500,
    slow: (/** @type {ParentNode | null | undefined} */ root) => { const line = root?.querySelector?.('.tele-line'); if (line) line.textContent = phrase('tele.slow'); },
    opened: (/** @type {import('./types/nia15a').TunnelProgression} */ progression) => {
      ui.opening({ calm });
      recordTrip(progression, plan);
    },
  };
}
export function recordTrip(/** @type {import('./types/nia15a').TunnelProgression | null | undefined} */ progression, /** @type {NonNullable<ReturnType<typeof tunnelPlan>>} */ plan) {
  const state = progression?.state;
  if (!state || !hers(state, H.catalog, plan.from) || !hers(state, H.catalog, plan.to)) return false; // (a guest carried through finds nothing)
  const first = TUNNEL_PAIRS.every((p) => foundCount(state, p.id) === 0);
  progression.recordSighting(plan.tele.pair);
  if (first) progression.addPoints(TUNNEL_FIRST_PAWS);
  return true;
}

// What the room's walk-on asks of the tunnels (teleport.roomLook): this place's ends, and the place an end id belongs to.
export const tunnelRoom = Object.freeze({
  ends: (/** @type {string | null | undefined} */ areaId) => tunnelEnds(areaId),
  areaOf: (/** @type {unknown} */ via) => (tunnelsOn() ? tunnelHit(via)?.areaId ?? null : null),
});
