// The word checks behind a pet name and a room code (net.js re-exports the
// name ones). Names show on other children's screens, so a NEW name is
// checked hard (goodNewPetName); an old name keeps working online
// (validPetName, which gates Host and Join) and only shows as a fallback.

// Minimal, lowercase-substring-matched blocklist. Intentionally short —
// this is a basic profanity gate, not a moderation system.
const NAME_BLOCKLIST = ['fuck', 'shit', 'bitch', 'asshole', 'nigger', 'faggot', 'cunt', 'whore', 'slut', 'nazi'];

// More words a NEW name may not contain, and that a remote name is not shown
// with. Kept out of validPetName on purpose: a cat already named with one of
// them keeps working online, so no child is locked out by this list; only her
// friends see "Mystery Cat". Substring-matched like NAME_BLOCKLIST, so every
// word here was checked against ordinary names: words hiding inside real ones
// (Thorny, Booboo, Swanky, Grape, Torpedo, Essex, Peacock, Dickens) are in
// WHOLE_WORDS instead. test/namesafety.test.js runs every built-in name through it.
const NEW_NAME_BLOCKLIST = [
  'piss', 'penis', 'vagina', 'porn', 'dildo', 'jizz', 'bollock', 'twat', 'retard', 'hitler', 'kkk', 'nigga', 'dickhead',
  'bastard',
  // a way to reach someone, spelled out in letters (a URL or a handle cannot
  // get past validPetName's letters-only rule, but these words can)
  'http', 'www', 'snapchat', 'discord', 'instagram', 'whatsapp', 'tiktok', 'roblox', 'youtube', 'facebook',
  'twitter', 'telegram', 'skype', 'reddit', 'gmail', 'hotmail',
];

// Words that hide inside real names, so they count only as a whole word
// ("Big Ass", not "Grass"; "Sex", not "Essex"; "Insta", not "Robinstar").
const WHOLE_WORDS = [
  'ass', 'arse', 'sex', 'sexy', 'dick', 'dicks', 'cock', 'cocks', 'tits', 'titty', 'boob', 'boobs', 'cum', 'wank',
  'rape', 'fag', 'fuk', 'fuc', 'fck', 'wtf', 'stfu', 'kys', 'nude', 'nudes', 'naked', 'kik', 'insta', 'twitch',
];

// Each letter may repeat, so "Fuuuck" and "Shiiit" are the words they spell.
const stretch = (/** @type {string} */ w) => w.replace(/./g, '$&+');
const ALL_WORDS = [...NAME_BLOCKLIST, ...NEW_NAME_BLOCKLIST];
const STARTS = ALL_WORDS.map((w) => new RegExp('^' + stretch(w)));
const ANYWHERE = ALL_WORDS.map((w) => new RegExp(stretch(w)));
const WHOLE = WHOLE_WORDS.map((w) => new RegExp('^' + stretch(w) + '$'));

/** @param {unknown} name @returns {boolean} */
export function validPetName(name) {
  if (typeof name !== 'string') return false;
  if (!/^[A-Za-z][A-Za-z -]{1,15}$/.test(name)) return false;
  const lower = name.toLowerCase();
  return !NAME_BLOCKLIST.some((bad) => lower.includes(bad));
}

// Does a lowercased name hide a word? Anywhere in it ("Shiiity"); across a
// space or hyphen when the word starts a part of the name ("Fu ck", "Snap
// Chat", but not "Dash It"); or as a whole part, or parts run together ("Big
// Ass", "S ex").
function hidesWord(/** @type {string} */ lower) {
  if (ANYWHERE.some((re) => re.test(lower))) return true;
  const parts = lower.split(/[ -]+/).filter(Boolean);
  for (let i = 0; i < parts.length; i++) {
    const rest = parts.slice(i).join('');
    if (STARTS.some((re) => re.test(rest))) return true;
    for (let j = i + 1; j <= parts.length; j++) {
      const run = parts.slice(i, j).join('');
      if (WHOLE.some((re) => re.test(run))) return true;
    }
  }
  return false;
}

// A name a child may pick for her own cat now: validPetName and none of the
// words above, however spaced, hyphenated or stretched.
/** @param {unknown} name @returns {boolean} */
export function goodNewPetName(name) {
  return validPetName(name) && !hidesWord(String(name).toLowerCase());
}

// Room codes are random letters and digits; some spell a word. A digit is read
// as the letter it looks like (A55 is ASS). No I, O or L can appear in a code.
const CODE_WORDS = ['SEX', 'ASS', 'FUK', 'FUC', 'FCK', 'FUCK', 'CUNT', 'CUM', 'FAG', 'KKK', 'XXX', 'TWAT', 'WANK',
  'KYS', 'WTF', 'STFU', 'SUCK', 'PUSSY', 'DYKE', 'SPAZ', 'TARD', 'NUDE', 'TURD', 'BUTT', 'NGGA', 'NGGR', 'SHT', 'PNS'];
const DIGIT_LOOKS = '--ZEASGTBG'; // 2 is Z, 3 is E, ... 9 is G

/** @param {string} code */
export function codeHasRudeWord(code) {
  const read = String(code).toUpperCase().replace(/[2-9]/g, (d) => DIGIT_LOOKS[Number(d)]);
  return CODE_WORDS.some((w) => read.includes(w));
}
