// =============================================================================
// The Fairground's four finds (split out of fairgames.js): the fortune-teller,
// the music box, the candyfloss wisp and the juggler with his dropped ball, and
// the runaway balloon. Pure, per device, plain numbers; the draw order of
// `rng` is the same as it was inside createFairGames (one draw, the balloon's phase).
// =============================================================================
import { clearance, pushOut, inRect } from './farmsim.js';
import { GAME, dist, clamp, TAU, inWater } from './fairgamesconst.js';

// createFairFinds(area, rng, events) -> { stepFinds(dt, cat), fortune, wisp, ball, balloon }
export function createFairFinds(area, rng, events) {
  const A = area.anchors;
  const colliders = area.colliders ?? [];
  const bounds = area.bounds;
  const waters = area.waters ?? [];
  // ---- the finds -------------------------------------------------------------------
  const at = { fortune: false, musicbox: false, candyfloss: false, juggler: false };
  const find = (id) => events.push({ type: 'find', id });
  const edge = (id, now) => { const fresh = now && !at[id]; if (fresh) find(id); at[id] = now; return fresh; };
  const fortune = { showing: false };
  const wisp = { t: 0 };
  // the juggler's dropped ball
  const ball = { out: false, x: A.juggler.x, y: 0, z: A.juggler.z, vx: 0, vy: 0, vz: 0, down: false, spin: 0 };
  // the runaway balloon: 'free' | 'caught'
  const field = A.balloonField;
  const mid = { x: (field.minX + field.maxX) / 2, z: (field.minZ + field.maxZ) / 2 };
  const balloon = { state: 'free', x: mid.x, z: mid.z, phase: rng() * TAU, shy: false };
  const keepInField = (p) => {
    p.x = clamp(p.x, field.minX + GAME.BALLOON_INSET, field.maxX - GAME.BALLOON_INSET);
    p.z = clamp(p.z, field.minZ + GAME.BALLOON_INSET, field.maxZ - GAME.BALLOON_INSET);
    const q = pushOut(p, colliders, 0.6);
    p.x = clamp(q.x, field.minX + GAME.BALLOON_INSET, field.maxX - GAME.BALLOON_INSET);
    p.z = clamp(q.z, field.minZ + GAME.BALLOON_INSET, field.maxZ - GAME.BALLOON_INSET);
  };
  keepInField(balloon);

  function dropBall(cat) {
    const d = dist(cat, A.juggler) || 1;
    const nx = (cat.x - A.juggler.x) / d;
    const nz = (cat.z - A.juggler.z) / d;
    ball.out = true;
    ball.down = false;
    ball.x = A.juggler.x + nx * 0.45;
    ball.z = A.juggler.z + nz * 0.45;
    ball.y = 1.45;
    ball.vy = 0;
    // it lands and rolls a little way towards her, never as far as she stands
    ball.vx = nx * 1.1;
    ball.vz = nz * 1.1;
    events.push({ type: 'juggler-drop' });
  }
  function stepBall(dt, cat) {
    if (!ball.out) return;
    if (!ball.down) {
      ball.vy -= 9.8 * dt;
      ball.y += ball.vy * dt;
      ball.x += ball.vx * dt * 0.3;
      ball.z += ball.vz * dt * 0.3;
      if (ball.y <= GAME.BALL_R) { ball.y = GAME.BALL_R; ball.down = true; events.push({ type: 'ball-thud' }); }
      return;
    }
    const d = dist(cat, ball);
    if (!cat.perched && !cat.inWater && d < GAME.BALL_BAT && Math.hypot(ball.vx, ball.vz) < 0.4) {
      const nx = d > 1e-3 ? (ball.x - cat.x) / d : cat.fx ?? 0;
      const nz = d > 1e-3 ? (ball.z - cat.z) / d : cat.fz ?? 1;
      ball.vx = nx * GAME.BALL_ROLL;
      ball.vz = nz * GAME.BALL_ROLL;
      events.push({ type: 'ball-bat' });
    }
    const v = Math.hypot(ball.vx, ball.vz);
    if (v < 0.02) { ball.vx = 0; ball.vz = 0; }
    else {
      const nx = ball.x + ball.vx * dt;
      const nz = ball.z + ball.vz * dt;
      // it stops at anything solid, at the edge of the fair and at the water
      if (!inRect(bounds, nx, nz, 0.3) || clearance(colliders, nx, nz) < GAME.BALL_R || inWater(waters, nx, nz, 0.2)) {
        ball.vx = 0; ball.vz = 0;
      } else {
        ball.x = nx; ball.z = nz;
        ball.spin += (v * dt) / GAME.BALL_R;
        const slow = Math.max(0, v - 2.2 * dt) / v;
        ball.vx *= slow; ball.vz *= slow;
      }
    }
    // she has gone: he picks it up, and juggles three again
    if (dist(cat, A.juggler) > GAME.JUGGLER_FAR) { ball.out = false; ball.down = false; ball.vx = 0; ball.vz = 0; }
  }
  function stepBalloon(dt, cat) {
    if (balloon.state !== 'free') return;
    const d = dist(cat, balloon);
    if (cat.pouncing && !cat.perched && d < GAME.BALLOON_CATCH) {
      balloon.state = 'caught';
      events.push({ type: 'balloon-caught', x: balloon.x, z: balloon.z });
      find('balloon');
      return;
    }
    balloon.shy = d < GAME.BALLOON_SHY;
    if (balloon.shy) {
      // away from her, never towards
      const nx = d > 1e-3 ? (balloon.x - cat.x) / d : 0;
      const nz = d > 1e-3 ? (balloon.z - cat.z) / d : 1;
      balloon.x += nx * GAME.BALLOON_FLEE * dt;
      balloon.z += nz * GAME.BALLOON_FLEE * dt;
    } else {
      // left alone it wanders its field: a slow loop about the middle
      balloon.phase += dt * 0.11;
      if (balloon.phase > TAU * 3) balloon.phase -= TAU * 3;
      const tx = mid.x + Math.sin(balloon.phase) * (field.maxX - field.minX) * 0.32;
      const tz = mid.z + Math.sin(balloon.phase * 2 / 3 + 1) * (field.maxZ - field.minZ) * 0.32;
      const q = Math.hypot(tx - balloon.x, tz - balloon.z);
      const stepLen = Math.min(q, GAME.BALLOON_DRIFT * dt);
      // (never drifting to within reach of her on its own)
      const nx = q > 1e-6 ? balloon.x + ((tx - balloon.x) / q) * stepLen : balloon.x;
      const nz = q > 1e-6 ? balloon.z + ((tz - balloon.z) / q) * stepLen : balloon.z;
      if (Math.hypot(nx - cat.x, nz - cat.z) >= GAME.BALLOON_SHY) { balloon.x = nx; balloon.z = nz; }
    }
    keepInField(balloon);
  }
  function stepFinds(dt, cat) {
    const ground = !cat.perched && !cat.inWater;
    fortune.showing = ground && dist(cat, A.fortuneSeat) < GAME.FORTUNE_R + 0.5;
    edge('fortune', ground && dist(cat, A.fortuneSeat) < GAME.FORTUNE_R);
    edge('musicbox', ground && dist(cat, A.musicBox) < GAME.MUSIC_R);
    if (edge('candyfloss', ground && dist(cat, A.candyfloss) < GAME.FLOSS_R)) { wisp.t = GAME.WISP_TIME; events.push({ type: 'wisp' }); }
    if (wisp.t > 0) wisp.t = Math.max(0, wisp.t - dt);
    const watching = ground && dist(cat, A.jugglerWatch) < GAME.WATCH_R;
    if (watching && !at.juggler && !ball.out) { dropBall(cat); find('juggler'); }
    at.juggler = watching;
    stepBall(dt, cat);
    stepBalloon(dt, cat);
  }

  return { stepFinds, fortune, wisp, ball, balloon };
}
