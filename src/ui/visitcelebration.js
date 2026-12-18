// Visit celebrations: the little moment that greets a player on a milestone
// visit (1, 5, 10, 20, ...). Three styles, all with confetti and a prize:
//   A  a dimmed full card with a present to open ("Open it!" -> "Yay!")
//   B  a small banner that fades by itself and never blocks Start
//   C  the cat "speaks" in a bubble, hands over a present, then lets go
//
// Like src/game/celebrate.js this is DOM plumbing around a pure, exported,
// escaped string function (celebrationHtml). The mount and the timers are
// injected so a test can drive it. It never touches progression or the save:
// wearing / granting is the caller's job via onOpen / onWear / onClose.

import { escapeHtml } from '../game/util.js'; import { deco } from '../cues.js';
import { confettiCount } from '../visits.js';
import { note } from '../diagnostics.js';

const B_HOLD_MS = 5000;
const FADE_MS = 700;
const C_REVEAL_HOLD_MS = 3000;
const C_CYCLE_HOLD_MS = 6000; // long enough to read and tap "Wear it"
// A after "Open it!": the dimmer lets go (CSS) and the card goes by itself, so
// one tap on Start is enough. The cycle-back A matches the cycle-back C.
const A_REVEAL_HOLD_MS = 4000;
const A_CYCLE_HOLD_MS = 6000;

const CONFETTI_COLORS = ['#ff8fb1', deco('#f2c14e', '#ff8a3d'), '#7ee2a0', '#7fc4ff', '#c79bff', '#ffffff'];

// 1st, 2nd, 3rd, 4th ... 11th, 12th, 13th, 21st, 101st, 111th.
export function ordinal(n) {
  const v = Math.abs(Math.trunc(Number(n) || 0));
  const last2 = v % 100;
  let suffix = 'th';
  if (last2 < 11 || last2 > 13) {
    const last = v % 10;
    if (last === 1) suffix = 'st';
    else if (last === 2) suffix = 'nd';
    else if (last === 3) suffix = 'rd';
  }
  return `${v}${suffix}`;
}

// "a" or "an" by the first letter, so "an Admiral Hat" works if one is added.
// Plural names ("Star Sunglasses", "Golden Paw Booties") take no article: ''.
export function article(name) {
  const n = String(name ?? '').trim();
  if (/s$/i.test(n) && !/ss$/i.test(n)) return '';
  return /^[aeiou]/i.test(n) ? 'an' : 'a';
}

function aName(name) {
  const n = String(name ?? 'surprise');
  const a = article(n);
  return a ? `${a} ${n}` : n;
}

export function confettiHtml(visit, rng = Math.random, countOverride) {
  const count = countOverride ?? confettiCount(visit);
  let out = '<div class="visit-confetti" aria-hidden="true">';
  for (let i = 0; i < count; i++) {
    const left = (rng() * 100).toFixed(1);
    const delay = (rng() * 1.6).toFixed(2);
    const dur = (2.6 + rng() * 2).toFixed(2);
    const color = CONFETTI_COLORS[Math.floor(rng() * CONFETTI_COLORS.length) % CONFETTI_COLORS.length];
    out += `<i style="left:${left}%;animation-delay:${delay}s;animation-duration:${dur}s;background:${color}"></i>`;
  }
  return `${out}</div>`;
}

// The inner markup of the card for one stage: 'start' (what shows first) or
// 'revealed' (after the present is opened). Cycle-backs have no present, so
// they only ever use 'start'. Pure and escaped.
export function celebrationHtml(milestone, { petName, stage = 'start', thumb } = /** @type {any} */ ({})) {
  const m = milestone || {};
  const n = Number(m.visit) || 0;
  const prize = m.prize || {};
  const isNew = prize.isNew !== false;
  const name = escapeHtml(prize.name ?? 'surprise');
  const cat = escapeHtml(petName || 'Your cat');
  const style = m.style || 'A';
  const prizeShow = thumb
    ? `<img class="visit-cel-thumb" src="${escapeHtml(thumb)}" alt="${name}">`
    : `<div class="visit-cel-prize">${name}</div>`;
  const itsLine = `It's ${escapeHtml(aName(prize.name))}!`;
  const wear = '<button class="visit-cel-btn secondary" data-vc="wear">Wear it</button>';
  const yay = '<button class="visit-cel-btn" data-vc="done">Yay!</button>';

  if (style === 'B') {
    if (isNew) {
      return `<div class="visit-cel-card"><div class="visit-cel-title">Your ${ordinal(n)} visit!</div>
        <div class="visit-cel-line">${cat} got ${escapeHtml(aName(prize.name))}. It's already on!</div></div>`;
    }
    return `<div class="visit-cel-card"><div class="visit-cel-title">Your ${ordinal(n)} visit!</div>
      <div class="visit-cel-line">Remember your ${name}? You looked great in it!</div>${wear}</div>`;
  }

  if (style === 'C') {
    let bubble;
    if (!isNew) bubble = `You came back for your ${ordinal(n)} visit! Remember this? You looked great in it!`;
    else if (stage === 'revealed') bubble = `${itsLine}`;
    else if (n === 1) bubble = 'Hi! This is our first visit together. I found something for you…';
    else bubble = `You came back! This is our ${ordinal(n)} visit. I found something for you…`;
    // The hero cat wears the prize itself, so C never shows a thumbnail.
    let body = `<div class="visit-cel-bubble">${bubble}</div>`;
    if (!isNew) body += `<div class="visit-cel-side"><div class="visit-cel-prize">${name}</div>${wear}${yay}</div>`;
    else if (stage !== 'revealed') body += '<button class="visit-cel-gift" data-vc="open" aria-label="Open the present">🎁</button>';
    return `<div class="visit-cel-card">${body}</div>`;
  }

  // Style A
  if (!isNew) {
    return `<div class="visit-cel-card"><div class="visit-cel-title">Your ${ordinal(n)} visit!</div>
      <div class="visit-cel-line">Remember this? You looked great in it!</div>
      ${prizeShow}${wear}${yay}</div>`;
  }
  if (stage === 'revealed') {
    return `<div class="visit-cel-card"><div class="visit-cel-title">Your ${ordinal(n)} visit!</div>
      <div class="visit-cel-line">${itsLine}</div>
      ${prizeShow}${yay}</div>`;
  }
  return `<div class="visit-cel-card"><div class="visit-cel-title">Your ${ordinal(n)} visit!</div>
    <div class="visit-cel-line">You've come back ${n} times!</div>
    <button class="visit-cel-btn gift" data-vc="open">🎁 Open it!</button></div>`;
}

const REVEAL_LOCK_MS = 500;
const GIFT_SIZE = 56; // px, matches .visit-cel-gift

function safe(fn, ...args) {
  try { fn(...args); } catch (err) { console.warn('visit celebration callback failed', err); note('ui', err); }
}

export function createVisitCelebration(/** @type {HTMLElement} */ mount, {
  onOpen = () => {}, onWear = () => {}, onClose = () => {},
  setTimer = setTimeout, clearTimer = clearTimeout, rng = Math.random,
} = /** @type {any} */ ({})) {
  let root = /** @type {HTMLElement | null} */ (null);
  let card = /** @type {HTMLElement | null} */ (null);
  let current = /** @type {{ milestone: { style: string, visit: number, prize: { id: string } }, petName: string | undefined, thumb: string | undefined, anchor: unknown, opened: boolean, locked: boolean, hold: number | null } | null} */ (null);
  let timers = /** @type {unknown[]} */ ([]);
  // Put away (setAway) while a sheet, the wardrobe or the builder covers
  // home: hidden, its timers stopped, and back as it was when home returns.
  let away = false;
  // Style C is placed in screen coordinates next to the cat's stage, but the
  // home page scrolls: re-measure on every scroll (capture, so a scrolling
  // panel counts as well as the window) and on resize, or the bubble and the
  // present are left behind while the cat moves.
  let follow = /** @type {{ view: Window, fn: () => void } | null} */ (null);
  // The element that had focus when the card opened, to restore on close.
  let savedFocus = /** @type {Element | null} */ (null);

  function stopFollowing() {
    if (!follow) return;
    follow.view.removeEventListener?.('scroll', follow.fn, { capture: true });
    follow.view.removeEventListener?.('resize', follow.fn);
    follow = null;
  }

  function startFollowing(anchor) {
    const view = mount.ownerDocument?.defaultView;
    if (!view?.addEventListener) return;
    const fn = () => { if (card) place(anchor); };
    view.addEventListener('scroll', fn, { capture: true, passive: true });
    view.addEventListener('resize', fn, { passive: true });
    follow = { view, fn };
  }

  function clearTimers() {
    for (const t of timers) clearTimer(t);
    timers = [];
  }

  function restoreFocus() {
    const doc = mount.ownerDocument;
    const active = doc?.activeElement;
    if (!active || !root) return;
    // Only restore if focus is still on the card, body, or nothing.
    // If the user moved focus elsewhere, leave it alone.
    const isOnCard = root.contains?.(active);
    const isOnBody = active === doc?.body;
    const isOnNothing = active === doc?.documentElement;
    if (!isOnCard && !isOnBody && !isOnNothing) return;
    // Try to restore to the saved element if it is still in the page.
    if (savedFocus && doc?.contains?.(savedFocus)) {
      try { /** @type {HTMLElement | null} */ (savedFocus)?.focus?.({ preventScroll: true }); } catch { /* focus is a nicety */ }
      return;
    }
    // Fall back to #btn-start if the saved element is gone.
    try { doc?.querySelector?.('#btn-start')?.focus?.({ preventScroll: true }); } catch { /* focus is a nicety */ }
  }

  function teardown() {
    clearTimers();
    stopFollowing();
    restoreFocus();
    if (root) root.remove();
    root = null;
    card = null;
    current = null;
    away = false;
    savedFocus = null;
  }

  function finish(reason) {
    if (!root) return;
    teardown();
    safe(onClose, reason);
  }

  function fadeThenClose(holdMs) {
    if (current) current.hold = holdMs; // what setAway re-arms on the way back
    timers.push(setTimer(() => {
      if (root) root.classList.add('fade');
      timers.push(setTimer(() => finish('done'), FADE_MS));
    }, holdMs));
  }

  function focusButton(sel) {
    try { card?.querySelector?.(sel)?.focus?.(); } catch { /* focus is a nicety */ }
  }

  function setCard(stage) {
    const thumb = /** @type {NonNullable<typeof current>} */ (current).milestone.style === 'C' ? undefined : /** @type {NonNullable<typeof current>} */ (current).thumb;
    /** @type {NonNullable<typeof card>} */ (card).innerHTML = celebrationHtml(/** @type {NonNullable<typeof current>} */ (current).milestone, { petName: /** @type {NonNullable<typeof current>} */ (current).petName, stage, thumb });
  }

  // Style C hangs next to the cat. anchor is an Element or a () => DOMRect.
  function place(anchor) {
    const view = mount.ownerDocument?.defaultView;
    const vw = view?.innerWidth || 375;
    const vh = view?.innerHeight || 812;
    let rect = /** @type {{ width: number, left: number, top: number, height: number, bottom: number } | null | undefined} */ (null);
    try {
      rect = typeof anchor === 'function' ? anchor() : anchor?.getBoundingClientRect?.();
    } catch { rect = null; }
    // The wrap covers the anchor (the cat's stage); CSS lays the bubble out
    // along its top-right and the present/actions down its right edge.
    let left; let top; let width; let height;
    if (rect && rect.width > 0) {
      left = rect.left; top = rect.top; width = rect.width; height = rect.height || rect.bottom - rect.top;
    } else {
      left = 12; top = vh * 0.12; width = vw - 24; height = 220; // upper third
    }
    left = Math.max(0, Math.min(left, vw - 1));
    width = Math.max(1, Math.min(width, vw - left));
    // No floor on top: once the page scrolls the cat up past the screen's
    // edge the bubble goes with it rather than sticking at 0. A tall stage
    // that starts on screen is still cut at the bottom edge.
    height = Math.max(1, top >= 0 ? Math.min(height, vh - top) : height);
    const bubbleW = Math.min(width, Math.max(180, Math.floor(width * 0.58)));
    const giftX = Math.max(0, Math.round(width - 12 - GIFT_SIZE));
    /** @type {NonNullable<typeof card>} */ (card).classList.add('anchored');
    if (/** @type {NonNullable<typeof card>} */ (card).style) {
      /** @type {NonNullable<typeof card>} */ (card).style.cssText = `left:${Math.round(left)}px;top:${Math.round(top)}px;width:${Math.round(width)}px;height:${Math.round(height)}px;--vc-bubble-w:${bubbleW}px;--vc-gift-x:${giftX}px`;
    }
  }

  function handleClick(ev) {
    if (!root || !current) return;
    const btn = ev?.target?.closest ? /** @type {HTMLElement} */ (ev.target).closest('[data-vc]') : null;
    const action = /** @type {HTMLElement | null} */ (btn)?.dataset?.vc;
    const { milestone } = current;
    if (action === 'open' && !current.opened) {
      current.opened = true;
      // "Yay!" lands under the finger after the re-render; swallow the second
      // tap of a double-tap.
      current.locked = true;
      timers.push(setTimer(() => { if (current) current.locked = false; }, REVEAL_LOCK_MS));
      if (milestone.style === 'C') fadeThenClose(C_REVEAL_HOLD_MS);
      else if (milestone.style === 'A') fadeThenClose(A_REVEAL_HOLD_MS);
      safe(onOpen, milestone);
      if (!root) return; // onOpen may have closed us
      setCard('revealed');
      root.classList.add('revealed');
      // The dimmer no longer blocks (style.css), so A is not modal any more.
      if (milestone.style === 'A') root.setAttribute?.('aria-modal', 'false');
      if (current.thumb && milestone.style !== 'C') {
        const burst = mount.ownerDocument.createElement('div');
        burst.innerHTML = confettiHtml(milestone.visit, rng, 30);
        root.appendChild(burst);
      }
      focusButton('[data-vc="done"]');
    } else if (action === 'wear') {
      safe(onWear, milestone.prize.id);
    } else if (action === 'done') {
      if (current.locked) return;
      finish('done');
    }
  }

  return {
    show(milestone, { petName, anchor, thumb } = /** @type {any} */ ({})) {
      if (root || !milestone) return false;
      const style = ['A', 'B', 'C'].includes(milestone.style) ? milestone.style : 'A';
      const m = { ...milestone, style };
      const isNew = m.prize?.isNew !== false;
      const doc = mount.ownerDocument;
      savedFocus = /** @type {Element | null} */ (doc?.activeElement ?? null);
      current = { milestone: m, petName, thumb, anchor, opened: false, locked: false, hold: null };
      root = doc.createElement('div');
      root.className = `visit-cel style-${style.toLowerCase()}${isNew ? '' : ' cycle'}`;
      // Every style shows buttons (open, Wear, Yay), and this root sits on body outside #homebase: the pad can only reach them if it is a layer.
      root.setAttribute?.('data-pad-layer', '');
      if (style === 'A') {
        root.setAttribute?.('role', 'dialog');
        // Only the unopened present is modal; a cycle-back A never blocks.
        root.setAttribute?.('aria-modal', isNew ? 'true' : 'false');
        root.setAttribute?.('aria-label', `Visit ${m.visit}`);
      } else {
        root.setAttribute?.('role', 'status');
      }
      root.innerHTML = (style === 'A' ? '<div class="visit-cel-dim"></div>' : '') + confettiHtml(m.visit, rng);
      card = doc.createElement('div');
      card.className = 'visit-cel-wrap';
      root.appendChild(card);
      root.addEventListener('click', handleClick);
      setCard('start');
      if (style === 'C') { place(anchor); startFollowing(anchor); }
      mount.appendChild(root);

      // Timers are armed before any callback runs, so a throwing callback
      // can never leave a card that never goes away.
      if (style === 'B') fadeThenClose(B_HOLD_MS);
      else if (!isNew && style === 'C') fadeThenClose(C_CYCLE_HOLD_MS);
      else if (!isNew && style === 'A') fadeThenClose(A_CYCLE_HOLD_MS);
      if (style === 'B' || !isNew) {
        current.opened = true;
        // A cycle-back has no present: the card itself is the reveal. main
        // must not wear anything when prize.isNew is false.
        safe(onOpen, m);
      } else {
        focusButton('[data-vc="open"]');
      }
      return true;
    },
    close(reason = 'done') {
      finish(reason === 'walk' ? 'walk' : 'done');
    },
    isOpen() { return !!root; },
    // A present is up and not opened yet (the home screen's "next thing" line
    // says so), and the way to open it from there: the same as its own button.
    hasPresent() { return !!root && !!current && !current.opened; },
    openPresent() {
      if (!root || !current || current.opened) return false;
      handleClick({ target: { closest: () => ({ dataset: { vc: 'open' } }) } });
      return true;
    },
    // Up and in view (not put away).
    isShowing() { return !!root && !away; },
    // setAway(true): hide it, stopping its timers, so a hold cannot run out
    // unseen; nothing closes and nothing is worn or marked. setAway(false):
    // back, with its hold started again in full.
    setAway(on) {
      const want = !!on && !!root;
      if (want === away) return;
      away = want;
      if (!root) return;
      if (away) {
        clearTimers();
        /** @type {NonNullable<typeof current>} */ (current).locked = false;
        root.classList.remove('fade');
        root.classList.add('away');
        return;
      }
      root.classList.remove('away');
      if (/** @type {NonNullable<typeof current>} */ (current).hold !== null) fadeThenClose(/** @type {NonNullable<typeof current>} */ (current).hold);
      if (/** @type {NonNullable<typeof current>} */ (current).milestone.style === 'C') place(/** @type {NonNullable<typeof current>} */ (current).anchor);
    },
  };
}
