// =============================================================================
// The Fairground's sounds in the walk (split out of fairlive.js): the music
// box's tune, the calliope, the crowd, the merry-go-round's bell, the ride
// whoosh and the Viking boat, raised as onEvent calls by the time of day and
// how far she is from each. No state but when each last sounded.
// =============================================================================
import { RIDE } from './fairsim.js';
import { FAIR_CLOCK } from './world/fairkit.js';

// The music box's tune: a little waltz, one note every NOTE seconds, 0 a rest.
// Frequencies in Hz (C major, up an octave: a music box is small and bright).
export const TUNE = Object.freeze({
  NOTE: 0.26,
  HEAR: 17, // metres from the merry-go-round at which it can no longer be heard
  notes: Object.freeze([
    1047, 0, 1319, 1568, 0, 1319, 1175, 0, 1397, 1760, 0, 1397,
    1319, 0, 1568, 2093, 0, 1568, 1760, 1568, 1397, 1319, 1175, 0,
    1047, 0, 1319, 1568, 0, 1319, 1175, 0, 1397, 1760, 0, 1397,
    1568, 1760, 1568, 1397, 1319, 1175, 1047, 0, 1568, 1047, 0, 0,
  ]),
});

// The midway's other sounds (beauty pass 2): a calliope under the music box
// (an oom-pah-pah on the same beat: a low note, then two chord notes), a crowd's
// murmur every MURMUR seconds, and a bell each time the merry-go-round comes
// round. Heard over `hear` metres from the merry-go-round and fading to nothing,
// so the far corners of the field are quiet.
export const MIDWAY = Object.freeze({
  hear: 30, bellHear: 22, murmur: 2.4,
  dayCalliope: 0.75, duskCrowd: 0.35, passBy: 3.5, bellEvery: 14, whooshEvery: 3.2,
  bass: Object.freeze([131, 131, 98, 131, 175, 131, 98, 131]), // per bar of three notes
  chord: Object.freeze([[330, 392], [330, 392], [294, 392], [330, 392], [349, 440], [330, 392], [294, 392], [330, 392]]),
});

const BOAT_HEAR = 16; // metres from the Viking boat at which its creak and whoosh are no longer heard

// createFairSounds({ sim, area, onEvent }) → { tick(T, cat, free) }: once a frame. `free`: she is on foot (the pass-by bell and whoosh).
export function createFairSounds({ sim, area, onEvent }) {
  let noteAt = -1;
  let murmurAt = -1;
  let calliopeAt = -1;
  let bellAt = /** @type {number | null} */ (null);
  let nearBellAt = -99; // when the merry-go-round's bell last rang for her coming close
  let whooshAt = -99;   // when a ride last whooshed past her
  let quarterAt = -1; // the swing of the boat, in quarters: a whoosh at the bottom, a creak at each end
  return {
    tick(T, cat, free) {
      // the music box: one note at a time, quieter with distance, silent far away
      const n = Math.floor(T / TUNE.NOTE);
      if (n !== noteAt) {
        noteAt = n;
        const freq = TUNE.notes[((n % TUNE.notes.length) + TUNE.notes.length) % TUNE.notes.length];
        const d = Math.hypot(cat.position.x - sim.mgr.cx, cat.position.z - sim.mgr.cz);
        if (freq > 0 && d < TUNE.HEAR && !area.jobFlags?.hush) onEvent({ type: 'note', freq, volume: 1 - d / TUNE.HEAR });
      }

      // the calliope, the crowd and the merry-go-round's bell: quieter with distance, none far off
      {
        const dm = Math.hypot(cat.position.x - sim.mgr.cx, cat.position.z - sim.mgr.cz);
        if (dm < MIDWAY.hear && ((n % 3) + 3) % 3 === 0 && calliopeAt !== n && !area.jobFlags?.hush) { // (hush: a job's broken tune)
          calliopeAt = n;
          const bar = (((Math.floor(n / 3)) % MIDWAY.bass.length) + MIDWAY.bass.length) % MIDWAY.bass.length;
          onEvent({ type: 'calliope', freq: MIDWAY.bass[bar], chord: MIDWAY.chord[bar], volume: Math.min(1, (1 - dm / MIDWAY.hear) * (MIDWAY.dayCalliope + (1 - MIDWAY.dayCalliope) * 1.4 * FAIR_CLOCK.lit.value)) });
        }
        const mu = Math.floor(T / MIDWAY.murmur);
        if (mu !== murmurAt) {
          murmurAt = mu;
          if (dm < MIDWAY.hear) onEvent({ type: 'murmur', volume: (1 - dm / MIDWAY.hear) * (1 - MIDWAY.duskCrowd * FAIR_CLOCK.lit.value) });
        }
        const lap = Math.floor(T / RIDE.MGR_TURN);
        if (bellAt === null) bellAt = lap;
        else if (lap !== bellAt) {
          bellAt = lap;
          if (dm < MIDWAY.bellHear) onEvent({ type: 'bell', volume: 1 - dm / MIDWAY.bellHear });
        }
      }

      // beauty pass 3: she walks up to a moving ride. Its bell rings once for her coming near the merry-go-round, and a soft whoosh
      // of air goes by as she passes the teacups, the big wheel or the merry-go-round (not while she rides; never in the same moment twice)
      if (free) {
        const rides = [[sim.mgr.cx, sim.mgr.cz, sim.mgr.baseR], [sim.cups.cx, sim.cups.cz, sim.cups.baseR], [sim.wheel.cx, sim.wheel.cz, 2.2]];
        let close = 0;
        for (const [x, z, r] of rides) close = Math.max(close, 1 - (Math.hypot(cat.position.x - x, cat.position.z - z) - r) / MIDWAY.passBy);
        close = Math.min(1, close);
        const dm2 = Math.hypot(cat.position.x - sim.mgr.cx, cat.position.z - sim.mgr.cz) - sim.mgr.baseR;
        if (dm2 < 1.4 && T - nearBellAt > MIDWAY.bellEvery) { nearBellAt = T; onEvent({ type: 'bell', volume: 0.7 }); }
        if (close > 0.15 && T - whooshAt > MIDWAY.whooshEvery) { whooshAt = T; onEvent({ type: 'ride-whoosh', volume: close }); }
      }

      // the Viking boat: a gentle whoosh as it passes the bottom, a creak at each end, quieter with distance
      const q = Math.floor((T * 4) / RIDE.BOAT_PERIOD);
      if (q !== quarterAt) {
        quarterAt = q;
        const d = Math.hypot(cat.position.x - sim.boat.cx, cat.position.z - sim.boat.cz);
        if (sim.boat.env > 0.15 && d < BOAT_HEAR) onEvent({ type: q % 2 ? 'boat-creak' : 'boat-whoosh', volume: (1 - d / BOAT_HEAR) * sim.boat.env });
      }
    },
  };
}
