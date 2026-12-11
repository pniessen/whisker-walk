// Skyreach's lines (slice 3): the prompts and what Wisp, the sky-flowers, the bell and the cushion say. The same plain lines in both word sets; no series word.
// A lazy file, imported by skyreachlife.js, so by the place's chunk, never start-up. "E — " is dropped on a phone and read as the pad's own button on a game pad (game/hud.js padFix).
// Every line is a fixed string or a number put into one: no player text reaches them.
import { addPhrases } from '../clanphrases.js';

export const SKYREACH_LINES = Object.freeze({
  'skyreach.flower': 'E — Gather the sky-flower',
  'skyreach.wisp': 'E — Say hello to Wisp',
  'skyreach.bell': 'E — Ring the bell',
  'skyreach.cushion': 'E — Sit on the cloud cushion',
  'skyreach.arrive': 'A little cloud called Wisp is resting nearby. Go and say hello!',
  'skyreach.wisp.start': 'Wisp is too small to float. Bring her breezes from three glowing sky-flowers.',
  'skyreach.wisp.more': (/** @type {number} */ left) => `Wisp wriggles happily! ${left === 1 ? 'One more sky-flower' : `${left} more sky-flowers`} to go.`,
  'skyreach.wisp.ready': 'Wisp feels light! Glide across and ring the bell for her.',
  'skyreach.wisp.done': 'Wisp does a happy twirl. She can float now!',
  'skyreach.got': (/** @type {number} */ n) => `A breeze for Wisp! ${n} of 3.`,
  'skyreach.got.all': 'Three breezes! Now glide across and ring the bell.',
  'skyreach.bell.early': (/** @type {number} */ left) => `Ding! Wisp still needs ${left === 1 ? 'one more breeze' : `${left} more breezes`} from the sky-flowers.`,
  'skyreach.rainbow': 'Wisp floats up and rains a rainbow! Glide home under it.',
  'skyreach.bell.again': 'Ding dong! Wisp twinkles back at you.',
  'skyreach.cloud.0': 'You curl up and watch the clouds. That one looks like a fish.',
  'skyreach.cloud.1': 'A cloud drifts by shaped like a sleeping cat.',
  'skyreach.cloud.2': 'That one is definitely a ball of yarn.',
  'skyreach.wisp.finish': 'E — Tell Wisp about her rainbow',
  'skyreach.finale': 'Wisp is floating, and the rainbow is hers! The little cloud twirls: thank you, friend. The sky is yours to glide.',
  'skyreach.hint.hello': 'Wisp is waiting by the path. Walk to the little cloud and press E.',
  'skyreach.hint.hello.plain': 'Follow the white beam of light to Wisp, then press E to say hello.',
  'skyreach.hint.flower': 'A sky-flower is waiting. Walk to it and press E to gather it.',
  'skyreach.hint.flower.plain': 'Follow the coloured beam of light to the next sky-flower, then press E.',
  'skyreach.hint.pad': 'All three breezes! Walk onto the pale pad on the edge and press E to glide.',
  'skyreach.hint.pad.plain': 'Follow the blue beam of light to the pad, stand on it and press E to glide.',
  'skyreach.hint.bell': 'The bell is waiting under the wooden arch. Walk to it and press E to ring it.',
  'skyreach.hint.bell.plain': 'Follow the golden beam of light to the bell, then press E.',
  'skyreach.hint.home': 'The wind can carry you back. Stand on the pale pad and press E to glide home.',
  'skyreach.hint.home.plain': 'Follow the blue beam of light to the pad, stand on it and press E to glide.',
  'skyreach.hint.finish': 'Wisp is waiting under her rainbow. Walk to her and press E.',
  'skyreach.hint.finish.plain': 'Follow the white beam of light to Wisp, then press E.',
  'skyreach.carried': 'Whoosh! The wind is carrying you across.',
});

addPhrases(SKYREACH_LINES);
