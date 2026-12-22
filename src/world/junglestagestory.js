// Stage "junglestory" of the Jungle lodge (see junglestages.js): the walk's life side, made once a walk. J4's macaws, toucan, frogs and the rain's patter (junglecritters.js) the beauty passes (junglesparkle.js, junglebeauty2.js and the files it gathers: their drawing and the air) and J7's Mossy errand of the day with its
// leaf album (junglejoblive.js). They moved out of stage b with no change of behaviour: jungle.js calls them through ST.story inside its life, which runs after the area loader has awaited every stage with the base chunk.
import { ST } from './junglestages.js';
import { createJungleCritters } from './junglecritters.js';
import { createJungleErrandLive } from './junglejoblive.js';
import { drawSparkle, createJungleAir } from './junglesparkle.js';
import { drawBeauty2, createJungleBeauty2 } from './junglebeauty2.js';
import { drawBeauty4 } from './junglebeauty4.js';
import { drawBeauty12, createJungleAfterRain } from './junglebeauty12.js';
import { createJungleVisitors } from './junglebeauty13.js';
import { drawLodgeWalls } from './junglelodgewalls.js'; // pass 25: the lodge's lap siding, frames, reed fringe and ridge cap
import { createFirstView } from './junglefirstview.js'; import { createStoneLife } from './junglebeauty24.js'; // pass 24: the stepping stones' wet rims, ripples and a drifting leaf
import { createUndergrowth } from './jungleundergrowth.js'; // the undergrowth pass: kit meadow drifts and wildflowers by the arrival
import { createJungleWings } from './junglewings.js'; import { createJungleWind } from './junglewind.js'; // wind and motion: crowns, clumps, ferns and vines sway in travelling gusts, a few leaves drift down
import { createRoomBeds } from './junglebeauty15.js';
import { createSmallSounds } from './junglebeauty16.js';
import { createSmallSounds17 } from './junglebeauty17.js';
import { dayAt } from './junglereact.js';
Object.assign(ST, {
  story: Object.freeze({
    critters: createJungleCritters,
    errand: createJungleErrandLive, // Mossy's errand of the day and its leaf album (milestone J7)
    drawBeauty: (kit, M) => { drawSparkle(kit, M); drawBeauty2(kit, M); drawBeauty4(kit, M); drawBeauty12(kit, M); drawLodgeWalls(kit, M); }, // the beauty passes' drawing, called from stage b's draw after the carpet (same order, same merged buckets)
    air: (ctx) => { // beauty pass 1: butterflies and fireflies (junglesparkle.js); pass 2 and on: the swaying vines, banners and flock, the sun shafts and the motes, the weather, the vistas and the voice (junglebeauty2.js)
      const one = createJungleAir(ctx); const two = createJungleBeauty2(ctx);
      const three = createJungleAfterRain({ scene: ctx.scene, tier: ctx.tier, reducedMotion: ctx.reducedMotion, frogs: two.crit?.frogs ?? [], sing: two.sing }); // pass 12: the leaves let go of the shower, the frogs answer
      const four = createJungleVisitors({ scene: ctx.scene, tier: ctx.tier, reducedMotion: ctx.reducedMotion, date: ctx.date ?? null, quarter: ctx.quarter ?? null, frogs: two.crit?.frogs ?? [], sing: two.sing, voice: two.voice, now: ctx.now ?? null, holidayDecor: ctx.holidayDecor ?? 'auto', seed: ctx.roomSeed ?? ctx.visits ?? 0 }); // pass 14 adds the festive evening, her voice answered and the rare night chorus to pass 13: the season, the day's visitors, the rainbow on the bridge, the frog chorus
      const five = createRoomBeds(ctx.audio ?? null, { voice: two.voice, dayAt }); // pass 15: the sound beds that follow her and the lodge's small sounds (the rooms' drawing is pass 13's Points)
      const six = createSmallSounds(ctx.audio ?? null, { voice: two.voice, beds: five, seed: ctx.roomSeed ?? ctx.visits ?? 0 }); // pass 16: the macaws' call and the dragonfly's wing-buzz, under pass 15's one ceiling (the drawing is pass 13's Points)
      const seven = createSmallSounds17(ctx.audio ?? null, { voice: two.voice, beds: five, seed: ctx.roomSeed ?? ctx.visits ?? 0 }); // pass 17: the gecko's chirp and the fish's plip, under the same ceiling (the drawing is pass 13's Points)
      const eight = createStoneLife({ scene: ctx.scene, tier: ctx.tier, reducedMotion: ctx.reducedMotion }); // pass 24: the stepping stones sit in the water (its own small Points)
      const under = createUndergrowth({ scene: ctx.scene, tier: ctx.tier, reducedMotion: ctx.reducedMotion }); // the undergrowth: two draw calls, none on the lite rung
  const first = createFirstView({ scene: ctx.scene, tier: ctx.tier, reducedMotion: ctx.reducedMotion }); // the first view (junglefirstview.js)
      const nine = ST.b?.groundLife?.(ctx) ?? { dispose() {} }; // the painted floor's tier and its tufts and stones (junglegroundkit.js, held by stage b so this chunk stays its size)
        const gusts = createJungleWind({ scene: ctx.scene, tier: ctx.tier, reducedMotion: ctx.reducedMotion }); // wind and motion (junglewind.js): the shaders of the meshes that already stand, and a few drifting leaves
      /** @type {{ update: (t: number, cat?: { x: number, z: number } | null) => void, dispose: () => void } | null} */ let corners = null; let gone = false; // pass 25: the nature corners (one merged mesh and the kit's ferns), from their own lazy chunk
      import('./junglenature.js').then((m) => { if (!gone) corners = m.createNatureCorners({ scene: ctx.scene, tier: ctx.tier, reducedMotion: ctx.reducedMotion }); });
        const wings = createJungleWings({ scene: ctx.scene, tier: ctx.tier, reducedMotion: ctx.reducedMotion }); // birds and insects (junglewings.js)
      return { one, two, three, four, five, six, seven, eight, nine, under, first, gusts, wings, update(dt, t, catPos, rain, camera, session) { one.update(dt, t, catPos, rain); two.update(dt, t, catPos, rain, camera, session); three.update(dt, t, catPos, rain, camera); four.update(dt, t, catPos, rain, camera, three.state.active); five.update(dt, t, catPos, rain); six.update(dt, t, catPos, rain, dayAt(t)); seven.update(dt, t, catPos, rain, dayAt(t)); eight.update(dt, t, camera); under.update(t, catPos); first.update(dt, t, catPos); gusts.update(dt, t); wings.update(t, catPos); corners?.update(t, catPos); }, dispose() { gone = true; corners?.dispose(); gusts.dispose(); wings.dispose(); first.dispose(); under.dispose(); nine.dispose(); eight.dispose(); seven.dispose(); six.dispose(); five.dispose(); four.dispose(); three.dispose(); two.dispose(); one.dispose(); } };
    },
  }),
});
