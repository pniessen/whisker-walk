// Couch play while cat two rides SkyReach's parachute: the couch reaches her rider through `life.skate.second` (src/coop/seatskate.js), the same way as a
// skateboard, and while it carries her the idle cat one is not walked off after her or hopped under her (found in the switch-on check, 2026-12-23: an idle cat one
// trotted after the flying cat two and was hopped 31 m to her). Once cat two is down again, follow-when-idle works as before. The real couch rig with fake pads.
import { describe, it, expect, afterEach } from 'vitest';
import { rig, pad, set, reset, PAD_BUTTONS, DT } from './helpers/couchrig.js';

afterEach(reset);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** A rider standing in for the parachute's (src/world/skychutesecond.js): while `on`, it carries cat two along a line, high over the ground. */
function fakeRider() {
  const r = { on: false, sources: [{ promptAt: () => null, interact: () => null }], leaping: false, stance: null, over: false,
    riding: () => r.on, press: () => r.on, release() { r.on = false; },
    carry(/** @type {number} */ dt, /** @type {import('three').Object3D} */ body) { if (!r.on) return false; body.position.x += 2 * dt; body.position.y = 12; return true; } };
  return r;
}

async function couch() {
  const r = rig();
  const s = r.session;
  const rider = fakeRider();
  s.areaLife = { update() {}, dispose() {}, skate: { second: () => rider } };
  set(r, pad(0, [PAD_BUTTONS.X]), pad(1)); r.tick(2);
  set(r, pad(0), pad(1)); r.tick(2);
  set(r, pad(0), pad(1, [PAD_BUTTONS.A])); r.tick(2);
  set(r, pad(0), pad(1)); r.tick(2);
  for (let i = 0; i < 40; i++) await new Promise((ok) => { setTimeout(ok, 5); }); // the seat file loads on her join
  return { r, s, rider, body: r.h.mover.body };
}

describe('couch play: cat two on the parachute, cat one idle', () => {
  it('the idle cat one stays where she stands while the parachute carries cat two far off', async () => {
    const c = await couch();
    c.r.cat.position.set(0, 0, 0);
    c.body.position.set(20, 0, 0);
    c.rider.on = true;
    for (let i = 0; i < 60 * 8; i++) c.r.tick(1); // 8 s: past the 3 s rest, past a stuck trot's 1.5 s
    expect(c.body.position.x).toBeGreaterThan(30); // the ride did carry her
    expect(flat(c.r.cat.position, { x: 0, z: 0 })).toBeLessThan(0.01);
  });

  it('down again, an idle cat one still trots to her friend (follow when idle is unchanged)', async () => {
    const c = await couch();
    c.r.cat.position.set(0, 0, 0);
    c.body.position.set(20, 0, 0);
    for (let i = 0; i < 60 * 8; i++) c.r.tick(1);
    expect(flat(c.r.cat.position, { x: 0, z: 0 })).toBeGreaterThan(3);
  });
});
