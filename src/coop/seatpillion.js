// Cat two on the back of cat one's ride (Crystal's boat and cart, Snowville's sled, skis and snowmobile, the Moon's sled, Venice's gondola). Those rides are one seat each and run on cat one's player,
// so cat two does not steer them or take their paws: it hops on beside cat one while she rides, is carried at her seat, and is set down beside her the moment her ride ends (she hops off,
// the run finishes, the walk or the place changes), never left sitting on a ride that has stopped. What the ride pays is cat one's own award, once, to the household save.
import { phrase } from '../clanphrases.js';
import './words.js';
import { createRideLeap } from '../game/rideleap.js';

export const PILLION_RIDES = Object.freeze(['crystal-boat', 'crystal-cart', 'snow-sled', 'snow-skis', 'snow-mobile', 'moon-sled', 'venice-gondola', 'snow-chair']);
export const PILLION = Object.freeze({ reach: 3.2, side: 0.45, setDown: 0.9 });

export function createSeat(/** @type {import('../types/coop.js').SeatHost} */ host) {
  let rec = /** @type {{ x: number, y: number, z: number } | null} */ (null), ride = /** @type {string | null | undefined} */ (null), wantOn = false, wantOff = false, want = /** @type {'on' | 'off' | null} */ (null);
  const sess = () => host.session();
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => sess()?.ground?.y(x, z) ?? 0;
  const ridden = () => { const s = sess(); const id = s?.fair?.riding?.id; return s?.perched && PILLION_RIDES.includes(/** @type {string} */ (id)) ? { rec: s.perched, id } : null; };
  const leap = createRideLeap({ floor: gy, reducedMotion: !!host.session()?.reducedMotion });
  const aim = { x: 0, y: 0, z: 0 };
  // beside her on the ride, where it is now
  const beside = () => {
    const s = /** @type {import('../types/coop.js').CoopSession} */ (sess()), yaw = s.cat.rotation.y, r = /** @type {NonNullable<typeof rec>} */ (rec);
    aim.x = r.x + Math.cos(yaw) * PILLION.side; aim.y = s.cat.position.y; aim.z = r.z - Math.sin(yaw) * PILLION.side; return aim;
  };
  const down = /** @param {boolean} [soft] */ (/** @type {import('three').Object3D | null | undefined} */ body, /** @type {import('../types/coop.js').SeatPlayer | null | undefined} */ player, soft) => {
    if (!rec) return;
    rec = null; ride = null;
    const c = sess()?.cat?.position;
    if (body && player && c) { // a jump down beside her (game/rideleap.js)
      const yaw = /** @type {import('../types/coop.js').CoopSession} */ (sess()).cat.rotation.y; const dry = /** @type {{ setDown?: () => { x: number, z: number } | null } | null | undefined} */ (sess()?.fair)?.setDown?.(); // (a ride over water names a dry spot)
      const x = dry?.x ?? c.x + Math.cos(yaw) * PILLION.setDown, z = dry?.z ?? c.z - Math.sin(yaw) * PILLION.setDown;
      const land = { x, y: gy(x, z) + 0.05, z };
      leap.begin({ cat: body, player }, { to: () => land }, true);
    } else if (player) { player.perchY = 0; player.halt?.(); }
    if (soft) host.say?.(phrase('coop.seat.pillion.end'));
  };
  const source = {
    forCats: 'two',
    promptAt(/** @type {import('../types/coop.js').XYZ | null | undefined} */ c) {
      want = null;
      if (!c) return null;
      if (leap.on) return null;
      if (rec) want = 'off';
      else {
        const r = ridden();
        if (r && Math.hypot(c.x - r.rec.x, c.z - r.rec.z) <= PILLION.reach && Math.abs(c.y - (/** @type {import('../types/coop.js').CoopSession} */ (sess()).cat?.position?.y ?? c.y)) < 4) want = 'on';
      }
      return want === 'off' ? phrase('coop.seat.pillion.off') : want === 'on' ? phrase('coop.seat.pillion.on') : null;
    },
    interact() {
      const w = want; want = null;
      if (w === 'on') wantOn = true; else if (w === 'off') wantOff = true;
      return w;
    },
  };
  return {
    sources: [source],
    riding: () => !!rec,
    get leaping() { return leap.on; },
    carry(/** @type {number} */ dt, /** @type {import('three').Object3D | null | undefined} */ body, /** @type {import('../types/coop.js').SeatPlayer | null | undefined} */ player) {
      if (!body || !player) return false;
      if (leap.on) {
        if (leap.boarding && ridden()?.rec !== rec) { rec = null; ride = null; leap.finish(); return false; } // her ride ended while cat two was on the way
        leap.step(dt); wantOn = false; wantOff = false; return true;
      }
      if (wantOn && !rec) { const r = ridden(); if (r) { rec = r.rec; ride = r.id; wantOn = false; host.say?.(phrase('coop.seat.pillion.tip')); leap.begin({ cat: body, player }, { to: beside }); return true; } }
      wantOn = false;
      if (wantOff && rec) { wantOff = false; down(body, player); return true; }
      wantOff = false;
      if (!rec) return false;
      const s = /** @type {import('../types/coop.js').CoopSession} */ (sess()); const r = ridden();
      if (!r || r.rec !== rec || r.id !== ride) { down(body, player, true); return true; } // her ride ended or changed: cat two jumps down
      const to = beside();
      body.position.set(to.x, to.y, to.z);
      body.rotation.y = s.cat.rotation.y;
      player.perchY = s.fair?.riding?.id === 'venice-gondola' ? to.y - gy(to.x, to.z) || 1e-6 : Math.max(0.05, rec.y); // (the gondola goes UNDER bridges: her height is the boat's, not the deck's above)
      player.halt?.();
      return true;
    },
    release(/** @type {import('three').Object3D | null | undefined} */ body, /** @type {import('../types/coop.js').SeatPlayer | null | undefined} */ player) { wantOn = false; wantOff = false; want = null; down(body, player); leap.finish(); },
  };
}
