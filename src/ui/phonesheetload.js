// The phone layout's stylesheet (ui/phonehud.js and its CSS), loaded as soon as the profile says phone: at boot, on a later
// switch to phone, and again at each walk start. A failed download (offline, poor signal) is noted and tried again next time.
import { note } from '../diagnostics.js';
import { getProfile, onProfile } from '../profile.js';

/** @type {Promise<string | void> | null} */ let pending = null;
export function loadPhoneSheet() {
  if (getProfile() != 'phone') return null;
  pending ??= import('./phonehud.js').then((m) => m.PHONE_SHEET).catch((err) => { pending = null; note('phonehud', err); });
  return pending;
}
/** At boot: load now if this is a phone, and whenever the profile becomes phone later. */
export function startPhoneSheet() { loadPhoneSheet(); onProfile(() => loadPhoneSheet()); }
