// The home screen's "next thing" line (guided-first-walk design, section 6,
// .claude/plans/guided-first-walk-design.md, 2026-11-15): one line, always
// exactly one, in a soft band just above Start. The first rule that is true
// wins. Pure: a function of the save (and the few things the home screen
// knows that the save does not), plus its one line of HTML. The words are in
// tutorialwords.js (home.<id>); names of places, things to wear and ranks come
// from the game's own tables, so the series switch changes them in one place.
import { CATALOG, rankFor } from '../progression.js';
import { areaShown, placeName, effectiveArea } from '../edition.js';
import { isClanId } from '../clanhomes.js';
import { clanMomentDue } from './clanpicker.js';
import { tamingProgress, denResidents, TAME_FEEDS } from '../colony.js';
import { line } from '../tutorialwords.js';
import { escapeHtml } from '../escapehtml.js';
import { areaOffer } from '../areaoffer.js';
import { phrase } from '../clanphrases.js';
import { longDryNext } from '../placestory/longdry/nextwords.js';
import { firstWeekNudge } from './firstweek.js';
import { jobsOn } from '../jobs/jobflag.js';
import { mochiNext } from '../placestory/mochi/next.js';
import { mochiOn } from '../placestory/hook.js';
import { pieceLive } from '../foundwear/holidaywear.js';

// The next job or story step (src/nextjob/pointer.js) is a lazy chunk: until it has come, and with jobs off, the older lines show.
/** @type {typeof import('../nextjob/pointer.js') | null} */ let pointer = null;
/** @type {Promise<void> | null} */ let fetching = null;
/** Fetches it once; `done` runs when this call's fetch brings it in. A failed fetch is tried again by a later call. @param {() => void} [done] */
export function loadPointer(done) {
  if (pointer || fetching || !jobsOn()) return fetching;
  fetching = import('../nextjob/pointer.js').then((m) => { pointer = m; done?.(); }, () => { fetching = null; });
  return fetching;
}

/** The next open job or story step, as a "next thing", or null. @param {Partial<import('../types/save.js').State>} s @param {typeof CATALOG} catalog @param {string | null} here today's place */
export function jobNext(s, catalog, here) {
  const p = jobsOn() ? pointer?.nextOpen(/** @type {import('../types/save.js').State} */ (s), catalog, here) : null;
  if (!p) return null;
  const there = p.place === here;
  return { rule: 8, id: `next.${p.kind}`, pic: p.pic, text: p.text, action: there ? 'start' : 'place', ...(there ? {} : { place: p.place }) };
}

// How close "nearly enough" is (rule 10), and how many visits a thing to wear
// is pointed at before the line moves on (rule 8).
export const NEARLY_POINTS = 15;
export const TOLD_VISITS = 3;

const own = (/** @type {unknown} */ obj, /** @type {PropertyKey | null | undefined} */ k) => !!obj && typeof obj === 'object' && Object.hasOwn(obj, /** @type {PropertyKey} */ (k));
const count = (/** @type {unknown} */ v) => (Number.isFinite(v) && /** @type {number} */ (v) > 0 ? Math.floor(/** @type {number} */ (v)) : 0);
// A place's name inside a sentence: "the Woods", not "The Woods".
const inSentence = (/** @type {string} */ name) => String(name).replace(/^The /, 'the ');

// nextThing(state, ctx) -> { rule, id, pic, text, action, place?, thing? }
//   rule    1..12, the design's number
//   id      the tutorialwords id
//   text    the sentence, PLAIN TEXT (it can carry a cat's name)
//   action  what a tap does: 'present' | 'start' | 'pick' | 'place' |
//           'dressup' | 'den' | null (plain text, not a button)
//   place   the area a 'place' tap makes today's walk
//   thing   the accessory id rule 8 points at (the caller counts the visit)
// ctx:
//   catalog          CATALOG (a parameter so a test can hand in a small one)
//   present          a present is waiting to be opened (the visit greeting)
//   toldNow          the thing rule 8 already pointed at on THIS visit
//   denVisitedToday  she has been to the den today (this device's note)
//   guideName        the guide cat's name, for a guided walk left half done
//   now              epoch ms, for the colony's rules
//   touch            a touch screen: its lines say Tap (a desktop's say Click)
//   birthday         her birthday Gathering is waiting (src/birthday.js
//                    birthdayDue): the line says so and a tap is Explore,
//                    which takes her to the bridge to the island
/** The first tame den cat whose next wish she can pay for now, or null. @param {Partial<import('../types/save.js').State> | null | undefined} s the save */
export function denWisher(s) {
  if (!Array.isArray(s?.colony?.cats)) return null;
  const total = Object.values(s.walks ?? {}).reduce((a, n) => a + count(n), 0);
  const w = s.denWishes;
  return denResidents(s.colony).find(({ cat }) => {
    const n = count(w?.granted?.[cat.name]);
    return n < 3 && count(s.points) >= 100 * (n + 1) && (!n || total > count(w?.at?.[cat.name]));
  }) ?? null;
}

/** The walk summary's line about a waiting wish ('' when none): the same words as the home screen's line. @param {Partial<import('../types/save.js').State> | null | undefined} s the save */
export function wishSummaryHtml(s) {
  const w = denWisher(s);
  return w ? `<div class="best-line">${escapeHtml(line('home.wish', { name: w.cat.name }))}</div>` : '';
}

/** The walk summary's line about what to do next time ('' when nothing is open). It sits under the numbers, where it is seen without scrolling. @param {Partial<import('../types/save.js').State>} s the save */
export function nextSummaryHtml(s) {
  const p = s.tutorial?.first === 'part' ? null : jobNext(s, CATALOG, s.area ?? null);
  return p ? `<div class="best-line next-line">${escapeHtml(`${pointer?.NEXT_TIME} ${p.pic} ${p.text}`)}</div>` : '';
}

export function nextThing(/** @type {Partial<import('../types/save.js').State> | null | undefined} */ state, { catalog = CATALOG, present = false, toldNow = null, denVisitedToday = false, guideName = null, now = Date.now(), touch = false, birthday = false } = /** @type {any} */ ({})) {
  const s = state && typeof state === 'object' ? state : {};
  const edition = s.edition;
  const areas = catalog.areas;
  const walks = s.walks && typeof s.walks === 'object' ? s.walks : {};
  const owned = Array.isArray(s.unlocked?.areas) ? s.unlocked.areas : [];
  const points = count(s.points);
  const say = (/** @type {number} */ rule, /** @type {string} */ id, /** @type {string} */ pic, /** @type {Record<string, unknown>} */ slots, action = /** @type {string | null} */ (null), extra = {}) => ({ rule, id, pic, text: line(id, { ...slots, touch: !!touch }), action, ...extra });
  const nameOf = (/** @type {string} */ areaId) => inSentence(placeName(areaId, edition, catalog) || areaId);
  // A place's gate and price, from areaOffer, which knows a kept offer.
  const offer = (/** @type {string} */ id) => /** @type {NonNullable<ReturnType<typeof areaOffer>>} */ (areaOffer(s, catalog, id));

  // 1. A present is waiting to be opened.
  if (present) return say(1, 'home.present', '🎁', {}, 'present');

  // The birthday (2026-11-21, src/birthday.js): the Gathering is waiting. Rule
  // 0, after a present: one small line, the home banner being the big thing.
  // The words are the word set's (clanphrases 'bday.home').
  if (birthday === true) return { rule: 0, id: 'bday.home', pic: '🎉', text: phrase('bday.home'), action: 'start' };

  // 2. No walk has ever been finished.
  if (!Object.values(walks).some((n) => count(n) > 0)) return say(2, 'home.first', '🐾', {}, 'start');

  // 3. The guided walk was left half done.
  if (s.tutorial?.first === 'part') {
    return typeof guideName === 'string' && guideName
      ? say(3, 'home.part', '🐾', { name: guideName }, 'start')
      : say(3, 'home.part-friend', '🐾', {}, 'start');
  }

  // The Long Dry (on unless ?longdry=0): its Gathering, dam and ceremony each wait in one place. Rule 0, like the birthday.
  const stop = longDryNext(s);
  if (stop && owned.includes(stop.place)) {
    const here = s.area === stop.place;
    return { rule: 0, id: `longdry.next.${stop.kind}`, pic: '💧', text: stop.text, action: here ? 'start' : 'place', ...(here ? {} : { place: stop.place }) };
  }

  // 4 to 6 are the home group's.
  {
    // 4. The pick is ready and not made.
    if (clanMomentDue(s, catalog)) return say(4, 'home.pick', '🏡', {}, 'pick');
    const home = isClanId(s.clanPick?.mine) && own(areas, /** @type {NonNullable<typeof s.clanPick>} */ (s.clanPick).mine) ? /** @type {NonNullable<typeof s.clanPick>} */ (s.clanPick).mine : null;
    if (home) {
      const gate = (/** @type {string} */ id) => {
        const req = offer(id).requires;
        return !req || count(walks[req.area]) >= req.walks;
      };
      const open = (/** @type {string} */ id) => owned.includes(id) || (gate(id) && points >= count(offer(id).price));
      // 5. Her land is open and she has never walked there.
      if (open(home)) {
        if (count(walks[home]) === 0) return say(5, 'home.camp', '🏡', { place: nameOf(home) }, 'place', { place: home });
      } else {
        // 6. Her land is still locked: the nearest open land on the way.
        let via = offer(home).requires?.area;
        for (let i = 0; i < 8 && own(areas, via) && !open(via) && offer(via).requires; i++) via = /** @type {{ area: string }} */ (offer(via).requires).area;
        if (own(areas, via) && open(via)) return say(6, 'home.way', '🧭', { place: nameOf(via) }, 'place', { place: via });
      }
    }
  }

  // Mochi (slice 2): the Hayloft waits at the Farm. Rule 0 like the Long Dry's, after the group pick: one line, a tap takes her there.
  const mochi = mochiOn() ? mochiNext(s) : null;
  if (mochi && owned.includes(mochi.place)) {
    const here = s.area === mochi.place;
    return { rule: 0, id: 'mochi.next', pic: '🐱', text: `Mochi wants to go to ${nameOf(mochi.place)}.`, action: here ? 'start' : 'place', ...(here ? {} : { place: mochi.place }) };
  }

  const here = own(areas, s.area) ? effectiveArea({ area: s.area, edition }, catalog) : null;

  // The first week (?firstweek=1, firstweek.js): five nudges in order. Rule 0, below the guided walk and the home group.
  const week = firstWeekNudge(s, catalog, here);
  if (week) return say(0, week.id, week.pic, week.place ? { place: nameOf(week.place), n: week.price } : {}, week.action, week.action === 'place' ? { place: week.place } : {});

  // 7. A new place opens after one more walk here. A free one first.
  const soon = Object.keys(areas).filter((id) => {
    const req = offer(id).requires;
    return !owned.includes(id) && areaShown(areas[id]) && !!req && req.area === here
      && count(walks[here]) === req.walks - 1;
  }).sort((a, b) => /** @type {any} */ (count(offer(a).price) > 0) - /** @type {any} */ (count(offer(b).price) > 0));
  // Two places that both cost coins are a choice, so the line names both
  // (the Park opens the Farm and the Docks, once the Fairground is hers). A
  // free place opens by itself and is named alone, as it always was.
  // Three that all cost coins are named all three (the Park opens the Farm,
  // the Fairground and the Docks), in the catalog's order. The Docks then
  // open the Seaside alone.
  if (soon.length >= 3 && soon.slice(0, 3).every((id) => count(offer(id).price) > 0)) {
    return say(7, 'home.opens-three', '🗺️', { place: nameOf(soon[0]), place2: nameOf(soon[1]), place3: nameOf(soon[2]) });
  }
  if (soon.length >= 2 && count(offer(soon[0]).price) > 0 && count(offer(soon[1]).price) > 0) {
    return say(7, 'home.opens-two', '🗺️', { place: nameOf(soon[0]), place2: nameOf(soon[1]) });
  }
  if (soon.length) return say(7, 'home.opens', '🗺️', { place: nameOf(soon[0]) });

  // Things to wear she does not own and could buy, cheapest first (the
  // catalog's order breaks a tie). A visit prize is won, never bought.
  const wearables = Object.keys(catalog.accessories)
    .filter((id) => !catalog.accessories[id].prize && pieceLive(catalog.accessories[id]) && !(Array.isArray(s.unlocked?.accessories) && s.unlocked.accessories.includes(id)))
    .map((id) => ({ id, price: count(catalog.accessories[id].price), name: catalog.accessories[id].name }))
    .sort((a, b) => a.price - b.price);

  // 8. A tame cat in the den has a wish she can pay for (paws, den shop's Wishes tab; src/denwishes.js, the rules in the lazy denwishrules.js):
  // the first wish is ready at once, the next after a later walk. Above the cheapest thing to wear.
  const wisher = denWisher(s);
  if (wisher) return say(8, 'home.wish', '🐾', { name: wisher.cat.name }, 'den');

  // 8. A job or a story step is open: it takes the place of every line below.
  const job = jobNext(s, catalog, here);
  if (job) return job;

  // 8. She can pay for one, and has not been told about it on 3 visits already.
  const can = wearables.find((w) => w.price <= points);
  if (can) {
    const told = s.tutorial?.told;
    const toldEnough = told?.thing === can.id && count(told.visits) >= TOLD_VISITS && toldNow !== can.id;
    if (!toldEnough) return say(8, 'home.wear', '👗', { thing: can.name }, 'dressup', { thing: can.id });
  }

  // 9. A cat has been fed 1 to 5 times: the fullest bar first.
  const colony = s.colony && typeof s.colony === 'object' && Array.isArray(s.colony.feeds) && Array.isArray(s.colony.cats) ? s.colony : null;
  if (colony) {
    const members = colony.id !== null && colony.partner !== null ? 2 : 1;
    let best = /** @type {{ name: string, have: number } | null} */ (null);
    for (const name of [...new Set(colony.feeds.map((f) => f.cat))].sort()) {
      const p = tamingProgress(colony, name, { members, now });
      if (p.tamed || p.have < 1 || p.have >= TAME_FEEDS) continue;
      if (!best || p.have > best.have) best = { name, have: p.have };
    }
    if (best) {
      // That cat's place, when it is one she can walk today.
      const cat = colony.cats.find((c) => c && c.name === /** @type {{ name: string }} */ (best).name);
      const at = cat && own(areas, cat.area) && owned.includes(cat.area) && areaShown(areas[cat.area]) ? cat.area : null;
      return say(9, 'home.feed', '🐟', { name: best.name, n: best.have }, at ? 'place' : null, at ? { place: at } : {});
    }
  }

  // 10. She is 15 points or fewer short of something to wear.
  const nearly = wearables.find((w) => w.price > points && w.price - points <= NEARLY_POINTS);
  if (nearly) return say(10, 'home.nearly', '🐾', { n: nearly.price - points, thing: nearly.name });

  // 11. A cat lives in the den and has not been visited today.
  if (colony && !denVisitedToday) {
    const residents = denResidents(colony);
    if (residents.length) return say(11, 'home.den', '🏠', { name: residents[0].cat.name }, 'den');
  }

  // 12. Anything else: the next rank. (At the last rank there is none.)
  const lifetime = count(s.lifetimePoints);
  const next = rankFor(lifetime).next;
  if (next) return say(12, 'home.rank', '🏆', { n: next.at - lifetime, rank: next.title });
  return say(12, 'home.top', '🐾', {});
}

// The line's HTML: a button (at least 44 px tall, style.css) when a tap leads
// somewhere, plain text when it does not. The sentence is escaped: it can
// carry a cat's name. The band is a polite live region.
export const NEXT_ATTR = 'data-next';
export function nextThingHtml(/** @type {{ rule?: number, pic?: string, text?: string, action?: string | null, place?: string } | null | undefined} */ thing) {
  if (!thing || !thing.text) return '';
  const inner = `<span class="hb-next-pic" aria-hidden="true">${escapeHtml(thing.pic || '')}</span>`
    + `<span class="hb-next-text">${escapeHtml(thing.text)}</span>`;
  const body = thing.action
    ? `<button type="button" id="hb-next" class="hb-next-line" ${NEXT_ATTR}="${escapeHtml(thing.action)}"`
      + `${thing.place ? ` data-next-place="${escapeHtml(thing.place)}"` : ''}>${inner}<span class="hb-next-go" aria-hidden="true">›</span></button>`
    : `<p id="hb-next" class="hb-next-line">${inner}</p>`;
  return `<div class="hb-next" data-next-rule="${Number(thing.rule) || 0}" aria-live="polite">${body}</div>`;
}
