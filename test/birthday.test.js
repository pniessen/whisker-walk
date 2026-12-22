import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  BDAY_EVENT, BDAY_AREA, BDAY_START, BRIDGE_FOOT, BRIDGE_ISLAND_END, birthdayActive, setBdaySwitch,
  candlesBlownToday, noteCandlesBlown, birthdayDue, speakerClan, speakerFor, birthdayCatName, bdayCountsWalk, localDay,
} from '../src/birthday.js';
import { createProgression } from '../src/progression.js';
import { BIRTHDAY_EVENT, eventEndsAt, setEventWindow } from '../src/giftevents.js';
import { nextThing, nextThingHtml } from '../src/ui/nextthing.js';
import { withOffWords } from './helpers/offwords.js';
import { memStorage } from './helpers/walkharness.js';
import { bridgeEnds } from '../src/world/lake.js';
import { phrase } from '../src/clanphrases.js';

// Her birthday: the start-up half of the Gathering. The event is
// on from the gift code (progression.hasEvent, the birthday-ui branch) or the
// ?bday=1 dev switch, until the end of 2000-01-02 local time; the candles go
// out once a day; the home line points at it.

const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h, 0, 0).getTime();
const withEvent = (on = true) => ({ hasEvent: (id) => on && id === BDAY_EVENT });

beforeEach(() => setEventWindow(BIRTHDAY_EVENT, [2000, 1, 2]));
afterEach(() => { setBdaySwitch(null); setEventWindow(BIRTHDAY_EVENT, undefined); });

describe('the event window', () => {
  it('is on with the gift code until the end of 2000-01-02, local time', () => {
    expect(birthdayActive(withEvent(), at(2000, 1, 1, 15))).toBe(true);
    expect(birthdayActive(withEvent(), at(2000, 1, 2, 23))).toBe(true);
    expect(birthdayActive(withEvent(), new Date(2000, 0, 2, 23, 59, 59).getTime())).toBe(true);
    expect(birthdayActive(withEvent(), /** @type {number} */ (eventEndsAt(BDAY_EVENT)))).toBe(false);
    expect(birthdayActive(withEvent(), at(2000, 1, 3, 9))).toBe(false);
  });

  it('is off without the code, and with a save that has no hasEvent yet', () => {
    expect(birthdayActive(withEvent(false), at(2000, 1, 1))).toBe(false);
    expect(birthdayActive({}, at(2000, 1, 1))).toBe(false);
    expect(birthdayActive(null, at(2000, 1, 1))).toBe(false);
    expect(birthdayActive({ hasEvent: () => { throw new Error('x'); } }, at(2000, 1, 1))).toBe(false);
  });

  it('the dev switch turns it on without the code, inside the window only', () => {
    setBdaySwitch(true);
    expect(birthdayActive({}, at(2000, 1, 1))).toBe(true);
    expect(birthdayActive({}, at(2000, 1, 3))).toBe(false);
  });

  it('with no window set it is not on now, with the code or the switch', () => {
    setEventWindow(BIRTHDAY_EVENT, undefined);
    expect(birthdayActive(withEvent())).toBe(false);
    setBdaySwitch(true);
    expect(birthdayActive({}, at(2000, 1, 1))).toBe(false);
  });
});

describe('the candles, once a day', () => {
  it('a day whose candles are out is not due; the next day is', () => {
    const store = memStorage();
    const p = withEvent();
    expect(birthdayDue(p, { store, now: at(2000, 1, 1, 15) })).toBe(true);
    noteCandlesBlown({ store, now: at(2000, 1, 1, 15) });
    expect(candlesBlownToday({ store, now: at(2000, 1, 1, 20) })).toBe(true);
    expect(birthdayDue(p, { store, now: at(2000, 1, 1, 20) })).toBe(false);
    expect(birthdayDue(p, { store, now: at(2000, 1, 2, 9) })).toBe(true);
    expect(localDay(at(2000, 1, 1, 23))).toBe('2000-01-01');
  });

  it('a store that throws never stops the day', () => {
    const store = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
    expect(() => noteCandlesBlown({ store })).not.toThrow();
    expect(birthdayDue(withEvent(), { store, now: at(2000, 1, 1) })).toBe(true);
  });
});

describe('the home line', () => {
  const home = () => {
    const p = createProgression(memStorage());
    p.setTutorialFirst('done');
    p.state.walks.neighborhood = 3;
    return p.state;
  };

  it('says the clans are gathering, and a tap is Explore', () => {
    const t = nextThing(home(), { birthday: true });
    expect(t).toMatchObject({ id: 'bday.home', action: 'start', text: 'The clans are gathering for your birthday! 🎂' });
    expect(nextThingHtml(t)).toContain('data-next="start"');
  });

  it('in plain words in the everyday set', () => {
    withOffWords(() => {
      const t = nextThing(home(), { birthday: true });
      expect(t.text).toBe('Everyone is coming to the island for your birthday! 🎂');
      expect(t.text.toLowerCase()).not.toContain('clan');
    });
  });

  it('is not there without the birthday, and a present still comes first', () => {
    expect(nextThing(home(), {}).id).not.toBe('bday.home');
    expect(nextThing(home(), { birthday: true, present: true }).id).toBe('home.present');
  });
});

describe('who and where', () => {
  it('her own clan speaks; with no clan, the first clan does', () => {
    expect(speakerClan({ clanPick: { mine: 'river' } })).toBe('river');
    expect(speakerFor({ clanPick: { mine: 'river' } })).toMatchObject({ clan: 'river', rank: 'leader' });
    expect(speakerClan({})).toBe('woods');
  });

  it("names the cat she is playing as, never anything else", () => {
    const p = createProgression(memStorage());
    p.state.petName = 'Moonpaw';
    expect(birthdayCatName(p.state)).toBe('Moonpaw');
    p.state.petName = null;
    expect(birthdayCatName(p.state)).toBe('Tabby');
  });

  it('the announcement says her cat’s name in both word sets', () => {
    expect(phrase('bday.announce', 'Moonpaw')).toBe("Cats of all the clans, gather! Today is Moonpaw's birthday!");
    withOffWords(() => {
      const line = phrase('bday.announce', 'Moonpaw');
      expect(line).toContain("Moonpaw's birthday");
      expect(line.toLowerCase()).not.toContain('clan');
    });
  });

  it('starts at the foot of the Pines’ island bridge, on land, facing along it', () => {
    expect(BDAY_AREA).toBe('pines');
    const [islandEnd, foot] = bridgeEnds('pines');
    expect(BRIDGE_FOOT.x).toBeCloseTo(foot.x, 6);
    expect(BRIDGE_FOOT.z).toBeCloseTo(foot.z, 6);
    expect(BRIDGE_ISLAND_END.x).toBeCloseTo(islandEnd.x, 6);
    expect(BRIDGE_ISLAND_END.z).toBeCloseTo(islandEnd.z, 6);
    expect(Math.hypot(BDAY_START.x - foot.x, BDAY_START.z - foot.z)).toBeCloseTo(1.5, 1);
  });

  it('a visit counts as a Pines walk only when the Pines are hers', () => {
    const p = createProgression(memStorage());
    expect(bdayCountsWalk(p.state, 'pines')).toBe(false);
    const before = p.state.walks.pines;
    p.completeWalk('pines', { countArea: false });
    expect(p.state.walks.pines).toBe(before);
    expect(p.state.unlocked.areas).not.toContain('pines');
    p.state.unlocked.areas.push('pines');
    expect(bdayCountsWalk(p.state, 'pines')).toBe(true);
  });
});

describe('the birthday photo', () => {
  it('goes in the Album once per save, titled "My birthday 2026" in both word sets', async () => {
    const { createAlbum } = await import('../src/album.js');
    const { saveBirthdayPhoto, BDAY_PHOTO_KEY } = await import('../src/birthday.js');
    const album = createAlbum(memStorage());
    const thumb = 'data:image/jpeg;base64,AAAA';
    expect(saveBirthdayPhoto(album, { thumb, area: 'The Pines and Swamp', now: at(2000, 1, 1, 15) })).toBe(true);
    expect(album.has(BDAY_PHOTO_KEY)).toBe(true);
    const photo = album.photos.find((p) => p.key === BDAY_PHOTO_KEY);
    expect(photo).toMatchObject({ label: 'My birthday 2026', thumb, date: '2000-01-01' });
    // once: a second blow-out (the next day) takes no second photo
    expect(saveBirthdayPhoto(album, { thumb, area: 'x', now: at(2000, 1, 2, 10) })).toBe(false);
    expect(album.photos.filter((p) => p.key === BDAY_PHOTO_KEY)).toHaveLength(1);
    // a missing album or thumb takes nothing
    expect(saveBirthdayPhoto(null, { thumb })).toBe(false);
    expect(saveBirthdayPhoto(createAlbum(memStorage()), { thumb: null })).toBe(false);
    expect(phrase('bday.photoSaved')).toBe('📸 Saved to your Album!');
    withOffWords(() => {
      expect(phrase('bday.photo')).toBe('My birthday 2026');
      expect(phrase('bday.photoSaved')).toBe('📸 Saved to your Album!');
    });
  });
});
