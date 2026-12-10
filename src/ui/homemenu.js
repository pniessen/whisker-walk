// The home screen's menu part (split out of createHomeBase in src/ui/homebase.js; pure move). It shares the screen's state through `S`
// (src/ui/homebasestate.js), the options and fixed helpers through `P`, and its functions with the other parts through `H`.
import { escapeHtml } from '../game/util.js';
import { CATALOG, rankFor, asFiniteNonNeg } from '../progression.js';
import { validPetName } from '../net.js';
import { goldenFound, renderGoldenTallyHtml } from './hometabs.js';
import { buildDressingModel, MENU_TILES, SHEET_ICON, SHEET_NAME } from './dressingroom.js';
import { ownClanTitle, alliesName } from '../clanhomes.js';
import { phrase } from '../clanphrases.js';
import { clanPickerModel, clanLineHtml, woodsOpen } from './clanpicker.js';
import { SKILLS, hasSkill } from '../skills.js';
import { sheets, loadSheetKit, lateSheetHtml } from './sheetseam.js';
import { goldForEdition } from '../goldmice.js';
import { emptyStateHtml } from './emptystates.js';
import { PAW } from './pawicon.js';
import { line as tutorialLine } from '../tutorialwords.js';
import { hintMax } from '../hints.js';

export function createHomeMenu(/** @type {import('../types/ui-home.js').HomeCtx} */ ctx) {
  const { P, H } = ctx;
  const S = /** @type {ReturnType<typeof import('./homebasestate.js').createHomeState>} */ (ctx.S);
  const { album, cloud, colonySync, getIsTouch, myId, onOpenDen, progression, rooms, settings } = P;

  // ---- The Menu sheet (Launch A) -------------------------------------------
  // The old header's stats line, the rank's next step in plain words, six big
  // kid tiles (My den last), a slim Sound & controls row and one quiet For
  // grown-ups door.
  function menuStatsHtml(/** @type {import('../types/save.js').State} */ s) {
    const rank = rankFor(s.lifetimePoints);
    const life = asFiniteNonNeg(s.lifetimePoints, 0);
    const nextLine = rank.next
      ? `${Math.max(0, rank.next.at - life)} ${PAW} more to ${escapeHtml(rank.next.title)}`
      : 'Top rank!';
    // s.streak / s.race come through progression's sanitizers on every load,
    // but this is an innerHTML display path: coerce again here.
    const streakCount = asFiniteNonNeg(s.streak?.count, 0);
    const today = new Date().toISOString().slice(0, 10);
    const raceBestMs = s.race?.date === today ? asFiniteNonNeg(s.race?.bestMs, null) : null;
    const gold = goldForEdition();
    return [
      `<span>🏆 ${escapeHtml(rank.title)} · ${nextLine}</span>`,
      streakCount >= 2 ? `<span>🔥 ${streakCount} days in a row</span>` : '',
      `<span>Best ever ${asFiniteNonNeg(s.bestWalk, 0)} ${PAW}</span>`,
      renderGoldenTallyHtml(goldenFound(s.golden, gold), gold.size),
      raceBestMs != null ? `<span>Today’s race best: ${(raceBestMs / 1000).toFixed(1)}s 🏁</span>` : '',
      s.kitten?.stage === 3 ? '<span>🐱 Mochi lives with you now</span>' : '',
    ].filter(Boolean).join('');
  }

  /** @param {string} id */
  function menuTileSub(/** @type {string} */ id, /** @type {import('../types/save.js').State} */ s, /** @type {ReturnType<typeof rooms.getState>} */ roomState) {
    if (id === 'skills') return `${SKILLS.filter((k) => hasSkill(s, k.id)).length} of ${SKILLS.length} earned`;
    if (id === 'journal') return 'critters + golden mice';
    if (id === 'together' && roomState) {
      const n = Array.isArray(roomState.roster) ? roomState.roster.length : 0;
      return `${n} together now`;
    }
    return '';
  }

  // My den is a tile, not a sheet: a tap goes straight there (onVisitDen), as
  // its old card at the bottom of Change place did, so it says "go now". The
  // den never joins a room walk (main.js starts it on its own), so a room
  // hides it, as before.
  function denTileHtml(/** @type {ReturnType<typeof rooms.getState>} */ roomState) {
    if (roomState) return '';
    const n = Object.keys(progression.state?.den?.placed ?? {}).length;
    const sub = !onOpenDen ? 'go now' : n ? `${n} placed` : 'shop and arrange';
    return '<button class="hb-tile hb-tile-den" id="btn-visit-den" type="button"><span class="hb-tile-icon" aria-hidden="true">🏠</span>'
      + `<span class="hb-tile-name">My den</span><small>${sub}</small></button>`;
  }

  function renderMenu(/** @type {import('../types/save.js').State} */ s, /** @type {ReturnType<typeof rooms.getState>} */ roomState) {
    const on = H.availableSheets();
    const tiles = /** @type {(keyof typeof SHEET_ICON & keyof typeof SHEET_NAME)[]} */ (MENU_TILES).filter((id) => on.includes(id)).map((id) => {
      const sub = menuTileSub(id, s, roomState);
      return `<button class="hb-tile" data-dr-sheet="${id}"><span class="hb-tile-icon" aria-hidden="true">${SHEET_ICON[id]}</span>`
        + `<span class="hb-tile-name">${escapeHtml(SHEET_NAME[id])}</span>${sub ? `<small>${escapeHtml(sub)}</small>` : ''}</button>`;
    }).join('') + denTileHtml(roomState); // the den is the sixth tile, after Skills
    /** @param {string} id */
    const door = (/** @type {keyof typeof SHEET_ICON & keyof typeof SHEET_NAME} */ id, /** @type {string} */ cls) => `<button class="${cls}" data-dr-sheet="${id}"><span class="hb-row-icon" aria-hidden="true">${SHEET_ICON[id]}</span>`
      + `<span class="hb-row-name">${escapeHtml(SHEET_NAME[id])}</span><span class="hb-row-go" aria-hidden="true">›</span></button>`;
    return `<section class="hb-menu" aria-labelledby="hb-menu-title"><h2 id="hb-menu-title">Menu</h2>
      <p class="hb-menu-stats">${menuStatsHtml(s)}</p>
      <div class="hb-tiles">${tiles}</div>
      ${on.includes('role') ? door('role', 'hb-row') : ''}
      ${door('controls', 'hb-row')}
    </section>`;
  }

  // ---- The Change place sheet (Launch A) -----------------------------------
  // Her map and places (the dressing room's) and her clan in one line. The den
  // is a Menu tile now: unlike every place here it starts a walk at once.
  // Day / Dusk, at the top of Change place: the one place it is chosen. Dusk
  // needs the Glow Collar, so without it the choice shows greyed and says so
  // (hidden, she could never find out dusk exists). id dusk-toggle is the real
  // control Start reads when it is on screen.
  function duskChoiceHtml(/** @type {import('../types/save.js').State} */ s) {
    const glow = s.equipped.collar === 'glow';
    return `<div class="hb-dusk${glow ? '' : ' off'}">
      <label class="hb-dusk-switch"><input type="checkbox" id="dusk-toggle" role="switch" aria-label="Explore at dusk"${glow ? '' : ' aria-describedby="dusk-why" disabled'} ${glow && S.duskWanted ? 'checked' : ''} /><span class="hb-dusk-day">☀️ Day</span><span class="hb-dusk-night">🌙 Dusk</span></label>
      ${glow ? '' : '<small class="hb-dusk-why" id="dusk-why">wear the Glow Collar</small>'}
    </div>`;
  }
  function syncMapHint() {
    if (S.openSheet !== 'places') { S.mapHintOn = false; return; }
    if (S.mapHintOn || !S.shown) return;
    const s = /** @type {import('../types/save.js').State & { movedFromLegacy?: boolean }} */ (progression.state);
    if (settings?.get?.('showTips') === false) return;
    if ((s.tutorial?.hints?.map ?? 0) >= hintMax('map')) return;
    S.mapHintOn = true;
    progression.countHint('map');
  }
  function mapHintHtml() {
    return S.mapHintOn ? `<p class="wm-hint">🗺️ ${escapeHtml(tutorialLine('hint.map', { touch: !!getIsTouch() }))}</p>` : '';
  }

  function renderPlaces(/** @type {import('../types/save.js').State} */ s, /** @type {ReturnType<typeof rooms.getState>} */ roomState) {
    const d = H.ensureDressing();
    const partner = s.colony?.partner?.petName;
    const line = clanLineHtml(clanPickerModel(s), typeof partner === 'string' && partner ? partner : 'your partner', { canChoose: woodsOpen(s, CATALOG) });
    return `<section class="hb-places" aria-labelledby="hb-places-title"><h2 id="hb-places-title">Change place</h2>
      ${duskChoiceHtml(s)}
      ${d.placesHtml(H.walkDoor.on() ? { clanLineHtml: line, frameHtml: H.walkDoor.html } : { clanLineHtml: line, hintHtml: mapHintHtml() })}
    </section>`;
  }

  // One sheet's content: the same sections the old tabs held.
  /** @param {string} id */
  function renderSheetBody(/** @type {string} */ id, /** @type {import('../types/save.js').State} */ s, /** @type {import('../types/net.js').PairingStatus} */ colonyStatus, /** @type {ReturnType<typeof rooms.getState>} */ roomState) {
    switch (id) {
      case 'menu': loadSheetKit().catch(() => {}); return renderMenu(s, roomState); // the Journal, Gift code and map pan are one tap on: fetched before she asks
      case 'grownups': loadSheetKit().catch(() => {}); return H.renderControls(); // the Menu's For grown-ups door: the same Settings card, Advanced open
      case 'places': loadSheetKit().catch(() => {}); return renderPlaces(s, roomState);
      case 'skills': if (!sheets.kit) return lateSheetHtml(() => S.shown && S.openSheet === 'skills', H.render); return `
        <section class="skills-section"><h2>Skills ⭐</h2>
          <p class="skills-intro">Abilities aren’t bought — they’re earned. Each cat earns her own: grow a stat
            to the star it asks for and the ability stays with her.</p>
          ${sheets.kit.renderSkillsHtml(s)}
          ${sheets.kit.renderFightMovesHtml(s, { owned: progression.ownedMoves(), canBuy: (/** @type {string} */ id) => progression.canBuyMove(id) })}
        </section>`;
      case 'mycats': if (!sheets.kit) return lateSheetHtml(() => S.shown && S.openSheet === 'mycats', H.render); return sheets.kit.renderMyCatsHtml(buildDressingModel(s, CATALOG, { touch: !!getIsTouch() }), s); // her own cats, to switch (ui/mycatspage.js)
      case 'colony': if (!sheets.kit) return lateSheetHtml(() => S.shown && S.openSheet === 'colony', H.render); return `
        <section class="colony-section"><h2>${escapeHtml(SHEET_NAME.colony)} 🐈</h2>
          ${sheets.kit.renderColonyHtml({
            colony: s.colony, me: myId, members: progression.colonyMembers(), now: Date.now(),
            status: colonyStatus, clanRoles: s.clanRoles, clanName: ownClanTitle(s), alliesName: alliesName(s),
            owned: s.unlocked.accessories, catalog: CATALOG, openCat: S.colonyOpenCat,
            pairing: {
              busy: S.pairBusy, error: S.pairError, code: S.pairCode,
              hasPetName: validPetName(s.petName ?? ''),
            },
          })}
        </section>
        <section class="friends-section">
          ${H.renderStrayFriends()}${H.renderPlayerPets()}
        </section>`;
      // Play together holds every code a child meets: the room's, then (from
      // the old Friends sheet) her friend code. Outside a room the friend code
      // sits in its Friends part (renderWalkTogether); in a room it stays
      // under the room, as it always was.
      case 'together': {
        if (!sheets.kit) return lateSheetHtml(() => S.shown && S.openSheet === 'together', H.render);
        const choosing = !!rooms?.available && !rooms.getState();
        return `
        <section class="walk-together"><h2>Play together 👫</h2>
          ${H.renderWalkTogether()}
        </section>
        ${colonySync?.status().mode === 'paired' ? `<section class="colony-section" id="colony-trading">${sheets.kit.renderTradesHtml({ colony: s.colony, me: myId, owned: s.unlocked.accessories, catalog: CATALOG, state: { give: S.tradeGive, want: S.tradeWant, confirmId: S.tradeConfirmId, busy: S.tradeBusy, error: S.tradeError } })}</section>` : ''}
        ${cloud && cloud.available && !choosing ? `<section class="friends-section">
          ${H.renderFriendCode()}
        </section>` : ''}`;
      }
      case 'journal': {
        const k = sheets.kit; if (!k) return lateSheetHtml(() => S.shown && S.openSheet === 'journal', H.render); const gold = goldForEdition(); k.loadPageHints(() => { if (S.shown && S.openSheet === 'journal') H.render(); }); // the lazy places' hints
        return `
        <section class="journal-section"><h2>Journal 📖</h2>
          ${k.storyPagesAboveHtml(s.placeStories, s.clanPick?.mine)}${k.renderJournalHtml(s.journal ?? {}, goldenFound(s.golden, gold), gold.size,
    { chasedOff: s.feats?.intruder ?? 0 })}
          ${k.storyPagesBelowHtml(s.placeStories)}${k.renderThingsToWearHtml(s, CATALOG)}${H.passportHtml(s)}
          <button type="button" class="hb-journal-friends" data-dr-sheet="colony">${escapeHtml(phrase('journal.friendsMoved'))}</button>
        </section>`;
      }
      case 'album': return `
        <section><h2>Album 📸</h2><div class="photos">
          ${album.photos.length
            ? album.photos.map((/** @type {import('../types/ui-home.js').AlbumPhoto} */ p) => {
              // p.date is sanitize-shaped (YYYY-MM-DD or absent — see
              // album.js's sanitizePhoto/YMD_PATTERN) via the
              // cloud-load path, but a plain local-storage load never
              // routes through that sanitizer — escapeHtml it too, same
              // as label/area, rather than trust the shape to hold.
              const caption = [escapeHtml(p.label), escapeHtml(p.area), ...(p.date ? [escapeHtml(p.date)] : [])].join(' · ');
              return `<figure class="photo-framed"><img src="${escapeHtml(p.thumb)}" alt="${escapeHtml(p.label)}"><figcaption>${caption}</figcaption></figure>`;
            }).join('')
            : emptyStateHtml('album')}
        </div></section>`;
      case 'role': return H.renderRole();
      case 'sync': return `<section class="walk-together sync-cloud"><h2>${escapeHtml(SHEET_NAME.sync)} ☁️</h2>${H.renderSync()}</section>`;
      case 'settings': case 'controls': return H.renderControls();
      case 'code': return sheets.kit ? sheets.kit.renderRedeemHtml({ text: S.redeemText, busy: S.redeemBusy, result: S.redeemResult, catalog: CATALOG }) : lateSheetHtml(() => S.shown && S.openSheet === 'code', H.render);
      default: return '';
    }
  }
  Object.assign(H, { syncMapHint, renderSheetBody });
}
