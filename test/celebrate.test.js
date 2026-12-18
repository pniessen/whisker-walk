import { describe, it, expect } from 'vitest';
import { cardHtml, createUnlockCelebration } from '../src/game/celebrate.js';
import { SKILLS, unlockedSkills } from '../src/skills.js';
import { createProgression } from '../src/progression.js';
import { firstWalkSinceUpdate } from '../src/game/bornskills.js';
import { costTo } from '../src/catstats/stats.js';
import { readSource } from './helpers/readsrc.js';

// There is no jsdom in this project (see the plan's agent notes), so the DOM
// side is driven against a minimal element stand-in rather than a real
// document. That is enough to pin what actually matters here: the queue
// behaviour, and the fact that nothing reaches innerHTML unescaped.
function fakeMount() {
  const created = [];
  const doc = {
    createElement() {
      const el = {
        className: '', innerHTML: '', classes: [], removed: false,
        classList: { add: (c) => el.classes.push(c) },
        remove() { el.removed = true; mount.children = mount.children.filter((c) => c !== el); },
      };
      created.push(el);
      return el;
    },
  };
  const mount = {
    ownerDocument: doc,
    children: [],
    created,
    appendChild(el) { mount.children.push(el); },
  };
  return mount;
}

// Hand-rolled timer queue: run() fires everything due at or before `ms`.
function fakeTimers() {
  let now = 0;
  let nextId = 1;
  const pending = new Map();
  return {
    setTimer(fn, delay) {
      const id = nextId++;
      pending.set(id, { at: now + delay, fn });
      return id;
    },
    clearTimer(id) { pending.delete(id); },
    advance(ms) {
      now += ms;
      for (const [id, t] of [...pending].sort((a, b) => a[1].at - b[1].at)) {
        if (t.at <= now) {
          pending.delete(id);
          t.fn();
        }
      }
    },
    get count() { return pending.size; },
  };
}

const SKILL = SKILLS.find((s) => s.id === 'whisker-sense');

describe('cardHtml', () => {
  it('names the ability and shows its effect and completed feat', () => {
    const html = cardHtml(SKILL);
    expect(html).toContain(SKILL.name);
    expect(html).toContain(SKILL.effect);
    expect(html).toContain(SKILL.feat);
    expect(html).toContain('NEW ABILITY UNLOCKED');
  });

  it('renders every catalog entry without throwing', () => {
    for (const s of SKILLS) expect(cardHtml(s)).toContain(s.name);
  });

  it('escapes the name, effect and feat rather than interpolating them raw', () => {
    const html = cardHtml({
      name: '<img src=x onerror=alert(1)>',
      effect: '"quoted" & <b>bold</b>',
      feat: "it's <script>",
    });
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;img');
    expect(html).toContain('&amp;');
    expect(html).toContain('&#39;');
  });

  it('degrades to a generic name rather than printing undefined', () => {
    const html = cardHtml(null);
    expect(html).toContain('New ability');
    expect(html).not.toContain('undefined');
  });
});

describe('createUnlockCelebration', () => {
  it('mounts one card and tears it down again on its own', () => {
    const mount = fakeMount();
    const timers = fakeTimers();
    const c = createUnlockCelebration(mount, timers);
    c.show(SKILL);
    expect(mount.children).toHaveLength(1);
    expect(mount.children[0].className).toBe('skill-unlock');
    expect(mount.children[0].innerHTML).toContain(SKILL.name);
    timers.advance(3700);                 // hold elapsed → fade class
    expect(mount.created[0].classes).toContain('fade');
    timers.advance(1000);                 // fade elapsed → removed
    expect(mount.children).toHaveLength(0);
    expect(c.pending).toBe(0);
  });

  it('queues a second unlock instead of clobbering the first mid-read', () => {
    const mount = fakeMount();
    const timers = fakeTimers();
    const c = createUnlockCelebration(mount, timers);
    const [a, b] = SKILLS;
    c.show(a);
    c.show(b);
    expect(mount.children).toHaveLength(1);           // one at a time
    expect(mount.children[0].innerHTML).toContain(a.name);
    expect(c.pending).toBe(2);
    timers.advance(4400);
    expect(mount.children).toHaveLength(1);
    expect(mount.children[0].innerHTML).toContain(b.name);
    timers.advance(4400);
    expect(mount.children).toHaveLength(0);
  });

  it('ignores a null skill rather than mounting an empty card', () => {
    const mount = fakeMount();
    const c = createUnlockCelebration(mount, fakeTimers());
    c.show(null);
    c.show(undefined);
    expect(mount.children).toHaveLength(0);
    expect(c.pending).toBe(0);
  });

  it('dispose drops the queue, the card and every pending timer', () => {
    const mount = fakeMount();
    const timers = fakeTimers();
    const c = createUnlockCelebration(mount, timers);
    c.show(SKILLS[0]);
    c.show(SKILLS[1]);
    expect(timers.count).toBeGreaterThan(0);
    c.dispose();
    expect(mount.children).toHaveLength(0);
    expect(timers.count).toBe(0);
    expect(c.pending).toBe(0);
  });

  describe('skill announcement to screen readers', () => {
    // fakeHudRoot provides a minimal structure for testing aria-live regions
    function fakeHudRoot() {
      const created = [];
      const doc = {
        createElement(tag) {
          const el = {
            className: '', textContent: '', attrs: {}, removed: false,
            setAttribute(k, v) { el.attrs[k] = v; },
            remove() { el.removed = true; hudRoot.children = hudRoot.children.filter((c) => c !== el); },
          };
          created.push(el);
          return el;
        },
      };
      const hudRoot = {
        ownerDocument: doc,
        children: [],
        created,
        appendChild(el) { hudRoot.children.push(el); },
      };
      return hudRoot;
    }

    it('creates a live region before show() is called', () => {
      const mount = fakeMount();
      const hudRoot = fakeHudRoot();
      const c = createUnlockCelebration(mount, { hudRoot });
      expect(hudRoot.children).toHaveLength(1);
      expect(hudRoot.children[0].className).toBe('skill-announce');
      expect(hudRoot.children[0].attrs).toMatchObject({ role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
    });

    it('keeps the same live region node when showing skills', () => {
      const mount = fakeMount();
      const hudRoot = fakeHudRoot();
      const c = createUnlockCelebration(mount, { hudRoot });
      const announcementNode = hudRoot.children[0];
      c.show(SKILL);
      expect(hudRoot.children[0]).toBe(announcementNode);
      expect(hudRoot.children).toHaveLength(1);
    });

    it('sets the announcement text to the skill name and effect', () => {
      const mount = fakeMount();
      const hudRoot = fakeHudRoot();
      const c = createUnlockCelebration(mount, { hudRoot });
      c.show(SKILL);
      expect(hudRoot.children[0].textContent).toBe(`${SKILL.name}. ${SKILL.effect}`);
    });

    it('replaces the announcement text when showing a second skill', () => {
      const mount = fakeMount();
      const hudRoot = fakeHudRoot();
      const timers = fakeTimers();
      const c = createUnlockCelebration(mount, { hudRoot, ...timers });
      const [a, b] = SKILLS;
      c.show(a);
      c.show(b);
      expect(hudRoot.children[0].textContent).toBe(`${a.name}. ${a.effect}`);
      timers.advance(4400);
      expect(hudRoot.children[0].textContent).toBe(`${b.name}. ${b.effect}`);
      expect(hudRoot.children).toHaveLength(1);
    });

    it('removes the live region when disposed', () => {
      const mount = fakeMount();
      const hudRoot = fakeHudRoot();
      const c = createUnlockCelebration(mount, { hudRoot });
      expect(hudRoot.children).toHaveLength(1);
      c.dispose();
      expect(hudRoot.children).toHaveLength(0);
    });

    it('leaves no dangling elements when a celebration is disposed mid-queue', () => {
      const mount = fakeMount();
      const hudRoot = fakeHudRoot();
      const c = createUnlockCelebration(mount, { hudRoot });
      c.show(SKILLS[0]);
      c.show(SKILLS[1]);
      c.dispose();
      expect(mount.children).toHaveLength(0);
      expect(hudRoot.children).toHaveLength(0);
    });
  });
});

// ===========================================================================
// v18 Task 2.7 — the single-fire contract.
//
// walk.js's celebrateNewSkills cannot be imported (walk.js pulls in THREE and
// all four world builders), but its one interesting line can be, and that
// line IS the whole mechanism: it celebrates exactly what
// progression.recordSkillUnlocks(unlockedSkills(state)) returns. So that
// expression is driven here against the real progression and skills modules,
// with the card queue hung off it — as close to the running game as this
// suite can get without a browser.
// ===========================================================================
describe('unlock celebration single-fire contract', () => {
  function fakeStorage() {
    const map = new Map();
    return {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
    };
  }

  // Exactly walk.js's celebrateNewSkills body, minus the fx burst and the
  // fanfare (neither of which can double-fire independently of `added`).
  function celebrate(progression, cards) {
    const added = progression.recordSkillUnlocks(unlockedSkills(progression.state));
    for (const id of added) cards.push(id);
    return added;
  }

  // A cat is born with the skills her stars already reach: write those first, then earn more by growing.
  const born = (storage = fakeStorage()) => {
    const progression = createProgression(storage);
    celebrate(progression, []);
    return progression;
  };
  // The tabby's Agility starts at 2 stars: grow it to `stars`.
  const growAgility = (progression, stars) => {
    const rec = progression.state.catStats.tabby;
    rec.grow.agility = costTo(stars) - costTo(2);
  };

  it('fires once for an ability, and not again on any later check that walk', () => {
    const progression = born();
    const cards = [];
    growAgility(progression, 2.9);
    expect(celebrate(progression, cards)).toEqual([]);
    // The third star opens it.
    growAgility(progression, 3);
    expect(celebrate(progression, cards)).toEqual(['tightrope-tail']);
    // Every subsequent discovery this walk re-checks. None may re-fire.
    for (let i = 0; i < 10; i++) expect(celebrate(progression, cards)).toEqual([]);
    expect(cards).toEqual(['tightrope-tail']);
  });

  it('endWalk\'s own check cannot double-fire what already celebrated mid-walk', () => {
    const progression = born();
    const cards = [];
    growAgility(progression, 3);
    celebrate(progression, cards);          // mid-walk, off the discovery bus
    celebrate(progression, cards);          // endWalk, same helper
    expect(cards).toEqual(['tightrope-tail']);
  });

  it('persists exactly once, and never celebrates again on the next walk', () => {
    const storage = fakeStorage();
    const cards = [];
    const first = born(storage);
    growAgility(first, 3);
    celebrate(first, cards);
    expect(first.state.skills).toContain('tightrope-tail');
    // A fresh session loading the same save: the ability is already earned,
    // so the very first check of the next walk must stay silent.
    const next = createProgression(storage);
    expect(next.state.skills).toContain('tightrope-tail');
    expect(celebrate(next, cards)).toEqual([]);
    expect(cards).toEqual(['tightrope-tail']);
  });

  it('fires once per ability when two complete on the same check', () => {
    const progression = born();
    const cards = [];
    growAgility(progression, 4);
    const added = celebrate(progression, cards);
    expect(added).toContain('sure-claws');
    expect(added).toContain('tightrope-tail');
    expect(added).not.toContain('long-leap'); // a trial skill waits for its trial
    expect(cards).toHaveLength(new Set(cards).size); // no duplicates
    expect(celebrate(progression, cards)).toEqual([]);
  });

  it('a skill another cat already holds is still new, once, to the cat she walks', () => {
    const progression = born();
    const cards = [];
    progression.state.unlocked.cats.push('calico');
    progression.state.equipped.cat = 'calico'; // born with Spring Paws and Twitchy Nose, as the tabby is
    expect(celebrate(progression, cards)).toContain('spring-paws');
    expect(celebrate(progression, cards)).toEqual([]);
    expect(new Set(progression.state.skills).size).toBe(progression.state.skills.length);
  });

  it('queues one card per newly unlocked ability, in order, one at a time', () => {
    const progression = createProgression(fakeStorage());
    const mount = fakeMount();
    const timers = fakeTimers();
    const c = createUnlockCelebration(mount, timers);
    for (let i = 0; i < 40; i++) progression.recordFeat('mischief');
    const byId = new Map(SKILLS.map((s) => [s.id, s]));
    // (the tabby's star-earned skills are written at load now, so name two she has not earned yet)
    const added = progression.recordSkillUnlocks(['charmer', 'big-swat']);
    for (const id of added) c.show(byId.get(id));
    expect(added.length).toBeGreaterThanOrEqual(2);
    expect(c.pending).toBe(added.length);
    expect(mount.children).toHaveLength(1);
    expect(mount.children[0].innerHTML).toContain(byId.get(added[0]).name);
    timers.advance(4400);
    expect(mount.children[0].innerHTML).toContain(byId.get(added[1]).name);
  });

  it('once her born skills are written, nothing more produces a card', () => {
    const progression = born();
    const before = [...progression.state.skills];
    const cards = [];
    for (let i = 0; i < 20; i++) expect(celebrate(progression, cards)).toEqual([]);
    expect(cards).toEqual([]);
    expect(progression.state.skills).toEqual(before);
  });
});

describe('who is told once about her cat’s stars (src/game/bornskills.js)', () => {
  const at = (since, walks, last) => ({ catStatsSince: since, walks, streak: { last, count: 1 } });
  it('a child who walked before the update, until she finishes a walk', () => {
    expect(firstWalkSinceUpdate(at('2126-12-04', { park: 3 }, '2026-12-03'))).toBe(true);
    expect(firstWalkSinceUpdate(at('2126-12-04', { park: 3 }, null))).toBe(true); // walks from before streaks
    expect(firstWalkSinceUpdate(at('2126-12-04', { park: 4 }, '2026-12-04'))).toBe(false);
    expect(firstWalkSinceUpdate(at('2126-12-04', { park: 4 }, '2027-01-02'))).toBe(false);
  });
  it('never a new player, and never a save not converted', () => {
    expect(firstWalkSinceUpdate(at('2126-12-04', { park: 0 }, null))).toBe(false);
    expect(firstWalkSinceUpdate(at('2026-12-03', { park: 3 }, '2026-12-01'))).toBe(false);
    expect(firstWalkSinceUpdate(at(null, { park: 3 }, null))).toBe(false);
  });
});

// The phone card (playtester: messages take a quarter of the screen). The card is shrunk only inside the phone media query, so desktop and the
// iPad read the very same base rules as before.
describe('the skill card on a phone (src/style.css)', () => {
  const css = readSource('src/style.css');
  // every top-level @media block, with its brace-matched body; `base` is the CSS outside them
  const blocks = [];
  let base = '';
  for (let i = 0; i < css.length;) {
    if (css.startsWith('@media', i)) {
      const open = css.indexOf('{', i);
      let depth = 0, j = open;
      for (; j < css.length; j++) { if (css[j] === '{') depth++; else if (css[j] === '}' && --depth === 0) break; }
      blocks.push({ query: css.slice(i + 6, open).trim(), body: css.slice(open + 1, j) });
      i = j + 1;
    } else { base += css[i]; i++; }
  }
  const skillRules = (text) => text.split('\n').filter((l) => /\.skill-unlock/.test(l)).join('\n');
  const phone = blocks.find((b) => b.query === '(max-width: 480px)' && b.body.includes('html:not(.phone) .skill-unlock-kicker, html:not(.phone) .skill-unlock-feat { display: none; }'));

  it('keeps the base (desktop and iPad) rules as they were', () => {
    const rules = skillRules(base) + base.slice(base.indexOf('.skill-unlock {'), base.indexOf('@keyframes skill-unlock-pop'));
    expect(rules).toContain('position: fixed; top: 18%; left: 50%; transform: translateX(-50%);');
    expect(rules).toContain('padding: 14px 26px; text-align: center;');
    expect(rules).toContain('.skill-unlock-name { font-size: 1.5rem; font-weight: 700; color: #fff; margin-top: 4px; }');
    expect(rules).not.toMatch(/display:\s*none/);
    expect(rules).not.toMatch(/left: 4px/);
  });

  it('puts the small card inside the same max-width: 480px query as the old phone rules', () => {
    expect(phone).toBeTruthy();
    expect(phone.body).toMatch(/\.skill-unlock \{ left: 4px; right: 4px; transform: none/);
    expect(phone.body).toContain('html:not(.phone) .skill-unlock { top: 26%; }');
  });

  it('gives the numbers one owner: the narrow block sets top, padding, radius and margins only for html:not(.phone); the phone sheet sets them for html.phone', () => {
    const shared = phone.body.replace(/html:not\(\.phone\)[^{]*\{[^}]*\}/g, '').slice(phone.body.indexOf('Playtester: messages'));
    expect(shared).not.toMatch(/\btop:|padding:|border-radius:|box-shadow:|margin:|display: none/);
    expect(phone.body.slice(phone.body.indexOf("*/")).match(/html:not\(\.phone\)[^{]*\{[^}]*\}/g).length).toBe(4);
    const sheet = readSource('../src/ui/phonehud.css');
    expect(sheet).toContain('html.phone .skill-unlock { top: 22% !important; }');
    expect(sheet).toContain('padding: 5px 12px !important; border-radius: 14px !important;');
  });

  it('keeps the card text at 14 px or more and lets the effect wrap (never cut)', () => {
    const mine = phone.body.slice(phone.body.indexOf('Playtester: messages'));
    const sizes = [...mine.matchAll(/font-size:\s*([\d.]+)px/g)].map((m) => Number(m[1]));
    expect(sizes.length).toBeGreaterThan(0);
    for (const px of sizes) expect(px).toBeGreaterThanOrEqual(14);
    expect(mine).not.toMatch(/overflow:\s*hidden|text-overflow|line-clamp|white-space:\s*nowrap/);
  });

  it('still stills the card for reduced motion', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce) { .skill-unlock-inner { animation: none; } }');
  });

  it('shows one card at a time, and holds the queue behind a story moment', () => {
    const mount = fakeMount();
    let busy = true;
    const t = fakeTimers();
    const c = createUnlockCelebration(mount, { ...t, held: () => busy });
    c.show(SKILLS[0]);
    c.show(SKILLS[1]);
    expect(mount.children).toHaveLength(0);
    busy = false;
    t.advance(800);
    expect(mount.children).toHaveLength(1);
    expect(c.pending).toBe(2);
  });
});
