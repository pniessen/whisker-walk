// The end of a walk (lifted out of walk.js's createWalkLifecycle): bankWalk keeps what the walk earned, endWalk is the two halves with the summary card between.
import { CATALOG } from '../progression.js';
import { PAW } from '../ui/pawicon.js';
import { bankedLines, guideSummaryLines } from './walkcards.js';
import { bestWalkConfetti, countUp, prefersReducedMotion, summaryCheer, summaryStatsHtml } from '../ui/screencards.js';
import { crossingOutcome } from '../bordercross.js';
import { crumb } from '../diagnostics.js';
import { escapeHtml } from './util.js';
import { nextSummaryHtml, wishSummaryHtml } from '../ui/nextthing.js';
import { padTag } from '../tvseam.js';
import { phrase } from '../clanphrases.js';
import { postcardsOn } from '../postcardsflag.js';
import { pickOnCrossing } from '../gatecross.js';
import { placeName } from '../edition.js';
import { scarKey } from '../customcats.js';
import { walkEndMarks } from '../carry.js';
import { walkEarned } from './walkresume.js';


export function createWalkBank(c) {
  const { progression, onScarsChanged, getIsTouch, celebrateNewSkills, pushProfileNow, sessionStore, onWalkEnded, settings, growthCardHtml, watchSummaryCard, freeWalk, overlay } = c;
  // A crossing the last endWalk made, handed to main.js once (takeCrossing).
  let lastCrossing = /** @type {{ to: string, picked: boolean, clan: boolean } | null} */ (null);
  function takeCrossing() {
    const c = lastCrossing;
    lastCrossing = null;
    return c;
  }

  // The walk's end, in two halves (world map step 3): bankWalk keeps what the
  // walk earned, freeWalk takes the walk down. endWalk is the two with the
  // summary card between; walkOn below is the two with the gate's moment.
  //
  // bankWalk(session, { together, crossTo, ledBy }) -> what the summary shows.
  // Everything a walk's end does before the teardown, in this order: the walk
  // counted, scars, a crossing's pick, skills, the streak, the profile push,
  // the record, the kitten, what the cat carried home. The session is still
  // live throughout.
  function bankWalk(/** @type {NonNullable<ReturnType<typeof sessionStore.get>>} */ session, { together = null, crossTo = null, ledBy = null } = {}) {
    // Who was here, read before the teardown below drops the room.
    const walkedWithNames = session.net ? session.remotes.list.map((/** @type {{ petName: string }} */ r) => r.petName) : [];
    // session.areaId is the area actually walked (set in startWalk from
    // areaOverride ?? state.area) — pass it explicitly so a den walk (which
    // never persists state.area) increments walks.den, not whatever other
    // area state.area still points at.
    // Fight moves and scars: a walk fades her scars (R1); when what her cat
    // shows changed, her brother's screen and the cloud profile follow.
    const scarsBefore = JSON.stringify(progression.catScars(scarKey(progression.state)));
    // A new child whose very first walk was with someone else had a person to
    // show them: no guided walk starts by itself after it (the menu's "Play
    // the first walk again" still does).
    if (session.net && progression.state.tutorial?.first === null) progression.setTutorialFirst('skipped');
    const stampBefore = progression.state.walks[session.areaId];
    progression.completeWalk(session.areaId, { dusk: session.countsDusk, countArea: !session.birthdayVisit });
    // The passport's new stamp: her first walk in a place (this session's line only; nothing is saved for it).
    const stampName = !(stampBefore >= 1) && progression.state.walks[session.areaId] >= 1 ? placeName(session.areaId, progression.state.edition, CATALOG) : '';
    if (JSON.stringify(progression.catScars(scarKey(progression.state))) !== scarsBefore) onScarsChanged();
    // A crossing: this walk counted toward the gate above; now pick the place.
    let crossLines = /** @type {string[]} */ ([]);
    lastCrossing = null;
    if (crossTo) {
      const out = crossingOutcome({ crossTo, ledBy, together: together ?? walkedWithNames, pick: (/** @type {string} */ id) => pickOnCrossing(progression, CATALOG, id, { guest: !!ledBy }), catalog: CATALOG, edition: progression.state.edition, touch: !!getIsTouch() });
      crossLines = out.lines;
      lastCrossing = { to: crossTo, picked: out.picked, clan: true };
    }
    // v18 Task 1.4: persist whatever this walk earned. Ordered AFTER
    // completeWalk on purpose — completeWalk is what bumps duskWalks, so the
    // fifth dusk walk unlocks Night Eyes at the end of that same walk rather
    // than the next one.
    //
    // v18 Task 2.7: the return value is no longer discarded. This is the same
    // recordSkillUnlocks(unlockedSkills(state)) call it always was, now routed
    // through celebrateNewSkills so anything that completed here — Night Eyes
    // can ONLY complete here, since its duskWalks tally is completeWalk's —
    // gets the card and the fanfare rather than being stored
    // in silence. Placed before the teardown below, while session.fx and
    // session.cat are still live, so the burst has somewhere to land.
    //
    // It cannot double-fire against a mid-walk celebration: an ability
    // already celebrated is already in state.skills, so recordSkillUnlocks
    // returns [] for it here.
    celebrateNewSkills();
    // Daily streak: recorded (and any bonus added) BEFORE `earned` below is
    // computed, so the streak bonus is folded into this walk's own "whisker
    // points" total rather than silently landing in the next walk's earned
    // count.
    const today = new Date().toISOString().slice(0, 10);
    const streak = progression.recordStreakWalk(today);
    if (streak.bonus > 0) progression.addPoints(streak.bonus);
    pushProfileNow(); // refresh the public profile (rank/equip may have changed) while a petName exists

    // compute summary numbers while the session is still live
    const earned = walkEarned(progression.state, session); // paws earned, never minus what she spent (a den shop buy)
    // Den walks carry no goals (session.goals is null there) — the summary
    // below hides the goals stat entirely rather than show "0/3".
    const goalsDone = session.goals ? session.goals.goals.filter((/** @type {{ done?: boolean }} */ g) => g.done).length : 0;
    const isRecord = progression.recordWalkScore(earned);
    const discoveries = session.discoveryCount;
    const friendsGreeted = session.catsGreeted;
    const walkedWith = together ?? walkedWithNames;
    // kitten stage 2 is transient — set at the end of the "meet" walk (see
    // handleInteract's 'kitten' branch) and promoted to 3 right here, at
    // that same walk's summary, so "Mochi followed you home" lands on the
    // walk where she actually started following.
    const mochiArrived = progression.state.kitten.stage === 2;
    if (mochiArrived) progression.setKittenStage(3);
    // v21 3b — What the cat carried home. Whatever is still in the mouth goes
    // to the den as a keepsake; anything set down somewhere new leaves a
    // private mark here. Marks only: no points, no feat, no wire.
    let broughtHome = null;
    for (const { area, mark } of walkEndMarks(session.carry.mouth, session.areaId, Date.now())) {
      if (progression.addMark(area, mark) && mark.kind === 'den') broughtHome = mark.item;
    }
    // (end of what the cat carried home)
    // The guided first walk's own lines, in place of the goals tile: the walk
    // had a lesson, not goals. The guide's name goes in as text.
    const firstLesson = session.lesson?.kind === 'first' && !session.lesson.skipped ? session.lesson : null;
    const guideLines = firstLesson ? guideSummaryLines(firstLesson, progression.state.walks) : [];
    session.winterLights?.finish(); // Light the Lights: this walk's sparks go to this place
    const winterLines = /** @type {string[]} */ ([...(session.winterLights?.lines() ?? []), ...progression.takeSeedFind()]); // (a found seed packet rides on the summary's lines)
    return { winterLines, earned, isRecord, streak, goalsDone, discoveries, friendsGreeted, walkedWith, mochiArrived, broughtHome, guideLines, firstLesson, crossLines, stampName };
  }

  function endWalk({ crossTo = null, ledBy = null, together = null } = {}) {
    const session = sessionStore.get();
    if (!session) return;
    crumb(`leave:${session.areaId}`);
    crumb('walk-end');
    onWalkEnded();
    const banked = bankWalk(session, { together, crossTo, ledBy });
    const { earned, isRecord, goalsDone, discoveries, friendsGreeted, walkedWith, guideLines, firstLesson, crossLines, stampName } = banked;
    const lines = bankedLines(banked, { html: true });
    const crossHtml = crossLines.map((l) => `<div class="best-line">${escapeHtml(l)}</div>`).join('');
    const guideHtml = guideLines.map((l) => `<div class="best-line guide-line">${escapeHtml(l)}</div>`).join('');
    // Read before the teardown below, like the numbers above.
    const portrait = session.portrait;
    const reduced = prefersReducedMotion(settings);
    const summaryHtml = `<div class="summary-card">
      ${isRecord ? bestWalkConfetti(earned, { reduced }) : ''}
      <div class="screen-panel summary-panel"><div class="summary-body">
      ${portrait ? `<img class="screen-cat" src="${escapeHtml(portrait)}" alt="">` : ''}
      <h1>Home again!</h1>
      <div class="summary-cheer">${escapeHtml(summaryCheer(earned, discoveries))}</div>
      ${lines.best
        ? `<div class="record-banner">${lines.best}</div>`
        : `<div class="best-line">your best: ${progression.state.bestWalk} ${PAW}</div>`}
      ${summaryStatsHtml({ earned, discoveries, friendsGreeted, goalsDone, hasGoals: !!session.goals && !firstLesson, treats: session.market?.treats ?? undefined })}
      ${guideHtml}${nextSummaryHtml(progression.state)}
      ${walkedWith.length ? `<div class="best-line">explored with: ${walkedWith.map(escapeHtml).join(', ')}</div>` : ''}
      ${lines.streak ? `<div class="best-line">${lines.streak}</div>` : ''}
      ${lines.mochi ? `<div class="best-line">${lines.mochi}</div>` : ''}${lines.winter ? `<div class="best-line">${lines.winter}</div>` : ''}
      ${lines.brought ? `<div class="best-line">${lines.brought}</div>` : ''}${growthCardHtml(progression.state)}${wishSummaryHtml(progression.state)}
      ${stampName ? `<div class="best-line">${escapeHtml(phrase(postcardsOn() ? 'passport.stampcard' : 'passport.stamp', stampName))}</div>` : ''}${crossHtml}
      </div><div class="summary-foot"><div class="summary-more" aria-hidden="true">▼ more</div><button id="btn-summary-continue" class="primary">Continue${padTag('⟦confirm⟧')}</button>
      </div></div>
    </div>`;

    freeWalk(session);

    overlay.innerHTML = summaryHtml;
    countUp(overlay, { reduced });
    overlay.classList.remove('hidden'); watchSummaryCard(overlay);
  }

  // The summary's own lines for what a walk walked on from banked, for
  // main.js to toast (onWalkedOn): a new best, a streak bonus, the kitten,
  // what she brought home (bankedLines, the summary card's words).
  function arrivalLines(/** @type {ReturnType<typeof bankWalk>} */ banked) {
    const { best, streak, mochi, brought } = bankedLines(banked); // the Winter Lights lines are on the end-of-walk card only, never a toast
    return [best, streak, mochi, brought, banked.stampName ? phrase(postcardsOn() ? 'passport.stampcard' : 'passport.stamp', banked.stampName) : null].filter(Boolean);
  }

  return { bankWalk, endWalk, takeCrossing, arrivalLines };
}
