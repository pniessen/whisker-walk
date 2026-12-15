// startWalk's place build (area, ground, dressing, lights, contact shadows), lifted out of walk.js's startWalk unchanged (engineering review F).

import { createWind } from '../render/wind.js';
import { liveEndsFor } from '../gateways.js';
import { CATALOG } from '../progression.js';
import { groundOf } from '../ground.js';
import { goatForDay } from '../critters.js';
import { addBorderDressing } from '../world/borderpost.js';
import { addWaterEnds } from '../world/waterends.js';
import { tele } from '../telehook.js';
import { createFill } from '../render/rig.js';
import { mergeStaticProps } from '../render/mergeprops.js';
import { gateStatus } from '../gatecross.js';
import { placeName } from '../edition.js';
import { PointsMaterial } from 'three';
import { installSoftPoints } from '../render/softpoints.js';

// The areas whose floors are listed in src/floors.js (FLOORS_BY_AREA): the ones that carry no `floors` of their own.
const FLOOR_TABLE_AREAS = ['gorge', 'woods', 'river', 'moor', 'pines'];

// Build the place: the wind, the area itself, its ground, the border and gateway dressing, the fill light and the contact shadows, then merge the static props.
/** @typedef {import('../types/gamewalkparts.js').WalkArgs} W */
/** @param {W['NO_GATES']} NO_GATES @param {W['addGatewayDressing']} addGatewayDressing @param {W['areaId']} areaId @param {W['createContactShadows']} createContactShadows @param {W['isDen']} isDen @param {W['pack']} pack @param {W['progression']} progression @param {W['reducedMotion']} reducedMotion @param {W['scene']} scene @param {W['settings']} settings @param {W['state']} state @param {W['tier']} tier @returns {[W['areaData'], W['ground'], W['fill'], W['dressing'], W['gates'], W['teleColliders'], W['decals'], W['wind']]} */
export function buildPlace(NO_GATES, addGatewayDressing, areaId, createContactShadows, isDen, pack, progression, reducedMotion, scene, settings, state, tier) {
  // The hemisphere light that replaces the old AmbientLight is added AFTER
  // the world build, a few dozen lines down — it needs the area's own ground
  // colour, which only areaData carries. Nothing between here and there
  // reads the scene's fill light, so the gap is safe; see the comment at the
  // createFill call itself.

  // The sway registry for this walk's foliage. Created BEFORE the build so
  // an area can register its trees and bushes as it plants them; areas that
  // have not been through the surface wave simply never call add(), and an
  // empty rig's update()/dispose() are no-ops. reducedMotion kills the sway
  // outright inside the module — same rule as the body-bob and the
  // particles, and independent of the quality tier.
  installSoftPoints(PointsMaterial); // a cap on every soft sprite's size on screen and a fade near the camera (render/softpoints.js)
  const wind = createWind({ reducedMotion });
  // Widened the way den.build(scene, { placed }) already was, rather than
  // inventing a second convention. Both keys default inside each area, so an
  // area that has not been threaded yet still builds from a bare
  // build(scene) — which is what every world test does.
  // The den gets `wind` too, and not as a formality: its build draws a strip
  // of OUTDOORS through the window — two trees, two bushes, a lawn and a
  // fence run at z ~ -18 — and that garden is the one thing in the room a
  // breeze should reach. It gets no `water` because it has none. Passing an
  // extra key is inert until den.js asks for it.
  // The gates this walk draws (world map step 3: Clan Edition only, see
  // `gates` below). The Fair and the Farm cut their front fences for exactly
  // these, so a Legacy walk (none) keeps its fence whole, as it always was.
  const gateEnds = !isDen ? liveEndsFor(areaId, CATALOG) : [];
  const areaData = isDen
    ? pack.world.build(scene, { placed: progression.state.den.placed, wind })
    : pack.world.build(scene, { water: { quality: tier, reducedMotion }, wind, gateEnds });
  // Gorge part 1: the area's walkable height, FLAT_GROUND on every map today.
  // Her paws on the drawn decks (src/floors.js). That module is its own chunk, so start-up does not carry its code: it is fetched
  // here, for the areas that have floors, and her lift is set when it lands (until then she stands on the ground, as before floors).
  if (areaData.floors || FLOOR_TABLE_AREAS.includes(areaId)) {
    const drawn = (areaData.ground = { ...groundOf(areaData) });
    import('../floors.js').then((m) => { drawn.lift = m.liftFor(areaData, areaId); }, () => {});
  }
  const ground = groundOf(areaData);
  // Gorge G9: the goat comes on about half the days. On a no-goat day it and
  // its leap are dropped here, by the UTC date alone (the race's day), so
  // walkRng and strayStream draw exactly as on a goat day.
  if (areaId === 'gorge') Object.assign(areaData, goatForDay(areaData, new Date().toISOString().slice(0, 10)));
  // Clan Edition only, and local to this screen (border crossings R13): the
  // waymark posts and the town's footpath. Added before the fill light, contact
  // shadows and the static-prop merge so they get all three; their colliders
  // join the live list below, beside the scratch posts'.
  const dressing = !isDen ? addBorderDressing(scene, areaId, { ground }) : null;
  if (!isDen) addWaterEnds(scene, areaData, ground); // what stops a swimmer where open water meets the area's edge (src/world/waterends.js)
  // The gateways (world map step 3), on the same terms and for the same
  // reasons as the posts: Clan Edition only, local to this screen, drawn here
  // so they get the fill light, contact shadows and the merge. Each lane is a
  // top-level mesh named 'path' (R12), added before the dusk and wet lists
  // below collect the paths, so a lane darkens in rain and tints at dusk like
  // every path. A gate is open where she can go now (gateStatus 'go'). Its
  // colliders join the live list below, beside the posts'.
  const gates = !isDen
    ? addGatewayDressing(scene, areaId, { ground, ends: gateEnds, isOpen: (/** @type {NonNullable<Parameters<typeof gateStatus>[0]>} */ e) => gateStatus(e, state, CATALOG).kind === 'go',
      nameFor: (/** @type {NonNullable<Parameters<typeof gateStatus>[0]>} */ e) => placeName(e.to, state.edition, CATALOG) }) // a gate's name board (Rooftops step 4)
    : NO_GATES;
  // The teleport gates (?gates=1, src/telehook.js): either edition, beside the map's gates, on the same terms (drawn here,
  // never by the builder); their pillars join the live collider list below.
  const teleColliders = !isDen && tele.kit ? tele.kit.draw(scene, areaId, state, ground, reducedMotion) : [];
  // The fill light, added here rather than beside the sun because its ground
  // term is the AREA'S OWN dominant ground colour and only areaData knows it:
  // a green bounce under the park's lawn, sand at Seaside, wet grey stone at
  // the Docks, warm floorboards in the den. That is the difference between a
  // hemisphere light and a tinted ambient — the down-facing half of every
  // object picks up the colour of what it is standing on, which is most of
  // why the technique reads as "grounded" rather than just "less flat".
  //
  // `groundBounce` is threaded back the same way `spawn`, `pois`, `colliders`,
  // `bounds` and `waters` already are. createFill (src/render/rig.js) falls
  // back to DEFAULT_GROUND_BOUNCE, so an area that has not been threaded (or
  // a test's bare build(scene)) still lights correctly rather than throwing.
  // Held, not added inline: the area's life (the Gorge's shade) scales it.
  const fill = createFill(areaData.groundBounce);
  scene.add(fill);
  // Wave 2.1 — contact shadows. HERE, and nowhere later, because the rig
  // scans scene.children for its static footprints and this is the exact
  // moment the scene contains the area's props and NOTHING ELSE: the cat,
  // the critters, the strays, the toy, the collectibles, the quest object,
  // the rain puddles and the secrets are all added below. Scanning after any
  // of them would stamp a permanent decal on the ground where that object
  // happened to be standing at build time. Movers get live decals instead,
  // registered a few dozen lines down once they exist.
  //
  // No quality-tier knob, deliberately. It is two draw calls on a 407-call
  // budget, and the LOW tier needs it MORE than the high tier does — its
  // shadow map is 1024 against 2048, so its contact shadows are the half as
  // sharp ones. A grounding pass that switches off on the hardware least
  // able to ground things by other means would be exactly backwards.
  const decals = createContactShadows(scene, { ground });
  // Wave 3.1 — merge each top-level prop's own leaves down to one mesh per
  // material. See render/mergeprops.js for why it never crosses a top-level
  // child, which is what makes it safe next to everything above and below it.
  //
  // AFTER createContactShadows AND NOT BEFORE, and that ordering is the one
  // subtle thing about this call. Merging bakes each leaf's matrix into
  // vertices, which is exact in real arithmetic and carries ~1e-6m of float
  // noise in practice. A micrometre of bounding box is nothing to the caster
  // rule (its thresholds are 0.12, 1.3 and 1.0), but contactshadows.js's per-prop
  // size jitter is a sin() hash of the footprint CENTRE, and a sin hash is
  // chaotic by construction — 1e-6 of drift in x re-rolls the jitter and
  // resizes that decal by up to 8%. Measured: 61 decals before and 61 after
  // either way, but scanning first makes every footprint BYTE-IDENTICAL
  // instead of merely correct. The scan's own requirement — that the scene
  // holds the area's props and nothing else — is unaffected, because merging
  // adds and removes nothing the scan would have looked at.
  mergeStaticProps(scene);
  return [areaData, ground, fill, dressing, gates, teleColliders, decals, wind];
}
