import { describe, it, expect } from 'vitest';
import { validPetName, goodNewPetName, safeRemoteName, generateRoomCode, codeHasRudeWord } from '../src/net.js';
import { CAT_NAMES, KIT_NAMES, LEGENDARY_NAMES, KITTYPET_NAMES } from '../src/straynames.js';
import { PREFIXES, CAT_PREFIXES, WARRIOR_SUFFIXES, RANK_SUFFIX, CLAN_SUFFIX, RIVAL_PREFIXES } from '../src/clanwords.js';
import { candidateStarNames, clanNameOf } from '../src/clannames.js';

// The wider name list (goodNewPetName) is substring-matched, so it must not
// catch any name the game itself uses or offers, nor ordinary cat names that
// hide one of its words (the Scunthorpe problem).

function builtInNames() {
  const names = new Set([...CAT_NAMES, ...KIT_NAMES, ...LEGENDARY_NAMES, ...KITTYPET_NAMES]);
  const prefixes = new Set([...PREFIXES, ...Object.values(CAT_PREFIXES), ...Object.values(RIVAL_PREFIXES).flat()]);
  for (const p of prefixes) {
    if (typeof p !== 'string') continue;
    names.add(p);
    names.add(p + CLAN_SUFFIX);
    for (const s of Object.values(RANK_SUFFIX)) names.add(p + s);
    for (const s of WARRIOR_SUFFIXES) names.add(p + s);
  }
  for (const n of [...CAT_NAMES, ...KIT_NAMES, ...LEGENDARY_NAMES]) {
    for (const have of [0, 2, 6]) names.add(clanNameOf(n, { have }));
  }
  for (let i = 0; i < 200; i++) for (const n of candidateStarNames(`seed-${i}`)) names.add(n);
  return [...names].filter((n) => typeof n === 'string');
}

describe('goodNewPetName: no built-in name is caught', () => {
  it('every built-in name that is a valid pet name is still a good new one', () => {
    const names = builtInNames();
    expect(names.length).toBeGreaterThan(200);
    const caught = names.filter((n) => validPetName(n) && !goodNewPetName(n));
    expect(caught).toEqual([]);
  });
  it('every star name the picker offers can be picked', () => {
    for (let i = 0; i < 200; i++) {
      for (const n of candidateStarNames(`seed-${i}`)) expect(goodNewPetName(n)).toBe(true);
    }
  });
  it('ordinary names that hide one of the words are fine', () => {
    for (const n of ['Thorny', 'Booboo', 'Swanky', 'Grape', 'Torpedo', 'Peacock', 'Dickens', 'Essex', 'Popcorn',
      'Mittens', 'Whiskers', 'Shadow', 'Pickles', 'Hippo', 'Kiki', 'Kitty', 'Therapist', 'Mossstar']) {
      expect(goodNewPetName(n)).toBe(true);
    }
  });
});

describe('goodNewPetName: what it adds', () => {
  it('turns down the new words, a contact handle spelled out, and everything validPetName does', () => {
    for (const n of ['Penis', 'Porn Star', 'Hitler Cat', 'Big Kkk', 'Snapchat Me', 'Www Cat', 'Http Cat', 'Discord Kitty',
      'Fuck', '<b>x</b>', 'x', '555-123-4567']) {
      expect(goodNewPetName(n)).toBe(false);
    }
  });
  it('a cat ALREADY named with a new word is not locked out (validPetName, which gates Host and Join, is unchanged)', () => {
    expect(validPetName('Pisstopher')).toBe(true);
    expect(goodNewPetName('Pisstopher')).toBe(false);
    // her friends see the fallback instead of the name
    expect(safeRemoteName('Pisstopher')).toBe('Mystery Cat');
  });
});

// Opus audit 2026-12-09: words split by a space or hyphen, stretched, or
// short ones that only count as a whole word, and rude room codes.
describe('goodNewPetName: spaced, hyphenated, stretched and whole words', () => {
  it('a word split by a space or a hyphen is still the word', () => {
    for (const n of ['Fu ck', 'Sh-it', 'Snap Chat', 'Tik Tok', 'Dis Cord', 'Big Fu-ck', 'What Sapp', 'Rob Lox']) {
      expect(goodNewPetName(n), n).toBe(false);
    }
  });
  it('the social-app names the old list missed', () => {
    for (const n of ['Insta', 'Insta Cat', 'Roblox', 'Youtube', 'Face Book', 'Twitch Kitty']) expect(goodNewPetName(n), n).toBe(false);
  });
  it('repeated letters do not hide a word', () => {
    for (const n of ['Fuuuck', 'Shiiit', 'Fuu-uck', 'Assss', 'Big Sexxx']) expect(goodNewPetName(n), n).toBe(false);
  });
  it('short words count as a whole word, spaced or not', () => {
    for (const n of ['Big Ass', 'Sex', 'Sexy Cat', 'Dick', 'S ex', 'Mr Boobs', 'Wtf']) expect(goodNewPetName(n), n).toBe(false);
  });
  it('a word across a space counts only where it starts a part of the name; short words only whole', () => {
    for (const n of ['Dash It', 'Grass', 'Essex', 'Sussex', 'Dickens', 'Peacock', 'Cocky', 'Assam', 'Classic', 'Mash Itty',
      'Kiki', 'Tiki Tok', 'Wise Xavier', 'Bass', 'Moss Ex', 'Grape', 'Cumin', 'Scrumptious', 'Robinstar', 'Instant', 'Twitchy']) {
      expect(goodNewPetName(n), n).toBe(true);
    }
  });
});

describe('room codes never spell a rude word', () => {
  it('codeHasRudeWord reads digits as the letters they look like', () => {
    for (const c of ['SEXABC', 'ABASSC', 'FUK234', 'A55BCD', 'S3XABC', 'ZZFUCK']) expect(codeHasRudeWord(c), c).toBe(true);
    for (const c of ['ABCDEF', 'K7P2QM', 'HJKMNP', '234689']) expect(codeHasRudeWord(c), c).toBe(false);
  });
  it('generateRoomCode draws again when a code spells one', () => {
    // in CODE_ALPHABET: A=0 B=1 C=2 D=3 E=4 F=5 S=15 X=20
    const bytes = [[15, 4, 20, 0, 1, 2, 0, 0, 0, 0, 0, 0], [0, 15, 15, 1, 2, 3, 0, 0, 0, 0, 0, 0]];
    const code = generateRoomCode(() => Uint8Array.from(bytes.shift() ?? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]));
    expect(code).toBe('ABCDEF');
    expect(bytes).toEqual([]); // both rude draws (SEXABC, ASSBCD) were thrown away
    for (let i = 0; i < 2000; i++) expect(codeHasRudeWord(generateRoomCode())).toBe(false);
  });
});
