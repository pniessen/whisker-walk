// The patrol fights of a walk away from home: the border patrol warrior (game/borderfight.js)
// and the roaming cats of the clan whose ground she is on (game/awayfight.js), joined into
// the session's one clanFight. Lifted out of walk.js's startWalk with the text unchanged:
// everything it reads is handed in, and the two closure bindings it used to assign
// (borderIntercept, awayBusy) come back as functions the walk keeps calling.

import { PERSONALITIES } from '../cat/brain.js';
import { ownRole } from '../customcats.js';
import { setCatScars } from '../cat/scarmesh.js';
import { isTrespassing } from '../rivalclans.js';
import { isWalkableAt } from '../player.js';
import { chaseAllowed } from '../rivalcats.js';
import { NO_CLAN_FIGHT } from './clanfight.js';
import { createBorderFight } from './borderfight.js';
import { createAwayFoes, createAwayFight, joinFights } from './awayfight.js';
import { awayAllowed, createAwayLedger } from '../awayfights.js';
import { createFightRecord } from './fightrecord.js';
import { createFightUiFor } from '../ui/flowfightui.js';
import { phrase } from '../clanphrases.js';

/**
 * setupPatrolFights(session, deps) -> { intercept, busy }. Call it when session.rival.foe is
 * set and no home fight was built. It sets session.clanFight and session.awayFights; `intercept`
 * is what the patrol asks before it chases, `busy` is true while an away fight or chase is on.
 * @param {import('../types/session.js').WalkSession} session
 */
export function setupPatrolFights(session, /** @type {import('../types/gamewalkparts.js').PatrolDeps} */ deps) {
  const {
    progression, hud, audio, log, player, onScarsChanged, areaId, areaData, picks, state, roomSeed, soloSeed, resume,
    walkStamp, pid, cat, active, ground, pace, reducedMotion, clanWalkable, clanCats, NO_CLAN_CATS, myScarKey,
    ownedMovesNow, catDims, camera,
  } = deps;
  let borderIntercept = () => false;
  let awayBusy = () => false;
    const borderRecord = createFightRecord({
      progression, hud, scarKey: myScarKey,
      setMyScars: (/** @type {import('../types/save.js').Scar[]} */ scars) => setCatScars(cat, scars),
      setIntruderScars: (/** @type {unknown} */ visit, /** @type {import('../types/save.js').Scar[]} */ scars) => session.rival.foe?.setScars(visit, scars),
      onScarsChanged,
    });
    // Away fights (2026-11-19, game/awayfight.js): a cat with a clan, in
    // another clan's territory (never her co-walker's: `picks`), can be
    // challenged by that clan's roaming cats too. The walk's book of them
    // (who decided what, her wins, the waits) is on the session for the
    // resume note; it holds no progression.
    const awayOn = clanCats !== NO_CLAN_CATS && awayAllowed({
      areaId, mine: picks[0] === state.clanPick?.mine ? picks[0] : null, picks, edition: progression.state.edition,
    });
    const awayLedger = awayOn ? createAwayLedger({ seed: roomSeed ?? soloSeed, restore: resume?.away }) : null;
    session.awayFights = awayLedger;
    // One pill and one sheet for both fights: only one is ever up.
    const fightUi = createFightUiFor(/** @type {HTMLElement} */ (document.getElementById('hud')), {
      player, camera, buttons: session.fightButtons,
      onFight: () => session.clanFight.startFight(),
      onBackOff: () => session.clanFight.backOff(),
      onMove: (/** @type {string} */ m) => session.clanFight.answer(m),
    });
    const fightOpts = {
      ui: fightUi,
      audio, fx: session.fx, hud, log, areaId, walkStamp, playerId: pid,
      playerSpecial: PERSONALITIES[/** @type {keyof typeof PERSONALITIES} */ (cat.userData.breed)]?.special, playerStars: cat.userData.stars,
      reducedMotion, isGround: clanWalkable, player, runSpeed: pace, picks, playerRank: () => ownRole(progression.state)?.role,
      terrain: ground,
      actions: true, scars: active.breed !== 'hagrid', ownedMoves: ownedMovesNow,
      measureCat: catDims,
    };
    const borderFight = createBorderFight({
      ...fightOpts,
      patrol: session.rival,
      sendEvent: (/** @type {object} */ ev) => session.net?.sendEvent(ev),
      ...borderRecord,
      // A win over the patrol counts toward the roaming cats' reluctance.
      onWon: (/** @type {{ visit?: unknown, castId?: string, site?: unknown }} */ r) => { borderRecord.onWon(r); awayLedger?.addWin(); },
    });
    session.clanFight = borderFight;
    borderIntercept = () => borderFight.uiShowing !== null || (!awayBusy() && borderFight.wouldChallenge(session));
    if (awayLedger) {
      let awayFight = /** @type {typeof NO_CLAN_FIGHT | ReturnType<typeof createAwayFight>} */ (NO_CLAN_FIGHT);
      const foes = createAwayFoes({
        clanCats, ledger: awayLedger, terrain: ground, reducedMotion,
        // A cat notices or challenges her only on the clan's own ground
        // outside the camp ring (the ring is the patrol's), with nothing
        // else going on: everything the patrol's chase waits for, and no
        // patrol offer up.
        canStart: (/** @type {import('../types/gamewalkparts.js').PatrolSession} */ s) => chaseAllowed(player, s) && !player.inWater && !s.perched && !s.crossing
          && borderFight.uiShowing === null
          && !isTrespassing(areaId, s.cat.position.x, s.cat.position.z)
          && clanWalkable(s.cat.position.x, s.cat.position.z) === true,
        canChase: (/** @type {import('../types/gamewalkparts.js').PatrolSession} */ s) => chaseAllowed(player, s),
        engaged: () => awayFight.uiShowing !== null,
        // The chase-off sets her down only where she could have walked:
        // every half metre of the way is walkable, outside the camp ring,
        // and (raised ground) no rim is crossed.
        landingOk: (/** @type {{ x: number, z: number }} */ from, /** @type {number} */ x, /** @type {number} */ z) => {
          if (isTrespassing(areaId, x, z)) return false;
          const n = Math.max(1, Math.ceil(Math.hypot(x - from.x, z - from.z) / 0.5));
          for (let i = 1; i <= n; i++) {
            if (!isWalkableAt(areaData, from.x + ((x - from.x) * i) / n, from.z + ((z - from.z) * i) / n)) return false;
          }
          return ground.flat || ground.canStep(from.x, from.z, x, z);
        },
        onDecide: (/** @type {{ name: string }} */ c, /** @type {string} */ decision, /** @type {number} */ wins) => {
          if (decision === 'pass') hud.toast(phrase(wins > 0 ? 'away.wary' : 'away.pass', c.name));
        },
        onChase: (/** @type {string} */ who) => {
          player.halt();
          session.chasing = true;
          hud.toast(phrase('away.chasedOff', who));
        },
        onSettled: () => { player.halt(); session.chasing = false; },
        // The challenger's fight dims, read as my own cat's are (catDims
        // measures in the cat's own frame, wherever it stands).
        measure: (/** @type {import('three').Group} */ g) => catDims(g),
        setScars: (/** @type {import('three').Group} */ g, /** @type {import('../types/save.js').Scar[]} */ scars) => setCatScars(g, scars),
      });
      const awayRecord = createFightRecord({
        progression, hud, scarKey: myScarKey,
        setMyScars: (/** @type {import('../types/save.js').Scar[]} */ scars) => setCatScars(cat, scars),
        setIntruderScars: (/** @type {string} */ visit, /** @type {import('../types/save.js').Scar[]} */ scars) => foes.foe.setScars(visit, scars),
        onScarsChanged,
      });
      awayFight = createAwayFight({ ...fightOpts, foes, ...awayRecord });
      awayBusy = () => foes.busy;
      session.clanFight = joinFights(borderFight, awayFight, foes);
    }

  return { intercept: () => borderIntercept(), busy: () => awayBusy() };
}
