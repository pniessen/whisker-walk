import * as THREE from 'three';
import { bus } from './events.js';

// The per-frame movement of one critter (split out of critters.js's
// createCritters, review F: same code, same order, one function). The state
// it shares with the factory rides in `cx`: S (what the cat is doing, set by
// update and markStalked), the ground, and the factory's own helpers.

// How fast a called critter's IDLE ANCHOR glides (see spawn/update). Slow on
// purpose: the anchor carries the critter's whole patrol pattern with it, so
// this is the speed the pattern drifts over, not a dash.
const ANCHOR_SPEED = 2.2;
// v21 3b Task 13 — prey that evades. The three grounded runners notice a cat
// that comes close and bolt for cover: the nearest of the area's hides
// (propsets.js) within HIDE_SEARCH, at their own dash speed. A trotting cat is
// noticed at PREY_NOTICE; a stalking one gets to PREY_NOTICE_STALKED, which is
// the whole point of stalking. Once within HIDE_REACH of its cover the critter
// is hidden for the rest of the walk: invisible, unspottable, and skipped by
// every way the cat can reach a critter. With no cover in reach it dashes away
// and comes back, exactly as a pounce-tag sends it. Positions only — nothing
// here rolls, so it never touches the injected rng or Math.random.
export const PREY_NOTICE = 3.5;
export const PREY_NOTICE_STALKED = 1.2;
export const HIDE_REACH = 0.4;
// Ruling R27 — stalking pays off. A critter that notices a STALKING (or still,
// R29) cat freezes for PREY_STARTLE seconds before it bolts, the way a real
// mouse does; a trotting cat gets no startle. A fixed time, never a roll.
// Tuned against the real lunge (player.js) — see task-13-report.md, Fix round 1.
export const PREY_STARTLE = 0.5;
// Gorge G9 — the mountain goat on the shoulder only ever bolts: it is in none
// of STALKABLE, PREY or CHASEABLE, so it can't be stalked, pounced or called.
// It notices a cat at GOAT_NOTICE measured in 2D (from the clifftop the cat is
// 2 m below it, and in 3D it would hardly ever notice her), bounds off at
// GOAT_FLEE and hides on its own level.
export const GOAT_NOTICE = 6;
const GOAT_FLEE = 7.0;

// Where a villager visibly stands: its figure (offset by the spawn's standOff)
// when it has one, else the group. `out` is filled and returned. Interaction
// ranges for villagers measure from here, never from group.position.
export function villagerPos(c, out) {
  return c.figure ? c.figure.getWorldPosition(out) : out.copy(c.group.position);
}

const _vp = new THREE.Vector3();
const _s1 = new THREE.Vector3(); // scratch for the per-frame movement branches

// Moves one critter for this frame. Returns true when the critter removed
// itself (a finished dash), so the caller steps its index back.
export function stepCritter(cx, c, dt, t, playerPos, catPos, quiet, herHead, cat) {
  const { S, ground, onGround, nearestHide, hide, remove, fleeScale, posePeople } = cx;
  if (c.hidden) return false; // Task 13: in cover for the rest of the walk
  const p = c.group.position;
  const px = p.x;
  const pz = p.z;
  const dPlayer = p.distanceTo(playerPos);
  const dCat = p.distanceTo(catPos);
  const threat = Math.min(dPlayer, dCat);

  // v18 Far Call: ease the idle anchor toward wherever it is currently
  // aimed — the caller while a call is live, home once it lapses. With
  // no call in play anchorTo is null and the anchor is already home, so
  // this is a single Vector3 equality check and nothing moves.
  if (c.drawT > 0) {
    c.drawT -= dt;
    if (c.drawT <= 0) {
      c.anchorTo = null;
      c.calm = true; // R32: it came because it was called — see the prey branch
    }
  }
  const anchorGoal = c.anchorTo ?? c.anchorHome;
  if (!c.anchor.equals(anchorGoal)) {
    const step = ANCHOR_SPEED * dt;
    const toGoal = _s1.copy(anchorGoal).sub(c.anchor);
    if (toGoal.length() <= step) c.anchor.copy(anchorGoal);
    else c.anchor.addScaledVector(toGoal.normalize(), step);
  }

  if (c.moment) {
    // scripted dash: out 3s, back 3s, then despawn
    c.moment.t += dt;
    const target = c.moment.t < 3 ? c.moment.target
      : c.anchor;
    const dir = _s1.copy(target).sub(p).setY(0);
    if (dir.length() > 0.2) {
      p.addScaledVector(dir.normalize(), dt * 5);
      onGround(p, px, pz);
    }
    if (c.moment.t > 6) { remove(c); return true; }
    return false;
  }

  if (c.type === 'bird' || c.type === 'seagull') {
    if (c.fleeing) {
      p.y += dt * 6;
      p.x += Math.sin(c.phase) * dt * 4;
      p.z += Math.cos(c.phase) * dt * 4;
      if (!ground.flat) ground.slide(px, pz, p); // flying up: its height is its own
      c.cooldown -= dt;
      if (c.cooldown <= 0) {
        p.set(c.anchor.x, ground.y(c.anchor.x, c.anchor.z), c.anchor.z);
        c.fleeing = false;
      }
    } else {
      p.y = ground.y(p.x, p.z) + Math.abs(Math.sin(t * 3 + c.phase)) * 0.08; // hop
      if (threat < 2.5 * quiet * fleeScale * S.fleeModifier * (c.type === 'seagull' ? 1.4 : 1)) {
        c.fleeing = true;
        c.cooldown = 18;
      }
    }
  } else if (c.type === 'squirrel' || c.type === 'mouse' || c.type === 'rat' || c.type === 'rabbit' || c.type === 'frog' || c.type === 'goat') {
    // Every flee speed stays under the 9 m/s pounce lunge, so a child can still tag one.
    // (The goat can't be tagged at all; it only bolts.)
    const goat = c.type === 'goat';
    const fleeSpeed = goat ? GOAT_FLEE : c.type === 'mouse' ? 6.5 : c.type === 'rabbit' ? 6.0 : c.type === 'frog' ? 5.0 : c.type === 'rat' ? 5.5 : 4.5;
    // Task 13: noticing the cat. Off cover, it is the pounce-tag's dash.
    // A stalking or still cat is noticed late and startles it first
    // (R27, R29); a critter answering a Far Call came because it was
    // called, and notices nothing while the call lasts (R28) — nor after
    // it (R32), until the cat has once been out past PREY_NOTICE or the
    // critter is back at its home anchor, whichever comes first.
    if (c.calm && (dCat > PREY_NOTICE || c.anchor.equals(c.anchorHome))) c.calm = false;
    // The goat notices any cat at GOAT_NOTICE, in 2D, and never freezes first.
    const sneaky = !goat && (S.catStalking || S.catStill);
    const near = goat ? Math.hypot(p.x - catPos.x, p.z - catPos.z) < GOAT_NOTICE
      : dCat < quiet * (sneaky ? PREY_NOTICE_STALKED : PREY_NOTICE);
    if (!c.fleeing && !(c.drawT > 0) && !c.calm && near) {
      c.fleeing = true;
      c.cooldown = 3;
      c.hideAt = nearestHide(p);
      // No freezing on top of its own cover: it is simply in.
      const atCover = c.hideAt && p.distanceTo(c.hideAt) <= HIDE_REACH;
      c.startleT = sneaky && !atCover ? PREY_STARTLE : 0;
    }
    if (c.startleT > 0) {
      c.startleT -= dt; // frozen to the spot
    } else if (c.fleeing && c.hideAt) {
      // running for cover: straight there, at the dash speed, until it is in
      const to = _s1.copy(c.hideAt).sub(p).setY(0);
      const d = to.length();
      if (d > HIDE_REACH) {
        p.addScaledVector(to.normalize(), Math.min(dt * fleeSpeed, d));
        onGround(p, px, pz);
      }
      if (p.distanceTo(c.hideAt) <= HIDE_REACH) hide(c);
    } else if (c.fleeing) {
      // pounce-tagged: dash away from the cat for a few seconds, then resume patrol
      const away = _s1.copy(p).sub(catPos).setY(0);
      if (away.lengthSq() < 1e-4) away.set(1, 0, 0);
      away.normalize();
      p.addScaledVector(away, dt * fleeSpeed);
      onGround(p, px, pz);
      c.cooldown -= dt;
      if (c.cooldown <= 0) {
        c.fleeing = false;
        // The catch is over: if it later gets away to cover untouched,
        // that is an escape like any other, and the walk hears of it.
        c.tagged = false;
      }
    } else {
      const a = c.anchor;
      const bPt = _s1.copy(a).add(c.patrolSpan);
      const k = (Math.sin(t * 0.6 + c.phase) + 1) / 2;
      p.lerpVectors(a, bPt, k);
      if (!ground.flat) p.y = ground.y(p.x, p.z);
    }
    // A bolting frog hops; every other frame (patrol, startle, hidden) it sits on the ground.
    if (c.type === 'frog') {
      p.y = ground.y(p.x, p.z) + (c.fleeing && !(c.startleT > 0) ? 0.12 * Math.abs(Math.sin(12 * t)) : 0);
    }
    // A bolting goat bounds; stopped, it stands on the ground.
    if (goat) p.y = ground.y(p.x, p.z) + (c.fleeing ? 0.25 * Math.abs(Math.sin(9 * t)) : 0);
  } else if (c.type === 'butterfly' || c.type === 'firefly') {
    const cx = c.trail ? catPos.x : c.anchor.x;
    const cz = c.trail ? catPos.z : c.anchor.z;
    p.x = cx + Math.sin(t * 0.8 + c.phase) * 1.5;
    p.z = cz + Math.cos(t * 0.6 + c.phase) * 1.5;
    p.y = ground.y(p.x, p.z) + 0.8 + Math.sin(t * 2 + c.phase) * 0.3;
  } else if (c.type === 'duck') {
    const r = 2;
    p.x = c.anchor.x + Math.cos(t * 0.3 + c.phase) * r;
    p.z = c.anchor.z + Math.sin(t * 0.3 + c.phase) * r;
    c.group.rotation.y = -(t * 0.3 + c.phase);
    if (!ground.flat) p.y = ground.y(p.x, p.z);
  } else if (c.type === 'crab') {
    p.x = c.anchor.x + Math.sin(t * 1.5 + c.phase) * 1.2;
    if (!ground.flat) p.y = ground.y(p.x, p.z);
  } else if (c.type === 'villager') {
    if (c.meowWaveT > 0) c.meowWaveT -= dt;
    if (c.dismayT > 0) c.dismayT -= dt;
    const dWave = villagerPos(c, _vp).distanceTo(playerPos);
    const waving = dWave < 5 || c.meowWaveT > 0;
    if (waving) {
      if (!c.waved && dWave < 5) {
        c.waved = true;
        bus.emit('villager:wave', { id: c.id });
      }
    } else if (dWave > 8) c.waved = false;
    if (c.people) posePeople(c, dt, t, waving, _vp, catPos, herHead, cat);
  }
  return false;
}
