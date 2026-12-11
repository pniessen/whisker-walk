// Help choosing on the pick card (src/ui/pickhelp.js, a lazy chunk): the questions point at real differences,
// every pickable crew can come out, only pickable ones are suggested, and the start-up hook is wired.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { QUESTIONS, suggestFor } from '../src/ui/pickhelp.js';
import { LINES } from '../src/ui/pickhelpwords.js';
import { pickableClans } from '../src/clanhomes.js';
import { renderClanMomentHtml, clanPickerModel, PICK_ATTR } from '../src/ui/clanpicker.js';
import { phrase, hasPhrase } from '../src/clanphrases.js';
import { withOffWords } from './helpers/offwords.js';
import { readHome } from './helpers/readsrc.js';

const combos = (n) => [...Array(2 ** n).keys()].map((i) => [...Array(n)].map((_, k) => ((i >> k) & 1 ? 'b' : 'a')));

describe('the quick questions', () => {
  it('can end on every pickable crew', () => {
    const got = new Set(combos(QUESTIONS.length).map((a) => suggestFor(a, pickableClans())));
    expect([...got].sort()).toEqual([...pickableClans()].sort());
  });
  it('only ever suggest a pickable crew', () => {
    const some = ['river', 'moor'];
    for (const a of combos(QUESTIONS.length)) expect(some).toContain(suggestFor(a, some));
    expect(suggestFor(['a', 'a', 'a'], [])).toBeNull();
  });
  it('is the same answer for the same answers', () => {
    expect(suggestFor(['a', 'b', 'a'], pickableClans())).toBe(suggestFor(['a', 'b', 'a'], pickableClans()));
  });
  it('has a line for every question and answer, in both word sets', () => {
    const ids = QUESTIONS.flatMap((q) => [`pickhelp.q.${q.id}`, `pickhelp.q.${q.id}.a`, `pickhelp.q.${q.id}.b`]);
    for (const id of ids) expect(Object.hasOwn(LINES, id)).toBe(true);
  });
});

describe('the card', () => {
  it('has an empty help slot for the lazy chunk, only when she has no crew yet', () => {
    const m = clanPickerModel({ clanPick: { mine: null } });
    expect(renderClanMomentHtml(m, 'Robin')).toContain('join-moment-help');
    expect(renderClanMomentHtml(clanPickerModel({ clanPick: { mine: 'woods' } }), 'Robin')).not.toContain('join-moment-help');
  });
  it('the Join button on a suggestion is a pick button (it carries the same attribute as a card)', () => {
    expect(readFileSync('src/ui/pickhelp.js', 'utf8')).toContain('${PICK_ATTR}="${escapeHtml(id)}"');
    expect(PICK_ATTR).toMatch(/^data-.+-pick$/);
  });
  it('homebase loads the chunk when the card opens and hands it the real model', () => {
    const src = readHome();
    expect(src).toMatch(/import\('\.\/pickhelp\.js'\)\.then\(\(m\) => \{[^}]*m\.mountPickHelp\(mel, clanPickerModel\(progression\.state\)\)/);
    expect(src).not.toMatch(/^import .*pickhelp/m);
  });
  it('the words read the same through phrase() once the chunk has joined the table', async () => {
    await import('../src/ui/pickhelp.js');
    expect(hasPhrase('pickhelp.fit')).toBe(true);
    expect(phrase('pickhelp.fit', 'River Crew')).toBe("You'd fit in with River Crew!");
    withOffWords(() => expect(phrase('pickhelp.sniffing')).toBe('Sniff, sniff...'));
  });
});
