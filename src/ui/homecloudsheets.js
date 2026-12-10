// The home screen's cloudsheets part (split out of createHomeBase in src/ui/homebase.js; pure move). It shares the screen's state through `S`
// (src/ui/homebasestate.js), the options and fixed helpers through `P`, and its functions with the other parts through `H`.
import { escapeHtml } from '../game/util.js';
import { CATALOG } from '../progression.js';
import { themeCue } from '../music.js';
import { addPlayer, MAX_PLAYERS } from '../players.js';
import { ownRoleStep } from '../customcats.js';
import { ICON, STREET_ICON } from './territorymap.js';
import { phrase, addPhrases } from '../clanphrases.js';
import { placeName } from '../edition.js';
import { sheets, lateSheetHtml } from './sheetseam.js';
import { note } from '../diagnostics.js';
import { tvState } from '../tvseam.js';

export function createHomeCloudSheets(/** @type {import('../types/ui-home.js').HomeCtx} */ ctx) {
  const { P, H } = ctx;
  const S = /** @type {ReturnType<typeof import('./homebasestate.js').createHomeState>} */ (ctx.S);
  const { colonySync, homeVisible, onlineDelete, players, progression, reload, rooms, root, settings, sync } = P;

  // Friend codes (Task 4) section state — mirrors the wt-*/joinError
  // pattern above: busy flag, an error string, and (once a code resolves
  // to a real, non-self profile) a pending confirm-card candidate.
 // { playerId, petName, breed } | null
 // short "Added X!" line shown once after confirm

  // Sync ☁️ section state: the sheet's state, drawn and changed by the lazy chunk
  // src/ui/catlogin.js (busy, error, status, preview, bringing, ...).
  const cl = /** @type {{ busy: boolean, error: string | null | undefined, status: string | null, preview: unknown, bringing: { name: string } | null, bringOpen?: boolean, hopEntry?: boolean, moreOpen?: boolean }} */ ({ busy: false, error: /** @type {string | null} */ (null), status: /** @type {string | null} */ (null), preview: /** @type {unknown} */ (null), bringing: /** @type {{ name: string } | null} */ (null) });
  const RELOAD_AFTER_MS = 800; // long enough to read the words
  // Set while a loaded cat's key is adopted: the page reloads once (it reads the
  // cat's id at boot), and the sheet says "Bringing ... here" meanwhile.
  function bringHere() {
    cl.bringing = { name: progression.state.petName || '' };
    H.render();
    setTimeout(() => { try { reload(); } catch (err) { note('save', err); } }, RELOAD_AFTER_MS);
    // if the page did not reload after all, the sheet comes back rather than stick
    setTimeout(() => { if (cl.bringing) { cl.bringing = null; H.render(); } }, RELOAD_AFTER_MS + 5000);
  }

  // What follows a confirmed load: the key changed (one reload), or the home base is drawn again.
  function afterCloudConfirm(/** @type {{ ok: boolean, error?: string, reload?: boolean }} */ res) {
    S.backupMsg = null;
    if (!res.ok) cl.error = res.error;
    if (res.ok && res.reload) { bringHere(); return; }
    H.render();
    // A pre-update cloud save with Rosa equipped queued her farewell while
    // loading; say it now, over the freshly drawn home base. While a visit
    // celebration is up the notice would be refused, so leave it queued:
    // the celebration's close (visitboot's afterCards) shows it.
    if (res.ok && !H.visitOpen()) {
      const farewell = progression.takeFarewell();
      if (farewell) H.showNotice(farewell);
    }
  }

  // The Journal's passport page (src/passport.js) is a lazy chunk: it draws on the next render once it has come.
  let passport = /** @type {typeof import('../passport.js') | null} */ (null);
  let passportP = /** @type {Promise<void> | null} */ (null);
  function passportHtml(/** @type {import('../types/save.js').State} */ s) {
    if (passport) return passport.renderPassportHtml(s, { icons: { ...ICON, ...STREET_ICON }, name: (/** @type {string} */ id) => placeName(id, s.edition, CATALOG), esc: escapeHtml });
    passportP ??= import('../passport.js').then((m) => { passport = m; if (S.openSheet === 'journal') H.render(); }).catch((err) => { passportP = null; note('ui', err); });
    return '';
  }

  // ---- My role (milestone 2 of "choose your cat's role", src/ui/rolecard.js) -------------------
  // The card, its name list and the step card are a lazy chunk, loaded when first wanted.
  let rolecardP = /** @type {Promise<typeof import('./rolecard.js') | null> | null} */ (null);
  const roleUi = { page: 0 };
  function loadRolecard() {
    return (rolecardP ??= import('./rolecard.js').then((m) => { S.rolecard = m; return m; })
      .catch((err) => { rolecardP = null; note('ui', err); return null; }));
  }
  function renderRole() {
    if (!S.rolecard) {
      loadRolecard().then((m) => { if (m && S.openSheet === 'role') H.render(); });
      return '<div class="sync-loading" aria-busy="true"></div>';
    }
    return S.rolecard.roleCardHtml(S.rolecard.roleCardModel(progression.state, roleUi.page));
  }
  // The card for an earned step: once per step per cat (the save's `seen`), after the other cards, never over a walk.
  let roleStepAsked = false;
  function showRoleStep() {
    if (!S.shown || !S.greeted || roleStepAsked || !homeVisible() || S.openSheet || S.dressing?.ui?.builder) return false;
    const due = ownRoleStep(progression.state);
    if (!due || S.momentEl || S.newsEl || S.noticeEl || H.visitOpen() || H.confirmCard.isOpen()) return false;
    roleStepAsked = true;
    loadRolecard().then((m) => {
      roleStepAsked = false;
      const card = m && S.shown && homeVisible() && !S.openSheet ? m.stepCard(progression.state, due.step) : null;
      if (!card || S.noticeEl || S.momentEl || S.newsEl || H.visitOpen() || H.confirmCard.isOpen()) return;
      themeCue('hook'); H.showNotice(card.line, { title: card.title, ok: card.ok, celebrate: !settings?.all?.()?.reducedMotion, onClose: () => progression.markRoleSeen(due.id, due.step) });
    });
    return true;
  }

  // The sheet itself is a lazy chunk (cat login M3): drawn and handled there; this is the door.
  let catloginP = /** @type {Promise<typeof import('./catlogin.js') | null> | null} */ (null);
  const catApi = {
    sync, escapeHtml, phrase, addPhrases, tvState, root, get confirmCard() { return H.confirmCard; },
    render: () => H.render(), afterConfirm: (/** @type {Parameters<typeof afterCloudConfirm>[0]} */ res) => afterCloudConfirm(res),
    sheetOpen: () => S.openSheet === 'sync',
    notice: (/** @type {string} */ t) => H.showNotice?.(t),
    // New player lives in the My cat sheet: room() is null when the page has no per-player storage.
    newPlayer: {
      room: () => (players ? H.playerList().length < MAX_PLAYERS : null),
      start: () => {
        const r = players ? addPlayer(players.raw, { saveKey: players.saveKey }) : { ok: false };
        if (r.ok) reload();
        return r.ok;
      },
    },
  };
  function loadCatlogin() {
    return (catloginP ??= import('./catlogin.js').then((m) => {
      S.catlogin = m;
      m.wire(root, cl, catApi);
      return m;
    }).catch((err) => { catloginP = null; note('cloud', err); return null; }));
  }
  function catloginReady() {
    if (!S.catlogin) loadCatlogin().then(() => { try { if (S.catlogin && S.openSheet === 'sync') H.render(); } catch (err) { note('cloud', err); } });
    return !!S.catlogin;
  }
  function renderSync() {
    if (!sync || !sync.available) return '';
    if (!sheets.kit) return lateSheetHtml(() => S.shown && S.openSheet === 'sync', H.render); // the kept copies' drawing is in the kit
    if (!catloginReady()) return '<div class="sync-loading" aria-busy="true"></div>';
    return /** @type {NonNullable<typeof S.catlogin>} */ (S.catlogin).sheetHtml(cl, catApi, renderBackups() + renderOnlineDelete());
  }

  // "Delete my online data": drawn whether or not this device is linked (a
  // device can have a cat profile and colony sharing online with no cloud
  // save). Not while a room is open or the colony is mid-pairing: the room
  // and the pairing poll would put the cat name straight back, so the button
  // waits, and says why, until she has left the room or the pairing is over.
  function onlineDeleteBlocked() {
    if (rooms?.getState?.()) return 'Leave the room first, then you can delete.';
    const st = colonySync ? colonySync.status() : null;
    const expires = st?.invite && typeof st.invite.expiresAt === 'string' ? Date.parse(st.invite.expiresAt) : NaN;
    if (S.pairBusy || st?.joining || (Number.isFinite(expires) && expires > Date.now())) {
      return 'Colony sharing is in the middle of pairing. Try again once that’s finished.';
    }
    return null;
  }
  function renderOnlineDelete() {
    if (!onlineDelete?.available) return '';
    const blocked = onlineDeleteBlocked();
    return `
      <div class="sync-delete">
        <button id="sync-delete-online" class="danger" ${cl.busy || blocked ? 'disabled' : ''}>${S.deleting ? 'Deleting…' : 'Delete my online data'}</button>
        ${blocked ? `<div class="tag">${escapeHtml(blocked)}</div>` : ''}
        ${S.deleteMsg ? `<div class="tag">${escapeHtml(S.deleteMsg)}</div>` : ''}
      </div>`;
  }

  // The kept copies of the save (progression's backups), under the cloud
  // controls: each only while it exists. The copy a restore itself keeps
  // ('restore') has no button; a mistaken undo is put right by loading
  // from the cloud again.
  function renderBackups() {
    if (!sheets.kit) return '';
    return sheets.kit.renderBackups({ progression, backupMsg: S.backupMsg });
  }
  Object.assign(H, { cl, bringHere, passportHtml, roleUi, renderRole, showRoleStep, catApi, loadCatlogin, renderSync, onlineDeleteBlocked });
}
