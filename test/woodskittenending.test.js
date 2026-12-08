import './helpers/jobtools.js';
// Woods W1 ending: the mother steps toward the kitten and settles facing it. She must not turn round and round (the playtester's "turntable"):
// whichever side the player stands on, her total turning stays small and she ends facing the kitten.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const A = await import('../src/jobs/places/woodsacts.js');
const W = await import('../src/jobs/places/woodsdata.js');
const { ENDINGS } = await import('../src/jobs/live.js');

const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

function run(angle, reduced = false, motherYaw = 0) {
  const scene = new THREE.Scene();
  const actorCtx = { scene, people: () => null, reducedMotion: reduced, groundY: () => 0 };
  const mk = (opts) => A.makeCat(actorCtx, opts, { reduced });
  const mother = mk({ breed: 'tabby', scale: 1.25, at: W.MEET, yaw: motherYaw });
  const kitten = mk({ breed: 'tabby', scale: 0.62, at: W.MEET, yaw: 0 });
  const cat = new THREE.Vector3(W.MEET.x + Math.cos(angle) * 1.6, 0, W.MEET.z + Math.sin(angle) * 1.6);
  const items = { take() {} };
  const cast = { adopt: (who) => (who === 'mother' ? mother : who === 'kitten' ? kitten : null) };
  const end = ENDINGS['woods-kitten-home']({ reduced, session: { cat: { position: cat }, carry: { items } }, actorCtx, groundY: () => 0, cast, cues: null });
  let prev = mother.group.rotation.y, total = 0, done = false;
  for (let i = 0; i < 60 * 4 && !done; i++) {
    done = end.update(1 / 60);
    const y = mother.group.rotation.y;
    total += Math.abs(wrap(y - prev)); prev = y;
  }
  // the kitten sits where it was set down: 0.9 m from the player toward the mother
  const k = kitten.group.position, m = mother.group.position;
  const want = Math.atan2(k.x - m.x, k.z - m.z) + Math.PI; // the model faces -z
  const err = Math.abs(wrap(want - mother.group.rotation.y));
  end.dispose();
  return { total, err, need: Math.abs(wrap(prev - motherYaw)) };
}

describe('Woods kitten ending: the mother does not spin', () => {
  const angles = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);
  for (const reduced of [false, true]) {
    it(`from every side of her (${reduced ? 'reduced motion' : 'full motion'}) she turns little and ends facing the kitten`, () => {
      for (const a of angles) for (const y of [0, 2, -2.5]) {
        const { total, err, need } = run(a, reduced, y);
        expect(total, `approach ${a.toFixed(2)} yaw ${y}`).toBeLessThan(reduced ? 4 : need + 0.9); // the turn she cannot avoid, plus a little; never near a full circle
        expect(err, `approach ${a.toFixed(2)} yaw ${y}`).toBeLessThan(0.3);
      }
    });
  }
});
