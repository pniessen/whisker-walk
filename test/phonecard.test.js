// ON A PHONE (play-check, 2026-12-04): the welcome card sat right on the tip bubble, and the job box cut the job's own line off ("A squirrel stole the picnic san...").
// The card now opens under whatever message is up (the bubble, a toast), and the box's heading wraps.
import './helpers/jobtools.js';
import { describe, it, expect, beforeEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import { createStoryCard } from '../src/ui/storycard.js';
import { createJobBox } from '../src/jobs/jobbox.js';

const box = (top, height) => ({ getBoundingClientRect: () => ({ top, height, bottom: top + height, width: height ? 300 : 0 }) });
function page(messages) {
  const el = () => ({ style: {}, children: [], appendChild(c) { this.children.push(c); }, setAttribute() {}, addEventListener() {}, remove() {}, classList: { add() {}, remove() {}, contains: () => false }, set textContent(t) { this.text = t; this.children = []; }, get textContent() { return this.text ?? ''; } });
  return {
    body: el(), documentElement: { classList: { contains: () => false } }, createElement: el, getElementById: () => null, addEventListener() {}, removeEventListener() {},
    querySelector: () => null,
    querySelectorAll: (sel) => (sel === '#hud-hint:not(.hidden), #hud-toasts > *' ? messages() : []),
  };
}
const progression = { state: { park: undefined, walks: {} } };
const card = (win, messages) => createStoryCard({ doc: page(messages), win, place: 'park', progression, touch: true, jobCard: true, job: null, nav: null });
const PORTRAIT = { innerWidth: 375, innerHeight: 812 }, LANDSCAPE = { innerWidth: 812, innerHeight: 375 };

describe('the welcome card on a phone', () => {
  it('opens under the tip bubble and the toast below it', () => {
    const c = card(PORTRAIT, () => [box(148, 48), box(256, 23)]);
    expect(c.isOpen()).toBe(true);
    expect(parseFloat(c.els.card.style.top)).toBeGreaterThanOrEqual(279 + 4);
    c.dispose();
  });
  it('moves down when a message comes after it, and does not jump back up when the message goes', () => {
    let up = [];
    const c = card(PORTRAIT, () => up);
    expect(c.els.card.style.top).toBe('14%');
    up = [box(148, 48)];
    c.update(0.5);
    const top = parseFloat(c.els.card.style.top);
    expect(top).toBeGreaterThanOrEqual(200);
    up = [];
    c.update(0.5);
    expect(parseFloat(c.els.card.style.top)).toBe(top);
    c.dispose();
  });
  it('on its side it stays on the screen: the card scrolls in what is left', () => {
    const c = card(LANDSCAPE, () => [box(96, 44)]);
    const top = parseFloat(c.els.card.style.top);
    expect(top).toBeGreaterThanOrEqual(144);
    expect(top + parseFloat(c.els.card.style.maxHeight)).toBeLessThanOrEqual(375);
    Object.assign(c.els.card, { scrollHeight: 300, clientHeight: 200 }); // a card longer than the room left
    c.update(0.1);
    expect(c.els.card.style.pointerEvents).toBe('auto'); // so it can be scrolled
    c.dispose();
  });
  it('a message at the foot of the screen does not move it, and a desktop is left alone', () => {
    const low = card(PORTRAIT, () => [box(700, 40)]);
    expect(low.els.card.style.top).toBe('14%');
    low.dispose();
    const desk = card({ innerWidth: 1280, innerHeight: 800 }, () => [box(148, 48)]);
    expect(desk.els.card.style.top).toBe('22%');
    desk.dispose();
  });
});

describe('the job box on a phone', () => {
  it('shows the whole of the job\'s line: it wraps instead of ending in an ellipsis', () => {
    const styles = [];
    const hud = { children: [], appendChild(c) { this.children.push(c); }, querySelector: () => null, classList: { add() {}, remove() {} } };
    const mk = () => ({ classList: { add() {}, remove() {} }, setAttribute() {}, addEventListener() {}, remove() {} });
    hud.ownerDocument = { createElement: mk, getElementById: () => null, head: { appendChild: (s) => styles.push(s) } };
    createJobBox(hud);
    const css = styles[0].textContent;
    expect(css).not.toMatch(/\.job-head[^{]*\{[^}]*nowrap/);
    expect(css).not.toMatch(/\.job-head[^{]*\{[^}]*ellipsis/);
    expect(css).toMatch(/html\.phone \.hud-job, body\.touch-mode \.hud-job \{[^}]*max-width: 220px/); // no wider than before: it stays clear of the toasts and the map
  });
});
