// What the home base asks of the colony: pairing, dressing and trading, each an RPC followed by a pull. Lifted out of
// colonysync.js, which owns the pull; `running()` is the pull already in flight, or null, `forgetProfile()` makes the next one push my row again.
import { statusWord, isTradeId, isTradeable } from './colonywords.js';
import { CODE_ALPHABET } from '../codealphabet.js';
import { note } from '../diagnostics.js';
/** @typedef {import('../types/colonysync.js').ColonyCloud} ColonyCloud */

// The invite alphabet (no 0/O, 1/I/L), as colony_invite_open mints it.
const INVITE_CODE = new RegExp(`^[${CODE_ALPHABET}]{6}$`);

export function createColonyActions(/** @type {Pick<import('../types/colonysync.js').ColonySyncDeps, 'MP' | 'pid' | 'getCloud' | 'getPsecret' | 'progression'> & import('../types/colonysync.js').ActionHooks} */ { MP, pid, getCloud, getPsecret, progression, hasName, status, pull, notifyIfChanged, ensureProfile, forgetProfile, running }) {
  // A refusal before any network, or null to go ahead.
  function gate() {
    if (!MP) return { ok: false, status: 'local' };
    if (!hasName()) return { ok: false, status: 'needs-name' };
    return null;
  }

  // One action RPC: `run(cloud, secret)` -> its raw result, `ok(status)` says
  // whether that status is success. Any throw — offline, the SQL missing, a
  // deadlock between two mutual invites (40P01) — is { ok: false, status:
  // 'error' }, i.e. "try again". It then pulls (after any pull already in
  // flight, which started before the action) so status() and the colony
  // reflect it.
  async function action(/** @type {(cloud: ColonyCloud, secret: string) => unknown} */ run, /** @type {(st: string) => boolean} */ ok, /** @type {{ profile?: boolean }} */ { profile = false } = {}) {
    const refused = gate();
    if (refused) return refused;
    let st;
    try {
      const cloud = getCloud();
      if (!cloud) throw new Error('cloud unavailable');
      if (profile) await ensureProfile();
      st = statusWord(await run(cloud, getPsecret()));
      if (st === 'denied') forgetProfile();
    } catch (err) {
      console.warn('Whisker Walk: colony action failed', err);
      note('cloud', err);
      st = 'error';
    }
    const inflight = running();
    if (inflight) await inflight;
    await pull();
    return { ok: ok(st), status: st };
  }

  return {
    pairing: {
      // The profile row must exist before colony_authed can pass.
      open() {
        return action((cloud, s) => cloud.colonyInviteOpen(pid, s), (st) => st === 'ok', { profile: true });
      },
      // The code is uppercased and trimmed; one that can't be an invite code
      // never reaches the server.
      join(/** @type {unknown} */ code) {
        const refused = gate();
        if (refused) return Promise.resolve(refused);
        const c = typeof code === 'string' ? code.trim().toUpperCase() : '';
        if (!INVITE_CODE.test(c)) return Promise.resolve({ ok: false, status: 'bad-code' });
        return action((cloud, s) => cloud.colonyInviteJoin(pid, s, c), (st) => st === 'pending', { profile: true });
      },
      answer(/** @type {unknown} */ accept) {
        const yes = accept === true;
        return action((cloud, s) => cloud.colonyInviteAnswer(pid, s, yes), (st) => st === (yes ? 'paired' : 'declined'),
          { profile: true });
      },
    },

    // Dressing happens in the save first (only the finder, only an owned
    // item; null takes it off), so it works solo. When paired it is sent at
    // once; if that fails the cat stays dressed locally and the next pull's
    // wear catch-up sends it.
    async dress(/** @type {string} */ name, /** @type {string | null} */ item) {
      if (!progression.dressColonyCat(name, item, pid)) return { ok: false, status: 'bad' };
      // Re-render now: the local dress is done whatever the network does.
      notifyIfChanged();
      if (status().mode !== 'paired') {
        await pull();
        return { ok: true, status: 'ok' };
      }
      return action((cloud, s) => cloud.colonyDress(pid, s, name, item), (st) => st === 'ok');
    },

    trade: {
      // Known, non-starter, different items only; the server re-checks
      // ownership on both sides.
      offer(/** @type {string} */ give, /** @type {string} */ want) {
        const refused = gate();
        if (refused) return Promise.resolve(refused);
        if (!isTradeable(give) || !isTradeable(want) || give === want) return Promise.resolve({ ok: false, status: 'bad' });
        return action((cloud, s) => cloud.colonyTradeOffer(pid, s, give, want), (st) => st === 'ok');
      },
      answer(/** @type {number} */ id, /** @type {unknown} */ accept) {
        const refused = gate();
        if (refused) return Promise.resolve(refused);
        if (!isTradeId(id)) return Promise.resolve({ ok: false, status: 'bad' });
        const yes = accept === true;
        return action((cloud, s) => cloud.colonyTradeAnswer(pid, s, id, yes), (st) => st === (yes ? 'accepted' : 'declined'));
      },
      cancel(/** @type {number} */ id) {
        const refused = gate();
        if (refused) return Promise.resolve(refused);
        if (!isTradeId(id)) return Promise.resolve({ ok: false, status: 'bad' });
        return action((cloud, s) => cloud.colonyTradeCancel(pid, s, id), (st) => st === 'cancelled');
      },
    },
  };
}
