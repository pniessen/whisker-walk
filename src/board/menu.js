// The Board console's system menu as the game's own volume controls: its Sounds and Music sliders are the game's
// volume and musicVolume settings (src/settings.js, the same two the home screen's Settings sliders set). Pure: the
// console calls (Board.pause) stay in src/board/boot.js.

/** @typedef {{ get: (key: string) => unknown, set: (key: string, value: unknown) => void }} SettingsLike */

const TRACKS = Object.freeze([
  Object.freeze({ id: 'sounds', name: 'Sounds', key: 'volume' }),
  Object.freeze({ id: 'music', name: 'Music', key: 'musicVolume' }),
]);

/** @param {unknown} v */
const pct = (v) => Math.max(0, Math.min(100, Math.round((typeof v === 'number' && Number.isFinite(v) ? v : 0) * 100)));

/** The menu's sliders, 0-100, from the settings. @param {SettingsLike} settings */
export const tracksFor = (settings) => TRACKS.map((t) => ({ id: t.id, name: t.name, value: pct(settings.get(t.key)) }));

/**
 * Writes the sliders the menu returned into the settings. -> true when a volume changed (the caller applies it).
 * @param {SettingsLike} settings
 * @param {ReadonlyArray<{ id: string, value: number }> | undefined} results
 */
export function applyTracks(settings, results) {
  let changed = false;
  for (const r of results || []) {
    const t = TRACKS.find((x) => x.id === r?.id);
    if (!t || typeof r.value !== 'number' || !Number.isFinite(r.value)) continue;
    const v = Math.max(0, Math.min(100, Math.round(r.value))) / 100;
    if (pct(settings.get(t.key)) === Math.round(v * 100)) continue;
    settings.set(t.key, v);
    changed = true;
  }
  return changed;
}

/** A key for "the sliders would show something different now". @param {SettingsLike} settings */
export const tracksKey = (settings) => tracksFor(settings).map((t) => t.value).join(',');
