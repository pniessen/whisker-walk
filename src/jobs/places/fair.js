// =============================================================================
// PLACE JOBS, THE FAIRGROUND: THE JUGGLER'S PINS (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   fair-juggler   The show starts soon   listen, search (two pins by the stalls and the teacups), reach (the helter-skelter's gallery, six hops), carry (the pin down the slide, to the field)
// Where things are: fairdata.js. What they look like and do: fairacts.js. Every step is found from where the last one ended by SIGHT: the juggler is in the middle of the midway, in view from the spawn,
// juggling a pin, and turns and calls toward the first pin's glint; the pins glint in the grass; a gull cries on the helter-skelter's gallery beside the last pin while the juggler hurries off across the
// fair toward the field, looking up at the tower; the pin tumbles down the slide, and the juggler waves from the field. The job id is "fair-juggler" (the id must start with the place id and a dash).
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerFairActs } from './fairacts.js';
import { SPAWN, JUGGLER, LISTEN, PIN1, PIN2, SEARCH_AT, GALLERY, RAIL_PIN, GULL, STAIRS, RETRY_REACH, MAT, WAIT, STAGE, STAGE_STAND, WALK1, WALK2 } from './fairdata.js';

registerJobText({
  'fair.job.juggler.premise': () => phrase('fair.job.juggler.premise'),
  'fair.job.juggler.finish': () => phrase('fair.job.juggler.finish'),
});
registerFairActs();

const at2 = (p) => ({ x: p.x, z: p.z });
const yawFacing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the person and critter models face -z
const juggler = () => ({ type: 'fair-juggler', who: 'juggler', at: at2(JUGGLER), yaw: yawFacing(JUGGLER, SPAWN), pins: 1 });
const gull = () => ({ type: 'fair-gull', who: 'gull', at: { x: GULL.x, y: GULL.y, z: GULL.z }, yaw: yawFacing(GULL, STAGE) });
const TOWER_TOP = { x: GALLERY.x, y: GALLERY.y + 0.8, z: GALLERY.z }; // where the juggler looks up to
const GO_WAIT = { ...at2(WAIT), via: WALK1.map(at2), then: { x: PIN2.x, y: 0.3, z: PIN2.z } }; // ahead of her, to stand by the second pin
const RUN = { ...at2(STAGE), via: WALK2.map(at2), then: TOWER_TOP, append: true }; // on, to the field

const JUGGLE = Object.freeze({
  id: 'fair-juggler', place: 'fair', icon: 'pin', premise: 'fair.job.juggler.premise', finish: 'fair.job.juggler.finish', ending: 'fair-show',
  cast: [juggler()], // the juggler stands on the midway from the glimpse on, and he is the one who hurries off to the field
  // the gallery of the helter-skelter, where the last pin is, then the juggler on the midway, where the job begins
  glimpse: [
    { x: -17, y: 6, z: -21, lookX: GALLERY.x, lookY: 7, lookZ: GALLERY.z },
    { x: 0, y: 2.5, z: 46.4, lookX: JUGGLER.x, lookY: 1.4, lookZ: JUGGLER.z },
  ],
  steps: [
    { // 1. up the midway a juggler juggles one pin, looks at her, then stops, calls, and turns to look at a glint in the grass by the stalls
      kind: 'listen', where: { x: LISTEN.x, z: LISTEN.z, r: LISTEN.r },
      handoff: { sight: 'A juggler on the midway ahead juggles a single pin, and watches her come in under the gate', at: at2(JUGGLER), actor: { who: 'juggler', act: 'look' } },
      beacon: { sight: 'the juggler stops, waves and turns to look at a twinkling pin lying in the grass by the stalls, pale rings spreading from him as he calls', at: at2(PIN1), sound: 'chime', actor: { who: 'juggler', act: 'show', to: at2(PIN1) } },
      notice: { x: JUGGLER.x, y: 1.4, z: JUGGLER.z }, state: 'she is beside the juggler', stamp: '🤹',
      kidSays: 'A juggler only has one pin left! He is looking at something shiny in the grass over there.',
      fx: ['fair-glints', 'callring', 'clearzone'],
    },
    { // 2. two lost pins: one by the stalls, one by the teacups, each a glint in the grass
      kind: 'search', where: { x: SEARCH_AT.x, z: SEARCH_AT.z, r: SEARCH_AT.r }, items: [at2(PIN1), at2(PIN2)],
      handoff: { sight: 'The juggler waves both arms at the twinkling pin on the path, then hurries off down the midway and round the plaza', at: at2(PIN1), sound: 'call', actor: { who: 'juggler', act: 'walkTo', to: GO_WAIT } },
      beacon: { sight: 'far off by the teacups the juggler stops and looks down at a second twinkling pin in the grass, with a small chime from it', at: at2(PIN2), sound: 'chime' },
      notice: { x: PIN1.x, y: 0.3, z: PIN1.z }, state: 'she has found both pins in the grass', stamp: '🔍',
      kidSays: 'Little pins are lying in the grass, glittering! I find both of them.',
      fx: ['fair-pins', 'callring', 'clearzone'],
    },
    { // 3. a gull cries on the helter-skelter's gallery beside the last pin; the juggler hurries off to the field, looking up at the tower; she climbs the stairs inside (six hops)
      kind: 'reach', where: { x: GALLERY.x, z: GALLERY.z, y: GALLERY.y, r: 1.6 }, retry: at2(RETRY_REACH),
      handoff: { sight: 'The juggler hurries off across the fair toward the field, and a gull cries from the very top of the striped tower', at: { x: RAIL_PIN.x, z: RAIL_PIN.z }, sound: 'gull', actor: { who: 'juggler', act: 'walkTo', to: RUN } },
      beacon: { sight: 'a gull on the tower top crying beside a twinkling pin, pale rings spreading from it, and glowing steps up the inside of the tower', at: { x: RAIL_PIN.x, y: RAIL_PIN.y + 0.2, z: RAIL_PIN.z }, sound: 'gull', stairs: STAIRS.map((p) => ({ ...p })), actor: { who: 'gull', act: 'call' } },
      notice: { x: RAIL_PIN.x, y: RAIL_PIN.y, z: RAIL_PIN.z }, state: 'she is at the very top of the helter-skelter, by the gull and the pin', stamp: '🧗',
      kidSays: 'A gull is shouting at the very top of the tower, right by the last pin! I climb the stairs inside.',
      actors: [gull()], fx: ['fair-rail', 'stairglow', 'callring', 'clearzone'],
    },
    { // 4. the pin tumbles down the slide to the mat; she picks it up and carries it across the fair to the juggler, who waves from the field
      kind: 'carry', item: 'fair-pin', itemKind: 'pin', itemAt: at2(MAT), autoDrop: true, where: { x: STAGE_STAND.x, z: STAGE_STAND.z, r: STAGE_STAND.r },
      handoff: { sight: 'The pin rolls off the gallery and tumbles round and round the slide, and far off in the field the juggler waves both arms', at: at2(MAT), sound: 'call', actor: { who: 'juggler', act: 'call' } },
      beacon: { sight: 'a twinkle where the slide ends, and the juggler waiting in the open field, waving to her', at: at2(MAT), actor: { who: 'juggler', act: 'look' } },
      notice: { x: MAT.x, y: 0.3, z: MAT.z }, state: 'the pin is back with the juggler', stamp: '🎪',
      kidSays: 'The pin slid all the way down! I pick it up and carry it over to the juggler waiting in the field.',
      fx: ['fair-slide', 'callring', 'clearzone'],
    },
  ],
});

export const RECIPES = Object.freeze([JUGGLE]);
