// Pure geometry for the corner map. No DOM and no THREE, so it tests in node.

// World radius (metres) the map shows by default.
export const MAP_RADIUS_M = 35;

// Per-area overrides; areas not listed use the default.
const AREA_RADIUS_M = /** @type {Record<string, number>} */ ({});

export function mapRadiusFor(/** @type {string} */ areaId) {
  return AREA_RADIUS_M[areaId] ?? MAP_RADIUS_M;
}

// World (x, z) to pixels from the disc centre, v positive downward.
// heading is the camera yaw, Math.atan2(-f.x, -f.z) from player.forward().
export function toMap(/** @type {number} */ x, /** @type {number} */ z, /** @type {import('../types/ui-map.js').DiscView} */ view) {
  const dx = x - view.cx;
  const dz = z - view.cz;
  const s = view.radiusPx / view.radiusM;
  let u;
  let v;
  if (view.mode === 'turn') {
    // forward = (-sin h, -cos h), right = (cos h, -sin h): forward is up.
    const sin = Math.sin(view.heading);
    const cos = Math.cos(view.heading);
    u = (dx * cos - dz * sin) * s;
    v = (dx * sin + dz * cos) * s;
  } else {
    // North mode: world -z is up.
    u = dx * s;
    v = dz * s;
  }
  return { u, v, inside: Math.hypot(dx, dz) <= view.radiusM };
}

// World direction of each compass facing, in x/z (north is -z).
const FACE_DIR = /** @type {Record<string, number[]>} */ ({ north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] });

// Canvas angle (radians, 0 = right, positive clockwise on screen) of a compass
// facing on the map. Turns the world vector by the same rotation toMap applies
// to positions, since a position alone carries no direction.
export function faceAngle(/** @type {string} */ faces, /** @type {Pick<import('../types/ui-map.js').DiscView, 'mode' | 'heading'>} */ view) {
  const [dx, dz] = FACE_DIR[faces] ?? FACE_DIR.north;
  if (view.mode !== 'turn') return Math.atan2(dz, dx);
  const sin = Math.sin(view.heading);
  const cos = Math.cos(view.heading);
  return Math.atan2(dx * sin + dz * cos, dx * cos - dz * sin);
}

// Pull a point that is past the rim back onto it, keeping its bearing, so
// off-map targets can still show as an edge arrow.
export function pinToRim(/** @type {import('../types/ui-map.js').MapUV} */ p, /** @type {number} */ radiusPx, /** @type {number} */ inset) {
  const limit = radiusPx - inset;
  const d = Math.hypot(p.u, p.v);
  if (d <= limit) return { u: p.u, v: p.v };
  const k = limit / d;
  return { u: p.u * k, v: p.v * k };
}

// The N badge rides the rim at north's bearing, BADGE_INSET px in from the
// rim, BADGE_R px across; MARK_R is about the reach of a marker round its
// point (a post's arrow is 9 px long).
export const BADGE_R = 8;
export const BADGE_INSET = 9;
export const MARK_R = 5;

// Where the badge's centre is, in pixels from the disc centre: straight up in
// north mode, at north's bearing in turn mode.
export function badgeAt(/** @type {Pick<import('../types/ui-map.js').DiscView, 'mode' | 'heading' | 'radiusPx'>} */ view) {
  const nu = view.mode === 'turn' ? Math.sin(view.heading) : 0;
  const nv = view.mode === 'turn' ? -Math.cos(view.heading) : -1;
  const r = view.radiusPx - BADGE_INSET;
  return { u: nu * r, v: nv * r };
}

// The four compass letters on the rim, in pixels from the disc centre, at the
// badge's radius: N is the badge itself, so the letters are drawn upright
// wherever they sit. North mode: N up, E right, S down, W left. Turn mode: the
// same ring swung round by the heading, so N still points at real north.
export function compassLetters(/** @type {Pick<import('../types/ui-map.js').DiscView, 'mode' | 'heading' | 'radiusPx'>} */ view) {
  const h = view.mode === 'turn' ? view.heading : 0;
  const r = view.radiusPx - BADGE_INSET;
  const sn = Math.sin(h);
  const cs = Math.cos(h);
  return /** @type {[string, number, number][]} */ ([['N', sn, -cs], ['E', cs, sn], ['S', -sn, cs], ['W', -cs, -sn]])
    .map(([ch, u, v]) => ({ ch, u: u * r, v: v * r }));
}

// A marker point under the badge (closer than `clear` to its centre) is
// turned about the disc centre, keeping its distance from it, just far
// enough to clear the badge, on the side it already leans to (east when it
// is dead on). Any other point comes back as it was.
export function clearOfBadge(/** @type {import('../types/ui-map.js').MapUV} */ p, /** @type {import('../types/ui-map.js').MapUV} */ badge, /** @type {number} */ clear) {
  const d = Math.hypot(p.u - badge.u, p.v - badge.v);
  if (d >= clear) return p;
  const r = Math.hypot(p.u, p.v);
  const rb = Math.hypot(badge.u, badge.v);
  if (r === 0 || rb === 0) return p;
  const aB = Math.atan2(badge.v, badge.u);
  let lean = Math.atan2(p.v, p.u) - aB;
  lean = Math.atan2(Math.sin(lean), Math.cos(lean));
  // The angle about the centre at which the two are exactly `clear` apart.
  const cos = (r * r + rb * rb - clear * clear) / (2 * r * rb);
  const turn = Math.acos(Math.max(-1, Math.min(1, cos)));
  const a = aB + (lean < 0 ? -turn : turn);
  return { u: Math.cos(a) * r, v: Math.sin(a) * r };
}

// Which things get a marker. Reads only the keys listed here, so anything
// hidden (golden mice, secrets, gifts, collectibles, strays) cannot leak onto
// the map even if the caller's frame carries it. The cat itself is not a
// marker; the painter always draws it at the centre.
export function mapMarkers(/** @type {import('../types/ui-map.js').MiniFrame} */ frame) {
  /** @type {import('../types/ui-map.js').MapMarker[]} */ const out = [];
  const pin = frame.cuePin; // the cue language's Map pin (?cues=1): while it shows, every other marker is dimmed (and drawn last, the pin sits on top)
  // The clan's camp goes first so every other marker draws over it.
  // `pulse` ('beat' | 'still') rings the camp on the first camp walk; the key
  // is only there while it does.
  if (frame.camp) out.push({ kind: 'camp', x: frame.camp.x, z: frame.camp.z, color: frame.camp.color, ...(frame.camp.pulse ? { pulse: frame.camp.pulse } : {}) });
  // Border posts (Clan Edition only; the frame carries null elsewhere).
  for (const p of frame.posts ?? []) out.push({ kind: 'post', x: p.x, z: p.z, faces: p.faces });
  // The Reef's ladder (the way back up), a small icon at the arrival point (reefplan.js LADDER; a test keeps the two equal); the frame's flag is false elsewhere.
  if (frame.ladder) out.push({ kind: 'ladder', x: 4.6, z: 32.2 });
  const race = frame.race;
  if (race && race.state === 'running') {
    // currentRing is 1-based: bright for the next ring, dim for the one after.
    const next = race.rings[race.currentRing - 1];
    const after = race.rings[race.currentRing];
    if (next) out.push({ kind: 'ring', n: race.currentRing, dim: false, x: next.x, z: next.z });
    if (next && after) out.push({ kind: 'ring', n: race.currentRing + 1, dim: true, x: after.x, z: after.z });
  } else if (race && race.state === 'idle' && race.pad && !frame.guide) { // (the guided walk's follow step: the guide's dot is the only one)
    out.push({ kind: 'pad', x: race.pad.x, z: race.pad.z });
  }
  if (frame.quest && frame.quest.state === 'active') {
    out.push({ kind: 'quest', x: frame.quest.target.x, z: frame.quest.target.z });
  }
  for (const s of frame.scenics) {
    out.push({ kind: 'scenic', x: s.x, z: s.z, filled: frame.visitedScenics.has(s.id) });
  }
  for (const r of frame.remotes) {
    out.push({ kind: 'remote', x: r.x, z: r.z, color: r.color });
  }
  // The guided first walk's follow step: the guide cat, drawn last so it is on top. The frame carries null at any other time.
  if (frame.guide) out.push({ kind: 'guide', x: frame.guide.x, z: frame.guide.z });
  if (pin) { for (const m of out) m.dim = true; out.push({ kind: 'cuepin', x: pin.x, z: pin.z, still: !!pin.still }); }
  return out;
}
