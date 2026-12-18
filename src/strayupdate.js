import * as THREE from 'three';
import { animateCat } from './cat/animator.js';
import { NAME_TAG_RANGE } from './nametag.js';
import { groundOf, leanOnGround } from './ground.js';
import { bus } from './events.js';
import { leash } from './straycast.js';
import { legendPulse } from './straylegend.js';

/** @typedef {import('./types/net.js').Stray} Stray */
/** @typedef {import('./straycast.js').Bounds} Bounds */
/** @typedef {import('three').Vector3} Vec3 */

// The per-frame step of a walk's strays (split out of createStrayCats; behaviour unchanged).

const WANDER_SPEED = 1.4;
const SCURRY_SPEED = 2.6;
// A wandering stray whose straight line to its target runs into water or a
// keep-out is held at the edge by keepOut(). After STUCK_GIVE_UP seconds of
// making less than STUCK_PROGRESS of its stride towards the target it gives up
// on it the way it would on arriving. Measured from positions only: no draws.
const STUCK_GIVE_UP = 1.5;
const STUCK_PROGRESS = 0.25;
// A cat showing the way wears its name from this far (metres).
const LEAD_TAG_RANGE = 40;
const _wander = new THREE.Vector3(); // scratch: a wander step

/**
 * Builds update(dt, t, catPos, opts) for one walk's strays.
 * @param {{ strays: Stray[], glows: import('./straycast.js').Glow[], b: Bounds, core: Bounds, ground: ReturnType<typeof groundOf>, reducedMotion: boolean, keepOut: (s: Stray, v: Vec3, hold?: boolean) => Vec3, onGround: (v: Vec3, px: number, pz: number) => void, holdSpot: (s: Stray, p: { x: number, z: number }) => { x: number, z: number }, isCalm: () => boolean }} c
 */
export function makeStrayUpdate(c) {
  const { strays, glows, b, core, ground, reducedMotion, keepOut, onGround, holdSpot, isCalm } = c;
  let glowClock = 0;
  return function update(dt, t, catPos, opts = {}) {
      // v21 3b: the legendary glow breathes, off its own dt-driven clock. With
      // reduced motion the clock never moves, so the glow stays at the top of
      // the breath (legendPulse(0)): bright, and still.
      if (glows.length) {
        if (!reducedMotion && Number.isFinite(dt) && dt > 0) glowClock += dt;
        const { opacity, scale } = legendPulse(glowClock);
        for (const g of glows) {
          g.material.opacity = opacity;
          g.scale.setScalar(scale);
        }
      }
      for (const s of strays) {
        // v20: the reveal distance is a property of the TAG's mood, not of
        // this loop — a cross cat's tag carries roughly three times as far
        // (CROSS_NAME_TAG_RANGE), so the player can both give it a wide berth
        // and, the point of the whole feature, go and find the cat they want
        // to make up with. Read off the tag rather than branched on `s.cross`
        // here on purpose: setNameTagMood updates revealRange as part of the
        // repaint, so the reveal widens on the rupture and narrows again on
        // the reconciliation with nothing to keep in step at this call site.
        // The ?? covers a tag built before this field existed and the
        // headless case where makeNameTag returns null.
        if (s.tag) {
          const range = s.tag.userData?.revealRange ?? NAME_TAG_RANGE;
          s.tag.visible = catPos ? s.group.position.distanceTo(catPos) < range : false;
        }
        if (s.batCooldown > 0) s.batCooldown -= dt;
        const px = s.group.position.x;
        const pz = s.group.position.z;

        // A cat that is showing the way (setLead below): its leader moves it.
        // None of the wander FSM runs and nothing is drawn from its stream;
        // it is still kept on ground a stray may stand on. Its name shows
        // from further off, so the child can see who is waiting.
        if (s.lead) {
          if (s.tag && catPos) s.tag.visible = s.group.position.distanceTo(catPos) < LEAD_TAG_RANGE;
          const r = s.lead(s, dt, catPos, holdSpot);
          keepOut(s, s.group.position, true);
          onGround(s.group.position, px, pz);
          animateCat(s.group, r?.pose ?? 'follow', t, r?.speed ?? 0, reducedMotion);
          continue;
        }

        // shy strays scurry away from a fast, non-stalking approach — this overrides wander entirely
        if (s.personality === 'shy' && !isCalm() && s.state !== 'greet' && s.state !== 'cross') {
          if (s.scurry <= 0 && catPos &&
              s.group.position.distanceTo(catPos) < 4 &&
              (opts.catSpeed ?? 0) > 2.5 && !opts.stalking) {
            s.scurry = 2.5;
            bus.emit('tip', { id: 'creep', name: s.name }); // a hint, this device only; no dice
            s.scurryDir = (s.scurryDir ?? new THREE.Vector3()).copy(s.group.position).sub(catPos).setY(0);
            // Degenerate case only: the cat is standing exactly on you, so
            // there is no bearing to flee along and one has to be picked.
            // Drawn from the cat's own stream like every other roll below.
            if (s.scurryDir.lengthSq() < 0.0001) s.scurryDir.set(s.wanderRng() - 0.5, 0, s.wanderRng() - 0.5);
            s.scurryDir.normalize();
          }
          if (s.scurry > 0) {
            s.scurry -= dt;
            s.group.position.addScaledVector(/** @type {THREE.Vector3} */ (s.scurryDir), SCURRY_SPEED * dt);
            s.group.position.x = THREE.MathUtils.clamp(s.group.position.x, b.minX + 0.5, b.maxX - 0.5);
            s.group.position.z = THREE.MathUtils.clamp(s.group.position.z, b.minZ + 0.5, b.maxZ - 0.5);
            keepOut(s, s.group.position, true);
            onGround(s.group.position, px, pz);
            s.group.rotation.y = Math.atan2(/** @type {THREE.Vector3} */ (s.scurryDir).x, /** @type {THREE.Vector3} */ (s.scurryDir).z) + Math.PI;
            animateCat(s.group, 'follow', t, SCURRY_SPEED, reducedMotion);
            s.timer -= dt;
            continue;
          }
        }

        // playful strays run to bat an active toy within range: one somebody
        // is already playing with (toy.js `claimed`), never a ball still lying
        // where it was found (that one waits for the child) or one in a mouth
        if (s.personality === 'playful' && opts.toy?.active && opts.toy.claimed !== false && !opts.toy.held) {
          const dToy = s.group.position.distanceTo(opts.toy.mesh.position);
          if (dToy < 8) {
            s.state = 'wander';
            s.target = keepOut(s, leash(opts.toy.mesh.position.clone(), s.home, s.roam));
            s.timer = Math.max(s.timer, 1.5);
            if (dToy < 0.5 && s.batCooldown <= 0) {
              opts.toy.bat(s.group.position);
              s.batCooldown = 0.8;
            }
          }
        }

        s.timer -= dt;

        if (s.state === 'greet') {
          animateCat(s.group, 'requestPet', t, 0, reducedMotion); // sitting up, head raised toward you
          if (s.timer <= 0) {
            s.state = 'idle';
            s.pose = 'follow';
            s.timer = 2 + s.wanderRng() * 3;
          }
          continue;
        }

        // v20 Ruffled Fur — the recoil hold, the same shape as the greet hold
        // just above. When it expires the cat drops into the ordinary wander
        // FSM (its timer is already <= 0, so the idle branch below picks it up
        // on the very next frame and draws its own wander target from the same
        // pre-existing rolls); it stays CROSS the whole time, which is what
        // the resting-pose override further down reads.
        if (s.state === 'cross') {
          animateCat(s.group, 'cross', t, 0, reducedMotion);
          if (s.timer <= 0) s.state = 'idle';
          continue;
        }

        if (s.timer <= 0) {
          if (s.state === 'idle') {
            s.state = 'wander';
            const a = s.wanderRng() * Math.PI * 2;
            // A homed stray (C8) draws the same two values and stays within
            // its roam of home.
            const r = s.roam === null ? 4 + s.wanderRng() * 8 : s.wanderRng() * s.roam;
            s.target = s.home.clone();
            s.target.x += Math.sin(a) * r; s.target.z += Math.cos(a) * r;
            s.stuck = 0;
            s.target.x = THREE.MathUtils.clamp(s.target.x, core.minX + 2, core.maxX - 2);
            s.target.z = THREE.MathUtils.clamp(s.target.z, core.minZ + 2, core.maxZ - 2);
            keepOut(s, s.target);
            s.timer = 12; // give up on unreachable targets eventually
          } else {
            s.state = 'idle';
            s.pose = s.wanderRng() < 0.4 ? 'sniff' : 'follow';
            s.timer = 2 + s.wanderRng() * 4;
          }
        }

        let speed = 0;
        if (s.state === 'wander' && s.target) {
          const dir = _wander.copy(s.target).sub(s.group.position).setY(0);
          if (dir.length() < 0.4) {
            s.state = 'idle';
            s.pose = s.wanderRng() < 0.4 ? 'sniff' : 'follow';
            s.timer = 2 + s.wanderRng() * 4;
          } else {
            const before = dir.length();
            dir.normalize().multiplyScalar(WANDER_SPEED);
            s.group.position.addScaledVector(dir, dt);
            s.group.rotation.y = Math.atan2(dir.x, dir.z) + Math.PI;
            speed = WANDER_SPEED;
            keepOut(s, s.group.position, true);
            onGround(s.group.position, px, pz); // a rim holds it like an edge (no-op on flat ground)
            const gained = before - Math.hypot(s.target.x - s.group.position.x, s.target.z - s.group.position.z);
            s.stuck = gained < STUCK_PROGRESS * WANDER_SPEED * dt ? (s.stuck ?? 0) + dt : 0;
            // Held at an edge: end the wander on the next frame's timer check,
            // which goes idle with the same two draws an arrival makes.
            if ((s.stuck ?? 0) >= STUCK_GIVE_UP) { s.timer = 0; s.stuck = 0; }
          }
        } else {
          s.stuck = 0;
        }
        // The end of this stray's move for the frame: a straight line to a
        // target outside the keep-out can still cut across it, so the cat is
        // put back out wherever it ends up.
        keepOut(s, s.group.position, true);
        onGround(s.group.position, px, pz);
        // v20: a cross cat's RESTING pose is 'cross' — flattened ears, tail
        // up — whatever sniff/follow the wander FSM last picked for it, so it
        // reads as cross from further away than its tag is legible (spec
        // §4a.3). Walking is left alone: a cat crossing the map still walks.
        // Note strays are built { simple: true }, which skips whiskers, so
        // ears and tail are the whole vocabulary available here.
        const restPose = s.cross ? 'cross' : s.pose;
        animateCat(s.group, s.state === 'idle' ? restPose : 'follow', t, speed, reducedMotion);
      }
      // Gorge part 1 (R7): each stray leans to the slope under it, once its
      // spot and heading are final. Flat ground: not even the loop.
      if (!ground.flat) for (const s of strays) leanOnGround(s.group, ground);
  };
}
