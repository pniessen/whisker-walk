// =============================================================================
// THE MOONBASE ON A WALK (milestone 2: chapter 1, "Power"). Made once a walk by world/moonlife.js; update(dt, t, catPos, camera,
// session) every frame; the walk asks promptAt(catPos) and interact() for the action button (game/interactions.js asks an area
// life), exactly as the Lighthouse's kitten and the Greenhouse's jobs. The step machine itself is moonmission.js (pure); this is what
// carries it out: Pip, the two power cells, the Core, the dome's lights, the door, the board, the finds, the gold ring.
//
//   1. WAKE PIP. He sleeps beside the lander. Interact (E / the yellow button / X) wakes him: a beep, the lantern comes up, two small
//      hops, and he rolls ahead to the first cell's pillars and looks up; once a cell is taken he follows her (world/moonpip.js).
//   2. THE CELLS (either order, one at a time, in her mouth in front of her): the Ridge cell on Skip Ridge's top pillar (only the
//      Moon's doubled climb takes the two jumps: placephysics.js, test/moonbase.test.js) and the Rover cell at the Far Beacon, 70 m
//      east on a plinth (a walk of about 20 s, or a drive in Dot: milestone 3, world/moonroverlive.js; the beacon's lamp blinks while it waits).
//   3. THE CORE. Carrying a cell, E beside the Core plugs it into its own socket. The second one wakes the base: lamps up, the dome's
//      glow, the Core bright, the board lit, a fanfare, Pip's dance, "The base has power!" Saved as state.moon.step 4.
//   Nothing fails, nothing is timed, a cell she is carrying is never saved (the next walk finds it at its own spot), and meowing
//   (the call button) makes Pip beep, show a picture and light a gold ring where the next goal is.
// CO-WALK: credit(ev) takes a step done by anyone in the room the same way her own is (moonmission.credit): a plug or a wake that
// arrives is shown and saved here too. The wire event itself is the room milestone's (a Moon walk is solo until then).
// OFF ON THE MOON (spec 5.3, with strays: false in the area record): the daily goals (the HUD's panel is hidden and session.goals is
// null, the den's way), and the birdsong and crickets (the Moon has no air: the ambience is stopped). Pure of start-up code.
// Draws no random number and reads no clock: every number is a constant here or a walk second.
// =============================================================================

import * as THREE from 'three'; import { goalPillar } from '../cuegoal.js';
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import * as P from './moonplan.js';
import * as M from './moonmission.js';
import { createPip, pushOut } from './moonpip.js';
import { createBoardFace, createBubble } from './moonatlas.js';
import { createMoonSound } from './moonsound.js';
import { findAt, noteMoonFind, inEcho, createDustTally, MOON_FIND_IDS } from './moonfinds.js';
import { COLORS, GLASS, BASE_COL } from './moonbase.js';
import { paint } from './moonparts.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { carryAt, leaveMouth } from '../carrylook.js';

export const REACH = Object.freeze({ pip: 2.3, cell: 1.9, core: 3.0, board: 2.7, level: 1.2 }); // m: how near each prompt appears
export const BEAT = Object.freeze({ rise: 2.6, hold: 1.0, earth: 3.4, total: 4.2 }); // s: the base waking
export const RING = Object.freeze({ secs: 7, bubble: 3.2 });
// (guide cues) the light column over the current goal is ALWAYS up while there is a goal (the gold ring and column are the same two meshes a meow lights, so there is no new draw): dim by itself, bright
// while a meow or the idle schedule rings. `goal` is looked at four times a second (and the moment something she did changes it), never built per frame.
export const BEACON = Object.freeze({ ring: 0.3, shaft: 0.26, tall: 3.2, near: 60, fadeFrom: 2, fadeOver: 6, every: 0.25 });
export const CELL_DRAWN = 50; // m (milestone 5): a power cell farther than this from her is not drawn (its capsule and halo are two draws each)
export const NEAR_DOME = 16; // m: a wake-up beat that was saved unseen plays when she is this near the dome
export const DOOR = Object.freeze({ open: 5.2, slide: 1.3, rate: 3 });
const CELL_COLORS = Object.freeze([BASE_COL.teal, BASE_COL.amber, 0xb690ff]); // the third is the Deep Cell's (milestone 8)
const CELL_IDS = Object.freeze([0, 1, 2]);
const ICON = Object.freeze({ pip: '🤖', cell: '🔋', core: '🔌', scope: '🔭', desk: '✉️', rocket: '🚀', button: '🔴', reply: '🌍', cave: '💎', done: '💡' });
const TAU = Math.PI * 2;

const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const smooth = (/** @type {number} */ k) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
const say = (/** @type {string} */ key, /** @type {string} */ label) => bus.emit('discovery', { type: 'greenhousenote', key, label, points: 0, repeat: false });
// ('greenhousenote' is the whole-sentence, no-points toast type the start-up HUD already knows; the Moon's own type would cost start-up bytes.)

function glowDisc(/** @type {number} */ r, /** @type {number} */ hex, /** @type {number} */ k, seg = 20) {
  const c = new THREE.Color(hex);
  const pos = /** @type {number[]} */ ([]);
  const col = /** @type {number[]} */ ([]);
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU; const a1 = ((i + 1) / seg) * TAU;
    for (const [px, py, f] of [[0, 0, k], [Math.cos(a0) * r, Math.sin(a0) * r, 0], [Math.cos(a1) * r, Math.sin(a1) * r, 0]]) { pos.push(px, py, 0); col.push(c.r * f, c.g * f, c.b * f); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
// A flat ring of light on the dust: bright at the inner edge, fading to nothing at the outer (the dome's glow on the ground outside its wall).
function glowRing(/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ hex, /** @type {number} */ k, seg = 40) {
  const c = new THREE.Color(hex);
  const pos = /** @type {number[]} */ ([]);
  const col = /** @type {number[]} */ ([]);
  const at = (/** @type {number} */ a, /** @type {number} */ r, /** @type {number} */ f) => { pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); col.push(c.r * f, c.g * f, c.b * f); };
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU; const a1 = ((i + 1) / seg) * TAU;
    at(a0, r0, k); at(a0, r1, 0); at(a1, r1, 0);
    at(a0, r0, k); at(a1, r1, 0); at(a1, r0, k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const additive = (opacity = 1) => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true, opacity, side: THREE.DoubleSide, forceSinglePass: true });

// One power cell: a glowing capsule with two white caps (one mesh, vertex-coloured) and a soft halo that faces the camera (a second).
function makeCell(/** @type {number} */ id) {
  const g = new THREE.Group();
  g.name = `moon:cell${id}`;
  const parts = [
    paint(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 8), CELL_COLORS[id]),
    paint(new THREE.CylinderGeometry(0.15, 0.2, 0.08, 8).translate(0, 0.29, 0), 0xf1f3f8),
    paint(new THREE.CylinderGeometry(0.2, 0.15, 0.08, 8).translate(0, -0.29, 0), 0xf1f3f8),
  ];
  const body = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ vertexColors: true }));
  const halo = new THREE.Mesh(glowDisc(0.95, CELL_COLORS[id], 0.55), additive(0.9));
  halo.name = 'halo';
  const spin = new THREE.Group(); // the capsule turns; its halo does not (it faces the camera)
  spin.name = 'spin';
  spin.add(body);
  g.add(spin, halo);
  for (const m of [body, halo]) { m.castShadow = false; m.receiveShadow = false; m.userData.noMerge = true; m.userData.noCast = true; }
  return g;
}

// the board's line for the goal
function boardLine(/** @type {string} */ g) {
  return phrase(g === 'pip' ? 'moon.goal.pip' : g === 'cell' ? 'moon.goal.cells' : g === 'core' ? 'moon.goal.core' : g === 'scope' ? 'moon.goal.scope' : g === 'cave' ? 'moon.goal.cave'
    : g === 'desk' ? 'moon.goal.card' : g === 'rocket' ? 'moon.goal.rocket' : g === 'button' ? 'moon.goal.button' : g === 'reply' ? 'moon.goal.reply' : 'moon.goal.done');
}

// the goal ring, the light column, Pip's picture and the dome's glow (the guide cues' meshes), none drawn until used
function makeGoalMeshes() {
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.12, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd45a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: true, forceSinglePass: true }));
  ring.name = 'moon:goalring';
  const shaftGeo = new THREE.CylinderGeometry(0.42, 0.42, 9, 12, 1, true).translate(0, 4.5, 0);
  { const pos = shaftGeo.attributes.position; const col = new Float32Array(pos.count * 3); const c = new THREE.Color(0xffd45a); for (let i = 0; i < pos.count; i++) { const k = 1 - (0.55 * pos.getY(i)) / 9; col[i * 3] = c.r * k * 0.8; col[i * 3 + 1] = c.g * k * 0.8; col[i * 3 + 2] = c.b * k * 0.8; } shaftGeo.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const shaft = new THREE.Mesh(shaftGeo, additive(0));
  shaft.name = 'moon:goalshaft';
  const bubble = createBubble();
  for (const m of [ring, shaft]) { m.visible = false; m.castShadow = false; m.receiveShadow = false; m.userData.noMerge = true; m.userData.noCast = true; } // (guide cues) culled by the view like any mesh: they are up all the time now
  // the dome's glow on the dust when the base is awake: a warm soft disc round it (additive, never a light)
  const glow = new THREE.Mesh(glowRing(P.DOME.wall + 0.9, 17, 0xf0ead8, 0.4), additive(0)); // (beauty round 1: a paler, fainter pool: it read as sand on the darker dust)
  glow.name = 'moon:domeglow';
  glow.position.set(P.DOME.x, P.moonY(P.DOME.x, P.DOME.z) + 0.1, P.DOME.z);
  glow.visible = false;
  glow.renderOrder = 2;
  for (const m of [glow]) { m.castShadow = false; m.receiveShadow = false; m.userData.noMerge = true; m.userData.noCast = true; m.frustumCulled = false; }
  return { ring, shaft, bubble, glow };
}

// where the next goal (from moonmission's nextGoal) is in the world
/** @param {{ kind: string, cell?: number, icon?: string }} g @param {{ ground: { y: (x: number, z: number) => number }, pip: { position: { x: number, z: number } }, lastCat: { x: number, z: number, seen: boolean }, cellPlace: (id: number) => { x: number, y: number, z: number } }} w */
function goalFor(g, { ground, pip, lastCat, cellPlace }) {
  if (g.kind === 'pip') return { g, x: pip.position.x, z: pip.position.z, y: ground.y(pip.position.x, pip.position.z) };
  if (g.kind === 'cell') { const p = cellPlace(/** @type {number} */ (g.cell)); return { g, x: p.x, z: p.z, y: p.y - 0.42 }; }
  if (g.kind === 'core') return { g, x: P.CORE.x, z: P.CORE.z, y: ground.y(P.CORE.x, P.CORE.z) };
  if (g.kind === 'scope') {
    // (guide cues) once she is on the ramp or the top, the telescope in the middle is the goal
    if (lastCat.seen && P.hillAdd(lastCat.x, lastCat.z) > 1) return { g, x: P.STAR_HILL.x, z: P.STAR_HILL.z, y: ground.y(P.STAR_HILL.x, P.STAR_HILL.z) };
    const p = P.rampPoint(0.04, 0); return { g, x: p.x, z: p.z, y: ground.y(p.x, p.z) }; // the ramp's mouth at Star Hill's foot
  }
  if (g.kind === 'desk') return { g, x: P.MESSAGE_DESK.x, z: P.MESSAGE_DESK.z, y: ground.y(P.MESSAGE_DESK.x, P.MESSAGE_DESK.z) }; // milestone 6: the Message Desk
  if (g.kind === 'rocket') return { g, x: P.ROCKET_SLOT.x, z: P.ROCKET_SLOT.z, y: ground.y(P.ROCKET_SLOT.x, P.ROCKET_SLOT.z) };
  if (g.kind === 'button') return { g, x: P.LAUNCH_DESK.x, z: P.LAUNCH_DESK.z, y: ground.y(P.LAUNCH_DESK.x, P.LAUNCH_DESK.z) };
  if (g.kind === 'reply') { const l = P.ROCK_LEDGES[0]; return { g, x: l.x, z: l.z, y: ground.y(l.x, l.z) }; } // the foot of Earthrise Rock's ledges
  if (g.kind === 'cave') {
    // (guide cues) once she is at the mouth or inside, the cell on its pedestal is the goal
    if (lastCat.seen && (lastCat.x < P.MOUTH.x + 0.5 || Math.hypot(lastCat.x - P.MOUTH.x, lastCat.z - P.MOUTH.z) < 12)) { const c = cellPlace(M.DEEP); return { g, x: c.x, z: c.z, y: c.y - 0.42 }; }
    return { g, x: P.MOUTH_FRONT.x, z: P.MOUTH_FRONT.z, y: ground.y(P.MOUTH_FRONT.x, P.MOUTH_FRONT.z) }; // milestone 8: the Lava Tube's mouth
  }
  return { g, x: P.BOARD.x + 1.6, z: P.BOARD.z, y: ground.y(P.BOARD.x, P.BOARD.z) };
}

// the lines said once a walk when she comes near the Ridge cell, the Rover cell, the depot and the cave
/** @param {{ x: number, y: number, z: number }} catPos @param {{ step: number, cells: number }} r @param {number | null} carrying @param {Set<unknown>} told @param {{ held?: Set<string>, jf?: { quiet?: boolean } | null }} ctx */
function tellNearHints(catPos, r, carrying, told, ctx) {
  if (r.step >= M.STEP.pip && carrying === null) {
    if (!told.has('ridge') && !(r.cells & 1) && dist(catPos, P.SKIP[0]) < 26) { told.add('ridge'); say('moon-cell-ridge', phrase('moon.cell.ridge.hint')); }
    if (!told.has('rover') && !(r.cells & 2) && !ctx.held?.has('rover') && dist(catPos, P.ROVER_CELL) < 26) { told.add('rover'); say('moon-cell-rover', phrase('moon.cell.rover.hint')); }
    if (!told.has('dot') && !(r.cells & 2) && !ctx.held?.has('rover') && dist(catPos, P.DEPOT) < 24) { told.add('dot'); say('moon-dot-hint', phrase('moon.rover.hint')); }
  }
  // (milestone 8) the base is awake and a cell glows in the cave: a line once a walk when she comes near the mouth
  if (r.step >= M.STEP.awake && carrying === null && !(r.cells & 4) && !ctx.jf?.quiet && !told.has('deep') && dist(catPos, P.MOUTH) < 22) {
    told.add('deep');
    say('moon-deep-hint', phrase('moon.deep.hint'));
  }
}

// the Far Beacon: an amber blink while the Rover cell waits for her, a calm teal glow once it has been taken
/** @param {THREE.Object3D} lampObj @param {boolean} waiting */
function blinkBeacon(lampObj, waiting, /** @type {number} */ t, /** @type {boolean} */ reducedMotion) {
  const beacon = /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>} */ (/** @type {unknown} */ (lampObj));
  const blink = waiting ? (reducedMotion ? 1 : 0.35 + 0.65 * (Math.sin(t * 3.2) > 0.2 ? 1 : 0.15)) : 0.55;
  beacon.material.color.setHex(waiting ? 0xffffff : 0x9ae8dc).multiplyScalar(blink);
}

// the door slides apart as she comes (and shuts behind her): purely for show, it never stops her. Returns the new slide (0 shut, 1 open).
/** @param {THREE.Object3D} doorL @param {THREE.Object3D} doorR @param {number[]} doorZ @param {{ x: number, z: number } | null} catPos */
function slideDoor(doorL, doorR, doorZ, /** @type {number} */ door, catPos, /** @type {number} */ step, /** @type {boolean} */ reducedMotion) {
  const near = catPos && Math.hypot(catPos.x - P.AIRLOCK.x1, catPos.z - P.AIRLOCK.z) < DOOR.open;
  door += ((near ? 1 : 0) - door) * Math.min(1, DOOR.rate * step);
  if (reducedMotion) door = near ? 1 : 0;
  doorL.position.z = doorZ[0] - DOOR.slide * door;
  doorR.position.z = doorZ[1] + DOOR.slide * door;
  return door;
}

// the light column over the goal and its ring, placed and faded for this frame
/** @param {ReturnType<typeof makeGoalMeshes>['ring']} ring @param {ReturnType<typeof makeGoalMeshes>['shaft']} shaft @param {{ g: { kind: string }, x: number, y: number, z: number }} gc @param {{ position: { x: number, z: number } }} pip @param {{ step: number }} r @param {{ x: number, z: number } | null} catPos @param {{ rk: number, ringing: boolean, beaconOn: boolean, t: number, reducedMotion: boolean }} s */
function drawGoalLight(ring, shaft, gc, pip, r, catPos, { rk, ringing, beaconOn, t, reducedMotion }) {
  const live = gc.g.kind === 'pip' && r.step < M.STEP.pip; // Pip asleep: where he lies; the rest are looked at four times a second
  const gx = live ? pip.position.x : gc.x;
  const gz = live ? pip.position.z : gc.z;
  const d = catPos ? Math.hypot(catPos.x - gx, catPos.z - gz) : 0;
  const fade = ringing ? smooth(rk / 0.5) * (1 - smooth((rk - (RING.secs - 1.2)) / 1.2)) : 0;
  const pulse = reducedMotion ? 1 : 0.8 + 0.2 * Math.sin(t * 5);
  const nearK = smooth((d - BEACON.fadeFrom) / BEACON.fadeOver);
  const b = beaconOn ? 1 : 0;
  ring.visible = d < BEACON.near;
  shaft.visible = true;
  ring.position.set(gx, gc.y + 0.06, gz);
  shaft.position.copy(ring.position);
  ring.material.opacity = Math.max(BEACON.ring * b, 0.85 * fade * pulse);
  shaft.material.opacity = Math.max(BEACON.shaft * b * (1 + Math.min(1, d / 80)), 0.65 * fade) * nearK; // (brighter from far away: it is what she steers by)
  const w = Math.min(2.4, Math.max(1, 0.9 + d / 45));
  shaft.scale.set(w, BEACON.tall, w);
  ring.scale.setScalar(reducedMotion || !ringing ? 1 : 1 + 0.12 * Math.sin(t * 3));
}

// Pip's picture beside him while it shows, and the numbers the words beside it read
/** @param {ReturnType<typeof createBubble>} bubble @param {{ on: boolean, a: number, x: number, y: number, z: number, g: unknown }} info @param {{ position: { x: number, z: number } }} pip @param {{ y: (x: number, z: number) => number }} ground @param {{ g: unknown } | null} ringGoal */
function drawBubble(bubble, info, /** @type {number} */ bk, pip, ground, /** @type {number} */ t, /** @type {boolean} */ reducedMotion, ringGoal) {
  if (bk >= 0 && bk < RING.bubble) {
    bubble.sprite.visible = true;
    bubble.sprite.position.set(pip.position.x, ground.y(pip.position.x, pip.position.z) + 1.1 + (reducedMotion ? 0 : 0.05 * Math.sin(t * 4)), pip.position.z);
    bubble.sprite.material.opacity = smooth(bk / 0.25) * (1 - smooth((bk - (RING.bubble - 0.6)) / 0.6));
  } else bubble.sprite.visible = false;
  info.on = bubble.sprite.visible;
  info.a = bubble.sprite.material.opacity;
  info.x = bubble.sprite.position.x; info.y = bubble.sprite.position.y; info.z = bubble.sprite.position.z;
  info.g = ringGoal ? ringGoal.g : null;
}

// the finds: her paws, how long she has stood still; and the Quiet Dust she walks
/** @param {{ x: number, y: number, z: number }} catPos @param {{ x: number, z: number, since: number }} rest @param {ReturnType<typeof createDustTally>} dust @param {{ log: {}, progression: {} }} sink */
function noteFindsAt(catPos, /** @type {number} */ clock, rest, dust, sink) {
  if (Math.hypot(catPos.x - rest.x, catPos.z - rest.z) > 0.05) { rest.x = catPos.x; rest.z = catPos.z; rest.since = clock; }
  const id = findAt({ x: catPos.x, y: catPos.y, z: catPos.z, still: clock - rest.since });
  if (id) noteMoonFind(id, sink);
  if (dust.add(catPos.x, catPos.z)) noteMoonFind('dust', sink);
}

// where a power cell waits at home: on the Ridge's pillar, on the Far Beacon's plinth, or on its pedestal in the cave (milestone 8)
function cellSpot(/** @type {number} */ id, /** @type {{ y: (x: number, z: number) => number }} */ ground) {
  return id === 0 ? { x: P.RIDGE_CELL.x, z: P.RIDGE_CELL.z, y: ground.y(P.RIDGE_CELL.x, P.RIDGE_CELL.z) + P.RIDGE_CELL.y + 0.42 }
    : id === M.DEEP ? { x: P.DEEP_CELL.x, z: P.DEEP_CELL.z, y: ground.y(P.DEEP_CELL.x, P.DEEP_CELL.z) + P.DEEP_CELL.y + 0.42 }
    : { x: P.ROVER_CELL.x, z: P.ROVER_CELL.z, y: ground.y(P.ROVER_CELL.x, P.ROVER_CELL.z) + 0.84 };
}
const socketPlace = (/** @type {number} */ id) => { const k = id === M.DEEP ? P.DEEP_SOCKET : P.SOCKETS[id]; return { x: k.x, z: k.z, y: k.y + 0.32 }; };

// one cell where its mode says: home on its pillar or plinth (`home` is that spot), in front of her mouth, or in its socket
/** @param {THREE.Group} c @param {number} id @param {string | null} mode @param {{ power: number, t: number, catPos: { x: number, y: number, z: number } | null, session: Parameters<typeof carryAt>[1] | null, camera: THREE.Camera | null, reducedMotion: boolean }} w @param {{ x: number, y: number, z: number }} home */
function settleCell(c, id, mode, { power, t, catPos, session, camera, reducedMotion }, home) {
  const bob = reducedMotion ? 0 : 0.06 * Math.sin(t * 1.7 + id);
  let p;
  if (mode === 'plugged') p = socketPlace(id);
  else p = mode === 'carried' && catPos ? catPos : home;
  const inMouth = mode === 'carried' && !!catPos;
  if (!inMouth) { leaveMouth(c); c.position.set(p.x, p.y + (mode === 'home' ? bob : 0), p.z); }
  const spin = c.getObjectByName('spin');
  if (spin) spin.rotation.y = reducedMotion ? 0 : t * 0.9;
  const halo = c.getObjectByName('halo');
  if (halo && camera) halo.quaternion.copy(camera.quaternion);
  if (halo) halo.visible = mode !== 'plugged' || power < 1; // a plugged cell is only a glow in the Core once the base is awake
  if (inMouth) carryAt(c, session, catPos); else c.scale.setScalar(mode === 'plugged' ? 0.9 : 1);
  // (milestone 5) the draw budget: a cell far from her (the other one, on its pillar or its plinth) is a speck: its two meshes are not drawn
  c.visible = !catPos || Math.hypot(catPos.x - p.x, catPos.z - p.z) <= CELL_DRAWN;
}

// what the action button would do where she stands, or null
/** @param {{ x: number, y: number, z: number }} catPos @param {{ step: number }} r @param {number | null} carrying @param {{ cellMode: (string | null)[], cellPlace: (id: number) => { x: number, y: number, z: number }, ground: { y: (x: number, z: number) => number }, pip: { state: string, position: { x: number, z: number } } }} w */
function decideAt(catPos, r, carrying, { cellMode, cellPlace, ground, pip }) {
  const level = (/** @type {number} */ y) => Math.abs(catPos.y - y) < REACH.level;
  if (r.step < M.STEP.pip && pip.state === 'asleep' && dist(catPos, pip.position) < REACH.pip && level(ground.y(pip.position.x, pip.position.z))) return { kind: 'wake', line: phrase('moon.pip.prompt') };
  if (carrying !== null && dist(catPos, P.CORE) < REACH.core) return { kind: 'plug', cell: carrying, line: phrase('moon.core.prompt') };
  if (carrying === null && r.step >= M.STEP.pip) {
    for (const id of CELL_IDS) {
      if (cellMode[id] !== 'home') continue;
      if (id === M.DEEP && r.step < M.STEP.awake) continue; // the Deep Cell is for a woken base (milestone 8)
      const p = cellPlace(id);
      if (dist(catPos, p) < REACH.cell && level(p.y)) return { kind: 'pick', cell: id, line: phrase('moon.cell.prompt') };
    }
  }
  if (dist(catPos, { x: P.BOARD.x + 1.5, z: P.BOARD.z }) < REACH.board) return { kind: 'board', line: phrase('moon.board.prompt') };
  return null;
}

// the three cells' modes: plugged in the Core, in her mouth, or home
function cellModes(/** @type {number} */ plugs, /** @type {number | null} */ carrying) {
  return CELL_IDS.map((id) => (plugs & (1 << id) ? 'plugged' : carrying === id ? 'carried' : 'home'));
}

// the one write: the record onto the save (addPoints(0) is the save's own "persist now": it adds nothing). False when there is no save to write to.
/** @param {{ state?: { moon?: unknown } | null, addPoints?: (n: number) => unknown } | null} pr @param {{ step: number, cells: number }} next */
function saveRecord(pr, next) {
  if (!pr?.state) return false;
  pr.state.moon = { .../** @type {object} */ (pr.state.moon ?? {}), step: next.step, cells: next.cells };
  pr.addPoints?.(0);
  return true;
}

// (arrival fix) the hint to wake Pip goes FIRST, with the greeting just behind it: arriving through a gate, the suit and the way-home lines are already
// on the HUD's toast slots, and the greeting plus a 3.6 s wait used to push the one line that matters past 12 s on a phone
function tellFirstLines(/** @type {Set<unknown>} */ told, /** @type {number} */ clock, /** @type {{ step: number }} */ r) {
  if (!told.has('pip') && clock > 1.2 && r.step === M.STEP.asleep) { told.add('pip'); say('moon-pip-hint', phrase('moon.pip.hint')); }
  if (!told.has('arrive') && clock > 1.2) { told.add('arrive'); say('moon-arrive', phrase('moon.arrive')); }
}

// what the base looks like at a power level (0 asleep, 1 awake)
/** @typedef {THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | null} Lit */
/** @param {{ lamp: unknown, coreglow: unknown, glass: unknown, glow: NonNullable<Lit> }} m @param {number} power */
function paintPower(m, power) {
  const { glow } = m;
  const [lamp, coreglow, glass] = /** @type {Lit[]} */ ([m.lamp, m.coreglow, m.glass]);
  if (lamp) lamp.material.color.copy(COLORS.lampDim).lerp(COLORS.lampOn, power);
  if (coreglow) coreglow.material.color.copy(COLORS.coreDim).lerp(COLORS.coreOn, power);
  if (glass) glass.material.opacity = GLASS.cold + (GLASS.warm - GLASS.cold) * power;
  glow.visible = power > 0;
  glow.material.opacity = 0.5 * power;
}

// take meshes out of the scene and free what they hold (the picture's shared material goes with the picture itself)
function removeMeshes(/** @type {THREE.Scene} */ scene, /** @type {THREE.Object3D[]} */ meshes, /** @type {unknown} */ keep) {
  for (const o of meshes) {
    scene.remove(o);
    o.traverse?.((m0) => { const m = /** @type {THREE.Mesh} */ (m0); m.geometry?.dispose?.(); if (m.material && m.material !== keep) /** @type {THREE.Material} */ (m.material).dispose?.(); });
  }
}

// the Moon has no daily goals and no air (spec 5.3): the goals panel goes, the birdsong and crickets stop
/** @param {{ goals?: unknown }} session @param {{ stopAmbient?: () => unknown } | null} audio */
function quietTheMoon(session, audio) {
  session.goals = null;
  try { globalThis.document?.getElementById?.('hud-goals')?.classList.add('hidden'); } catch { /* no page */ }
  audio?.stopAmbient?.();
}

// (guide cues) a place job's goal; the guest star picture's goal is the ramp's mouth, and once she is on the ramp or the top it is the telescope
/** @param {{ x: number, z: number, y: number, icon?: string }} jg @param {{ y: (x: number, z: number) => number }} ground @param {{ x: number, z: number, seen: boolean }} lastCat */
function jobGoalPoint(jg, ground, lastCat) {
  const rp = P.rampPoint(0.04, 0);
  if (jg.x === rp.x && jg.z === rp.z && lastCat.seen && P.hillAdd(lastCat.x, lastCat.z) > 1) return { g: { kind: 'job', icon: jg.icon }, x: P.STAR_HILL.x, z: P.STAR_HILL.z, y: ground.y(P.STAR_HILL.x, P.STAR_HILL.z) };
  return { g: { kind: 'job', icon: jg.icon }, x: jg.x, z: jg.z, y: jg.y };
}

// createBaseLife(ctx) -> { update, promptAt, interact, credit, state, pip, dispose }
// ctx: { scene, ground, colliders, perches, progression, log, audio, reducedMotion }
/** @param {{ scene: THREE.Scene, ground?: { y: (x: number, z: number) => number }, colliders?: readonly unknown[], progression?: { state?: { moon?: unknown } | null, addPoints?: (n: number) => unknown } | null, log?: unknown, audio?: (NonNullable<Parameters<typeof createMoonSound>[0]> & { fanfare?: () => unknown, stopAmbient?: () => unknown }) | null, reducedMotion?: boolean, cardCarried?: () => boolean, jobGoal?: () => { x: number, z: number, y: number, icon?: string, line?: string } | null, jf?: { quiet?: boolean } | null, held?: Set<string>, beaconHold?: () => boolean }} ctx */
export function createBaseLife(ctx) {
  const { scene, reducedMotion = false } = ctx;
  const ground = ctx.ground ?? { y: P.moonY };
  const colliders = /** @type {never[]} */ (/** @type {unknown} */ (ctx.colliders ?? P.MOON_COLLIDERS));
  const progression = ctx.progression ?? null;
  const log = ctx.log ?? null;
  const audio = ctx.audio ?? null;
  const sound = createMoonSound(audio);
  const cardIn = ctx.cardCarried ?? (() => false); // (milestone 6) is a postcard in her mouth (the Launch Complex's)
  let clock = 0;
  let disposed = false;
  let quieted = false;
  let target = /** @type {{ kind: string, cell?: number, line: string } | null} */ (null); // what the action button would do now
  let carrying = /** @type {number | null} */ (null); // the cell in her mouth: 0, 1 or null (never saved)
  let beat = /** @type {{ t0: number } | null} */ (null); // { t0 } while the base is waking
  let beatSeen = false;
  let power = 0;
  let door = 0;
  let ringT = -100;
  let ringGoal = /** @type {ReturnType<typeof goalPoint> | null} */ (null);
  let bubbleT = -100;
  let meowed = false;
  let goalCur = /** @type {ReturnType<typeof goalPoint> | null} */ (null); // (guide cues) the goal now, from goalPoint(); refreshed 4 times a second and when she does something
  let goalAt = -100;
  let goalDirty = true;
  let hold = false; // (guide cues) the launch flight or Earth's finale plays: no beacon
  const lastCat = { x: 1e9, z: 1e9, y: 0, seen: false };
  const bubbleInfo = { on: false, a: 0, x: 0, y: 0, z: 0, g: /** @type {ReturnType<typeof goalPoint>['g'] | null} */ (null) }; // (guide cues) Pip's picture now, for the words beside it
  let ringing = false;
  let beaconOn = false;
  let finds = 0; // (idle ring) real discoveries (finds, pebbles, mice, journal pages); the toasts' own type is not one
  const offFinds = bus.on('discovery', (/** @type {{ type?: string } | null | undefined} */ e) => { if (e && e.type !== 'greenhousenote') finds++; });
  let calls = 0; // (idle ring) her meows and board presses this walk: any of them is progress
  const told = new Set();
  const rest = { x: 1e9, z: 1e9, since: 0 }; // where her paws came to rest, and since when (the finds' stillness)
  const dust = createDustTally(); // Quiet Dust: metres walked on the Quiet Plain
  const timers = /** @type {{ at: number, fn: () => unknown }[]} */ ([]);
  const rec = () => M.normalize(progression?.state?.moon);
  const later = (/** @type {number} */ secs, /** @type {() => unknown} */ fn) => timers.push({ at: clock + secs, fn });

  // ---- the meshes ------------------------------------------------------------------------------------------------------
  const byName = (/** @type {string} */ n) => scene.getObjectByName(n) ?? null;
  const [lamp, coreglow, glass, doorL, doorR, boardMesh] = ['lamp', 'coreglow', 'glass', 'doorL', 'doorR', 'board'].map((n) => byName(`moon:${n}`));
  const doorZ = [doorL?.position.z ?? 0, doorR?.position.z ?? 0];
  let beacon = byName('moon:beacon'); // the Far Beacon's lamp: it blinks while the Rover cell waits and rests once the cell is taken
  const board = createBoardFace(boardMesh);
  const cells = CELL_IDS.map(makeCell);
  const cellPlace = (/** @type {number} */ id) => cellSpot(id, ground);
  const { ring, shaft, bubble, glow } = makeGoalMeshes();
  scene.add(...cells, ring, shaft, bubble.sprite, glow);
  const goalMark = goalPillar(scene); // ?cues=1: the one Pillar stands for the ring and the column

  const pip = createPip({ scene, ground, colliders, reducedMotion, awake: rec().step >= M.STEP.pip });
  const cellMode = /** @type {(string | null)[]} */ ([null, null, null]); // 'home' | 'carried' | 'plugged'
  function setCellModes() {
    cellMode.splice(0, 3, ...cellModes(rec().cells, carrying));
  }
  setCellModes();
  if (rec().step >= M.STEP.awake) power = 1;
  if (rec().step === M.STEP.both) beatSeen = false;
  board.setMarks(M.boardMarks(rec()));
  applyPower();
  for (const id of CELL_IDS) placeCell(id, 0, null, null, null);

  // one cell where its mode says: home on its pillar or plinth, in front of her mouth, or in its socket
  function placeCell(/** @type {number} */ id, /** @type {number} */ t, /** @type {{ x: number, y: number, z: number } | null} */ catPos, /** @type {Parameters<typeof carryAt>[1] | null} */ session, /** @type {THREE.Camera | null} */ camera) {
    settleCell(cells[id], id, cellMode[id], { power, t, catPos, session, camera, reducedMotion }, cellPlace(id));
  }

  // ---- saving ----------------------------------------------------------------------------------------------------------
  // The one write: the record onto the save (addPoints(0) is the save's own "persist now": it adds nothing).
  function commit(/** @type {{ step: number, cells: number }} */ next) {
    if (!saveRecord(progression, next)) return;
    board.setMarks(M.boardMarks(next));
  }
  function perform(/** @type {{ kind: string, cell?: number }} */ ev, /** @type {{ remote?: boolean }} */ { remote = false } = {}) {
    const r = remote ? M.credit(progression?.state?.moon, ev) : M.apply(progression?.state?.moon, ev);
    if (!r.changed) return null;
    commit(r.moon);
    setCellModes();
    goalDirty = true;
    return r.effect;
  }

  // ---- what the base looks like at a power level (0 asleep, 1 awake) -----------------------------------------------------
  function applyPower() {
    paintPower({ lamp, coreglow, glass, glow }, power);
  }

  // ---- the moments -----------------------------------------------------------------------------------------------------
  function wakePip(/** @type {boolean} */ remote) {
    pip.wake();
    sound.beep();
    pip.beep();
    say('moon-pip-wake', phrase('moon.pip.wake'));
    later(1.3, () => say('moon-pip-goal', phrase('moon.pip.goal')));
    later(8, () => { if (rec().step < M.STEP.awake && !told.has('meow')) { told.add('meow'); say('moon-meow-hint', phrase('moon.meow.hint')); } });
    void remote;
  }
  function startBeat() {
    if (beat || beatSeen) return;
    beat = { t0: clock };
    sound.hum();
    audio?.fanfare?.();
    pip.dance();
    later(0.3, () => say('moon-core-on', phrase('moon.core.on')));
    later(BEAT.earth, () => say('moon-earth', phrase('moon.earth')));
  }
  function plugged(/** @type {string} */ effect, /** @type {number | undefined} */ id) {
    sound.click();
    if (effect === 'both') startBeat();
    else if (effect === 'deep') { /* the Deep Cell: its own beat is world/moondeeplive.js's, which sees the cell go in */ }
    else say('moon-core-plug', phrase('moon.core.plug1'));
    void id;
  }

  // (milestone 9) once the story is told, Pip's errand of the day is what the ring and the board point at (carrying the Deep Cell is still to the Core first)
  const jobGoal = () => (carrying === null && rec().step >= M.STEP.replied ? ctx.jobGoal?.() ?? null : null);
  /** @returns {{ g: { kind: string, cell?: number, icon?: string }, x: number, z: number, y: number }} */
  function goalPoint() {
    if (ctx.jf?.quiet) return { g: { kind: 'done' }, x: P.BOARD.x, z: P.BOARD.z, y: 0 }; // PLACE JOBS (src/jobs/places/moonacts.js): a job walk points at nothing but the job
    const jg = jobGoal();
    if (jg) {
      return jobGoalPoint(jg, ground, lastCat);
    }
    return goalFor(M.nextGoal(progression?.state?.moon, carrying, cardIn()), { ground, pip, lastCat, cellPlace });
  }
  // her meow (or the board): Pip beeps, shows a picture and a gold ring and light show where the next goal is
  function callPip(auto = false) {
    const gp = goalPoint();
    ringGoal = gp;
    ringT = clock;
    bubbleT = clock;
    bubble.show(gp.g.icon ?? /** @type {Record<string, string>} */ (ICON)[gp.g.kind] ?? ICON.done);
    pip.beep();
    sound.chirp();
    if (rec().step >= M.STEP.pip) pip.lookAt(gp.x, gp.z);
    if (gp.g.kind === 'pip' && !auto) say('moon-pip-hint', phrase('moon.pip.hint'));
    if (!auto) calls++;
  }
  // (idle ring) the same ring and picture, lit by the idle schedule (world/moonidle.js) instead of her meow; false when one is already showing or the beat plays
  function autoCall(/** @type {boolean} */ hint) {
    if (disposed || beat || clock - ringT < RING.secs) return false;
    callPip(true);
    if (hint) say('moon-idle-hint', phrase('moon.meow.hint'));
    return true;
  }
  const offMeow = bus.on('tip:did', (/** @type {{ id?: string } | null | undefined} */ e) => { if (e && e.id === 'call') { meowed = true; calls++; } });

  // ---- the action button -----------------------------------------------------------------------------------------------
  function decide(/** @type {{ x: number, y: number, z: number } | null | undefined} */ catPos) {
    if (disposed || !catPos) return null;
    return decideAt(catPos, rec(), carrying, { cellMode, cellPlace, ground, pip });
  }

  return {
    get state() { return { clock, carrying, power, door, pip: pip.state, beat: !!beat, cellMode: cellMode.slice(), record: rec() }; },
    get pip() { return pip; },
    get cells() { return cells; },
    get ring() { return ring; },
    get board() { return board; },
    get calls() { return calls; },
    get finds() { return finds; },
    goalNow: goalPoint,
    /** (background loading) the rover stage arrived: find the Far Beacon's lamp it brought */
    /** (background loading) the friendly line for a place whose stage is still arriving (or did not come) */
    notice(/** @type {string} */ id) { say(`moon-stage-wait-${id}`, phrase('moon.stage.wait')); },
    refresh() { beacon = byName('moon:beacon'); },
    /** (guide cues) the goal now as the beacon, the arrow and the words all read it: the same object until it is looked at again (4 times a second, and when she does something). Never built per frame. */
    goal() { return goalCur ?? (goalCur = goalPoint()); },
    get ringing() { return ringing; },
    get beacon() { return beaconOn; },
    get bubble() { return bubbleInfo; },
    autoCall,
    promptAt(/** @type {{ x: number, y: number, z: number } | null | undefined} */ catPos) {
      target = decide(catPos);
      return target ? target.line : null;
    },
    interact() {
      if (!target || disposed) return null;
      const t = target;
      target = null;
      goalDirty = true;
      if (t.kind === 'wake') {
        if (perform({ kind: 'wake' })) wakePip(false);
      } else if (t.kind === 'pick') {
        carrying = /** @type {number} */ (t.cell);
        setCellModes();
        sound.chirp();
        if (t.cell === M.DEEP) say('moon-deep-got', phrase('moon.deep.got'));
        else say('moon-cell-got', phrase('moon.cell.got'));
      } else if (t.kind === 'plug') {
        const id = t.cell;
        carrying = null;
        const effect = perform({ kind: 'plug', cell: id });
        setCellModes();
        if (effect) plugged(effect, id);
      } else if (t.kind === 'board') {
        callPip();
        const jg = jobGoal();
        say('moon-board', jg ? /** @type {string} */ (jg.line) : boardLine(M.nextGoal(progression?.state?.moon, carrying, cardIn()).kind));
      }
      return t.kind;
    },
    // a step done by anyone in the room (the wire event is the room milestone's): the same effects as her own, no carrying involved
    credit(/** @type {{ kind: string, cell?: number }} */ ev) {
      const effect = perform(ev, { remote: true });
      if (!effect) return null;
      if (effect === 'wake') wakePip(true);
      else {
        if (ev.cell === carrying) carrying = null; // someone else plugged the cell she was holding: it is in the Core now
        setCellModes();
        plugged(effect, ev.cell);
      }
      return effect;
    },
    update(/** @type {number} */ dt, /** @type {number} */ t, catPos = /** @type {{ x: number, y: number, z: number } | null} */ (null), camera = null, session = /** @type {{ goals?: unknown, perched?: unknown } | null} */ (null)) {
      if (disposed) return;
      const step = dt > 0 ? dt : 0;
      clock += step;
      const r = rec();
      if (catPos) { lastCat.x = catPos.x; lastCat.z = catPos.z; lastCat.y = catPos.y; lastCat.seen = true; }

      if (!quieted && session) { quieted = true; quietTheMoon(session, audio); }

      // timers and the first-time lines
      for (let i = timers.length - 1; i >= 0; i--) if (clock >= timers[i].at) { const f = timers.splice(i, 1)[0].fn; f(); }
      tellFirstLines(told, clock, r);
      if (catPos) {
        tellNearHints(catPos, r, carrying, told, ctx);
        // a wake-up beat saved unseen (both cells were in when the walk ended): it plays when she is near the dome
        if (r.step === M.STEP.both && !beat && !beatSeen && dist(catPos, P.DOME) < NEAR_DOME) startBeat();
      }

      // the Far Beacon: an amber blink while the Rover cell waits for her, a calm teal glow once it has been taken
      if (beacon) blinkBeacon(beacon, cellMode[1] === 'home', t, reducedMotion);

      // her meow, the call
      if (meowed) {
        meowed = false;
        // a meow with her paws in the Echo Crater's middle: the echo (Echo Crater's find)
        if (catPos && log && progression && inEcho(catPos)) { sound.echo(); noteMoonFind('echo', { log, progression }); }
        if (!beat) callPip();
      }

      // the beat
      if (beat) {
        const k = clock - beat.t0;
        power = smooth(k / BEAT.rise);
        applyPower();
        if (k >= BEAT.total) {
          beat = null;
          beatSeen = true;
          power = 1;
          applyPower();
          perform({ kind: 'beat' });
          say('moon-next-scope', phrase('moon.next.scope')); // the next step in words, right after the wake-up, so nobody has to open the board
        }
      } else if (r.step >= M.STEP.awake && power < 1) { power = 1; applyPower(); }

      // Pip
      pip.update(step, t, catPos ? { x: catPos.x, y: catPos.y, z: catPos.z, perched: !!session?.perched } : null, carrying !== null || rec().cells > 0);

      // the cells: each where its mode says
      for (const id of CELL_IDS) placeCell(id, t, catPos, session, camera);

      // the door slides apart as she comes (and shuts behind her): purely for show, it never stops her
      if (doorL && doorR) door = slideDoor(doorL, doorR, doorZ, door, catPos, step, reducedMotion);

      // the light column over the goal (always up while there is a goal; a meow or the idle schedule makes it bright) and Pip's picture
      if (goalDirty || clock - goalAt >= BEACON.every) { goalCur = goalPoint(); goalAt = clock; goalDirty = false; hold = !!ctx.beaconHold?.(); }
      const gc = goalCur;
      const rk = clock - ringT;
      ringing = !!gc && ringGoal !== null && rk >= 0 && rk < RING.secs;
      beaconOn = !!gc && (gc.g.kind !== 'done' || r.step < M.STEP.replied) && !beat && !hold; // 'done' before the story is told is the dome's board (both cells in, the wake-up beat still to come)
      if (gc && (ringing || beaconOn)) drawGoalLight(ring, shaft, gc, pip, r, catPos, { rk, ringing, beaconOn, t, reducedMotion });
      else { ring.visible = shaft.visible = false; }
      if (goalMark) { goalMark.update(step, gc && (ringing || beaconOn) ? ring.position : null, catPos, /** @type {{ cuePin?: unknown } | null} */ (session)?.cuePin); if (goalMark.up) ring.visible = shaft.visible = false; }
      drawBubble(bubble, bubbleInfo, clock - bubbleT, pip, ground, t, reducedMotion, ringGoal);

      // the finds: her paws, how long she has stood still
      if (catPos && log && progression) noteFindsAt(catPos, clock, rest, dust, { log, progression });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      goalMark?.dispose();
      offMeow?.();
      offFinds();
      sound.dispose();
      pip.dispose();
      board.dispose();
      bubble.dispose();
      removeMeshes(scene, [...cells, ring, shaft, bubble.sprite, glow], bubble.sprite.material);
      if (doorL) doorL.position.z = doorZ[0];
      if (doorR) doorR.position.z = doorZ[1];
    },
  };
}

export { MOON_FIND_IDS, pushOut };
