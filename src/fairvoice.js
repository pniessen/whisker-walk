// =============================================================================
// THE FAIRGROUND: BEAUTY PASS 8, THE FAIR ANSWERS WHAT SHE DOES. Pure little state, no mesh, no triangle, no caster, no new pool: it listens to the bus (her call, her landings) and
// asks the pools and the shaders the fair already has:
//   * HER CALL ('tip:did' call): the calliope adds one bright note (a gentle run up a pentatonic, heard from the merry-go-round's side), the big wheel's lights ripple round the rim
//     if she is within hearing, the pigeons near her flutter up and settle again, and the ginger stray turns to look (fairpals.js hear);
//   * HER LANDINGS ('pounce:land'): the bunting sways a little harder for a moment (FAIR_CLOCK.kick, which the canvas shader reads), a small puff of confetti lifts from her paws, the
//     pigeons by her hop, and by a stall or the ticket booths a small bell dings softly.
// Pass 9 makes both answers visible: `cue` (fairfest.js) draws a rising music note and a tiny ringing bell.
// Everything has its own rest between answers, so a flurry of jumps is not a din. Reduced motion: only the two sounds. Lite: a smaller puff. No clock read, no random number, nothing
// allocated per frame (the two events are reused), nothing grows.
// =============================================================================
import { bus as sharedBus } from './events.js';
import { FAIR_CLOCK } from './world/fairkit.js';

export const VOICE = Object.freeze({
  notes: Object.freeze([1568, 1760, 2093, 1760, 1319, 1568]), // a gentle run up the calliope's own key (C major), one per call
  noteHear: 17, noteVol: 0.8, gap: 0.6, landGap: 0.25,
  kickDecay: 2.2, puff: 14, puffSize: 1.6, bellRange: 4.5, bellEvery: 1.6, bellVol: 0.3,
  mgr: Object.freeze({ x: 0, z: 0 }),
  // the stalls, the ticket booths and the boat's ticket post a landing near rings the bell for
  booths: Object.freeze([[-5.7, 40], [5.7, 40], [-5.7, 15.5], [25.7, 41.2]]),
});

export function createFairVoice({ bus = sharedBus, motion = true, k = 1, pals = null, puff = null, cue = null, onEvent = () => {} } = /** @type {any} */ ({})) {
  const st = { meowed: false, landed: false, meowAt: -99, landAt: -99, bellAt: -99, kick: 0, notes: 0, counts: { note: 0, bell: 0, land: 0, meow: 0 } };
  const note = { type: 'voice-note', freq: 0, volume: 0 }; // reused: the handler uses them at once
  const bell = { type: 'booth-bell', volume: 0 };
  const offs = [bus.on('tip:did', (e) => { if (e && e.id === 'call') st.meowed = true; }), bus.on('pounce:land', () => { st.landed = true; })];
  const nPuff = Math.max(3, Math.round(VOICE.puff * Math.max(0.25, Math.min(1, Number.isFinite(k) ? k : 1))));
  function update(dt, T, cat) {
    dt = Math.max(0, Math.min(dt, 0.25)) || 0;
    st.kick = motion && st.kick > 0.01 ? st.kick * Math.exp(-VOICE.kickDecay * dt) : 0;
    FAIR_CLOCK.kick.value = st.kick;
    const meowed = st.meowed; const landed = st.landed; st.meowed = st.landed = false;
    if (!cat || !Number.isFinite(T)) return;
    if (T < st.meowAt || T < st.landAt || T < st.bellAt) { st.meowAt = st.landAt = st.bellAt = -99; } // the clock was set back (a picture page, a resumed walk): the rests start over
    if (meowed && T - st.meowAt >= VOICE.gap) {
      st.meowAt = T; st.counts.meow++;
      const dm = Math.hypot(cat.x - VOICE.mgr.x, cat.z - VOICE.mgr.z);
      if (dm < VOICE.noteHear) { note.freq = VOICE.notes[st.notes++ % VOICE.notes.length]; note.volume = VOICE.noteVol * (1 - dm / VOICE.noteHear); st.counts.note++; onEvent(note); if (motion) cue?.('note'); }
      if (motion) pals?.hear(T, cat);
    }
    if (landed && T - st.landAt >= VOICE.landGap) {
      st.landAt = T; st.counts.land++;
      if (motion) { st.kick = 1; FAIR_CLOCK.kick.value = 1; pals?.land(T, cat); puff?.(cat.x, cat.z, nPuff, VOICE.puffSize); }
      if (T - st.bellAt >= VOICE.bellEvery) {
        for (let i = 0; i < VOICE.booths.length; i++) {
          const b = VOICE.booths[i];
          if (Math.hypot(cat.x - b[0], cat.z - b[1]) < VOICE.bellRange) { st.bellAt = T; bell.volume = VOICE.bellVol; st.counts.bell++; onEvent(bell); if (motion) cue?.('bell', b[0], b[1]); break; }
        }
      }
    }
  }
  function dispose() { for (const o of offs) o?.(); FAIR_CLOCK.kick.value = 0; }
  return { update, dispose, state: st };
}
