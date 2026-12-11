// Builds the single bot.js the page runs: seeding, the config, every module in scripts/soak/bot/*.js, then the
// core (pagebot.js). The soak server hands it out at /__soak/bot.js?cfg=... (any browser), and the driver can
// still inject the very same text over CDP as a fallback.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULTS } from './args.mjs';
import { profileSettings } from './profiles.mjs';
import { buildSeedSave, seedSettings, SAVE_KEY, SETTINGS_KEY } from './save.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));

// The modules in scripts/soak/bot/*.js, in name order (later builders add files there).
export function botModules() {
  const dir = join(HERE, 'bot');
  return readdirSync(dir).filter((f) => f.endsWith('.js')).sort().map((f) => readFileSync(join(dir, f), 'utf8'));
}

export function injectedSource(opts) {
  const prof = profileSettings(opts);
  const cfg = { seed: opts.seed, place: opts.place, couch: !!opts.couch, hiddenTab: !!opts.hiddenTab, touch: !!opts.touch, touchCdp: prof.touch, plant: opts.plant ?? null, travel: true, sampler: true, cycleSec: opts.cycle || 0, stay: process.env.SOAK_STAY === '1', tour: opts.places?.length ? opts.places : process.env.SOAK_TOUR ? process.env.SOAK_TOUR.split(',') : null, faults: (Array.isArray(opts.faults) && opts.faults.length > 0) || opts.plant === 'lose' || opts.plant === 'stuck', stubPort: opts.stubPort || 0 };
  const save = JSON.stringify(buildSeedSave({ place: opts.place, cat: opts.cat }));
  const settings = JSON.stringify(seedSettings({ tv: opts.tv, couch: opts.couch, quality: opts.quality, audio: opts.audio }));
  const seed = `try { if (!localStorage.getItem('__soak_seeded')) { localStorage.setItem(${JSON.stringify(SAVE_KEY)}, ${JSON.stringify(save)}); localStorage.setItem(${JSON.stringify(SETTINGS_KEY)}, ${JSON.stringify(settings)}); localStorage.setItem('__soak_seeded', '1'); } } catch (e) {}`;
  // the iOS app's bridge object, as the app plants it before the game boots (the game then picks its own rung)
  const bridge = prof.bridge ? `try { Object.defineProperty(window, '__whiskerDevice', { value: Object.freeze(${JSON.stringify(prof.bridge)}), configurable: true }); } catch (e) {}\n` : '';
  return `${seed}\n${bridge}window.__SOAK_CFG = ${JSON.stringify(cfg)};\n${botModules().join('\n')}\n${readFileSync(join(HERE, 'pagebot.js'), 'utf8')}`;
}

// The options that shape the page's bot, as the ?cfg= value (base64url JSON; small and URL-safe).
const CFG_KEYS = ['seed', 'place', 'places','cat', 'tv', 'couch', 'quality', 'audio', 'touch', 'hiddenTab', 'plant', 'cycle', 'profile', 'size', 'faults', 'stubPort'];
export function encodeCfg(opts) {
  const o = {};
  for (const k of CFG_KEYS) if (opts[k] !== undefined && opts[k] !== null) o[k] = opts[k];
  return Buffer.from(JSON.stringify(o)).toString('base64url');
}
// Back to full options (defaults fill the rest). Throws on junk, so the server can answer 400.
export function decodeCfg(text) {
  let o;
  try { o = JSON.parse(Buffer.from(String(text ?? ''), 'base64url').toString('utf8')); } catch { throw new Error('bad cfg'); }
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('bad cfg');
  const out = { ...DEFAULTS };
  for (const k of CFG_KEYS) if (k in o) out[k] = o[k];
  return out;
}
// What /__soak/bot.js answers for a given ?cfg= value.
export function botSource(cfgText) {
  return injectedSource(decodeCfg(cfgText));
}
