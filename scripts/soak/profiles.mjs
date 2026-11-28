// Device profiles for the soak (--profile). Pure data plus resolve helpers.
// desk = today's soak; ipad7 = the A10 iPad as the game sees it in the app (bridge object, rung 7);
// phone = a recent iPhone; tv = the 1080p TV layout.
import { parseSize } from './diagnose.mjs';

const IPAD_UA = 'Mozilla/5.0 (iPad; CPU OS 15_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1';
const PHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

export const PROFILES = Object.freeze({
  desk: Object.freeze({ width: 1280, height: 720, scale: 1, mobile: false, touch: false, bridge: null, ua: null, throttle: 1, tv: 0 }),
  ipad7: Object.freeze({ width: 1080, height: 810, scale: 2, mobile: true, touch: true, bridge: Object.freeze({ model: 'iPad7,11', memoryGB: 2.9, thermal: 'nominal', lowPower: false, haptics: false }), ua: IPAD_UA, throttle: 6, tv: 0 }),
  // placeholder identifier; swap for the 18 Pro's if ios/ names it
  phone: Object.freeze({ width: 852, height: 393, scale: 3, mobile: true, touch: true, bridge: Object.freeze({ model: 'iPhone17,1', memoryGB: 8, thermal: 'nominal', lowPower: false, haptics: true }), ua: PHONE_UA, throttle: 1, tv: 0 }),
  tv: Object.freeze({ width: 1920, height: 1080, scale: 1, mobile: false, touch: false, bridge: null, ua: null, throttle: 1, tv: 1 }),
});
export const PROFILE_NAMES = Object.freeze(Object.keys(PROFILES));
export const DEFAULT_SIZE = '1280x720';

// What the driver applies for these options. An explicit --size beats the profile's viewport.
export function profileSettings(opts) {
  const p = PROFILES[opts.profile ?? 'desk'];
  if (!p) throw new Error(`unknown profile "${opts.profile}"`);
  const explicit = opts.size && opts.size !== DEFAULT_SIZE;
  const { w, h } = explicit ? parseSize(opts.size) : { w: p.width, h: p.height };
  return { name: opts.profile ?? 'desk', w, h, scale: p.scale, mobile: p.mobile, touch: p.touch, bridge: p.bridge, ua: p.ua };
}
