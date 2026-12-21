// THE SERIES-WORDS SNAPSHOT ("switch 0": pin today's game).
//
// A switch is planned that swaps the words this game takes from a book series
// (group names, rank words, composed cat names, a few place and outside-cat
// words) for plain ones in a public version, while the family's version
// ("on") stays exactly as it is today. Before any of that work, this test
// records every such string today's game can show, by calling the game's own
// functions and UI builders, and compares it with a committed fixture:
//
//   test/fixtures/series-words-on.json        this file: tables, names, tags,
//                                             lines and screens, for Clan
//                                             Edition, then a smaller Legacy
//                                             Edition section
//   test/fixtures/series-words-on-play.json   serieswords.play.test.js
//   test/fixtures/series-words-on-home.json   serieswords.home.test.js
//   test/fixtures/series-words-on-world.json  serieswords.world.test.js
//   test/fixtures/series-words-on-tutorial.json serieswords.tutorial.test.js
//   test/fixtures/series-words-on-source.json serieswords.source.test.js
//
// A failure lists each string that moved as "path: expected X, received Y".
//
// RE-RECORDING. The fixtures are the family's game. Re-record them ONLY when
// the owner or the older playtester has asked for a wording change in the
// "on" game, never to make a refactor pass:
//
//   UPDATE_SERIES_SNAPSHOT=1 npx vitest run test/serieswords
//
// then read the fixture's diff line by line before committing it.
//
// The guided first walk's own words (src/tutorialwords.js) and the home
// screen's "next thing" line are written in neutral words; since 2026-11-17
// they are recorded too, in series-words-on-tutorial.json.
import { describe, it, expect, test } from 'vitest';
// 2026-11-17: the tables are read through the game's own door, words(), when a
// string is built (they were imported from clanwords.js). With the 'on' set
// that is the same tables, and the fixture did not move; it lets the last
// test below build this same snapshot with a stand-in set in use.
import { words, RANK_KEYS } from '../src/wordset.js';
import { CAT_NAMES, KIT_NAMES, LEGENDARY_NAMES, KITTYPET_NAMES, isKittypetName } from '../src/straynames.js';
import { prefixFor, warriorSuffixFor, clanRankFor, colonyRankFor, clanNameOf, clanTitleFor, candidateStarNames } from '../src/clannames.js';
import { HOMES, TRUCE_AREAS, clanName, pickableClans, patrolClanFor, ownClanTitle, alliesName, homeWelcome } from '../src/clanhomes.js';
import { rivalFor } from '../src/rivalclans.js';
import { CAST_RANKS, CAST_CORE, RAIDER_SLOTS, ROAM_SLOTS, clanCast, castFor, borderWarriorFor, clanHomeFor, tagOptsFor } from '../src/clancast.js';
import { roleFor, kitsFor } from '../src/clanroles.js';
import { editionTitle, gameTitle, placeName } from '../src/edition.js';
import { TERRITORIES, ISLAND, opensAfterLine, territoryMapModel } from '../src/territories.js';
import { outsideTag, emptyColony, TAME_FEEDS } from '../src/colony.js';
import { collarFor, wanderArrivalLine, wanderStayLine, kittypetTamedLine } from '../src/housecats.js';
import { contestToast } from '../src/markcontest.js';
import { visitAt, INTRUDER_PERIOD, isHostile } from '../src/intruders.js';
import { makeNameTag } from '../src/nametag.js';
import { CATALOG, createProgression, sanitizeClan } from '../src/progression.js';
import { FIGHT_MOVES, unlockToast, teachFor } from '../src/fightmoves.js';
import { CLUES } from '../src/fight.js';
import { BORDER_ASK, borderWords } from '../src/game/borderfight.js';
import { postsFor } from '../src/borderposts.js';
import { targetName, postStatus, promptFor, crossCardHtml, crossExtras, crossingOutcome } from '../src/bordercross.js';
import { discoveryText } from '../src/ui/hud.js';
import { renderJournalHtml } from '../src/journal.js';
import { styleFor, prizeVisit, VISIT_PRIZES } from '../src/visits.js';
import '../src/world/housewingwords.js'; // the Old House east wing's lines join the phrase table (the three that take a set's word are recorded below)
import { celebrationHtml } from '../src/ui/visitcelebration.js';
import { FIGHT_TEACH, FIGHT_READ, FIGHT_LINES, renderChallengeHtml, renderFightHtml } from '../src/ui/fightui.js';
import { renderStarNamePicker } from '../src/ui/hometabs.js';
import { renderFightMovesHtml } from '../src/ui/skillsheet.js';
import {
  campSoonLine, clanPickerModel, renderClanPickerHtml, renderClanMomentHtml, clanLineHtml, clanMomentDue,
} from '../src/ui/clanpicker.js';
import { renderColonyHtml } from '../src/ui/colonysheet.js';
import { ISLAND_WHERE, renderWorldMapHtml } from '../src/ui/territorymap.js';
import { worldMapModel } from '../src/worldmap.js';
import { buildDressingModel, placeWhyLine, renderPlacesSheetHtml } from '../src/ui/dressingroom.js';
import { PHRASES } from '../src/chat.js';
import { PERSONALITY_KEYS, replyFor } from '../src/catreplies.js';
import { PHRASE_IDS, phrase } from '../src/clanphrases.js';
// The cut scenes' captions (cutscenes design, slice 3) join the phrase table when their chunk arrives (addPhrases), so they are
// recorded here with the table's own lines, in both word sets.
import { LINES as CUT_MARKET } from '../src/placestory/market/scenes.js';
import { LINES as CUT_DOCKS } from '../src/placestory/docks/scenes.js';
import { LINES as CUT_FARM } from '../src/placestory/farm/scenes.js';
import { LINES as CUT_PARK } from '../src/placestory/park/scenes.js';
import { LINES as CUT_NEIGHBOURHOOD } from '../src/placestory/neighborhood/scenes.js';
import { LINES as CUT_FAIR } from '../src/placestory/fair/scenes.js';
import { LINES as CUT_HOUSE } from '../src/placestory/house/scenes.js';
import { LINES as CUT_ROOFS } from '../src/placestory/roofs/scenes.js';
import { LINES as CUT_SEASIDE } from '../src/placestory/seaside/scenes.js';
import { LINES as CUT_SNOWVILLE } from '../src/placestory/snowville/scenes.js';
import { LINES as CUT_GREENHOUSE } from '../src/placestory/greenhouse/scenes.js';
import { LINES as CUT_LIGHTHOUSE } from '../src/placestory/lighthouse/scenes.js';
import { LINES as CUT_VENICE } from '../src/placestory/venice/scenes.js';
const SCENE_IDS = [...Object.keys(CUT_MARKET), ...Object.keys(CUT_DOCKS), ...Object.keys(CUT_FARM), ...Object.keys(CUT_PARK), ...Object.keys(CUT_NEIGHBOURHOOD), ...Object.keys(CUT_FAIR), ...Object.keys(CUT_HOUSE), ...Object.keys(CUT_ROOFS), ...Object.keys(CUT_SEASIDE), ...Object.keys(CUT_SNOWVILLE), ...Object.keys(CUT_GREENHOUSE), ...Object.keys(CUT_LIGHTHOUSE), ...Object.keys(CUT_VENICE)];
import { checkAgainstFixture, htmlText, sorted, uniq, sortKeys, seriesFilter } from './helpers/serieswords.js';
import { withStandInWords, leaksIn, standInCount } from './helpers/standinwords.js';
import { memoryStorage as memStorage } from './helpers/storage.js';

const FIXTURE = 'series-words-on.json';

const CLANS = Object.keys(HOMES);
const OLD_AREAS = Object.keys(words().RIVAL_PREFIXES);
const AREAS = Object.keys(CATALOG.areas).filter((id) => id !== 'skyreach'); // (Skyreach: behind ?skyreach=1, no words are shown without it; the recorded words stay as they were)
const STORED = [...CAT_NAMES, ...KIT_NAMES, ...LEGENDARY_NAMES];
const ME = 'player-me-000001';
const PARTNER = 'player-sib-00002';
const PARTNER_NAME = 'Robin';
// Three ordinary strays and one town cat, by name, for the cases that need a few.
const [A, B, C] = CAT_NAMES.filter((n) => !isKittypetName(n));
const PET = KITTYPET_NAMES[0];

// ---- saves ------------------------------------------------------------------

// A real default save, then only the fields a case is about.
function save({ edition = 'canon', mine = null, partner = null, area = 'neighborhood', open = false, title = null, points = 0 } = {}) {
  const s = JSON.parse(JSON.stringify(createProgression(memStorage()).state));
  s.edition = edition;
  s.area = area;
  s.points = points;
  if (open) {
    s.unlocked.areas = [...AREAS];
    for (const id of AREAS) s.walks[id] = 3;
  }
  if (partner) s.colony.partner = { playerId: PARTNER, petName: PARTNER_NAME, wardrobe: [] };
  s.clanPick = { mine, partner, partnerId: partner ? PARTNER : null };
  if (title) s.clan = { name: title, adopted: false };
  return s;
}

const cat = (name, extra = {}) => ({ name, finder: ME, area: 'neighborhood', x: 1, z: 2, wear: null, tamedBy: null, tamedWalk: null, ...extra });
const feeds = (name, by, n, head = 0) => Array.from({ length: n }, (_, i) => ({ cat: name, by, walk: `walk-${1000 + i}`, head }));
const colonyOf = ({ cats = [], feedList = [], partner = false } = {}) => ({
  ...emptyColony(), id: partner ? 'col-1' : null,
  partner: partner ? { playerId: PARTNER, petName: PARTNER_NAME, wardrobe: [] } : null,
  cats, feeds: feedList,
});
// The sheet draws tiles; each stray's details sit in the card its tap opens. These tests read the cards, so the page is
// joined with every cat's card (rendered one at a time, as the sheet does).
const withCards = (colony, render) => { const page = render(); const order = [...page.matchAll(/data-colony-open="([^"]*)"/g)].map((m) => m[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&')); return page + order.map((n) => (render(n).match(/<div class="colony-overlay"[\s\S]*$/) || [''])[0]).join(''); };
const panel = (colony, over = {}) => withCards(colony, (openCat) => renderColonyHtml({
  colony, me: ME, members: colony.partner ? 2 : 1, now: 0, status: { mode: colony.partner ? 'paired' : 'local' },
  owned: ['bell', 'warpaint'], catalog: CATALOG, edition: 'canon', openCat, ...over,
}));
// The lead of each card on the Colony tab: "<name> | <rank words>".
const cardLeads = (html) => html.split('class="card colony-card colony-detail').slice(1).map((c) => {
  const t = htmlText(`<div class="card colony-card colony-detail${c}`);
  return `${t[0]} | ${t[1]}`;
});

// ---- the name tag, with a canvas that draws nothing -------------------------

function withCanvas(fn) {
  const prev = globalThis.document;
  globalThis.document = {
    createElement: () => {
      const ctx = new Proxy({ font: '' }, {
        get: (t, k) => (k in t ? t[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 10 }) : () => {}),
        set: (t, k, v) => { t[k] = v; return true; },
      });
      return { width: 0, height: 0, getContext: () => ctx };
    },
  };
  try { return fn(); } finally {
    if (prev === undefined) delete globalThis.document; else globalThis.document = prev;
  }
}

// What the tag over a group cat's head says, as the tag code holds it: its
// name, its second line, and whether it is the one tag that goes on top.
function tagOf(member) {
  return withCanvas(() => {
    // 2026-11-16: the tag is built the way the game builds it (tagOptsFor: the
    // top tag is chosen by rank id, no longer by the word on the tag).
    const tag = makeNameTag(member.name, tagOptsFor(member));
    return { name: tag.userData.tagName, line: tag.userData.sub, top: tag.userData.top === true };
  });
}

// ---- Clan Edition -----------------------------------------------------------

function vocabulary() {
  // Every title a save's own group can carry before she picks a home: one per
  // name word, found through the game's own seed function.
  const titleBySeed = {};
  const seen = new Set();
  for (let i = 0; seen.size < words().PREFIXES.length && i < 5000; i++) {
    const seed = `player-${i}`;
    const title = clanTitleFor(seed);
    if (!seen.has(title)) { seen.add(title); titleBySeed[seed] = title; }
  }
  return {
    edition: { title: editionTitle('canon'), page: gameTitle('canon'), unknownEditionReadsAs: editionTitle('nonsense') },
    groupSuffix: words().CLAN_SUFFIX,
    groupNames: Object.fromEntries(CLANS.map((id) => [id, clanName(id)])),
    homeLines: { ...words().HOME_LINES },
    rivalGroupNames: Object.fromEntries(OLD_AREAS.map((id) => [id, rivalFor(id).name])),
    rankWords: { ...words().RANK_WORDS },
    rankEndings: { ...words().RANK_SUFFIX },
    grownEndings: [...words().WARRIOR_SUFFIXES],
    outsideWords: { ...words().OUTSIDE_WORDS },
    placeWords: { ...words().PLACE_WORDS },
    placeNames: Object.fromEntries(AREAS.map((id) => [id, placeName(id, 'canon', CATALOG)])),
    mapNames: { ...Object.fromEntries(TERRITORIES.map((t) => [t.id, t.name])), island: ISLAND.name, islandWhere: ISLAND_WHERE },
    ownGroupTitles: {
      all: sorted(seen),
      bySeed: titleBySeed,
      unusableSeed: [clanTitleFor(''), clanTitleFor(null)],
      // a saved title loads only if it is one of these (progression.sanitizeClan)
      savedTitleKept: sorted(seen).map((t) => sanitizeClan({ name: t, adopted: true }).name),
      savedTitleDropped: [clanName('woods'), 'MossBand', 'Moss'].map((t) => `${t} -> ${sanitizeClan({ name: t }).name}`),
    },
    prizeNames: Object.fromEntries(Object.keys(CATALOG.accessories)
      .filter((id) => id === 'warpaint' || CATALOG.accessories[id].name.includes(words().CLAN_SUFFIX)) // (the war paint is listed in every word set)
      .map((id) => [id, CATALOG.accessories[id].name])),
    fightMoves: Object.fromEntries(FIGHT_MOVES.map((m) => [m.id, {
      name: m.name, short: m.short, hint: m.hint, when: m.when, learned: unlockToast(m.id),
    }])),
    fightWords: {
      teach: FIGHT_TEACH, teachWithAllMoves: FIGHT_TEACH + teachFor(FIGHT_MOVES.map((m) => m.id)), read: FIGHT_READ,
      lines: { ...FIGHT_LINES }, clues: Object.fromEntries(Object.keys(CLUES).map((k) => [k, CLUES[k].text])),
      ask: 'is on your land!', borderAsk: { ...BORDER_ASK },
    },
  };
}

// name -> rung -> shown text, for every stored stray, kit and legendary name.
function storedNames() {
  const out = {};
  for (const name of STORED) {
    const kind = KIT_NAMES.includes(name) ? 'kit' : LEGENDARY_NAMES.includes(name) ? 'legendary' : 'stray';
    const ladder = {};
    for (let have = 0; have <= TAME_FEEDS; have++) {
      const p = { have, tamed: false };
      // the bar's own reading, then the Colony tab's (there a fed kit is never a kit: colonyRankFor)
      ladder[`fed ${have} of ${TAME_FEEDS}`] = `${clanNameOf(name, p)} (${words().RANK_WORDS[clanRankFor(p)]})`
        + ` | Colony tab: ${clanNameOf(name, p, colonyRankFor(name, p))} (${words().RANK_WORDS[colonyRankFor(name, p)]})`;
    }
    ladder.tamed = `${clanNameOf(name, { have: TAME_FEEDS, tamed: true })} (${words().RANK_WORDS[roleFor(name)]})`;
    const row = {
      kind,
      firstHalf: prefixFor(name),
      forms: {
        [RANK_KEYS.kit]: clanNameOf(name, null, RANK_KEYS.kit),
        [RANK_KEYS.apprentice]: clanNameOf(name, null, RANK_KEYS.apprentice),
        [RANK_KEYS.warrior]: clanNameOf(name, null, RANK_KEYS.warrior),
        [RANK_KEYS.leader]: clanNameOf(name, null, RANK_KEYS.leader),
      },
      grownEnding: warriorSuffixFor(name),
      ladder,
      denRole: words().RANK_WORDS[roleFor(name)],
      // what a walk's toast adds after the stored name, before she is in the colony
      whenMet: outsideTag(null, name, 'met'),
      whenCross: outsideTag(null, name, 'grudge', (w) => ` a ${w} now!`),
      inColony: outsideTag({ cats: [{ name }] }, name, 'met'),
    };
    if (isKittypetName(name)) {
      row.wandersIn = wanderArrivalLine(name);
      row.joins = kittypetTamedLine(name);
      row.collar = collarFor({ edition: 'canon', colony: { cats: [] } }, name);
    }
    if (roleFor(name) === RANK_KEYS.queen && CAT_NAMES.includes(name)) row.kits = kitsFor(name, 0);
    out[name] = row;
  }
  return out;
}

// All sixteen seats of each group's camp, with what the tag over each says.
function casts() {
  const out = {};
  for (const clan of CLANS) {
    out[clan] = clanCast(clan).map((m) => {
      const tag = tagOf(m);
      return {
        seat: m.slot, rank: m.rank, rankWord: words().RANK_WORDS[m.rank], name: m.name,
        tag: `${tag.name} / ${tag.line}`, tagOnTop: tag.top,
        shownOnLow: m.slot < CAST_CORE, roams: ROAM_SLOTS.includes(m.slot), raider: RAIDER_SLOTS.includes(m.slot),
      };
    });
  }
  return out;
}

const pickSets = () => {
  const out = [[]];
  for (const a of CLANS) out.push([a]);
  for (let i = 0; i < CLANS.length; i++) for (let j = i + 1; j < CLANS.length; j++) out.push([CLANS[i], CLANS[j]]);
  return out;
};
const pickKey = (p) => (p.length ? `picked ${p.join(' + ')}` : 'nobody picked');

// Whose patrol walks each area's camp border, for every pair of picks.
function rivals() {
  const out = {};
  for (const area of [...OLD_AREAS, ...CLANS, ...TRUCE_AREAS, 'den']) {
    const byName = {};
    for (const picks of pickSets()) {
      const r = rivalFor(area, picks);
      const name = r ? r.name : '(no patrol)';
      (byName[name] ??= []).push(pickKey(picks));
    }
    out[area] = byName;
  }
  return out;
}

// The cat on border patrol for each group (one of its three raiders).
function borderPatrols() {
  const out = {};
  for (const clan of CLANS) {
    const names = new Set();
    for (let key = 0; key < 200; key++) names.add(borderWarriorFor(clan, key).name);
    out[clan] = sorted(names);
  }
  return out;
}

// Who can cross each home territory, and the first visits of the clock.
function intruders() {
  const out = {};
  for (const area of CLANS) {
    const all = new Set();
    for (let k = 0; k < 600; k++) {
      const v = visitAt(area, k * INTRUDER_PERIOD);
      if (v) all.add(`${v.member.name} of ${clanName(v.clan)}`);
    }
    const first = [];
    for (let k = 0; k < 12; k++) {
      const v = visitAt(area, k * INTRUDER_PERIOD);
      first.push(v ? `${v.member.name} of ${clanName(v.clan)}` : '(nobody)');
    }
    out[area] = { canVisit: sorted(all), firstTwelveVisits: first };
  }
  return out;
}

function starNames() {
  const windows = {};
  const seen = new Set();
  for (let i = 0; seen.size < words().PREFIXES.length && i < 5000; i++) {
    const three = candidateStarNames(`player-${i}`);
    if (!seen.has(three[0])) { seen.add(three[0]); windows[`player-${i}`] = three; }
  }
  return {
    everyNameOffered: sorted(candidateStarNames(ME, words().PREFIXES.length)),
    offeredTo: windows,
    picker: htmlText(renderStarNamePicker(candidateStarNames(ME), '')),
    pickerWithOneChosen: htmlText(renderStarNamePicker(candidateStarNames(ME), candidateStarNames(ME)[1])),
  };
}

// The second line of a tag for every rank word and group, as tagSubFor
// composes it, and which of them the tag code puts on top.
function tagLines() {
  const out = {};
  for (const rank of Object.keys(words().RANK_WORDS)) {
    out[rank] = {};
    for (const clan of CLANS) {
      const tag = tagOf({ name: 'Name', rank, clan });
      out[rank][clan] = tag.top ? `${tag.line} (on top)` : tag.line;
    }
  }
  return out;
}

function outsideLines() {
  const stray = A;
  const pet = PET;
  const row = (name) => ({
    met: outsideTag(null, name, 'met'),
    cross: outsideTag(null, name, 'grudge', (w) => ` a ${w} now!`),
    house: outsideTag(null, name, 'house'),
    player: outsideTag(null, name, 'player'),
    unknownKey: outsideTag(null, name, 'nope'),
    inColony: outsideTag({ cats: [{ name }] }, name, 'met'),
  });
  return { [stray]: row(stray), [pet]: row(pet), notAName: outsideTag(null, 5, 'met') };
}

// Lines the game builds from a group name, a composed name or a place word.
function lines() {
  const groupNames = [...CLANS.map(clanName), ...OLD_AREAS.map((id) => rivalFor(id).name)];
  const fresh = save();
  const open = save({ open: true });
  const posts = {};
  for (const area of [...AREAS]) {
    for (const post of postsFor(area)) {
      const locked = postStatus(post, fresh, CATALOG, area);
      const go = postStatus(post, open, CATALOG, area);
      posts[post.id] = {
        to: targetName(post.to, 'canon', CATALOG),
        beforeItOpens: promptFor(locked).text,
        open: promptFor(go).text,
        openForAGuest: promptFor(go, { inRoom: true, isHost: false }).text,
        card: htmlText(crossCardHtml({ name: go.name })),
        after: crossingOutcome({ crossTo: post.to, clan: true, pick: () => true, catalog: CATALOG, edition: 'canon' }).lines,
        afterLed: crossingOutcome({ crossTo: post.to, ledBy: PARTNER_NAME, together: [PARTNER_NAME], clan: true, pick: () => false, catalog: CATALOG, edition: 'canon' }).lines,
      };
    }
  }
  const raiders = CLANS.flatMap((clan) => RAIDER_SLOTS.map((slot) => clanCast(clan)[slot]));
  const fights = {};
  for (const m of raiders) {
    const words = borderWords(m.clan);
    fights[m.name] = {
      atHome: htmlText(renderChallengeHtml({ name: m.name, clan: m.clan })),
      atTheirBorder: htmlText(renderChallengeHtml({ name: m.name, clan: m.clan, ...BORDER_ASK })),
      facedDown: discoveryText({ type: words.award(m.name).type, label: words.award(m.name).text }),
      letsYouPass: words.won(m.name),
      wonThisTime: [words.lost(m.name, true), words.lost(m.name, false)],
    };
  }
  const warpaint = CATALOG.accessories.warpaint;
  const visit = prizeVisit('warpaint');
  const index = VISIT_PRIZES.indexOf('warpaint');
  // the prize as progression.noteVisit hands it to the card: the catalog's name
  const milestone = (style, isNew = true) => ({ visit, index, style, prize: { id: 'warpaint', name: warpaint.name, slot: warpaint.slot, isNew } });
  return {
    homeWelcome: Object.fromEntries(CLANS.map((id) => [id, homeWelcome(id, save({ mine: id }))])),
    homeWelcomeElsewhere: homeWelcome('moor', save({ mine: 'woods' })),
    landOfTodaysWalk: Object.fromEntries(AREAS.map((id) => [id, buildDressingModel(save({ open: true, area: id }), CATALOG).currentPlace.line])),
    marketMusician: phrase('market.find.musician', words().OUTSIDE_WORDS.people), // the one Market line that takes a set's word
    houseWing: { bunk: phrase('house.find.bunk', words().OUTSIDE_WORDS.kids), hintKids: phrase('house.hint.kids', words().OUTSIDE_WORDS.kids), hintBath: phrase('house.hint.bath', words().OUTSIDE_WORDS.wash) }, // the east wing's three lines that take a set's word
    campOnTheMap: Object.fromEntries(CLANS.map((id) => [id, `${clanName(id)} camp`])),
    scentedOverYourMark: Object.fromEntries(groupNames.map((n) => [n, { scratch: contestToast(n, 'scratch'), dig: contestToast(n, 'dig'), drop: contestToast(n, 'drop') }])),
    wandererStays: Object.fromEntries(AREAS.map((id) => [id, wanderStayLine(PET, placeName(id, 'canon', CATALOG))])),
    opensAfter: Object.fromEntries(AREAS.filter((id) => CATALOG.areas[id].requires)
      .map((id) => [id, opensAfterLine(CATALOG.areas[id].requires, 1, 'canon', CATALOG)])),
    whyAPlaceIsShut: Object.fromEntries(AREAS.map((id) => [id, placeWhyLine(fresh, CATALOG, id)])),
    borderPosts: posts,
    crossingWithABuddy: crossExtras({ raceRunning: true, questActive: true, carried: 'feather', buddyName: clanCast('woods')[4].name, together: [PARTNER_NAME] }),
    fights,
    journalFooter: htmlText(renderJournalHtml({}, 0, 30, { chasedOff: 4 })).filter((t) => /chased/i.test(t)),
    warPaintPrize: {
      visit,
      styleInTheSchedule: styleFor(index),
      present: htmlText(celebrationHtml(milestone('A'), { petName: 'Mittens', stage: 'revealed' })),
      alreadyOn: htmlText(celebrationHtml(milestone('B'), { petName: 'Mittens' })),
      catGivesIt: htmlText(celebrationHtml(milestone('C'), { petName: 'Mittens', stage: 'revealed' })),
      again: htmlText(celebrationHtml(milestone('B', false), { petName: 'Mittens' })),
    },
  };
}

function screens() {
  const picker = (s) => clanPickerModel(s);
  const first = CLANS[0];
  const second = CLANS[1];
  const pick = {
    cards: htmlText(renderClanPickerHtml(picker(save()), PARTNER_NAME)),
    campSoonLine: campSoonLine(), // 2026-11-17: read when asked (it was a constant, CAMP_SOON_LINE)
    cardsWhenACampIsNotReady: htmlText(renderClanPickerHtml(clanPickerModel(save(), TERRITORIES, { ...HOMES, [first]: { ...HOMES[first], pickable: false } }), PARTNER_NAME)),
    cardsWhenATerritoryIsNotBuilt: htmlText(renderClanPickerHtml(clanPickerModel(save(), TERRITORIES.map((t) => (t.id === first ? { ...t, status: 'soon' } : t))), PARTNER_NAME)),
    moment: htmlText(renderClanMomentHtml(picker(save()), PARTNER_NAME)),
    momentIsDue: [clanMomentDue(save({ open: true }), CATALOG), clanMomentDue(save({ open: true, mine: first }), CATALOG)],
    lineBeforeAPick: htmlText(clanLineHtml(picker(save()), PARTNER_NAME, { canChoose: true })),
    lineBeforeTheWoodsOpen: htmlText(clanLineHtml(picker(save()), PARTNER_NAME, { canChoose: false })),
    picked: {},
    partnerOnly: htmlText(renderClanPickerHtml(picker(save({ partner: second })), PARTNER_NAME)),
    both: {
      cards: htmlText(renderClanPickerHtml(picker(save({ mine: first, partner: first })), PARTNER_NAME)),
      line: htmlText(clanLineHtml(picker(save({ mine: first, partner: first })), PARTNER_NAME)),
    },
  };
  for (const id of CLANS) {
    const other = CLANS[(CLANS.indexOf(id) + 1) % CLANS.length];
    const alone = picker(save({ mine: id }));
    const allied = picker(save({ mine: id, partner: other }));
    pick.picked[id] = {
      heading: htmlText(renderClanPickerHtml(alone, PARTNER_NAME))[0],
      change: htmlText(renderClanMomentHtml(alone, PARTNER_NAME)).slice(0, 3),
      line: htmlText(clanLineHtml(alone, PARTNER_NAME)),
      lineWithASibling: htmlText(clanLineHtml(allied, PARTNER_NAME)),
      cardsWithASibling: htmlText(renderClanPickerHtml(allied, PARTNER_NAME)),
    };
  }

  // The Colony tab: every stored cat at every point of the bar, then tamed.
  const colony = { leadByFeeds: {}, banner: {} };
  for (let have = 0; have <= TAME_FEEDS; have++) {
    const c = colonyOf({ cats: STORED.map((n) => cat(n)), feedList: STORED.flatMap((n) => feeds(n, ME, have)) });
    colony.leadByFeeds[`fed ${have}`] = sorted(cardLeads(panel(c)));
  }
  const tamedAll = colonyOf({
    cats: STORED.map((n, i) => cat(n, { tamedBy: ME, tamedWalk: `walk-${2000 + i}` })),
    feedList: STORED.flatMap((n) => feeds(n, ME, TAME_FEEDS)),
  });
  colony.leadTamed = sorted(cardLeads(panel(tamedAll)));
  const [a, b, c] = [A, B, C];
  const three = colonyOf({
    cats: [cat(a, { tamedBy: ME, tamedWalk: 'walk-2000' }), cat(b, { tamedBy: ME, tamedWalk: 'walk-2001' }), cat(c, { tamedBy: ME, tamedWalk: 'walk-2002' })],
    feedList: [a, b, c].flatMap((n) => feeds(n, ME, TAME_FEEDS)),
  });
  colony.heldRoles = {
    medicine: cardLeads(panel(three, { clanRoles: { [RANK_KEYS.medicine]: a, [RANK_KEYS.deputy]: null } })),
    deputy: cardLeads(panel(three, { clanRoles: { [RANK_KEYS.medicine]: null, [RANK_KEYS.deputy]: b } })),
    bothOnOneCat: cardLeads(panel(three, { clanRoles: { [RANK_KEYS.medicine]: c, [RANK_KEYS.deputy]: c } })),
    oneEach: cardLeads(panel(three, { clanRoles: { [RANK_KEYS.medicine]: a, [RANK_KEYS.deputy]: b } })),
  };
  for (const id of CLANS) {
    const other = CLANS[(CLANS.indexOf(id) + 1) % CLANS.length];
    const mine = save({ mine: id });
    const allied = save({ mine: id, partner: other });
    colony.banner[id] = {
      own: htmlText(panel(colonyOf(), { clanName: ownClanTitle(mine), alliesName: alliesName(mine) }))[0],
      withAllies: htmlText(panel(colonyOf({ partner: true }), { clanName: ownClanTitle(allied), alliesName: alliesName(allied) }))[0],
    };
  }
  const unpicked = save({ title: clanTitleFor(ME) });
  colony.banner.beforeAPick = htmlText(panel(colonyOf(), { clanName: ownClanTitle(unpicked), alliesName: alliesName(unpicked) }))[0];
  colony.banner.siblingsInOneGroup = alliesName(save({ mine: CLANS[0], partner: CLANS[0] }));
  // one whole tab, read top to bottom: a kit, an apprentice, a shy cat, a tamed
  // cat in a dress, one the partner found, and a town cat under its place word
  const shown = colonyOf({
    partner: true,
    cats: [
      cat(a), cat(b, { area: 'woods' }), cat(c, { finder: PARTNER, area: 'park' }),
      cat(PET, { tamedBy: ME, tamedWalk: 'walk-2000', wear: 'warpaint' }), cat(KIT_NAMES[0]),
    ],
    feedList: [...feeds(a, ME, 1), ...feeds(b, ME, 3, 2), ...feeds(c, PARTNER, 2), ...feeds(PET, ME, TAME_FEEDS), ...feeds(KIT_NAMES[0], ME, 1)],
  });
  const picked = save({ mine: CLANS[0], partner: CLANS[2] });
  colony.wholeTab = htmlText(panel(shown, { clanName: ownClanTitle(picked), alliesName: alliesName(picked), clanRoles: { [RANK_KEYS.medicine]: PET, [RANK_KEYS.deputy]: null } }));

  const fight = {
    sheetReading: htmlText(renderFightHtml({ phase: 'clue', clue: CLUES.pounce, wins: 1, losses: 0 })),
    sheetWithEveryMove: htmlText(renderFightHtml({ phase: 'idle', wins: 0, losses: 1, line: FIGHT_LINES.lost, specials: FIGHT_MOVES.map((m, i) => ({ id: m.id, name: m.name, used: i === 0 })) })),
    movesToLearn: htmlText(renderFightMovesHtml({ fightsWon: 2 }, { owned: [], canBuy: () => true })),
    movesLearned: htmlText(renderFightMovesHtml({ fightsWon: 25 }, { owned: FIGHT_MOVES.map((m) => m.id) })),
  };

  const mapText = (s) => htmlText(renderWorldMapHtml(worldMapModel(s, CATALOG)));
  const map = {
    firstDay: mapText(save()),
    everythingOpenHomeAndAlly: mapText(save({ open: true, mine: CLANS[0], partner: CLANS[2], area: CLANS[0] })),
    campMarks: Object.fromEntries(CLANS.map((id) => [id, mapText(save({ open: true, mine: id })).filter((t) => t.includes(words().CLAN_SUFFIX))])),
  };

  const placesOf = (s) => {
    const m = buildDressingModel(s, CATALOG);
    return {
      today: `${m.currentPlace.name}${m.currentPlace.line ? ` · ${m.currentPlace.line}` : ''}`,
      places: m.places.map((p) => `${p.name}${p.lockLine ? ` · ${p.lockLine}` : ''}`),
      sheet: htmlText(renderPlacesSheetHtml(m, { clanLineHtml: clanLineHtml(m.clanPicker, m.clanPartnerName, { canChoose: true }) })),
    };
  };
  const places = {
    firstDay: placesOf(save()),
    everythingOpenAtHome: placesOf(save({ open: true, mine: CLANS[0], partner: CLANS[2], area: CLANS[0] })),
    worn: buildDressingModel({ ...save({ open: true }), equipped: { ...save().equipped, face: 'warpaint' }, unlocked: { ...save({ open: true }).unlocked, accessories: ['bell', 'bandana', 'warpaint'] } }, CATALOG).worn.map((w) => w.name),
  };

  return { pickYourGroup: pick, colony, fight, map, places };
}

// The canned chat phrases and the cats' replies: none carries a table word
// today. Any that does, or that carries a word written beside them, is listed.
function chat() {
  const keep = seriesFilter(
    [...Object.values(words().RANK_WORDS), ...Object.values(words().OUTSIDE_WORDS), ...Object.values(words().PLACE_WORDS), words().CLAN_SUFFIX],
    [...CLANS.map(clanName), ...OLD_AREAS.map((id) => rivalFor(id).name)],
  );
  const replies = new Set();
  for (const who of [...PERSONALITY_KEYS, 'nobody']) for (const p of PHRASES) for (let seed = 0; seed < 40; seed++) replies.add(replyFor(who, p.id, seed));
  return {
    phrasesRead: PHRASES.length,
    phrasesWithASeriesWord: PHRASES.map((p) => p.text).filter(keep),
    repliesRead: replies.size,
    repliesWithASeriesWord: sorted(replies).filter(keep),
  };
}

function clanEdition() {
  return {
    vocabulary: vocabulary(),
    names: {
      stored: storedNames(),
      camps: casts(),
      patrols: rivals(),
      borderPatrolCats: borderPatrols(),
      intruders: intruders(),
      starNames: starNames(),
    },
    tags: { secondLine: tagLines(), outsideCats: outsideLines() },
    lines: lines(),
    chat: chat(),
    screens: screens(),
  };
}

// ---- the phrase table (src/clanphrases.js), added 2026-11-16 ----------------
// Every id of the table with what it says, for the values below. This is where
// the lines that used to be written inside a closure (a fight's end, the chase
// back over a border, the mark prompts) are recorded as OUTPUT; they were
// pinned as source text in series-words-on-source.json before.
function phraseSamples() {
  const group = clanName('woods');
  const theirs = clanName('moor');
  const mate = clanCast('woods')[4].name;
  const foe = clanCast('moor')[RAIDER_SLOTS[0]].name;
  return {
    'group.name': [words().PREFIXES[0]],
    'tag.rankOfGroup': [words().RANK_WORDS[RANK_KEYS.leader], group],
    'outside.the': [words().OUTSIDE_WORDS.met],
    'outside.crossNow': [words().OUTSIDE_WORDS.grudge],
    'edition.game': [editionTitle('canon')],
    'pick.headingMine': [group],
    'pick.both': [group],
    'pick.lineBoth': [group],
    'home.welcome': [group],
    'bday.announce': [mate],
    'map.camp': [group],
    'place.groupLand': [group],
    'patrol.prompt': [mate],
    'patrol.start': [mate],
    'patrol.endGood': [mate],
    'patrol.endShort': [mate],
    'patrol.award': [mate],
    'house.arrival': [PET, words().OUTSIDE_WORDS.house, words().PLACE_WORDS.town],
    'house.joined': [PET, words().PLACE_WORDS.town],
    'border.chasedBack': [foe],
    'cross.leading': [PARTNER_NAME, 'the Moor'],
    'mark.buddyToo': [mate],
    'mark.scentedOver': [theirs],
    'mark.scentedOverRetake': [theirs],
    'fight.challenge': [foe, theirs, phrase('fight.homeAsk')],
    'fight.homeAward': [foe],
    'fight.homeWon': [foe, theirs],
    'fight.homeLostScar': [foe],
    'fight.homeLost': [foe],
    'fight.homeTogether': [PARTNER_NAME, foe],
    'fight.borderAward': [foe],
    'fight.borderWon': [foe],
    'fight.borderLostScar': [foe],
    'fight.borderLost': [foe],
    'fight.alreadyFacing': [PARTNER_NAME, foe],
  };
}
function phrases() {
  const samples = phraseSamples();
  return Object.fromEntries([...PHRASE_IDS, ...SCENE_IDS].map((id) => [id, phrase(id, ...(samples[id] ?? []))]));
}

// Strings in the snapshot that this file writes itself, not the game: they
// stay as they are whatever word set is in use.
const WRITTEN_BY_THIS_TEST = [
  /^clanEdition\.names\.stored\.[^.]+\.kind$/,        // 'kit' | 'stray' | 'legendary': which list the name is on
  /^clanEdition\.names\.camps\.[a-z]+\[\d+\]\.rank$/, // the rank ID of a seat (the word is in rankWord, beside it)
  /^clanEdition\.vocabulary\.fightWords\.ask$/,       // typed out in vocabulary() above
];

function snapshot() {
  return {
    about: 'Every series-derived string today\'s game shows. Recorded by test/serieswords.test.js; see its header before re-recording.',
    clanEdition: clanEdition(),
    phrases: phrases(),
  };
}

describe('series words: today\'s game, pinned', () => {
  it('the one edition shows exactly the recorded words', () => {
    checkAgainstFixture(FIXTURE, snapshot());
  });

  it('builds the same snapshot twice in a row', () => {
    expect(JSON.stringify(snapshot())).toBe(JSON.stringify(snapshot()));
  });

  it('covers every stored name, every seat of every camp and every pickable group', () => {
    const snap = snapshot().clanEdition;
    expect(Object.keys(snap.names.stored).length).toBe(STORED.length);
    expect(sorted(Object.keys(snap.names.stored))).toEqual(sorted(Object.keys(words().CAT_PREFIXES)));
    for (const clan of CLANS) {
      expect(snap.names.camps[clan].length).toBe(CAST_RANKS.length);
      expect(castFor(clan).length).toBe(CAST_RANKS.length);
    }
    expect(sorted(pickableClans())).toEqual(sorted(CLANS));
    expect(uniq(CLANS.map((id) => patrolClanFor(id, [])))).toEqual(sorted(CLANS));
    // an intruder is a threat only at home, and never from either child's group
    expect(isHostile({ clan: CLANS[1] }, { clanHome: true, picks: [CLANS[0]] })).toBe(true);
    expect(sortKeys({ b: 1, a: 2 })).toEqual({ a: 2, b: 1 });
  });

  it('records every phrase of the phrase table, each with every value filled in', () => {
    const said = phrases();
    expect(Object.keys(said)).toEqual([...PHRASE_IDS, ...SCENE_IDS]);
    for (const id of [...PHRASE_IDS, ...SCENE_IDS]) {
      expect(typeof said[id], id).toBe('string');
      expect(said[id].length, id).toBeGreaterThan(0);
      expect(said[id], id).not.toMatch(/undefined|null|NaN|\[object/);
    }
    // a sample is for an id the table has
    for (const id of Object.keys(phraseSamples())) expect(PHRASE_IDS, id).toContain(id);
  });

  // 2026-11-17. The same snapshot, built with a stand-in word set in use
  // (test/helpers/standinwords.js: nonsense words, NOT the plain game's). Any
  // word of the family's set still in it was fixed at start-up or was not
  // read through src/wordset.js.
  it('with a stand-in word set in use, no word of the "on" set is left anywhere in it', () => {
    const snap = withStandInWords(() => snapshot());
    expect(leaksIn(snap, WRITTEN_BY_THIS_TEST)).toEqual([]);
    expect(standInCount(snap)).toBeGreaterThan(2000);
    // and the family's words are back afterwards
    checkAgainstFixture(FIXTURE, snapshot());
  });
});

// ---- the everyday words ('off'), added 2026-11-18 ------------------------------
// The same snapshot, built by the same code, with the everyday word set in
// use (src/offclanwords.js), recorded in its own fixture. Those words are the
// older playtester's picks; re-record with
//   UPDATE_OFF_SNAPSHOT=1 npx vitest run test/serieswords
// when she or the owner changes one, and read the diff line by line.
import { withOffWords, bannedLeaks, offWordCount } from './helpers/offwords.js';
import { UPDATING_OFF } from './helpers/serieswords.js';
import { readFileSync, globSync } from 'node:fs';
import { FRIEND_RUNGS } from '../src/skills.js';
import { RIVAL_PREFIXES, PREFIXES, CAT_PREFIXES, WARRIOR_SUFFIXES, RANK_SUFFIX, DENIED_NAMES, RANK_WORDS, OUTSIDE_WORDS, CLAN_SUFFIX, PLACE_WORDS, HOMAGE_CHOICES, HOMAGE_PREFIXES, HOME_LINES, CLAN_CAT_PREFIXES } from '../src/clanwords.js';
import { validPetName } from '../src/net.js';

const OFF_FIXTURE = 'series-words-off.json';
// Strings this file writes itself (see WRITTEN_BY_THIS_TEST), and the three
// forms of a name asked for by rank id.
const OFF_IGNORE = [
  ...WRITTEN_BY_THIS_TEST,
  /^clanEdition\.vocabulary\.ownGroupTitles\.savedTitleDropped/, // typed out in vocabulary(): titles a save may NOT hold
  /^clanEdition\.lines\.campOnTheMap\./,   // typed out in lines(); what the map really says is in screens.map and phrases['map.camp']
  /^clanEdition\.vocabulary\.placeWords\.(roofs|market)$/, // 'The Rooftops' and 'The Market Square' are plain words, the same in both sets
];
describe('everyday words: the tables, names, tags, lines and screens', () => {
  it('shows exactly the recorded everyday words', () => {
    checkAgainstFixture(OFF_FIXTURE, withOffWords(() => snapshot()), UPDATING_OFF);
  });

  it('shows no word of the family\'s set, and plenty of the everyday ones', () => {
    const snap = withOffWords(() => snapshot());
    expect(bannedLeaks(snap, OFF_IGNORE)).toEqual([]);
    expect(offWordCount(snap)).toBeGreaterThan(1500);
  });

  it('and the family\'s words are back afterwards', () => {
    withOffWords(() => snapshot());
    checkAgainstFixture(FIXTURE, snapshot());
  });
});

// ---- Folded from test/clanwords.test.js (test diet step 5, docs/test-diet.md), whole. ----
{
const { RANK_KEYS } = await import('../src/wordids.js');

test('pools are frozen, non-empty and free of duplicates', () => {
  expect(Object.isFrozen(PREFIXES)).toBe(true);
  expect(Object.isFrozen(WARRIOR_SUFFIXES)).toBe(true);
  expect(PREFIXES.length).toBeGreaterThanOrEqual(20);
  expect(WARRIOR_SUFFIXES.length).toBeGreaterThanOrEqual(10);
  expect(new Set(PREFIXES).size).toBe(PREFIXES.length);
  expect(new Set(WARRIOR_SUFFIXES).size).toBe(WARRIOR_SUFFIXES.length);
});

test('every name the pools can make passes validPetName', () => {
  const suffixes = [...WARRIOR_SUFFIXES, ...Object.values(RANK_SUFFIX)];
  const bad = [];
  for (const p of PREFIXES) for (const s of suffixes) {
    if (!validPetName(p + s)) bad.push(p + s);
  }
  expect(bad).toEqual([]);
});

test('no combination the pools can make is a published character name', () => {
  const suffixes = [...WARRIOR_SUFFIXES, ...Object.values(RANK_SUFFIX)];
  const hits = [];
  for (const p of PREFIXES) for (const s of suffixes) {
    if (DENIED_NAMES.has(p + s)) hits.push(p + s);
  }
  expect(hits).toEqual([]);
});

// DENIED_NAMES is the only guard behind the spec rule that no published
// character name can be composed; an emptied or gutted list would make the
// cross-product tests pass vacuously.
test('DENIED_NAMES is a real, sizeable list', () => {
  expect(DENIED_NAMES.size).toBeGreaterThan(100);
  expect(DENIED_NAMES.has('Firestar')).toBe(true);
});

test('every clan title the prefixes can make passes validPetName', () => {
  for (const p of PREFIXES) expect(validPetName(p + CLAN_SUFFIX)).toBe(true);
});

test('display vocabularies are complete', () => {
  for (const k of ['kit', 'apprentice', 'warrior', 'elder', 'queen', 'medicine', 'deputy', 'leader']) {
    expect(typeof RANK_WORDS[k]).toBe('string');
    expect(RANK_WORDS[k].length).toBeGreaterThan(0);
  }
  for (const k of ['met', 'grudge', 'player']) expect(typeof OUTSIDE_WORDS[k]).toBe('string');
});

// R10: internal identifiers live in RANK_KEYS so no other src/ module has to
// spell a borrowed word as a string literal. Each key must name itself, or a
// module using RANK_KEYS.x would disagree with the RANK_WORDS lookup it feeds.
test('every RANK_WORDS key has a RANK_KEYS entry whose value is that key', () => {
  expect(Object.isFrozen(RANK_KEYS)).toBe(true);
  for (const k of Object.keys(RANK_WORDS)) expect(RANK_KEYS[k]).toBe(k);
  expect(Object.keys(RANK_KEYS).sort()).toEqual(Object.keys(RANK_WORDS).sort());
});

// R18: the rival clans have their own hand-authored words, so a player's own
// clan (drawn from PREFIXES) can never share a rival's name.
test('RIVAL_PREFIXES: four distinct short words, frozen, one per area', () => {
  expect(Object.isFrozen(RIVAL_PREFIXES)).toBe(true);
  expect(Object.keys(RIVAL_PREFIXES).sort()).toEqual(['docks', 'neighborhood', 'park', 'seaside']);
  const words = Object.values(RIVAL_PREFIXES);
  expect(new Set(words).size).toBe(4);
  for (const w of words) expect(w.length).toBeLessThanOrEqual(8);
});

test('no RIVAL_PREFIXES word is a PREFIXES word, a stray or kit name, or a denied clan', () => {
  const strays = new Set([...CAT_NAMES, ...KIT_NAMES, ...LEGENDARY_NAMES].map((n) => n.toLowerCase()));
  for (const w of Object.values(RIVAL_PREFIXES)) {
    expect(PREFIXES).not.toContain(w);
    expect(strays.has(w.toLowerCase())).toBe(false);
    expect(DENIED_NAMES.has(w + CLAN_SUFFIX)).toBe(false);
    expect(DENIED_NAMES.has(w)).toBe(false);
    expect(validPetName(w + CLAN_SUFFIX)).toBe(true);
  }
});

// A stored name that is also a prefix word would sit beside a clan name built
// from it (a "Juniperkit" card next to a cat called Juniper).
test('no stray, kit or legendary name is a PREFIXES, CAT_PREFIXES or RIVAL_PREFIXES word', () => {
  const words = new Set([...PREFIXES, ...Object.values(CAT_PREFIXES), ...Object.values(RIVAL_PREFIXES)].map((w) => w.toLowerCase()));
  const hits = [...CAT_NAMES, ...KIT_NAMES, ...LEGENDARY_NAMES].filter((n) => words.has(n.toLowerCase()));
  expect(hits).toEqual([]);
});

test('RIVAL_PREFIXES has only its own keys', () => {
  for (const k of ['__proto__', 'constructor', 'toString']) {
    expect(Object.hasOwn(RIVAL_PREFIXES, k)).toBe(false);
  }
});

// ---- Task 14: no borrowed word is hard-coded outside clanwords.js ----

const BORROWED = [...Object.values(OUTSIDE_WORDS), ...Object.values(RANK_WORDS), ...Object.values({ ...PLACE_WORDS, roofs: undefined, market: undefined }).filter(Boolean), CLAN_SUFFIX]; // 'The Rooftops' (roofs) and 'The Market Square' (market) are plain words in both sets, not a borrowed one

// The contents of every string and template literal in a source text, with
// comments skipped. A template's text is kept across its lines, and each
// `${...}` expression is blanked in it (scanned as code instead, so a literal
// nested inside the expression is collected on its own). That way a word on
// the 2nd line of a multi-line template is seen, and code between two literals
// never is.
function literalsIn(src) {
  const out = [];
  const code = (i, inExpr) => {
    let depth = 0;
    while (i < src.length) {
      const c = src[i], n = src[i + 1];
      if (c === '/' && n === '/') {
        while (i < src.length && src[i] !== '\n') i++;
      } else if (c === '/' && n === '*') {
        const end = src.indexOf('*/', i + 2);
        i = end < 0 ? src.length : end + 2;
      } else if (c === '"' || c === "'") {
        let j = i + 1, buf = '';
        while (j < src.length && src[j] !== c && src[j] !== '\n') {
          if (src[j] === '\\') { buf += src.slice(j, j + 2); j += 2; } else buf += src[j++];
        }
        out.push(buf);
        i = j + 1;
      } else if (c === '`') {
        i = template(i + 1);
      } else if (c === '{') {
        depth++; i++;
      } else if (c === '}') {
        if (inExpr && depth === 0) return i + 1;
        depth--; i++;
      } else {
        i++;
      }
    }
    return i;
  };
  const template = (i) => {
    let buf = '';
    while (i < src.length) {
      const c = src[i];
      if (c === '\\') { buf += src.slice(i, i + 2); i += 2; }
      else if (c === '`') { out.push(buf); return i + 1; }
      else if (c === '$' && src[i + 1] === '{') { buf += ' '; i = code(i + 2, true); }
      else { buf += c; i++; }
    }
    out.push(buf);
    return i;
  };
  code(0, false);
  return out;
}

// Borrowed words found inside a string literal of a source text.
// Internal ids, never shown to a player: a literal whose ENTIRE text is a
// lowercase kebab id starting `clan-` (prompt kinds like 'clan-greet', award
// key pieces like the `clan-friend-` before a template's ${id}). Anything
// with a space, a capital or other text still counts as a borrowed word.
const INTERNAL_ID = /^clan-[a-z]+(-[a-z0-9]*)*-? ?$/;  // a trailing space is a template's ${...}

function borrowedIn(src) {
  const lits = literalsIn(src);
  return BORROWED.filter((w) => {
    const re = new RegExp(`\\b${w}\\b`, 'i');
    // An internal id is exempt from the Clan word ONLY; rank, outside and
    // place words are still scanned in it.
    return lits.some((l) => re.test(l) && !(w === CLAN_SUFFIX && INTERNAL_ID.test(l)));
  });
}

// The files that may spell a series word: the two word sets and the ids (wordids.js).
const WORD_FILES = ['src/clanwords.js', 'src/offclanwords.js', 'src/wordids.js'];

// Pre-existing literals where the word means something unrelated to the clan.
const ALLOW = [];

test('no borrowed word is hard-coded anywhere but clanwords.js', () => {
  const files = globSync('src/**/*.js').filter((f) => !WORD_FILES.includes(f.split('\\').join('/')));
  const offenders = [];
  for (const f of files) {
    const src = readFileSync(f, 'utf8');
    for (const w of borrowedIn(src)) {
      if (!ALLOW.some((a) => f.endsWith(a.file) && a.words.includes(w))) offenders.push(`${f}: ${w}`);
    }
  }
  expect(offenders).toEqual([]);
});

test('the scanner flags a literal and ignores a comment (mutation check)', () => {
  expect(borrowedIn(`const a = 'the loner sat';`)).toContain('loner');
  expect(borrowedIn(`// the loner sat\nconst a = 1;`)).toEqual([]);
  expect(borrowedIn(`/* a rogue\n here */ const a = 1;`)).toEqual([]);
  expect(borrowedIn(`const u = 'http://x.y'; const b = "rogue";`)).toContain('rogue');
  // A word on the 2nd or a later line of a multi-line template literal.
  expect(borrowedIn('return `<div>\n  warrior\n</div>`;')).toContain('warrior');
  expect(borrowedIn('const t = `<p>\n  ${x}\n  <b>a\n  loner</b>\n</p>`;')).toContain('loner');
  // An expression is code, not text: an identifier there is not a word...
  expect(borrowedIn('const t = `<p>\n  ${warrior}\n</p>`;')).toEqual([]);
  // ...but a literal nested inside the expression is still scanned.
  expect(borrowedIn('const t = `<p>\n  ${ok ? `the\n rogue` : \'\'}\n</p>`;')).toContain('rogue');
  // Code between two literals is not a literal.
  expect(borrowedIn(`const a = 'x'; const warrior = 1; const b = 'y';`)).toEqual([]);
});

test('the rung ladder itself has not moved', () => {
  expect(FRIEND_RUNGS).toEqual({ met: 1, friend: 3, best: 6 });
});

// ---- Fix round 1: a colony cat is never called an outsider ----

test('outsideTag words a non-member, and says nothing for a colony cat', () => {
  const colony = { cats: [{ name: 'Tamed', tamed: true }, { name: 'Wild', tamed: false }] };
  expect(outsideTag(colony, 'Stranger', 'met')).toBe(` the ${OUTSIDE_WORDS.met}`);
  expect(outsideTag(colony, 'Stranger', 'grudge', (w) => ` a ${w} now!`)).toBe(` a ${OUTSIDE_WORDS.grudge} now!`);
  expect(outsideTag(colony, 'Wild', 'met')).toBe('');
  expect(outsideTag(colony, 'Tamed', 'grudge')).toBe('');
});

test('outsideTag never throws on hostile input', () => {
  expect(outsideTag(null, 'Stranger', 'met')).toBe(` the ${OUTSIDE_WORDS.met}`);
  expect(outsideTag({ cats: 'x' }, 'Stranger', 'met')).toBe(` the ${OUTSIDE_WORDS.met}`);
  expect(outsideTag({ cats: [null, 3] }, 'Stranger', 'met')).toBe(` the ${OUTSIDE_WORDS.met}`);
  for (const bad of [undefined, null, 5, {}, []]) expect(outsideTag({ cats: [] }, bad, 'met')).toBe('');
  expect(outsideTag({ cats: [] }, 'Stranger', 'nope')).toBe('');
});

test('PLACE_WORDS is frozen, and the scanner flags its words', () => {
  expect(Object.isFrozen(PLACE_WORDS)).toBe(true);
  expect(borrowedIn("const a = 'Twolegplace';")).toContain('Twolegplace');
});

// Kept in the TEST only: src/ never spells a book clan's name.
const CANON_CLAN_WORDS = ['thunder', 'wind', 'river', 'shadow', 'sky', 'star', 'blood', 'tiger', 'lion', 'leopard'];

test('HOMAGE_CHOICES: frozen, 3-4 distinct words per clan, the chosen one among them', () => {
  expect(Object.isFrozen(HOMAGE_CHOICES)).toBe(true);
  expect(Object.isFrozen(HOMAGE_PREFIXES)).toBe(true);
  for (const id of ['woods', 'moor', 'river', 'pines', 'gorge']) {
    const list = HOMAGE_CHOICES[id];
    expect(Object.isFrozen(list)).toBe(true);
    expect(list.length).toBeGreaterThanOrEqual(3);
    expect(list.length).toBeLessThanOrEqual(4);
    expect(list).toContain(HOMAGE_PREFIXES[id]);
    expect(typeof HOME_LINES[id]).toBe('string');
  }
  expect(Object.keys(HOMAGE_PREFIXES).sort()).toEqual(Object.keys(HOMAGE_CHOICES).sort());
});

test('the owner picked CliffClan for the Gorge', () => {
  expect(HOMAGE_PREFIXES.gorge + CLAN_SUFFIX).toBe('CliffClan');
});

test('every homage word is our own: no canon clan word inside it, ever', () => {
  for (const w of Object.values(HOMAGE_CHOICES).flat()) {
    for (const c of CANON_CLAN_WORDS) expect(w.toLowerCase().includes(c), `${w} has ${c}`).toBe(false);
  }
});

test('every homage word makes a valid, undenied, unclaimed clan title', () => {
  const all = Object.values(HOMAGE_CHOICES).flat();
  expect(new Set(all).size).toBe(all.length);
  const strays = new Set([...CAT_NAMES, ...KIT_NAMES, ...LEGENDARY_NAMES].map((n) => n.toLowerCase()));
  const claimed = new Set([...PREFIXES, ...Object.values(CAT_PREFIXES), ...Object.values(RIVAL_PREFIXES)]
    .map((w) => w.toLowerCase()));
  for (const w of all) {
    expect(validPetName(w + CLAN_SUFFIX), w).toBe(true);
    expect(DENIED_NAMES.has(w + CLAN_SUFFIX) || DENIED_NAMES.has(w), w).toBe(false);
    expect(strays.has(w.toLowerCase()), w).toBe(false);
    expect(claimed.has(w.toLowerCase()), w).toBe(false);
    expect(WARRIOR_SUFFIXES.includes(w.toLowerCase()), w).toBe(false);
    expect(w.length).toBeLessThanOrEqual(10);
  }
});

// ---- Clan Life: the clan cast's name words (src/clanwords.js CLAN_CAT_PREFIXES) ----
// Slot order is fixed: leader, elder, kit, kit, warrior x3, apprentice x2 | deputy, elder, kit, kit, warrior x2, apprentice.
const CAST_SLOT_SUFFIX = { 0: 'leader', 2: 'kit', 3: 'kit', 7: 'apprentice', 8: 'apprentice', 11: 'kit', 12: 'kit', 15: 'apprentice' };
const CLAN_IDS_WITH_WORDS = ['woods', 'moor', 'river', 'pines', 'gorge'];

test('CLAN_CAT_PREFIXES is frozen, sixteen distinct words per clan, distinct across clans', () => {
  expect(Object.isFrozen(CLAN_CAT_PREFIXES)).toBe(true);
  const all = [];
  for (const id of CLAN_IDS_WITH_WORDS) {
    const list = CLAN_CAT_PREFIXES[id];
    expect(Object.isFrozen(list), id).toBe(true);
    expect(list).toHaveLength(16);
    expect(new Set(list).size).toBe(16);
    all.push(...list);
  }
  expect(new Set(all).size).toBe(80);
});

test('every clan cat word makes valid names at every rank', () => {
  const suffixes = [...WARRIOR_SUFFIXES, RANK_SUFFIX.kit, RANK_SUFFIX.apprentice, RANK_SUFFIX.leader];
  const bad = [];
  for (const id of CLAN_IDS_WITH_WORDS) for (const w of CLAN_CAT_PREFIXES[id]) for (const s of suffixes) {
    if (!validPetName(w + s)) bad.push(w + s);
  }
  expect(bad).toEqual([]);
});

test('no clan cat wears a book name', () => {
  for (const n of ['Rootpaw', 'Toadkit', 'Troutkit', 'Mintpaw', 'Mintfur']) expect(DENIED_NAMES.has(n), n).toBe(true);
  for (const id of CLAN_IDS_WITH_WORDS) CLAN_CAT_PREFIXES[id].forEach((w, slot) => {
    const fixed = CAST_SLOT_SUFFIX[slot];
    if (fixed) expect(DENIED_NAMES.has(w + RANK_SUFFIX[fixed]), w + RANK_SUFFIX[fixed]).toBe(false);
  });
});

test('no doubled join where the suffix is fixed', () => {
  for (const id of CLAN_IDS_WITH_WORDS) CLAN_CAT_PREFIXES[id].forEach((w, slot) => {
    const fixed = CAST_SLOT_SUFFIX[slot];
    if (fixed) expect(w.at(-1).toLowerCase(), w).not.toBe(RANK_SUFFIX[fixed][0]);
  });
});

test('no clan cat word is anyone else\'s word, and none holds a canon clan word', () => {
  const taken = new Set([
    ...PREFIXES, ...Object.values(CAT_PREFIXES), ...Object.values(RIVAL_PREFIXES),
    ...Object.values(HOMAGE_CHOICES).flat(), 'Thorn', 'Hare', 'Kestrel', 'Eagle',
  ].map((w) => w.toLowerCase()));
  const strays = new Set([...CAT_NAMES, ...KIT_NAMES, ...LEGENDARY_NAMES].map((n) => n.toLowerCase()));
  for (const id of CLAN_IDS_WITH_WORDS) for (const w of CLAN_CAT_PREFIXES[id]) {
    const lw = w.toLowerCase();
    expect(taken.has(lw), w).toBe(false);
    expect(strays.has(lw), w).toBe(false);
    for (const c of CANON_CLAN_WORDS) expect(lw.includes(c), `${w} has ${c}`).toBe(false);
  }
});

test('an exempt internal id is still scanned for rank, outside and place words', () => {
  expect(borrowedIn(`const a = 'clan-warrior';`)).toContain('warrior');
  expect(borrowedIn(`const a = 'clan-kit';`)).toContain('kit');
  expect(borrowedIn(`const a = 'clan-greet';`)).toEqual([]);
});

test('the internal-id exemption covers only lowercase kebab ids', () => {
  for (const ok of ['clan-greet', 'clan-boop', 'clan-friend-', 'clan-boop-', 'clan-patrol']) {
    expect(INTERNAL_ID.test(ok)).toBe(true);
  }
  for (const bad of ['StormClan', 'Clan camp', 'clan camp', 'clan', 'Clan-greet', 'a clan-greet', 'clan-greet now']) {
    expect(INTERNAL_ID.test(bad)).toBe(false);
  }
  // still caught by the scan as player-facing text
  for (const bad of ['Clan camp', 'clan camp', 'Clan-greet', 'a clan-greet', 'clan-greet now']) {
    expect(borrowedIn(`const x = '${bad}';`)).toContain('Clan');
  }
  expect(borrowedIn('const x = `clan-friend-${id}`;')).toEqual([]);
});

test('a kittypet reads as the kittypet, never a loner or a rogue', () => {
  const colony = { cats: [] };
  expect(OUTSIDE_WORDS.house).toBe('kittypet');
  expect(outsideTag(colony, 'Marmalade', 'met')).toBe(` the ${OUTSIDE_WORDS.house}`);
  expect(outsideTag(colony, 'Marmalade', 'grudge')).toBe('');
  expect(outsideTag(colony, 'Marmalade', 'grudge', (w) => ` a ${w} now!`)).toBe('');
  expect(outsideTag(colony, 'Pickles', 'met')).toBe(` the ${OUTSIDE_WORDS.met}`);
  expect(outsideTag({ cats: [{ name: 'Marmalade' }] }, 'Marmalade', 'met')).toBe('');
});
}
