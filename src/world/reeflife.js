// =============================================================================
// THE REEF: ITS LIFE ON A WALK (milestone R1). What the Reef does each frame, all of it drawing and none of it a rule she can lose to:
//   * the LIGHT (world/reeflight.js: the fog, the shimmer ceiling, the shafts) and the KELP's sway (a time uniform; frozen under reduced motion);
//   * the soft LINE at the top of the screen that every Reef life says its lines through (say).
// There is no air to run out of: she can stay under as long as she likes.
// The float itself is the player's (src/player.js) and the camera's follow of it; nothing here reads the float height. Draws on no rng.
// =============================================================================

import { createReefLight } from './reeflight.js';
import { createReefCritters } from './reefcritters.js';
import { createReefSound } from './reefsound.js';
import { createReefBeauty2 } from './reefbeauty2.js';
import { createReefBeauty3 } from './reefbeauty3.js';
import { createReefBeauty4 } from './reefbeauty4.js';
import { createReefBeauty5, nightOn } from './reefbeauty5.js';
import { createReefBeauty6 } from './reefbeauty6.js';
import { createReefFirstView } from './reeffirstview.js';
import { reefY } from './reefplan.js';
import { tuneWind } from './reefwind.js';
import { placeBelow } from './guideroom.js';

export const LINE_SECONDS = 4.5; // how long a soft line stays up

function mountLine(doc) {
  const root = doc?.getElementById?.('hud') ?? doc?.body;
  if (!root || !doc.createElement) return null;
  const wrap = doc.createElement('div');
  wrap.className = 'reef-line';
  wrap.setAttribute('aria-live', 'polite');
  wrap.style.cssText = 'position:absolute;top:calc(max(16px, env(safe-area-inset-top)) + 48px);left:50%;transform:translateX(-50%);width:max-content;max-width:90vw;text-align:center;display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none;z-index:5;font:600 13px system-ui,sans-serif;color:#eaffff;text-shadow:0 1px 2px rgba(0,40,60,.6)';
  const line = doc.createElement('div');
  line.style.cssText = 'min-height:1em;opacity:0;transition:opacity .4s;background:rgba(20,80,100,.55);padding:2px 10px;border-radius:10px';
  wrap.append(line);
  root.appendChild(wrap);
  return { wrap, line };
}

// createReefLife(ctx) -> { update(dt, t, catPos, camera, session), dispose() }; ctx is walk.js's life context.
export function createReefLife({ scene, reducedMotion = false, tier, audio, doc = globalThis.document, now = null, season = null, night = null, force = null, sun = null, fill = null, holidayDecor = 'auto', reefWeather = null, pass6 = true }) {
  const lowTier = !!tier && (tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3);
  const light = createReefLight({ scene, lowTier, reducedMotion });
  const critters = createReefCritters({ scene, tier, reducedMotion }); // (R4) fish, Sela, crabs and bubbles
  const beauty = createReefBeauty2({ scene, reducedMotion, rung: critters.counts.rung }); // beauty pass 2: shoals that scatter, glow, her bubble trail, the depth tint
  const react = tier?.bare ? null : createReefBeauty3({ scene, reducedMotion, rung: critters.counts.rung, audio }); // beauty pass 3: sand puffs, anemones that close, Pip, the pearl nook (nothing on the bare rung)
  const tales = tier?.bare ? null : createReefBeauty4({ scene, reducedMotion, rung: critters.counts.rung, now, season, props: !lowTier }); // beauty pass 4: the season, glint trail, heart of fish, shy octopus, story props (nothing on the bare rung)
  const dark = nightOn({ night, force, now }); // beauty pass 5: after dark by the real clock (8 pm to 5 am), or the walk's own say
  const nightlife = tier?.bare ? null : createReefBeauty5({ scene, reducedMotion, rung: critters.counts.rung, night, force, now, weights: tales?.weights ?? null, sun, fill, turtle: !lowTier }); // beauty pass 5: the night, a stronger season, winter curtains, the sleeping turtle (nothing on the bare rung)
  const voice = tier?.bare || !pass6 ? null : createReefBeauty6({ scene, reducedMotion, rung: critters.counts.rung, audio, now, weather: reefWeather, holidayDecor, sun, fill, beauty, critters, react, nightlife }); // beauty pass 6: her voice and moves, the weather above, festive evenings (nothing on the bare rung)
  const firstView = createReefFirstView({ scene, rung: critters.counts.rung }); // the first view's one still mesh: the arch grown over, the way framed (nothing on the lite rung)
  const sound = createReefSound({ audio, night: dark }); // (R4) the hum and the bubbles' blips; nothing asked of the context while muted
  const kelp = scene.getObjectByName('reef:kelp');
  const kelpTime = kelp?.material?.userData?.kelpTime ?? null;
  const causticTime = scene.getObjectByName('reef:ground')?.material?.userData?.causticTime ?? null;
  const tufts = scene.getObjectByName('reef:tufts'); // seabed decor: the lower rungs draw only the first half of everything
  const decor = scene.getObjectByName('reef:decor');
  if (lowTier && tufts) tufts.count = tufts.userData.baseCount;
  if (lowTier && decor) decor.geometry.setDrawRange(0, decor.userData.baseVerts);
  tuneWind(scene, critters.counts.rung, lowTier); // the fans, the buoy and the drifting scraps (reefwind.js): half the scraps on the low rung, none on the lite
  const gauge = mountLine(doc);
  let lineLeft = 0;
  let clock = 0;
  // the soft line stands under the top row, the direction line and any message there, never on the points (world/guideroom.js)
  let placeIn = 0;
  const place = () => { placeIn = 0.25; if (gauge) placeBelow(gauge.wrap, doc, doc.defaultView ?? undefined, '[data-guide-line], #hud-toasts > *'); };

  const say = (text) => {
    if (!gauge) return;
    gauge.line.textContent = text;
    gauge.line.style.opacity = '1';
    lineLeft = LINE_SECONDS;
    place();
  };

  return {
    light,
    critters,
    beauty,
    react,
    tales,
    nightlife,
    voice,
    sound,
    say, // the soft line: the Deep, the Sealab, the rides and the wreck say theirs through it
    update(dt, t, catPos, camera) {
      const calm = tales?.calm ?? 1; // winter's slower water
      clock += Math.max(dt, 0) * calm;
      light.update(dt, t, camera);
      critters.update(dt * calm, reducedMotion ? null : catPos);
      beauty.update(dt * calm, t, catPos, camera, !!catPos && catPos.y > reefY(catPos.x, catPos.z) + 0.4);
      if (catPos) react?.update(dt, catPos, catPos.y > reefY(catPos.x, catPos.z) + 0.4, camera);
      tales?.update(dt, catPos ?? null, camera);
      nightlife?.update(dt, catPos ?? null, camera);
      voice?.update(dt, catPos ?? null, camera);
      sound.update(dt);
      if (kelpTime) kelpTime.value = reducedMotion ? 0 : clock;
      if (causticTime) causticTime.value = reducedMotion ? 1.7 : clock; // (frozen on a still net of light under reduced motion)
      if (kelpTime?.uCat && catPos && !reducedMotion) kelpTime.uCat.value.set(catPos.x, catPos.y, catPos.z);
      if (lineLeft > 0) {
        lineLeft -= dt;
        if ((placeIn -= dt) <= 0) place();
        if (lineLeft <= 0 && gauge) gauge.line.style.opacity = '0';
      }
    },
    dispose() {
      light.dispose();
      critters.dispose();
      beauty.dispose();
      voice?.dispose(); // (before pass 5: it puts the ceiling's shader hooks back in turn)
      firstView.dispose();
      react?.dispose();
      nightlife?.dispose();
      tales?.dispose();
      sound.dispose();
      gauge?.wrap.remove();
    },
  };
}
