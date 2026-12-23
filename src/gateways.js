// Gateways: where each place's gate ends stand, and nothing else. Pure data and
// lookups (no THREE, no DOM, no imports), so the world code that draws a gate,
// the walk that asks at it and the tests that prove it all read one table.
//
// A map road (GATEWAYS in worldmap.js) has two ends, one in each place. Each
// end is a row of GATEWAY_ENDS:
//   id, gateway   this end's name, and the map road it belongs to
//   x, z, faces   where it stands, and the way the cat walks through it
//   to, twin      the place beyond, and the id of the end that place has
//   look          how it is drawn (GATE_LOOKS); 'none' when the area draws it
//   placement     'edge' (a gate on the area's edge) or 'inside' (a door or a
//                 climb within the area; needs an explicit `arrive`). A place
//                 fenced short of its bounds (the Fair's and the Farm's white
//                 front fences, 5 m in) has its edge at that fence: an 'edge'
//                 gate there is set into the fence (cutForGates below).
//   lane          optional [x1, z1, x2, z2] path joining the end to the area's walks
//   laneLook      how the lane is drawn (LANE_LOOKS): 'gravel' (default; the
//                 Park's lanes) or 'paving' (the town's path to the Market's
//                 signpost: the pavement's own slabs, carried round the
//                 corner from the street, world/gateway.js)
//   arrive        where a cat coming in through this end lands: { x, z, yaw }.
//                 Without one she lands ARRIVE_IN m inside the end, facing in.
//   wings         optional [hinge side, latch side]: metres of railing running
//                 on along the edge line from each post, so the gate stands
//                 in something (world/gateway.js draws them, solid to her cat).
//                 A 'promenade' look only: it is that look's railing, run on.
//   sign          optional, default false: true hangs a painted board with
//                 the place's name and an arrow on the latch post, facing
//                 back into the area (world/gateway.js; the words come from
//                 the phrase 'gate.sign'). Only town-roofs and town-market
//                 ask for one.
//
// A door or a climb (the Old House's front door, the Rooftops' fire escape) is
// a row with placement 'inside', an explicit `arrive` and usually look 'none'
// (the area draws its own door). The Rooftops' back-alley door is the
// exception: the 'alleydoor' look draws it, a door in a brick frame. A row
// appears as a live gate only once its place has a catalog row (liveEndsFor),
// so a place not built yet has no gate. The town and the Rooftops are joined
// by the pair town-roofs (a signpost at the town's north street end) and
// roofs-town (that door, in the alley's wall; Rooftops step 4). The town and
// the Market Square are joined by the pair town-market (a signpost at the
// town's south-east street end) and market-town (a signpost in the gap the
// square's south row of shop fronts leaves behind its spawn, market.js
// GATEWAY_GAP; 'inside', as an edge end there would stand on the spawn; Market
// step 4). The town and the Old House are joined by the pair town-house (the
// shut door of the old house's front against the town's west hedge, which the
// town draws for it, world/oldhousefront.js) and house-town (just inside the
// hall's front door, whose leaves swing open as she comes, houselife.js); both
// 'inside' and look 'none' (Old House step 4).

import { treehouseOn } from './treehouseflag.js';
import { savannaOn } from './savannaflag.js';
import { hollowOn } from './hollowflag.js';
import { dunesOn } from './dunesflag.js';
import { graniteOn } from './graniteflag.js';
import { archesOn } from './archesflag.js';
import { bonebrookOn } from './bonebrookflag.js';
import { alpineOn } from './alpineflag.js';
import { bambooOn } from './bambooflag.js';
import { landscapeOn } from './landscapeflag.js';
import { wattleOn } from './wattleflag.js';
import { auroraOn } from './auroraflag.js';
import { chimneyvaleOn } from './chimneyvaleflag.js';
import { nightmarketOn } from './nightmarketflag.js';
import { fjordOn } from './fjordflag.js';
import { kettlequayOn } from './kettlequayflag.js';
import { kettleOn } from './kettleflag.js';
import { sunreedOn } from './sunreedflag.js';
import { cenoteOn } from './cenoteflag.js';
import { windisleOn } from './windisleflag.js';
import { lavenderOn } from './lavenderflag.js';
import { tinytownOn } from './tinytownflag.js';
import { templegardenOn } from './templegardenflag.js';
import { railwayhaltOn } from './railwayhaltflag.js';
import { piratecoveOn } from './piratecoveflag.js';
import { redrockdesertOn } from './redrockdesertflag.js';
import { redwoodfogOn } from './redwoodfogflag.js';
import { starobservatoryOn } from './starobservatoryflag.js';
import { mangroveboardwalkOn } from './mangroveboardwalkflag.js';
import { tidepoolcoveOn } from './tidepoolcoveflag.js';
import { tumblefordOn } from './tumblefordflag.js';
import { steppeOn } from './steppeflag.js';
import { scentmeadowOn } from './scentmeadowflag.js';
import { scottishhighlandsOn } from './scottishhighlandsflag.js';
import { himalayantrailOn } from './himalayantrailflag.js';
import { hillpathOn } from './hillpathflag.js';
import { soukOn } from './soukflag.js';
import { lakefenOn } from './lakefenflag.js';
import { floatingmarketOn } from './floatingmarketflag.js';
import { canyonOn } from './canyonflag.js';

export const GATE_REACH = 1.6; // m, cat centre to gate centre
// m: nearer than this to a gate she can go through or open, the place beyond
// starts downloading (once per gate per walk), so a yes rarely waits for it.
export const GATE_PREFETCH_REACH = 12;
export const GATE_HALF = 1.4; // m, centre to each gate post along the edge
export const GATE_POST_R = 0.15;
export const ARRIVE_IN = GATE_REACH + 2;
// 'stonering', 'archway', 'hollow' and 'cleft' are the teleport gates' looks (src/teleport.js, src/world/telegate.js).
export const GATE_LOOKS = Object.freeze(['signpost', 'fairgate', 'farmgate', 'promenade', 'alleydoor', 'none', 'stonering', 'archway', 'hollow', 'cleft', 'grotto', 'hatch']);
export const PLACEMENTS = Object.freeze(['edge', 'inside']);
export const LANE_LOOKS = Object.freeze(['gravel', 'paving']);
// The cat's rotation.y facing into the area (rotation 0 faces -z).
export const INWARD_YAW = Object.freeze({ north: Math.PI, south: 0, east: Math.PI / 2, west: -Math.PI / 2 });

// Copied from borderposts.js to keep this file import-free.
const FACINGS = ['north', 'south', 'east', 'west'];
// Unit step through the gate, per facing, as [dx, dz].
const THROUGH = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };

const own = (/** @type {unknown} */ o, /** @type {string} */ k) => o != null && Object.prototype.hasOwnProperty.call(o, k);

// Any other key a row names is kept as given: a teleport gate's own fields (kind, suit, wake, edition, needWalks:
// src/teleport.js teleRow, which defaults and checks them), so no map row gained a key.
/** @typedef {{ id: string, gateway: string, x: number, z: number, faces: string, to: any, twin: string, look: string, kind?: string, suit?: string | null, wake?: boolean, edition?: string, needWalks?: number, own?: boolean, placement?: string, lane?: number[] | null, laneLook?: string, arrive?: { x: number, z: number, yaw: number } | null, wings?: number[] | null, sign?: boolean, [more: string]: unknown }} GatewayEndRow */
export function gatewayEnd(/** @type {GatewayEndRow} */ { id, gateway, x, z, faces, to, twin, look, placement = 'edge', lane = /** @type {number[] | null} */ (null), laneLook = 'gravel', arrive = /** @type {{ x: number, z: number, yaw: number } | null} */ (null), wings = /** @type {number[] | null} */ (null), sign = false, ...more }) {
  if (!FACINGS.includes(faces)) throw new Error(`gateway end ${id}: faces "${faces}" is not one of ${FACINGS.join(', ')}`);
  if (!GATE_LOOKS.includes(look)) throw new Error(`gateway end ${id}: look "${look}" is not one of ${GATE_LOOKS.join(', ')}`);
  if (!PLACEMENTS.includes(placement)) throw new Error(`gateway end ${id}: placement "${placement}" is not one of ${PLACEMENTS.join(', ')}`);
  if (!LANE_LOOKS.includes(laneLook)) throw new Error(`gateway end ${id}: laneLook "${laneLook}" is not one of ${LANE_LOOKS.join(', ')}`);
  if (placement === 'inside' && !arrive) throw new Error(`gateway end ${id}: placement "inside" needs an arrive { x, z, yaw }`);
  if (wings && (look !== 'promenade' || wings.length !== 2 || !wings.every((w) => Number.isFinite(w) && w >= 0))) {
    throw new Error(`gateway end ${id}: wings must be [hinge side, latch side] metres on a 'promenade' look`);
  }
  return Object.freeze({
    id, gateway, x, z, faces, to, twin, look, placement,
    lane: lane ? Object.freeze([...lane]) : null,
    laneLook,
    arrive: arrive ? Object.freeze({ ...arrive }) : null,
    wings: wings ? Object.freeze([...wings]) : null,
    sign: sign === true,
    ...more,
  });
}
const end = gatewayEnd;
const RIVER_GRANITE_END = end({ id: 'river-granite', gateway: 'river-granite', x: -48, z: 42, faces: 'west', to: 'granite', twin: 'granite-river', look: 'signpost', sign: true }); // (also in the River's shared list while the Floating Market's switch is on)

export const GATEWAY_ENDS = Object.freeze({
  neighborhood: Object.freeze([
    end({ id: 'town-park', gateway: 'town-park', x: 52, z: 0, faces: 'east', to: 'park', twin: 'park-town', look: 'signpost' }),
    end({ id: 'town-docks', gateway: 'town-docks', x: 0, z: 52, faces: 'south', to: 'docks', twin: 'docks-town', look: 'signpost' }),
    end({ id: 'town-roofs', gateway: 'town-roofs', x: 0, z: -52, faces: 'north', to: 'roofs', twin: 'roofs-town', look: 'signpost', sign: true }),
    // Its path (the owner, 2026-11-21: so a child sees where to go): the
    // east pavement's slabs carried on round the corner where the street
    // runs out, from the pavement's end (x 2.6 to 3.8 at z 50) east along the
    // lawn to just past the signpost. 1.8 m wide (six of the pavement's 30 cm
    // slabs), so it runs from z 50, butting the pavement's end, to z 51.8,
    // stopping short of the gate posts on z 52.
    end({ id: 'town-market', gateway: 'town-market', x: 30, z: 52, faces: 'south', to: 'market', twin: 'market-town', look: 'signpost', sign: true,
      lane: [2.6, 50.9, 31.7, 50.9], laneLook: 'paving' }),
    // 0.45 m in front of the old house's door (oldhousefront.js OLD_HOUSE_FRONT.door);
    // she lands 3.65 m out on the lawn, facing east, the house behind her.
    end({ id: 'town-house', gateway: 'town-house', x: -43.55, z: 31, faces: 'west', to: 'house', twin: 'house-town', look: 'none', placement: 'inside', arrive: { x: -39.9, z: 31, yaw: -Math.PI / 2 } }),
  ]),
  park: Object.freeze([
    end({ id: 'park-town', gateway: 'town-park', x: 0, z: 49, faces: 'south', to: 'neighborhood', twin: 'town-park', look: 'signpost' }),
    end({ id: 'park-fair', gateway: 'park-fair', x: 0, z: -47, faces: 'north', to: 'fair', twin: 'fair-park', look: 'fairgate', lane: [4, -25.2, 0, -47] }),
    end({ id: 'park-farm', gateway: 'park-farm', x: 42, z: 10, faces: 'east', to: 'farm', twin: 'farm-park', look: 'farmgate', lane: [16, 10, 42, 10] }),
  ]),
  fair: Object.freeze([
    // Set into the front picket fence (z 45, fair.js cuts it with cutForGates).
    end({ id: 'fair-park', gateway: 'park-fair', x: 8, z: 45, faces: 'south', to: 'park', twin: 'park-fair', look: 'signpost' }),
  ]),
  farm: Object.freeze([
    // Set into the front picket fence (z 45, farm.js cuts it with cutForGates).
    end({ id: 'farm-park', gateway: 'park-farm', x: -8, z: 45, faces: 'south', to: 'park', twin: 'park-farm', look: 'farmgate' }),
    // The Farm's far edge (north), on the open ground east of the wheat: a signpost with its painted name board to the Treehouse village (suburban to rural to forest).
    end({ id: 'farm-treehouse', gateway: 'farm-treehouse', x: 30, z: -41, faces: 'north', to: 'treehouse', twin: 'treehouse-farm', look: 'signpost', sign: true }),
    // Lake and Fen at Dusk (the map step; on for everyone; ?lakefen=0 turns it off): the Farm's east edge, open ground, a signpost with its name board.
    ...(lakefenOn() ? [end({ id: 'farm-lakefen', gateway: 'farm-lakefen', x: 41, z: -14, faces: 'east', to: 'lakefen', twin: 'lakefen-farm', look: 'signpost', sign: true })] : []),
  ]),
  docks: Object.freeze([
    end({ id: 'docks-town', gateway: 'town-docks', x: -10, z: -37, faces: 'north', to: 'neighborhood', twin: 'town-docks', look: 'signpost' }),
    // Its railing runs on from the hinge post (z -21.4) to the bounds (z -40),
    // and from the latch post (z -18.6) across the south quay to the canal
    // (z -3.5) and on over the band every cat wades in (1.2 m, to z -2.3) to
    // a last post in the water at z -1.9 (ruling R20): nobody walks or wades
    // round it, so the gate is the way through.
    end({ id: 'docks-seaside', gateway: 'docks-seaside', x: 35, z: -20, faces: 'east', to: 'seaside', twin: 'seaside-docks', look: 'promenade', wings: [18.6, 16.7] }),
    // Rock Canyon (the map step; on for everyone, ?canyon=0 turns it off): the Docks' south-west edge (bounds x -38), a signpost with its painted name board.
    // Kettle Quay (the map step; only with ?kettlequay=1): the Docks' south edge (bounds z 40), a signpost with its painted name board (its road leaves the Docks' south-east rim, east of Sunreed's, which leaves from the west edge).
    ...(kettlequayOn() ? [end({ id: 'docks-kettlequay', gateway: 'docks-kettlequay', x: -28, z: 38, faces: 'south', to: 'kettlequay', twin: 'kettlequay-docks', look: 'signpost', sign: true })] : []),
    ...(canyonOn() ? [end({ id: 'docks-canyon', gateway: 'docks-canyon', x: -35.5, z: 30, faces: 'west', to: 'canyon', twin: 'canyon-docks', look: 'signpost', sign: true })] : []),
    // Sunreed (the map step; only with ?sunreed=1): the Docks' west edge (bounds x -38), on open ground 12 m north of the Rock Canyon signpost (the Docks are the nearest walkable shore to Sunreed's spot), a signpost with its painted name board.
    ...(sunreedOn() ? [end({ id: 'docks-sunreed', gateway: 'docks-sunreed', x: -35.5, z: 18, faces: 'west', to: 'sunreed', twin: 'sunreed-docks', look: 'signpost', sign: true })] : []),
  ]),
  seaside: Object.freeze([
    // Chimney Valley's way in (the map step; only with ?chimneyvale=1): the south edge too (bounds z 48), 10 m west of Cenote Pueblo's, a signpost with its painted name board.
    ...(chimneyvaleOn() ? [end({ id: 'seaside-chimneyvale', gateway: 'seaside-chimneyvale', x: -14, z: 45, faces: 'south', to: 'chimneyvale', twin: 'chimneyvale-seaside', look: 'signpost', sign: true })] : []),
    end({ id: 'seaside-docks', gateway: 'docks-seaside', x: 10, z: 45, faces: 'south', to: 'docks', twin: 'docks-seaside', look: 'promenade' }),
    // Cenote Pueblo (the map step; only with ?cenote=1): the south edge (bounds z 48), 14 m west of the Docks' promenade, a signpost with its painted name board.
    ...(cenoteOn() ? [end({ id: 'seaside-cenote', gateway: 'seaside-cenote', x: -4, z: 45, faces: 'south', to: 'cenote', twin: 'cenote-seaside', look: 'signpost', sign: true })] : []),
    // On the open north-east sand, 2.5 m inside the north bounds (z -34) and clear of the lamp at
    // (20, -30): the bluff's colliders stand at z -37. A signpost with its painted name board.
    end({ id: 'seaside-lighthouse', gateway: 'seaside-lighthouse', x: 12, z: -31.5, faces: 'north', to: 'lighthouse', twin: 'lighthouse-seaside', look: 'signpost', sign: true }),
  ]),
  treehouse:Object.freeze([
    // On the roots' south edge (bounds z 32), facing south; she lands 3.6 m in at (0, 25.9), facing north, the great oak ahead (the spawn is (0, 25)).
    end({ id: 'treehouse-farm', gateway: 'farm-treehouse', x: 0, z: 29.5, faces: 'south', to: 'farm', twin: 'farm-treehouse', look: 'signpost' }),
  ]),
  // Harvest Hollow (on for everyone; with ?hollow=0 liveEndsFor hides both ends) shares the River's key below: its signpost is on the River's south edge, on the open ground west of the long path, with its painted name board;
  // the Hollow's end is on its south edge (bounds z 30), where its cart lane comes in: she lands 3.6 m in at (0, 25.9), facing north up the lane, the spawn's view.
  // Sunset Savanna (on for everyone; with ?savanna=0 liveEndsFor hides both ends). The River's west edge (bounds x -50), on open ground south of the log bridge's water: a signpost with its painted name board;
  // the Savanna's end is on its west edge (bounds x -55) where the dusty track comes in: she lands 3.6 m in at (-50.9, 50.2), facing east along the track.
  // The River's list also carries Dune Oasis's, Bonebrook Valley's and Granite Valley's ends below, each spread in only with its own switch (one key, so no later spread can replace this list).
  river: Object.freeze([
    end({ id: 'river-hollow', gateway: 'river-hollow', x: -30, z: 48, faces: 'south', to: 'hollow', twin: 'hollow-river', look: 'signpost', sign: true }),
    end({ id: 'river-savanna', gateway: 'river-savanna', x: -49.5, z: 18, faces: 'west', to: 'savanna', twin: 'savanna-river', look: 'signpost', sign: true }),
    // Dune Oasis (the map step; on for everyone; ?dunes=0 turns it off, as its catalog row and map place are): the River's west edge (open ground 7 m from anything), a signpost with
    // its painted name board to the dunes, and the dunes' own way back. liveEndsFor also hides them while the switch is off.
    ...(dunesOn() ? [end({ id: 'river-dunes', gateway: 'river-dunes', x: -47, z: 18, faces: 'west', to: 'dunes', twin: 'dunes-river', look: 'signpost', sign: true })] : []),
    // Bonebrook Valley (on for everyone; ?bonebrook=0 hides it) shares the River's key: its signpost is on the River's south edge, on the open ground east of the long path.
    ...(bonebrookOn() ? [end({ id: 'river-bonebrook', gateway: 'river-bonebrook', x: 30, z: 48, faces: 'south', to: 'bonebrook', twin: 'bonebrook-river', look: 'signpost', sign: true })] : []),
    // Granite Valley (on by default; ?granite=0 turns it off, src/graniteflag.js): the River's west edge, on the open ground south of the pools (bounds x -50): a signpost with its painted name board to Granite Valley.
    ...(graniteOn() ? [end({ id: 'river-granite', gateway: 'river-granite', x: -48, z: 42, faces: 'west', to: 'granite', twin: 'granite-river', look: 'signpost', sign: true })] : []),
    // The Floating Market (only with ?floatingmarket=1): its signpost is on the River's north edge (bounds z -50), on open ground.
    ...(floatingmarketOn() ? [end({ id: 'river-floatingmarket', gateway: 'river-floatingmarket', x: -10, z: -47, faces: 'north', to: 'floatingmarket', twin: 'floatingmarket-river', look: 'signpost', sign: true })] : []),
  ]),
  // Arches (the map step; ?arches=1 only): the Pines' list is spread in only while the switch is on, so the table is as it was without it.
  ...(archesOn() ? { pines: Object.freeze([end({ id: 'pines-arches', gateway: 'pines-arches', x: -2, z: -46, faces: 'north', to: 'arches', twin: 'arches-pines', look: 'signpost', sign: true })]) } : {}),
  // Arches' own way back, on its landing shelf's west edge (bounds x -50), facing west; she lands 3.6 m in, facing east, the shelf ahead (the spawn is (-40, 26)).
  ...(archesOn() ? { arches: Object.freeze([end({ id: 'arches-pines', gateway: 'pines-arches', x: -47, z: 26, faces: 'west', to: 'pines', twin: 'pines-arches', look: 'signpost' })]) } : {}),
  hollow: Object.freeze([
    end({ id: 'hollow-river', gateway: 'river-hollow', x: 0, z: 29.5, faces: 'south', to: 'river', twin: 'river-hollow', look: 'signpost' }),
    // The Long Hill (the map step; only with ?hillpath=1): the west path's far end, at the orchard's edge (bounds x -30), facing west, a signpost with its painted name board; she lands 3.6 m in on the path, facing east.
    // The Redwood Hollow (the map step; only with ?redwoodfog=1): the west edge too (bounds x -30), 5 m north of The Long Hill's, on open ground, a signpost with its painted name board.
    ...(redwoodfogOn() ? [end({ id: 'hollow-redwoodfog', gateway: 'hollow-redwoodfog', x: -27, z: -5, faces: 'west', to: 'redwoodfog', twin: 'redwoodfog-hollow', look: 'signpost', sign: true })] : []),
    ...(hillpathOn() ? [end({ id: 'hollow-hillpath', gateway: 'hollow-hillpath', x: -27.5, z: 0, faces: 'west', to: 'hillpath', twin: 'hillpath-hollow', look: 'signpost', sign: true })] : []),
  ]),
  // The Long Hill's own way back: the foot of the path by the tea house (bounds z 65), facing south; she lands 3.6 m in at (-3.5, 58.8), facing north up the climb, as the spawn (2.7, 61) does.
  ...(hillpathOn() ? { hillpath: [end({ id: 'hillpath-hollow', gateway: 'hollow-hillpath', x: -3.5, z: 62.4, faces: 'south', to: 'hollow', twin: 'hollow-hillpath', look: 'signpost' }),
    // Stillwater Garden (the map step; only with ?templegarden=1): the foot's east side (bounds z 65), clear of the path and the tea house, facing south, a signpost with its painted name board; she lands 3.6 m in at (24, 58.8).
    ...(templegardenOn() ? [end({ id: 'hillpath-templegarden', gateway: 'hillpath-templegarden', x: 24, z: 62.4, faces: 'south', to: 'templegarden', twin: 'templegarden-hillpath', look: 'signpost', sign: true })] : [])] } : {}),
  // Stillwater Garden's own way back (the map step): the gate in the south wall, which is the doorway home (it needs no signpost of its own); she lands 3.6 m in at (0, 22.2), on the gravel spine at the spawn.
  ...(templegardenOn() && hillpathOn() ? { templegarden: [end({ id: 'templegarden-hillpath', gateway: 'hillpath-templegarden', x: 0, z: 25.8, faces: 'south', to: 'hillpath', twin: 'hillpath-templegarden', look: 'none' })] } : {}),
  savanna: Object.freeze([
    end({ id: 'savanna-river', gateway: 'river-savanna', x: -54.5, z: 50.2, faces: 'west', to: 'river', twin: 'river-savanna', look: 'signpost' }),
    // Wattle Creek's way in (the map step; only with ?wattle=1): the south edge (bounds z 55), a signpost with its painted name board.
    ...(wattleOn() ? [end({ id: 'savanna-wattle', gateway: 'savanna-wattle', x: 20, z: 51.5, faces: 'south', to: 'wattle', twin: 'wattle-savanna', look: 'signpost', sign: true })] : []),
  ]),
  // Granite Valley's own way back (its River end is in the River's list above): the table is as it was when its switch is off.
  ...(graniteOn() ? {
    // On the overlook's west edge (bounds x -55, the terrace is 3 m up); she lands 3.6 m in at (-49.8, 29), facing east, the valley ahead (the spawn is (-47, 29)).
    granite: Object.freeze([
      end({ id: 'granite-river', gateway: 'river-granite', x: -53.4, z: 29, faces: 'west', to: 'river', twin: 'river-granite', look: 'signpost' }),
      // Lavender Valley (the map step; only with ?lavender=1): the overlook's west edge, 15 m north of the River's way back on open ground (bounds x -55), a signpost with its painted name board; she lands 3.6 m in at (-49.8, -14).
      ...(lavenderOn() ? [end({ id: 'granite-lavender', gateway: 'granite-lavender', x: -53.4, z: -14, faces: 'west', to: 'lavender', twin: 'lavender-granite', look: 'signpost', sign: true })] : []),
    ]),
  } : {}),
  lighthouse: Object.freeze([
    // On the cove's south edge (bounds z 44), facing south; she lands 3.65 m in at (14, 37.4), facing north,
    // the tower ahead of her as at the spawn (14, 36).
    end({ id: 'lighthouse-seaside', gateway: 'seaside-lighthouse', x: 14, z: 41, faces: 'south', to: 'seaside', twin: 'seaside-lighthouse', look: 'signpost' }),
  ]),
  roofs: Object.freeze([
    // A green door in the back alley's brick wall (roofs.js draws it at
    // ROOFS_BOUNDS.maxZ, z 46): its dark doorway's back meets the wall face,
    // so the wall needs no hole. She lands in the alley facing north, 3.65 m
    // in front of it (GATE_REACH + 2 clear of it, as every arrival is).
    end({ id: 'roofs-town', gateway: 'town-roofs', x: 14, z: 45.55, faces: 'south', to: 'neighborhood', twin: 'town-roofs', look: 'alleydoor', placement: 'inside', arrive: { x: 14, z: 41.9, yaw: 1.0 } }),
  ]),
  market: Object.freeze([
    // In the 3.2 m gap of the south row of shop fronts (market.js GATEWAY_GAP,
    // z 23.8), just past the cobbles' edge (z 23): its posts at x +/-1.4 stand
    // inside the gap. She lands on the cobbles facing north into the square,
    // 3.7 m in front of it (the spawn's view, with the gate behind her).
    end({ id: 'market-town', gateway: 'town-market', x: 0, z: 23.6, faces: 'south', to: 'neighborhood', twin: 'town-market', look: 'signpost', placement: 'inside', arrive: { x: 0, z: 19.9, yaw: 0 } }),
    // The Lantern Souk's signpost (only with ?souk=1): the square's east edge (bounds x 21), with its painted name board, on open ground (4.9 m from anything).
    ...(soukOn() ? [end({ id: 'market-souk', gateway: 'market-souk', x: 19.5, z: 0, faces: 'east', to: 'souk', twin: 'souk-market', look: 'signpost', sign: true })] : []),
  ]),
  house: Object.freeze([
    // Just inside the hall's front door (houseplan.js HOUSE_FRONT_DOOR, z 12); she
    // lands 3.65 m in, facing north into the hall.
    end({ id: 'house-town', gateway: 'town-house', x: 0, z: 11.6, faces: 'south', to: 'neighborhood', twin: 'town-house', look: 'none', placement: 'inside', arrive: { x: 0, z: 7.95, yaw: 0 } }),
  ]),
  // Dune Oasis's own way back (its River end is in the River's list above). liveEndsFor also hides it while the switch is off.
  // Rock Canyon's own way back (the map step; on for everyone, ?canyon=0 turns it off): the entrance end of the canyon floor (bounds x -55); she lands 3.6 m in, facing east, down the canyon.
  ...(canyonOn() ? { canyon: [end({ id: 'canyon-docks', gateway: 'docks-canyon', x: -53.4, z: 10, faces: 'west', to: 'docks', twin: 'docks-canyon', look: 'signpost' })] } : {}),
  // The Floating Market's own end (the map step; only with ?floatingmarket=1): the near bank's west end, on the grass behind the plank walk (bounds x -36); she lands 3.6 m in, facing east along the canal.
  ...(floatingmarketOn() ? { floatingmarket: [end({ id: 'floatingmarket-river', gateway: 'river-floatingmarket', x: -34, z: 16, faces: 'west', to: 'river', twin: 'river-floatingmarket', look: 'signpost' })] } : {}),
  // Lake and Fen at Dusk (the map step; on for everyone; ?lakefen=0 turns it off): the lake's own way back, on its south edge by the camp trail (the Farm's end is in its list above).
  // Night Market's signpost (only with ?nightmarket=1) stands on the lake's east edge (bounds x 38), on open ground, with its painted name board; she lands 3.6 m in at (29.4, -4), facing west.
  // Gull Crater Isle (the map step; only with ?windisle=1, and Lake and Fen on): the lake's east edge too (bounds x 38), open ground clear of the lake and the fen, south of Night Market's, a signpost with its painted name board, in the lake's one list with the way back to the Farm;
  // the isle's own way back is the jetty's seaward end (the deck, bounds z 34): she lands 3.6 m in at (2, 27.5), facing north up the jetty, the spawn's view.
  ...(lakefenOn() ? { lakefen: [
    end({ id: 'lakefen-farm', gateway: 'farm-lakefen', x: 8, z: 34.5, faces: 'south', to: 'farm', twin: 'farm-lakefen', look: 'signpost' }),
    ...(nightmarketOn() ? [end({ id: 'lakefen-nightmarket', gateway: 'lakefen-nightmarket', x: 33, z: -4, faces: 'east', to: 'nightmarket', twin: 'nightmarket-lakefen', look: 'signpost', sign: true })] : []),
    // Tiny Town (the map step; only with ?tinytown=1): Lake and Fen's east edge (bounds x 38) too, between Night Market's signpost (z -4) and Gull Crater Isle's (z 18), 11 m from each, a signpost with its painted name board; the causeway runs out east over the East Sea to the toy table.
    ...(tinytownOn() ? [end({ id: 'lakefen-tinytown', gateway: 'lakefen-tinytown', x: 35.5, z: 7, faces: 'east', to: 'tinytown', twin: 'tinytown-lakefen', look: 'signpost', sign: true })] : []),
    ...(windisleOn() ? [end({ id: 'lakefen-windisle', gateway: 'lakefen-windisle', x: 36, z: 18, faces: 'east', to: 'windisle', twin: 'windisle-lakefen', look: 'signpost', sign: true })] : []),
  ] } : {}),
  ...(windisleOn() && lakefenOn() ? { windisle: [end({ id: 'windisle-lakefen', gateway: 'lakefen-windisle', x: 2, z: 31.1, faces: 'south', to: 'lakefen', twin: 'lakefen-windisle', look: 'signpost' })] } : {}),
  ...(dunesOn() ? {
    // On the dunes' south edge (bounds z 42), facing south; she lands 3.6 m in, facing north, as the spawn (0, 35) does.
    dunes: [
      end({ id: 'dunes-river', gateway: 'river-dunes', x: 0, z: 38.5, faces: 'south', to: 'river', twin: 'river-dunes', look: 'signpost' }),
      // Hazel Halt, Railway Halt (the map step; only with ?railwayhalt=1): the dunes' west edge (bounds x -48), on open sand clear of the camp, a signpost with its painted name board; she lands 3.6 m in at (-41.9, 0), facing east.
      ...(railwayhaltOn() ? [end({ id: 'dunes-railwayhalt', gateway: 'dunes-railwayhalt', x: -45.5, z: 0, faces: 'west', to: 'railwayhalt', twin: 'railwayhalt-dunes', look: 'signpost', sign: true })] : []),
      // Pirate Cove (the map step; only with ?piratecove=1): the dunes' west edge too (bounds x -48), 14 m south of Hazel Halt's, on open sand clear of the camp, a signpost with its painted name board; she lands 3.6 m in at (-41.9, 14), facing east.
      ...(piratecoveOn() ? [end({ id: 'dunes-piratecove', gateway: 'dunes-piratecove', x: -45.5, z: 14, faces: 'west', to: 'piratecove', twin: 'piratecove-dunes', look: 'signpost', sign: true })] : []),
    ],
  } : {}),
  // Hazel Halt's own way back (the map step): the line's west end (bounds x -40), on open ground north of the fence and clear of the office; she lands 3.6 m in at (-35.4, -12), facing east, the platform ahead (the spawn is (-2, -2)).
  ...(railwayhaltOn() && dunesOn() ? { railwayhalt: [end({ id: 'railwayhalt-dunes', gateway: 'dunes-railwayhalt', x: -39, z: -12, faces: 'west', to: 'dunes', twin: 'dunes-railwayhalt', look: 'signpost' })] } : {}),
  // Pirate Cove's own way back (the map step): the beach's south edge (bounds z 32), 16 m west of the spawn and clear of the spine's tide pools; she lands 3.6 m in at (-20, 26.9), facing north, the cove ahead (the spawn is (-4, 28)).
  ...(piratecoveOn() && dunesOn() ? { piratecove: [end({ id: 'piratecove-dunes', gateway: 'dunes-piratecove', x: -20, z: 30.5, faces: 'south', to: 'dunes', twin: 'dunes-piratecove', look: 'signpost' })] } : {}),
  // Tidepool Cove's own way back (the map step): its north edge, on open ground found by the signpost rules (test/helpers/gaterules.js); she lands 3.6 m in, facing the place.
  ...(tidepoolcoveOn() && chimneyvaleOn() ? { tidepoolcove: [end({ id: 'tidepoolcove-chimneyvale', gateway: 'chimneyvale-tidepoolcove', x: 3.5, z: -19, faces: 'north', to: 'chimneyvale', twin: 'chimneyvale-tidepoolcove', look: 'signpost' })] } : {}),
  // Tumbleford's own way back (the map step): its east edge, on open ground found by the signpost rules (test/helpers/gaterules.js); she lands 3.6 m in, facing the place.
  ...(tumblefordOn() && cenoteOn() ? { tumbleford: [end({ id: 'tumbleford-cenote', gateway: 'cenote-tumbleford', x: 42, z: -8, faces: 'east', to: 'cenote', twin: 'cenote-tumbleford', look: 'signpost' })] } : {}),
  // The Steppe's own way back (the map step): its north edge, on open ground found by the signpost rules (test/helpers/gaterules.js), with a short lane to its walks (the nearest path is far from every edge); she lands 3.6 m in, facing the place.
  ...(scentmeadowOn() && sunreedOn() ? { scentmeadow: [end({ id: 'scentmeadow-sunreed', gateway: 'sunreed-scentmeadow', x: 4, z: -31.5, faces: 'north', lane: [4, -14, 4, -31], to: 'sunreed', twin: 'sunreed-scentmeadow', look: 'signpost' })] } : {}),
  ...(steppeOn() && sunreedOn() ? { steppe: [end({ id: 'steppe-sunreed', gateway: 'sunreed-steppe', x: 112, z: 3, faces: 'north', to: 'sunreed', twin: 'sunreed-steppe', look: 'signpost', lane: [112, 48, 112, 3] })] } : {}),
  // Scottish Highlands's own way back (the map step): its east edge, on open ground found by the signpost rules (test/helpers/gaterules.js); she lands 3.6 m in, facing the place.
  ...(scottishhighlandsOn() && sunreedOn() ? { scottishhighlands: [end({ id: 'scottishhighlands-sunreed', gateway: 'sunreed-scottishhighlands', x: 32, z: -12, faces: 'east', to: 'sunreed', twin: 'sunreed-scottishhighlands', look: 'signpost' })] } : {}),
  // Himalayan Trail's own way back (the map step): its east edge, on open ground found by the signpost rules (test/helpers/gaterules.js); she lands 3.6 m in, facing the place.
  ...(himalayantrailOn() && auroraOn() ? { himalayantrail: [end({ id: 'himalayantrail-aurora', gateway: 'aurora-himalayantrail', x: 39, z: 0, faces: 'east', to: 'aurora', twin: 'aurora-himalayantrail', look: 'signpost' })] } : {}),
  // Mangrove Boardwalk's own way back (the map step): its west edge, at the Landing beside the spawn, on ground the signpost rules accept (test/helpers/gaterules.js; the whole edge is shallows); she lands 3.6 m in, facing the place.
  ...(mangroveboardwalkOn() && kettlequayOn() ? { mangroveboardwalk: [end({ id: 'mangroveboardwalk-kettlequay', gateway: 'kettlequay-mangroveboardwalk', x: -57, z: 0, faces: 'west', to: 'kettlequay', twin: 'kettlequay-mangroveboardwalk', look: 'signpost' })] } : {}),
  // The Star Observatory's own way back (the map step): its south edge, on open ground found by the signpost rules (test/helpers/gaterules.js); she lands 3.6 m in, facing the place.
  ...(starobservatoryOn() && bambooOn() ? { starobservatory: [end({ id: 'starobservatory-bamboo', gateway: 'bamboo-starobservatory', x: 6.5, z: 33, faces: 'south', to: 'bamboo', twin: 'bamboo-starobservatory', look: 'signpost' })] } : {}),
  // The Redwood Hollow's own way back (the map step): its south edge, on open ground found by the signpost rules (test/helpers/gaterules.js); she lands 3.6 m in, facing the place.
  ...(redwoodfogOn() && hollowOn() ? { redwoodfog: [end({ id: 'redwoodfog-hollow', gateway: 'hollow-redwoodfog', x: -40, z: 37, faces: 'south', to: 'hollow', twin: 'hollow-redwoodfog', look: 'signpost' })] } : {}),
  // Long Shadow Flats's own way back (the map step): its south edge, on open ground found by the signpost rules (test/helpers/gaterules.js); she lands 3.6 m in, facing the place.
  ...(redrockdesertOn() && cenoteOn() ? { redrockdesert: [end({ id: 'redrockdesert-cenote', gateway: 'cenote-redrockdesert', x: -2, z: 37, faces: 'south', to: 'cenote', twin: 'cenote-redrockdesert', look: 'signpost' })] } : {}),
  // Alpine Village (the map step; on for everyone, ?alpine=0 turns it off): Snowville's west edge (bounds x -40), on open ground 6 m from anything between the pond and the court, a signpost with its painted name board;
  // the village's own way back is on its east edge (bounds x 48), on open ground 8 m from anything: she lands 3.6 m in at (40.9, 20), facing west, the village ahead.
  // Aurora Ice Bay (the map step; only with ?aurora=1): Snowville's north edge (bounds z -36), a signpost with its painted name board, in Snowville's one list with Alpine's; the bay's own way back is on its south edge (bounds z 34),
  // beside the arrival trail: she lands 3.6 m in at (-5, 25.9), facing north, the spawn's view.
  ...(alpineOn() || auroraOn() || fjordOn() || kettleOn() ? {
    snowville: [
      ...(alpineOn() ? [end({ id: 'snowville-alpine', gateway: 'snowville-alpine', x: -36, z: 18, faces: 'west', to: 'alpine', twin: 'alpine-snowville', look: 'signpost', sign: true })] : []),
      ...(fjordOn() ? [end({ id: 'snowville-fjord', gateway: 'snowville-fjord', x: 14, z: -33, faces: 'north', to: 'fjord', twin: 'fjord-snowville', look: 'signpost', sign: true })] : []), // (Fjord Harbour, only with ?fjord=1: Snowville's north edge too, 32 m east of Aurora's, on open ground clear of the sled hill)
      ...(kettleOn() ? [end({ id: 'snowville-kettle', gateway: 'snowville-kettle', x: 34, z: -33, faces: 'north', to: 'kettle', twin: 'kettle-snowville', look: 'signpost', sign: true })] : []), // (Geyser Basin, only with ?kettle=1: Snowville's north edge too, 20 m east of Fjord's)
      ...(auroraOn() ? [end({ id: 'snowville-aurora', gateway: 'snowville-aurora', x: -18, z: -33, faces: 'north', to: 'aurora', twin: 'aurora-snowville', look: 'signpost', sign: true })] : []),
    ],
  } : {}),
  ...(alpineOn() ? { alpine: [end({ id: 'alpine-snowville', gateway: 'snowville-alpine', x: 44.5, z: 20, faces: 'east', to: 'snowville', twin: 'snowville-alpine', look: 'signpost' })] } : {}),
  // Chimney Valley's own way back (the map step; only with ?chimneyvale=1): its south-west corner (bounds z 42), by the spawn lane: she lands 3.6 m in at (-40, 34.8), facing north, the valley ahead.
  ...(chimneyvaleOn() ? { chimneyvale: [end({ id: 'chimneyvale-seaside', gateway: 'seaside-chimneyvale', x: -40, z: 38.4, faces: 'south', to: 'seaside', twin: 'seaside-chimneyvale', look: 'signpost' }), ...(tidepoolcoveOn() ? [end({ id: 'chimneyvale-tidepoolcove', gateway: 'chimneyvale-tidepoolcove', x: -31.5, z: 39, faces: 'south', to: 'tidepoolcove', twin: 'tidepoolcove-chimneyvale', look: 'signpost', sign: true })] : [])] } : {}),
  // Fjord Harbour's own way back (only with ?fjord=1): the south shore beside the jetty's foot, on open ground 6 m from anything: she lands 3.6 m in at (6, 46.4), facing north, the fjord's head ahead.
  // Kettle Quay's own way back (only with ?kettlequay=1): the quay's east end (bounds x 48), on the promenade: she lands 3.6 m in at (44.4, 29), facing west, the whole quay ahead.
  ...(kettlequayOn() ? { kettlequay: [end({ id: 'kettlequay-docks', gateway: 'docks-kettlequay', x: 48, z: 29, faces: 'east', to: 'docks', twin: 'docks-kettlequay', look: 'signpost' }), ...(mangroveboardwalkOn() ? [end({ id: 'kettlequay-mangroveboardwalk', gateway: 'kettlequay-mangroveboardwalk', x: -45, z: -15, faces: 'west', to: 'mangroveboardwalk', twin: 'mangroveboardwalk-kettlequay', look: 'signpost', sign: true })] : [])] } : {}),
  ...(fjordOn() ? { fjord: [end({ id: 'fjord-snowville', gateway: 'snowville-fjord', x: 6, z: 50, faces: 'south', to: 'snowville', twin: 'snowville-fjord', look: 'signpost' })] } : {}),
  // Geyser Basin's own way back (only with ?kettle=1): the south edge, east of the ranger hut's court, on open ground; she lands 3.6 m in facing north, the south boardwalk ahead.
  ...(kettleOn() ? { kettle: [end({ id: 'kettle-snowville', gateway: 'snowville-kettle', x: -26, z: 42, faces: 'south', to: 'snowville', twin: 'snowville-kettle', look: 'signpost' })] } : {}),
  // Sunreed's own way back is on its west edge (bounds x -44), on open ground: she lands 3.6 m in at (-40.4, 20), facing east, the village ahead.
  ...(sunreedOn() ? { sunreed: [end({ id: 'sunreed-docks', gateway: 'docks-sunreed', x: -40.5, z: 20, faces: 'west', to: 'docks', twin: 'docks-sunreed', look: 'signpost' }), ...(scottishhighlandsOn() ? [end({ id: 'sunreed-scottishhighlands', gateway: 'sunreed-scottishhighlands', x: -12, z: 35, faces: 'south', to: 'scottishhighlands', twin: 'scottishhighlands-sunreed', look: 'signpost', sign: true })] : []), ...(scentmeadowOn() ? [end({ id: 'sunreed-scentmeadow', gateway: 'sunreed-scentmeadow', x: 12, z: 35, faces: 'south', to: 'scentmeadow', twin: 'scentmeadow-sunreed', look: 'signpost', sign: true })] : []), ...(steppeOn() ? [end({ id: 'sunreed-steppe', gateway: 'sunreed-steppe', x: 0, z: 35, faces: 'south', to: 'steppe', twin: 'steppe-sunreed', look: 'signpost', sign: true })] : [])] } : {}),
  // The village's own way back (the map step): on open ground just west of the lane, 4 m above the cenote's north apron (the spawn is (0, 31.4)); she lands 3.6 m in at (-4, 23.4), facing north up the lane to the plaza.
  ...(cenoteOn() ? { cenote: [end({ id: 'cenote-seaside', gateway: 'seaside-cenote', x: -4, z: 27, faces: 'south', to: 'seaside', twin: 'seaside-cenote', look: 'signpost' }), ...(redrockdesertOn() ? [end({ id: 'cenote-redrockdesert', gateway: 'cenote-redrockdesert', x: 42, z: 0, faces: 'east', to: 'redrockdesert', twin: 'redrockdesert-cenote', look: 'signpost', sign: true })] : []), ...(tumblefordOn() ? [end({ id: 'cenote-tumbleford', gateway: 'cenote-tumbleford', x: -16, z: 47, faces: 'south', to: 'tumbleford', twin: 'tumbleford-cenote', look: 'signpost', sign: true })] : [])] } : {}),
  // Lavender Valley's own way back (the map step): the valley floor's east edge (bounds x 50), on open grass 7 m from the cart track, facing east; she lands 3.6 m in at (43.9, 30), facing west, the valley ahead (the spawn is (44, 40)).
  ...(lavenderOn() ? { lavender: [end({ id: 'lavender-granite', gateway: 'granite-lavender', x: 47.5, z: 30, faces: 'east', to: 'granite', twin: 'granite-lavender', look: 'signpost' })] } : {}),
  // Tiny Town's own way back (the map step): the table's west edge (bounds x -32) 6 m north of the Depot's spine, a signpost on the felt; she lands 3.6 m in, facing east down the table.
  ...(tinytownOn() ? { tinytown: [end({ id: 'tinytown-lakefen', gateway: 'lakefen-tinytown', x: -29.5, z: 0, faces: 'west', to: 'lakefen', twin: 'lakefen-tinytown', look: 'signpost' })] } : {}),
  ...(auroraOn() ? { aurora: [end({ id: 'aurora-snowville', gateway: 'snowville-aurora', x: -5, z: 29.5, faces: 'south', to: 'snowville', twin: 'snowville-aurora', look: 'signpost' }), ...(himalayantrailOn() ? [end({ id: 'aurora-himalayantrail', gateway: 'aurora-himalayantrail', x: -29, z: -21, faces: 'west', to: 'himalayantrail', twin: 'himalayantrail-aurora', look: 'signpost', sign: true })] : [])] } : {}),
  // Night Market (the map step; only with ?nightmarket=1): Lake and Fen's east edge (bounds x 38), on open ground, a signpost with its painted name board; the market's own way back is on its south edge beside the gate lane
  // (bounds z 30): she lands 3.6 m in at (8, 25.4), facing north, the lane ahead.
  ...(nightmarketOn() ? { nightmarket: [end({ id: 'nightmarket-lakefen', gateway: 'lakefen-nightmarket', x: 8, z: 29, faces: 'south', to: 'lakefen', twin: 'lakefen-nightmarket', look: 'signpost' })] } : {}),
  // Bamboo Mist (the map step; only with ?bamboo=1): the Jungle Lodge's north edge (bounds z -38), a signpost with its painted name board; the grove's own way back is on its south edge (bounds z 33),
  // beside the boardwalk's foot: she lands 3.6 m in at (-34, 25.9), facing north, the spawn's view.
  ...(bambooOn() ? {
    jungle: [end({ id: 'jungle-bamboo', gateway: 'jungle-bamboo', x: 0, z: -34.5, faces: 'north', to: 'bamboo', twin: 'bamboo-jungle', look: 'signpost', sign: true })],
    bamboo: [end({ id: 'bamboo-jungle', gateway: 'jungle-bamboo', x: -34, z: 29.5, faces: 'south', to: 'jungle', twin: 'jungle-bamboo', look: 'signpost' }),
      // The Star Observatory (the map step; only with ?starobservatory=1): the grove's north edge (bounds z -33), on open ground, a signpost with its painted name board.
      ...(starobservatoryOn() ? [end({ id: 'bamboo-starobservatory', gateway: 'bamboo-starobservatory', x: 0, z: -30, faces: 'north', to: 'starobservatory', twin: 'starobservatory-bamboo', look: 'signpost', sign: true })] : [])],
  } : {}),
  // Wattle Creek's own way back (the map step; only with ?wattle=1): the west edge by the Creek Crossing (bounds x -46); she lands 3.6 m in, facing east, the plain ahead.
  ...(wattleOn() ? { wattle: [end({ id: 'wattle-savanna', gateway: 'savanna-wattle', x: -43.5, z: 9, faces: 'west', to: 'savanna', twin: 'savanna-wattle', look: 'signpost' })] } : {}),
  // The Lantern Souk's own way back (the map step; only with ?souk=1; its Square end is in the Square's list above): at its gate's arch (bounds z 26): she lands 3.6 m in up the lane, facing north, the spawn's view.
  ...(soukOn() ? {
    souk: [end({ id: 'souk-market', gateway: 'market-souk', x: 0, z: 25.4, faces: 'south', to: 'market', twin: 'market-souk', look: 'signpost' })],
  } : {}),
  // Bonebrook Valley's own end, on the lakeside trail's south edge (bounds z 32): she lands 3.6 m in at (0, 25.9), facing north up the trail, the spawn's view.
  ...(bonebrookOn() ? { bonebrook: [end({ id: 'bonebrook-river', gateway: 'river-bonebrook', x: 0, z: 29.5, faces: 'south', to: 'river', twin: 'river-bonebrook', look: 'signpost' })] } : {}),
});

/** @type {typeof import('./landscapegates.js') | null} */
let landscape = null;
/** The landscape signposts are a lazy chunk (start-up must not grow): fetched once, and only when ?landscape=1. */
export const loadLandscapeGates = () => import('./landscapegates.js').then((m) => { landscape = m; merged = null; return m; });
if (landscapeOn()) loadLandscapeGates().catch(() => {});
/** @type {Record<string, readonly ReturnType<typeof gatewayEnd>[]> | null} */
let merged = null;
/** The table the readers use: GATEWAY_ENDS itself, unless the switch is on and the chunk has loaded. */
export function gateTable() {
  /** @type {Readonly<Record<string, readonly ReturnType<typeof gatewayEnd>[]>>} */
  const base = GATEWAY_ENDS;
  if (!landscapeOn() || !landscape) return base;
  return merged ?? (merged = landscape.mergeLandscape(base, (r) => end(r)));
}

export function endsFor(/** @type {unknown} */ areaId, table = gateTable()) {
  return typeof areaId === 'string' && own(table, areaId) ? table[areaId] : [];
}

export function endById(/** @type {string} */ id, table = gateTable()) {
  for (const areaId of Object.keys(table)) {
    for (const e of table[areaId]) if (e.id === id) return { areaId, end: e };
  }
  return null;
}

/** @typedef {{ areas?: object | null } | null | undefined} GateCatalog */
export function liveEndsFor(/** @type {unknown} */ areaId, /** @type {GateCatalog} */ catalog, table = gateTable()) {
  const areas = /** @type {Record<string, { flag?: string }>} */ (catalog && catalog.areas);
  // a place behind its own switch (the Treehouse village, `flag: 'treehouse'`; Bonebrook Valley, `flag: 'bonebrook'`) has no live end until the switch is on, and nor has the end inside it
  // (Dune Oasis's ends are spread in only while ?dunes=0 is not, below; Sunset Savanna's while ?savanna=0 is not; Harvest Hollow's while ?hollow=0 is not)
  return endsFor(areaId, table).filter((e) => own(areas, e.to) && !(areas[e.to].flag === 'treehouse' && !treehouseOn()) && (savannaOn() || (areas[e.to].flag !== 'savanna' && areaId !== 'savanna')) && (hollowOn() || (areas[e.to].flag !== 'hollow' && areaId !== 'hollow')) && (bonebrookOn() || (areas[e.to].flag !== 'bonebrook' && areaId !== 'bonebrook')) && (alpineOn() || (areas[e.to].flag !== 'alpine' && areaId !== 'alpine')) && (bambooOn() || (areas[e.to].flag !== 'bamboo' && areaId !== 'bamboo')) && (auroraOn() || (areas[e.to].flag !== 'aurora' && areaId !== 'aurora')) && (fjordOn() || (areas[e.to].flag !== 'fjord' && areaId !== 'fjord')) && (soukOn() || (areas[e.to].flag !== 'souk' && areaId !== 'souk')) && (wattleOn() || (areas[e.to].flag !== 'wattle' && areaId !== 'wattle')) && (nightmarketOn() || (areas[e.to].flag !== 'nightmarket' && areaId !== 'nightmarket')) && (cenoteOn() || (areas[e.to].flag !== 'cenote' && areaId !== 'cenote')) && (windisleOn() || (areas[e.to].flag !== 'windisle' && areaId !== 'windisle')) && (hillpathOn() || (areas[e.to].flag !== 'hillpath' && areaId !== 'hillpath')) && (lavenderOn() || (areas[e.to].flag !== 'lavender' && areaId !== 'lavender')) && (railwayhaltOn() || (areas[e.to].flag !== 'railwayhalt' && areaId !== 'railwayhalt')) && (templegardenOn() || (areas[e.to].flag !== 'templegarden' && areaId !== 'templegarden')) && (piratecoveOn() || (areas[e.to].flag !== 'piratecove' && areaId !== 'piratecove')) && (redrockdesertOn() || (areas[e.to].flag !== 'redrockdesert' && areaId !== 'redrockdesert')) && (redwoodfogOn() || (areas[e.to].flag !== 'redwoodfog' && areaId !== 'redwoodfog')) && (starobservatoryOn() || (areas[e.to].flag !== 'starobservatory' && areaId !== 'starobservatory')) && (mangroveboardwalkOn() || (areas[e.to].flag !== 'mangroveboardwalk' && areaId !== 'mangroveboardwalk')) && (tidepoolcoveOn() || (areas[e.to].flag !== 'tidepoolcove' && areaId !== 'tidepoolcove')) && (kettleOn() || (areas[e.to].flag !== 'kettle' && areaId !== 'kettle')) && (kettlequayOn() || (areas[e.to].flag !== 'kettlequay' && areaId !== 'kettlequay')) && (sunreedOn() || (areas[e.to].flag !== 'sunreed' && areaId !== 'sunreed')) && (chimneyvaleOn() || (areas[e.to].flag !== 'chimneyvale' && areaId !== 'chimneyvale')) && (tumblefordOn() || (areas[e.to].flag !== 'tumbleford' && areaId !== 'tumbleford')) && (steppeOn() || (areas[e.to].flag !== 'steppe' && areaId !== 'steppe')) && (scentmeadowOn() || (areas[e.to].flag !== 'scentmeadow' && areaId !== 'scentmeadow')) && (scottishhighlandsOn() || (areas[e.to].flag !== 'scottishhighlands' && areaId !== 'scottishhighlands')) && (himalayantrailOn() || (areas[e.to].flag !== 'himalayantrail' && areaId !== 'himalayantrail')));
}

export function gatewayNear(/** @type {string} */ areaId, /** @type {number} */ x, /** @type {number} */ z, /** @type {GateCatalog} */ catalog, { reach = GATE_REACH, table = gateTable() } = /** @type {{ reach?: number, table?: ReturnType<typeof gateTable> }} */ ({})) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  let best = /** @type {ReturnType<typeof liveEndsFor>[number] | null} */ (null);
  let bestD = Infinity;
  for (const e of liveEndsFor(areaId, catalog, table)) {
    const d = Math.hypot(e.x - x, e.z - z);
    if (d <= reach && d < bestD) { best = e; bestD = d; }
  }
  return best;
}

export function arrivalFor(/** @type {string} */ viaId, table = gateTable()) {
  const via = endById(viaId, table);
  if (!via) return null;
  const hit = endById(via.end.twin, table);
  if (!hit) return null;
  const { areaId, end: twin } = hit;
  if (twin.arrive) return { areaId, x: twin.arrive.x, z: twin.arrive.z, yaw: twin.arrive.yaw };
  return { areaId, ...inwardOf(twin) };
}

// { x, z, yaw }: ARRIVE_IN m inside something standing at (x, z) on an edge
// it faces out of, facing in. A gate end, and a border post (Task 10).
export function inwardOf(/** @type {{ x: number, z: number, faces: string }} */ { x, z, faces }) {
  const [dx, dz] = THROUGH[/** @type {keyof typeof THROUGH} */ (faces)];
  return { x: x - dx * ARRIVE_IN, z: z - dz * ARRIVE_IN, yaw: INWARD_YAW[/** @type {keyof typeof INWARD_YAW} */ (faces)] };
}

// m, centre to centre: how far the fence's last post stands beyond a gate's
// post when a gate is set into a fence (the two posts all but touch).
export const GATE_FENCE_GAP = 0.25;

// A place's fence runs with its gates cut out. A run is { a: [x, z], b: [x, z],
// ...anything else } straight along x or along z; an end standing on its line
// with its edge along it (and its centre between the run's ends) takes
// GATE_HALF + GATE_FENCE_GAP either side of its centre out of the run, so the
// fence's last post stands just beside each gate post and nothing of the fence
// is left in the opening. Every other run, and every other key, comes back as
// it was. Pure: the Fair's and the Farm's builders call it with the `gateEnds`
// walk.js hands them, the very ends it then draws (Clan Edition only), so a
// gate set into a fence and the gap in that fence can never drift apart, and a
// Legacy walk keeps its fence whole.
/** @typedef {{ a: number[], b: number[], style?: 'picket' | 'rail' | 'wire', [more: string]: unknown }} FenceRun */
export function cutForGates(/** @type {readonly { a: number[], b: number[], style?: string }[]} */ runs, /** @type {{ x: number, z: number, faces: string }[]} */ ends) {
  const out = /** @type {FenceRun[]} */ ([]);
  const cut = GATE_HALF + GATE_FENCE_GAP;
  for (const run of runs) {
    const [ax, az] = run.a;
    const [bx, bz] = run.b;
    const alongX = az === bz;
    if (!alongX && ax !== bx) { out.push(/** @type {FenceRun} */ (run)); continue; }
    const line = alongX ? az : ax;
    const u0 = alongX ? ax : az;
    const u1 = alongX ? bx : bz;
    const lo = Math.min(u0, u1);
    const hi = Math.max(u0, u1);
    const holes = ends
      .filter((e) => (alongX ? e.faces === 'north' || e.faces === 'south' : e.faces === 'east' || e.faces === 'west'))
      .filter((e) => Math.abs((alongX ? e.z : e.x) - line) < 0.01)
      .map((e) => (alongX ? e.x : e.z))
      .filter((c) => c > lo && c < hi)
      .map((c) => [c - cut, c + cut])
      .sort((p, q) => p[0] - q[0]);
    if (!holes.length) { out.push(/** @type {FenceRun} */ (run)); continue; }
    // The pieces left, in the run's own direction.
    const pieces = /** @type {number[][]} */ ([]);
    let from = lo;
    for (const [h0, h1] of holes) {
      if (h0 - from > 0.05) pieces.push([from, h0]);
      from = Math.max(from, h1);
    }
    if (hi - from > 0.05) pieces.push([from, hi]);
    if (u0 > u1) { pieces.reverse(); for (const pc of pieces) pc.reverse(); }
    for (const [p0, p1] of pieces) {
      out.push(/** @type {FenceRun} */ ({ ...run, a: alongX ? [p0, line] : [line, p0], b: alongX ? [p1, line] : [line, p1] }));
    }
  }
  return out;
}

