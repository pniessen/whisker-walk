// Small wiring lifted out of init() in main.js (review F). Pure move, same text: the cat's voice, the window resize,
// and the haptic moments on the event bus.

import { bus } from '../events.js';
import { callVoice } from '../catvoice.js';

/** @param {import('../types/bootdeps.js').CatVoiceDeps} d */
export function createCatVoice(d) {
  const { getSession, samples, audio } = d;
  // Hagrid is a chicken; chickens cluck. pitch defaults to 1 (normal voice);
  // co-walk duets pass 1.26 (+4 semitones) to layer a harmonized second voice.
  // Breed-aware: every breed gets its own formant voice via voiceFor().
  const catVoice = (pitch = 1) => {
    if (!getSession()) return;
    const breed = (/** @type {import('../types/session.js').WalkSession} */ (getSession())).cat.userData.breed;
    // A recorded family voice, once decoded, takes priority over every
    // synth branch below (hagrid's cluck included) — if the family records
    // Hagrid, he gets his real cluck too. See src/samples.js's has()
    // contract: true only once that breed's file has actually decoded.
    if (samples.has(breed)) {
      samples.play(breed, { rate: 0.95 + Math.random() * 0.1 });
      return;
    }
    callVoice(audio, breed, { pitch });
  };
  return catVoice;
}

/** @param {import('../types/bootdeps.js').ResizeDeps} d */
export function attachResize(d) {
  const { camera, renderer, composerRig } = d;
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composerRig.resize(window.innerWidth, window.innerHeight);
  });
}

/** @param {import('../types/bootdeps.js').BusHapticsDeps} d */
export function attachBusHaptics(d) {
  const { haptics, progression, log, getSession } = d;
  // The haptic moments that are not awards: a pounce landing (avatar.js), a
  // blow in a clan fight, landed or taken (clanfight.js), and the purr of
  // head scratches and naps (interactions.js, avatar.js).
  bus.on('pounce:land', () => haptics.play('tap'));
  bus.on('fight:hit', () => haptics.play('hit'));
  bus.on('purr', (/** @type {{ seconds: number }} */ { seconds }) => haptics.purr(seconds));
  bus.on('purr:end', () => haptics.stopPurr());
  bus.on('villager:wave', (/** @type {{ id: string }} */ { id }) => {
    if (getSession() && progression.state.equipped.neck === 'bandana') {
      log.award('perk', `wave-${id}`, 'a friendly wave back');
    }
  });
}
