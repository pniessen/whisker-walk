// Music step 2: the new music engine (music2.js) running live. Loaded on first use, only behind ?music2=1 (see music.js).
// It plays the four composed areas a bar at a time, the theme song (menu, quiet, a short hook), and the new sound effects,
// all through one gain that follows the music volume, mute and duck, into the game's master bus.
import { mulberry32 } from './rng.js';
import * as M from './music2.js';

const MOODS = { day: 'day', sunset: 'dusk', dusk: 'night', rain: 'dusk' }; // the game's mood -> the new music's time of day
const FX_FOR = { meow: 'meow', purr: 'purr', chime: 'chime', collectArp: 'discovery', pounceWhoosh: 'jump' };
const HOOK_BARS = [0, 1, 2, 13]; // four bars of the theme: the tune, then its last bar to land on
const LEVELS = { menu: 0.5, quiet: 0.28, hook: 0.85 };
const LOOKAHEAD = 1.2; // seconds: a bar is laid down once it starts within this
const INTERVAL_MS = 150;

/**
 * @param {() => AudioContext} getCtx @param {() => AudioNode} getMaster @param {() => [number, boolean, boolean]} st  the music's volume, muted and in-a-walk
 */
export function createLive(getCtx, getMaster, st) {
  const volume = () => st()[0], muted = () => st()[1], inWalk = () => st()[2];
  const ctx = getCtx();
  const bus = ctx.createGain();
  bus.connect(getMaster());
  const level = () => (muted() ? 0 : volume());
  let timer = /** @type {ReturnType<typeof setInterval> | null} */ (null);
  let area = /** @type {{ out: GainNode, id: string, time: string, rng: () => number, bar: number, next: number } | null} */ (null);
  let song = /** @type {{ g: GainNode, kind: string } | null} */ (null);
  let songTimer = /** @type {ReturnType<typeof setTimeout> | null} */ (null);
  let want = /** @type {string} */ ('off');
  let lastPounce = -9;
  let lastTap = 0;

  const applyLevel = () => { try { bus.gain.cancelScheduledValues(0); } catch { /* none in flight */ } bus.gain.value = level(); };
  applyLevel();

  function fadeOut(/** @type {GainNode} */ g, secs) {
    const t = ctx.currentTime;
    try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + secs); } catch { /* the node is gone */ }
    setTimeout(() => { try { g.disconnect(); } catch { /* already gone */ } }, secs * 1000 + 200);
  }

  function tick() {
    if (!area) return;
    const barLen = M.areaBarSeconds(area.id, area.time);
    while (area.next < ctx.currentTime + LOOKAHEAD) {
      M.areaBar(ctx, area.out, area.next, area.bar, area.id, area.time, area.rng);
      area.next += barLen; area.bar += 1;
    }
  }

  function stopArea() {
    if (timer) { clearInterval(timer); timer = null; }
    if (area) { fadeOut(area.out, 0.5); area = null; }
  }

  function stopSong(secs = 1.2) {
    if (songTimer) { clearTimeout(songTimer); songTimer = null; }
    if (song) { fadeOut(song.g, secs); song = null; }
  }

  function playSong(/** @type {'menu' | 'quiet' | 'hook'} */ kind) {
    stopSong(kind === 'hook' ? 0.3 : 0.8);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(LEVELS[kind], ctx.currentTime + (kind === 'hook' ? 0.05 : 1.5));
    g.connect(bus);
    song = { g, kind };
    const secs = M.playTheme(ctx, g, ctx.currentTime + 0.1, kind === 'hook' ? { bars: HOOK_BARS } : {});
    // the menu song comes round again after a rest, for as long as it is wanted; the hook plays once
    if (kind !== 'hook') songTimer = setTimeout(() => { songTimer = null; if (want === kind && !inWalk()) playSong(kind); }, (secs + 8) * 1000);
  }

  function duckArea() {
    if (!area) return;
    const t = ctx.currentTime, g = area.out.gain, v = M.TIMES[area.time].gain * 0.7, secs = M.THEME_SECONDS * 0.4;
    try { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v * 0.25, t + 0.3); g.setValueAtTime(v * 0.25, t + secs); g.linearRampToValueAtTime(v, t + secs + 2); } catch { /* a duck is optional */ }
  }

  function duckBus(secs = 1.2) {
    if (muted()) return;
    const t = ctx.currentTime, v = level();
    try { bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(v * 0.55, t + 0.08); bus.gain.linearRampToValueAtTime(v, t + 0.08 + secs); } catch { /* a duck is optional */ }
  }

  function playFx(/** @type {string} */ name, seed, gain = 1, opts = {}) {
    const g = ctx.createGain();
    g.gain.value = Math.min(1.5, Math.max(0, gain));
    g.connect(getMaster());
    M.playFx(ctx, g, ctx.currentTime + 0.01, name, seed, opts);
    setTimeout(() => { try { g.disconnect(); } catch { /* already gone */ } }, 3000);
  }
  let seedN = 1;

  // a soft pop on a button tap; in a walk (where the touch buttons are the controls) it is quieter and follows the press, not the click
  if (typeof document !== 'undefined') {
    const tap = (/** @type {Event} */ e, /** @type {boolean} */ walking) => {
      const el = /** @type {{ closest?: (s: string) => unknown } | null} */ (e.target);
      if (muted() || volume() <= 0 || inWalk() !== walking || !el?.closest?.('button')) return;
      const now = Date.now();
      if (now - lastTap < 80) return;
      lastTap = now;
      playFx('tap', seedN++, walking ? 0.4 : 0.8);
    };
    document.addEventListener('click', (e) => tap(e, false), true);
    document.addEventListener('pointerdown', (e) => tap(e, true), true);
  }

  function fx(/** @type {string} */ name, /** @type {unknown[]} */ args) {
    if (volume() <= 0) return false;
    if (name === 'landThump') { // the new landing only after a new jump (thunder, thuds and the rest keep today's)
      if (ctx.currentTime - lastPounce > 1.5) return false;
      lastPounce = -9;
      playFx('land', seedN++);
      return true;
    }
    const kind = /** @type {Record<string, string>} */ (FX_FOR)[name];
    if (!kind) return false;
    if (name === 'meow') { // every call, chirp and mew too: the breed's pitch, speed and loudness shape the new voice
      const v = /** @type {{ pitch?: number, rate?: number, gain?: number } | null} */ (args[2]) ?? {};
      duckBus();
      playFx(kind, seedN++, Number(args[0] ?? 1), { kind: String(args[3] ?? 'meow'), pitch: Number(args[1] ?? 1) * (v.pitch ?? 1), rate: v.rate ?? 1, gain: v.gain ?? 1 });
      return true;
    }
    if (name === 'purr') { const d = Number(args[0]); playFx(kind, seedN++, 1, Number.isFinite(d) && d > 0 ? { dur: d } : {}); return true; }
    if (name === 'pounceWhoosh') lastPounce = ctx.currentTime;
    playFx(kind, seedN++);
    return true;
  }

  return {
    areaIds: M.AREA_IDS,
    setLevel: applyLevel,
    duck: duckBus,
    /** Starts an area's new music at `mood` ('day' | 'sunset' | 'dusk' | 'rain'). The caller has checked it is composed. */
    startArea(/** @type {number} */ seed, /** @type {string} */ mood, /** @type {string} */ id) {
      stopArea();
      want = 'off'; stopSong(1.5); // the walk begins: the theme fades
      const time = /** @type {keyof typeof MOODS} */ (MOODS[/** @type {keyof typeof MOODS} */ (mood)] ?? 'day');
      const out = ctx.createGain();
      out.gain.value = M.TIMES[time].gain * 0.7;
      out.connect(bus);
      area = { out, id, time, rng: mulberry32((seed * 9973 + id.length * 131 + time.length) >>> 0), bar: 0, next: ctx.currentTime + 0.05 };
      tick();
      timer = setInterval(tick, INTERVAL_MS);
    },
    stopArea,
    /** The theme song: 'menu' (soft), 'quiet' (under the map and a loading place), 'hook' (a short flourish), 'off' (fades). */
    cue(/** @type {string} */ kind) {
      want = kind;
      if (kind === 'off') { stopSong(1.5); return; }
      if (kind === 'hook') { playSong('hook'); duckArea(); return; } // a celebration, in a walk too: the area music steps aside for it
      if (area) return; // a walk's own music is playing
      if (kind !== 'menu' && kind !== 'quiet') return;
      if (song && song.kind !== 'hook') { // already playing: only the level changes
        const t = ctx.currentTime; song.g.gain.cancelScheduledValues(t); song.g.gain.setValueAtTime(song.g.gain.value, t); song.g.gain.linearRampToValueAtTime(LEVELS[kind], t + 1);
        song.kind = kind;
        return;
      }
      playSong(kind);
    },
    /** Plays the new version of one of today's sounds. True when it did (the old sound is then skipped). */
    fx,
  };
}

/** @typedef {{ start(seed: number, mood?: string, area?: string | null): void, stop(o?: { keepPending?: boolean }): void, setVolume(v: number): void, setMuted(m: boolean): void, duck(s?: number): void }} MusicLike */

/**
 * Called once from main.js behind ?music2=1: puts the new engine in front of the game's music and sounds. The four composed
 * areas play through it, every other area keeps today's music, and the sounds in `audio` are swapped for the new ones.
 * @param {{ audio: Record<string, (...a: unknown[]) => unknown>, music: MusicLike, getCtx: () => AudioContext, getMaster: () => AudioNode, hooks: { cue?: (k: string) => void }, vol?: number, mute?: boolean }} d
 */
export function install({ audio, music, getCtx, getMaster, hooks, vol: initVol = 1, mute: initMute = false }) {
  let vol = initVol, mute = initMute, pending = /** @type {{ seed: number, mood: string, area: string | null } | null} */ (null), on = false;
  const live = createLive(getCtx, getMaster, () => [vol, mute, !!pending]);
  const mine = (/** @type {string | null} */ a) => !!a && live.areaIds.includes(a);
  const orig = { start: music.start, stop: music.stop, setVolume: music.setVolume, setMuted: music.setMuted, duck: music.duck };
  const go = () => { if (pending && mine(pending.area) && vol > 0 && !on) { on = true; live.startArea(pending.seed, pending.mood, /** @type {string} */ (pending.area)); } };
  music.start = (seed, mood = 'day', area = null) => {
    pending = { seed, mood, area };
    if (on) { on = false; live.stopArea(); }
    if (!mine(area)) { live.cue('off'); return orig.start(seed, mood, area); }
    orig.stop(); go(); // today's scheduler is cleared, pending start and all, so a volume change cannot wake it
  };
  music.stop = (o) => { on = false; live.stopArea(); pending = null; return orig.stop(o); };
  music.setVolume = (v) => { if (typeof v === 'number' && Number.isFinite(v)) vol = Math.min(1, Math.max(0, v)); live.setLevel(); orig.setVolume(v); if (vol === 0 && on) { on = false; live.stopArea(); } else go(); };
  music.setMuted = (m) => { mute = !!m; live.setLevel(); orig.setMuted(m); };
  music.duck = (s) => { live.duck(s); orig.duck(s); };
  hooks.cue = live.cue;
  for (const n of ['meow', 'purr', 'chime', 'collectArp', 'pounceWhoosh', 'landThump']) { const o = audio[n]; audio[n] = (...a) => (!audio.isMuted() && live.fx(n, a) ? undefined : o(...a)); }
}
