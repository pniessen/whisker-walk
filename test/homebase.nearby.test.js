import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { memoryStorage } from './helpers/storage.js';

// Nearby one-tap joining on the home base: the rows in Play together, the
// card over home and its place among the other cards, the Join route with and
// without a cat name, the host's line, and nothing at all outside the app.
// Driven through createHomeBase over a no-DOM stand-in, with the real
// game/nearby.js between a fake app bridge and a fake `rooms`.
vi.mock('../src/thumbnails.js', () => ({ fillFoundThumbs: () => {}, menuThumbnails: () => ({ cats: {}, accessories: {} }) }));
vi.mock('../src/ui/catstage.js', () => ({ createCatStage: () => ({ setVisible() {} }) }));
const dressingMock = vi.hoisted(() => ({ opts: null, ui: { builder: null } }));
vi.mock('../src/ui/dressingroomview.js', () => ({
  createDressingRoom: (opts) => {
    dressingMock.opts = opts;
    dressingMock.ui = { builder: null };
    return {
      html: ({ headerHtml, startHtml, extrasHtml }) => `<header>${headerHtml}</header>${extrasHtml ?? ''}${startHtml}`,
      placesHtml: () => '<div class="dr-where"></div>',
      closeWardrobe() {}, afterRender() {}, handleClick() { return false; }, clearPreview() {},
      handleInput() { return false; }, captureFocus() { return null; }, restoreFocus() {}, startAllowed() { return true; },
      get ui() { return dressingMock.ui; },
    };
  },
}));

const { createHomeBase } = await import('../src/ui/homebase.js');
const { createProgression } = await import('../src/progression.js');
const { createNearby, NEARBY_OPTED_KEY } = await import('../src/game/nearby.js');

const memStorage = (initial) => memoryStorage(initial, { expose: 'map' });

function fakeEl(doc) {
  const el = {
    ownerDocument: doc, className: '', innerHTML: '', textContent: '', id: '', type: '',
    children: [], listeners: {}, attrs: {}, style: {}, removed: false, classes: new Set(),
    setAttribute(k, v) { el.attrs[k] = v; },
    appendChild(c) { el.children.push(c); c.parent = el; },
    append(...cs) { for (const c of cs) el.appendChild(c); },
    addEventListener(t, f) { el.listeners[t] = f; },
    remove() { el.removed = true; if (el.parent) el.parent.children = el.parent.children.filter((c) => c !== el); },
    querySelector() { return null; },
    focus: vi.fn(),
    after(c) { doc.body.appendChild(c); },
    getBoundingClientRect() { return { left: 0, top: 0, width: 300, height: 200, bottom: 200 }; },
  };
  el.classList = {
    add: (c) => el.classes.add(c), remove: (c) => el.classes.delete(c), contains: (c) => el.classes.has(c),
  };
  return el;
}
function fakeDocument() {
  const doc = { defaultView: { innerWidth: 375, innerHeight: 812 } };
  doc.createElement = () => fakeEl(doc);
  doc.docListeners = [];
  doc.addEventListener = (t, f, o) => { doc.docListeners.push({ t, f, o }); };
  doc.removeEventListener = (t, f) => { doc.docListeners = doc.docListeners.filter((l) => !(l.t === t && l.f === f)); };
  doc.body = fakeEl(doc);
  doc.root = fakeEl(doc);
  doc.root.classList.add('hidden');
  doc.getElementById = (id) => (id === 'homebase' ? doc.root : null);
  return doc;
}

let doc;
let store;
beforeEach(() => {
  vi.useFakeTimers();
  doc = fakeDocument();
  globalThis.document = doc;
  store = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, writable: true,
    value: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
  });
});
afterEach(() => {
  vi.useRealTimers();
  delete globalThis.document;
  delete globalThis.localStorage;
});

const settings = { get: () => null, set() {}, all: () => ({ volume: 1, musicVolume: 1, quality: 'auto' }) };
const JOINED = (code) => ({ code, roster: [{ playerId: 'a', petName: 'Robin' }], isHost: false, pair: false, starting: false, hosted: false });
const HOSTED = { code: 'ABCDEF', roster: [{ playerId: 'me', petName: 'Mittens' }], isHost: true, pair: false, starting: false, hosted: true };

function fakeRooms({ joinOk = true } = {}) {
  let state = null;
  const handlers = [];
  const rooms = {
    available: true,
    getState: () => state,
    onChange: (fn) => handlers.push(fn),
    set(next) { state = next; for (const fn of handlers) fn(); },
    join: vi.fn(async (code) => {
      if (!joinOk) return { ok: false };
      rooms.set(JOINED(code));
      return { ok: true, code };
    }),
    host: vi.fn(async () => { rooms.set(HOSTED); return { ok: true, code: 'ABCDEF' }; }),
  };
  return rooms;
}

// app: in the app (a bridge) or not. opted: Play together was opened on an
// earlier launch. name: the cat's online name, or none.
// online: put online by choice (cloudsync.js's onlineAllowed). Left out, it is
// the real rule's name half: online exactly when a walking name is saved.
function setup({ app = true, opted = true, name = 'Mittens', joinOk = true, greeted = true, state, colonySync = null, online } = {}) {
  const progression = createProgression(memStorage());
  if (name) progression.state.petName = name;
  if (state) state(progression.state);
  const rooms = fakeRooms({ joinOk });
  const sent = [];
  const storage = memStorage(opted ? { [NEARBY_OPTED_KEY]: '1' } : {});
  const nearby = createNearby({
    bridge: app ? { postMessage: (m) => sent.push(m) } : null,
    storage, rooms, getName: () => progression.state.petName,
    onlineAllowed: () => online ?? (typeof progression.state.petName === 'string' && progression.state.petName.length > 0),
  });
  const toasts = [];
  const onCardsClosed = vi.fn();
  const hb = createHomeBase({ progression, album: { photos: [] }, onStartWalk: () => {}, rooms, sync: null, cloud: null, settings, onSettingsChange: () => {}, onVisitDen: () => {}, colonySync, myId: 'me', toast: (t) => toasts.push(t), onCelebrate: () => {}, onCardsClosed, nearby });
  hb.show();
  if (greeted) hb.showVisit({ milestone: null, visits: 2 });
  return { progression, hb, rooms, nearby, sent, storage, toasts, onCardsClosed };
}
const openSheet = (id) => dressingMock.opts.onOpenSheet(id);
const html = () => doc.root.innerHTML;
const found = (...list) => ({ rooms: list.map(([code, name]) => ({ code, name })) });
// the same object is handed on as the event's target, so a test can see what the handler did to its button
const tap = (target) => doc.root.listeners.click({ target: Object.assign(target, { id: target.id ?? '', dataset: target.dataset ?? {}, closest: () => null }) });
const card = () => doc.body.children.find((c) => c.id === 'nearby-card');
const moment = () => doc.body.children.find((c) => c.id === 'clan-moment');
// the card's pieces: card > [line, code line, row > [join, later]]
const cardLine = () => card().children[0].children[0].textContent;
const cardCode = () => card().children[0].children[1].textContent;
const cardJoin = () => card().children[0].children[2].children[0];
const cardLater = () => card().children[0].children[2].children[1];
const ops = (sent) => sent.map((m) => m.op);
const woodsOpened = (st) => { st.walks.neighborhood = 2; };

describe('outside the app (Safari, desktop, Android): no bridge', () => {
  it('Play together is exactly what it was', () => {
    const plain = (() => {
      const progression = createProgression(memStorage());
      progression.state.petName = 'Mittens';
      const hb = createHomeBase({ progression, album: { photos: [] }, onStartWalk: () => {}, rooms: fakeRooms(), sync: null, cloud: null, settings, onSettingsChange: () => {}, onVisitDen: () => {}, colonySync: null, myId: 'me', toast: () => {} });
      hb.show();
      openSheet('together');
      return html();
    })();
    doc = fakeDocument(); globalThis.document = doc;
    const { nearby, sent, storage } = setup({ app: false, opted: false });
    openSheet('together');
    expect(html()).toBe(plain);
    expect(html()).not.toContain('wt-nearby');
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(html()).toBe(plain);
    expect(card()).toBeUndefined();
    expect(sent).toEqual([]);
    expect(storage.map.size).toBe(0);
  });
  it('the room is exactly what it was', () => {
    const { rooms } = setup({ app: false });
    openSheet('together');
    rooms.set(HOSTED);
    expect(html()).toContain('Room ABCDEF');
    expect(html()).not.toContain('Nearby cats');
  });
  it('a home base made without the option at all still works', () => {
    const progression = createProgression(memStorage());
    const hb = createHomeBase({ progression, album: { photos: [] }, onStartWalk: () => {}, rooms: fakeRooms(), sync: null, cloud: null, settings, onSettingsChange: () => {}, onVisitDen: () => {}, colonySync: null, myId: 'me', toast: () => {} });
    hb.show();
    hb.showVisit({ milestone: null, visits: 2 });
    openSheet('together');
    hb.hide();
    expect(card()).toBeUndefined();
  });
});

describe('the first-use gate, from the home base', () => {
  it('a child who only ever plays alone causes no message, on home, the Menu or a walk', () => {
    const { hb, sent, storage } = setup({ opted: false });
    openSheet('menu');
    openSheet('journal');
    openSheet(null);
    hb.hide();
    hb.show();
    expect(sent).toEqual([]);
    expect(storage.getItem(NEARBY_OPTED_KEY)).toBe(null);
  });
  it('opening Play together is the moment: remembered on the device, and looking starts', () => {
    const { sent, storage } = setup({ opted: false });
    openSheet('together');
    expect(storage.getItem(NEARBY_OPTED_KEY)).toBe('1');
    expect(sent).toEqual([{ op: 'browse' }]);
  });
  it('the flag is not in the save', () => {
    const { progression } = setup({ opted: false });
    openSheet('together');
    expect(JSON.stringify(progression.state)).not.toContain('nearby');
  });
  it('on a later launch looking starts with the home screen, and stops for a walk', () => {
    const { hb, sent } = setup({ opted: true });
    expect(ops(sent)).toEqual(['browse']);
    hb.hide(); // a walk starts
    expect(ops(sent)).toEqual(['browse', 'stopBrowsing']);
    hb.show(); // home again
    expect(ops(sent)).toEqual(['browse', 'stopBrowsing', 'browse']);
  });
  it('looking pauses on the other sheets and comes back on Play together and on home', () => {
    const { sent } = setup();
    openSheet('menu');
    expect(ops(sent)).toEqual(['browse', 'stopBrowsing']);
    openSheet('together');
    expect(ops(sent)).toEqual(['browse', 'stopBrowsing', 'browse']);
    openSheet(null);
    expect(ops(sent)).toEqual(['browse', 'stopBrowsing', 'browse']);
  });
});

// 2026-11-17: the search also waits for the device to be put online by
// choice. With no walking name and no linked cloud save, opening Play
// together shows the name box and nothing goes on the local network.
describe('a fresh device: not online yet, so no search', () => {
  it('opening Play together sends the app nothing, and she reads the usual first line', () => {
    const { hb, sent } = setup({ opted: false, name: null });
    openSheet('together');
    expect(sent).toEqual([]);
    expect(html()).toContain('First, pick your friend name:');
    expect(html()).not.toContain('wt-nearby-row');
    openSheet(null);
    openSheet('menu');
    hb.hide();
    hb.show();
    openSheet('together');
    expect(sent).toEqual([]);
  });
  it('a report that arrives anyway draws no row and no card', () => {
    const { nearby, sent } = setup({ name: null });
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(card()).toBeUndefined();
    openSheet('together');
    expect(html()).not.toContain('data-nearby-code');
    expect(sent).toEqual([]);
  });
  it('Host with no name leads to the name box with the words there already are, and still sends nothing', async () => {
    const { sent, rooms } = setup({ opted: false, name: null });
    openSheet('together');
    await tap({ id: 'wt-host' });
    expect(rooms.host).not.toHaveBeenCalled();
    expect(html()).toContain('You need a friend name before you can play together. Type one here and click Save:');
    expect(sent).toEqual([]);
  });
  it('saving a walking name on Play together is what starts the search', async () => {
    const { sent, progression } = setup({ opted: false, name: null });
    openSheet('together');
    expect(sent).toEqual([]);
    doc.root.querySelector = (sel) => (sel === '#wt-petname-input' ? { value: 'Mittens' } : null);
    await tap({ id: 'wt-petname-save' });
    expect(progression.state.petName).toBe('Mittens');
    expect(sent).toEqual([{ op: 'browse' }]);
  });
  it('and when the name is gone again (Delete my online data) the search stops at the next render', () => {
    const { sent, progression } = setup();
    expect(sent).toEqual([{ op: 'browse' }]);
    progression.state.petName = null;
    openSheet('together');
    expect(sent).toEqual([{ op: 'browse' }, { op: 'stopBrowsing' }]);
  });
});

describe('the rows in Play together', () => {
  it('none found: no row, and no "searching" either', () => {
    setup();
    openSheet('together');
    const h = html();
    expect(h).toContain('id="wt-nearby"');
    expect(h).not.toContain('wt-nearby-row');
    expect(h).not.toMatch(/search|looking/i);
  });
  it('one row per room, under the two choices and above the Friends, with a big Join that carries the code', () => {
    const { nearby } = setup();
    nearby.receive(found(['WXYZ23', 'Robin'], ['QRST23', 'Tiger Lily']));
    openSheet('together');
    const h = html();
    expect(h.match(/class="wt-nearby-row"/g)).toHaveLength(2);
    expect(h).toContain('<b>Robin</b> is exploring nearby');
    expect(h).toContain('<b>Tiger Lily</b> is exploring nearby');
    // a name on the air can be anyone's: the code is there to check against the host's screen
    expect(h).toContain('<span class="wt-nearby-code">Room WXYZ23: check it&#39;s the code on their screen</span>');
    expect(h).toContain('<span class="wt-nearby-code">Room QRST23: check it&#39;s the code on their screen</span>');
    expect(h).toContain('<button class="primary wt-nearby-join" data-nearby-code="WXYZ23">Join</button>');
    expect(h.indexOf('wt-nearby-row')).toBeGreaterThan(h.indexOf('id="wt-host"'));
    expect(h.indexOf('wt-nearby-row')).toBeGreaterThan(h.indexOf('id="wt-join-open"'));
    expect(h.indexOf('wt-nearby-row')).toBeLessThan(h.indexOf('>Friends</h3>'));
  });
  it('a room that appears or goes while the sheet is open changes only the rows (a half-typed code is kept)', () => {
    const { nearby } = setup();
    openSheet('together');
    const before = html();
    const slot = { innerHTML: '' };
    doc.root.querySelector = (sel) => (sel === '#wt-nearby' ? slot : null);
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(slot.innerHTML).toContain('<b>Robin</b> is exploring nearby');
    expect(html()).toBe(before); // the sheet itself was not redrawn
    nearby.receive(found());
    expect(slot.innerHTML).toBe('');
  });
  it('a name the module let through is still checked: never markup, never shown', () => {
    const { nearby } = setup();
    nearby.rooms = () => [{ code: 'WXYZ23', name: '<img src=x onerror=alert(1)>' }];
    openSheet('together');
    expect(html()).not.toContain('<img src=x');
    expect(html()).not.toContain('&lt;img src=x');
    expect(html()).toContain('<b>Mystery Cat</b> is exploring nearby');
  });
  it('Join with a name set calls the existing join with that code, and the room shows', async () => {
    const { nearby, rooms } = setup();
    nearby.receive(found(['WXYZ23', 'Robin']));
    openSheet('together');
    const btn = { dataset: { nearbyCode: 'WXYZ23' }, disabled: false };
    await tap(btn);
    expect(rooms.join).toHaveBeenCalledTimes(1);
    expect(rooms.join).toHaveBeenCalledWith('WXYZ23');
    expect(btn.disabled).toBe(true); // a second tap can't send a second join
    expect(html()).toContain('Room WXYZ23');
    expect(html()).not.toContain('wt-nearby-row');
  });
  it('Join with no name does not join: it says a name is needed and puts her in the name box', async () => {
    // no walking name, yet online by choice: a device with a linked cloud save
    const { nearby, rooms } = setup({ name: null, online: true });
    nearby.receive(found(['WXYZ23', 'Robin']));
    openSheet('together');
    expect(html()).toContain('data-nearby-code="WXYZ23">Join</button>'); // not disabled: it has somewhere to take her
    const nameBox = { focus: vi.fn() };
    doc.root.querySelector = (sel) => (sel === '#wt-petname-input' ? nameBox : null);
    await tap({ dataset: { nearbyCode: 'WXYZ23' } });
    expect(rooms.join).not.toHaveBeenCalled();
    expect(html()).toContain('You need a friend name before you can play together');
    expect(html().indexOf('You need a friend name')).toBeGreaterThan(-1);
    expect(html().indexOf('You need a friend name')).toBeLessThan(html().indexOf('id="wt-petname-input"'));
    expect(nameBox.focus).toHaveBeenCalled();
    expect(html()).toContain('wt-nearby-row'); // the row waits for her
  });
  it('once she has a name the line is gone and Join joins', async () => {
    const { nearby, rooms, progression } = setup({ name: null, online: true });
    nearby.receive(found(['WXYZ23', 'Robin']));
    openSheet('together');
    await tap({ dataset: { nearbyCode: 'WXYZ23' } });
    doc.root.querySelector = (sel) => (sel === '#wt-petname-input' ? { value: 'Mittens' } : null);
    await tap({ id: 'wt-petname-save' });
    expect(progression.state.petName).toBe('Mittens');
    expect(html()).not.toContain('You need a friend name before');
    await tap({ dataset: { nearbyCode: 'WXYZ23' } });
    expect(rooms.join).toHaveBeenCalledWith('WXYZ23');
  });
  it('a join that fails says so and opens the room-code box to try', async () => {
    const { nearby } = setup({ joinOk: false });
    nearby.receive(found(['WXYZ23', 'Robin']));
    openSheet('together');
    await tap({ dataset: { nearbyCode: 'WXYZ23' } });
    expect(html()).toContain('Could not join that room');
    expect(html()).toContain('id="wt-join-code"');
  });
  it('the typed code still works beside the rows', async () => {
    const { nearby, rooms } = setup();
    nearby.receive(found(['WXYZ23', 'Robin']));
    openSheet('together');
    doc.root.querySelector = (sel) => (sel === '#wt-join-code' ? { value: 'qrst 23' } : null);
    await tap({ id: 'wt-join' });
    expect(rooms.join).toHaveBeenCalledWith('QRST23');
  });
});

describe('the hosting child', () => {
  it('sees one new line in the room while the room can be found', async () => {
    const { sent } = setup();
    openSheet('together');
    await tap({ id: 'wt-host' });
    expect(sent.at(-1)).toEqual({ op: 'advertise', code: 'ABCDEF', name: 'Mittens' });
    expect(html()).toContain('Room ABCDEF');
    expect(html()).toContain('Nearby cats can join with one tap');
  });
  it('and not once Start is pressed', async () => {
    const { rooms, sent } = setup();
    openSheet('together');
    await tap({ id: 'wt-host' });
    rooms.set({ ...HOSTED, starting: true });
    expect(sent.at(-1)).toEqual({ op: 'stopAdvertising' });
    expect(html()).not.toContain('Nearby cats');
  });
  it('a child who joined sees no such line', () => {
    const { rooms } = setup();
    openSheet('together');
    rooms.set(JOINED('WXYZ23'));
    expect(html()).toContain('Room WXYZ23');
    expect(html()).not.toContain('Nearby cats');
  });
  it('tapping Host counts as the first use too', async () => {
    const { nearby } = setup({ opted: false });
    const noted = vi.spyOn(nearby, 'noteOptIn');
    openSheet('together');
    noted.mockClear();
    await tap({ id: 'wt-host' });
    expect(noted).toHaveBeenCalled();
  });
});

describe('the card over home', () => {
  it('"<Name> is starting a walk nearby. Join?" with Join and Not now', () => {
    const { nearby } = setup();
    expect(card()).toBeUndefined();
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(card()).toBeTruthy();
    expect(cardLine()).toBe('Robin is exploring nearby. Join?');
    expect(cardCode()).toBe("Room WXYZ23: check it's the code on their screen");
    expect(cardJoin().textContent).toBe('Join');
    expect(cardLater().textContent).toBe('Not now');
  });
  it('the name is set as text, never as markup, and only a good pet name is shown at all', () => {
    const { nearby } = setup();
    nearby.cardRoom = () => ({ code: 'WXYZ23', name: '<b>x</b>' });
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(card().innerHTML).toBe('');
    expect(cardLine()).toBe('Mystery Cat is exploring nearby. Join?');
  });
  it('only one, however many rooms there are', () => {
    const { nearby } = setup();
    nearby.receive(found(['WXYZ23', 'Robin'], ['QRST23', 'Tiger']));
    nearby.receive(found(['WXYZ23', 'Robin'], ['QRST23', 'Tiger'], ['LMNOPQ', 'Smudge']));
    expect(doc.body.children.filter((c) => c.id === 'nearby-card')).toHaveLength(1);
    expect(cardLine()).toContain('Robin');
  });
  it('goes when the room goes', () => {
    const { nearby } = setup();
    nearby.receive(found(['WXYZ23', 'Robin']));
    nearby.receive(found());
    expect(card()).toBeUndefined();
  });
  it('"Not now" hides that room\'s card until a new room appears', () => {
    const { nearby } = setup();
    nearby.receive(found(['WXYZ23', 'Robin']));
    cardLater().listeners.click();
    expect(card()).toBeUndefined();
    nearby.receive(found());
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(card()).toBeUndefined();
    nearby.receive(found(['WXYZ23', 'Robin'], ['QRST23', 'Robin']));
    expect(cardLine()).toBe('Robin is exploring nearby. Join?');
  });
  it('Escape is "Not now"', () => {
    const { nearby } = setup();
    nearby.receive(found(['WXYZ23', 'Robin']));
    card().listeners.keydown({ key: 'Escape' });
    expect(card()).toBeUndefined();
    expect(nearby.cardRoom()).toBe(null);
  });
  it('Join joins with that code and lands in the room on Play together', async () => {
    const { nearby, rooms } = setup();
    nearby.receive(found(['WXYZ23', 'Robin']));
    await cardJoin().listeners.click();
    expect(rooms.join).toHaveBeenCalledWith('WXYZ23');
    expect(card()).toBeUndefined();
    expect(html()).toContain('data-sheet="together"');
    expect(html()).toContain('Room WXYZ23');
  });
  it('a second tap on Join while the first is on its way does nothing', async () => {
    const { nearby, rooms } = setup();
    nearby.receive(found(['WXYZ23', 'Robin']));
    const join = cardJoin();
    const first = join.listeners.click();
    join.listeners.click();
    await first;
    expect(rooms.join).toHaveBeenCalledTimes(1);
  });
  it('Join with no name: no join, Play together opens with the line and the name box', async () => {
    // no walking name, yet online by choice: a device with a linked cloud save
    const { nearby, rooms } = setup({ name: null, online: true });
    nearby.receive(found(['WXYZ23', 'Robin']));
    const nameBox = { focus: vi.fn() };
    doc.root.querySelector = (sel) => (sel === '#wt-petname-input' ? nameBox : null);
    await cardJoin().listeners.click();
    expect(rooms.join).not.toHaveBeenCalled();
    expect(card()).toBeUndefined();
    expect(html()).toContain('data-sheet="together"');
    expect(html()).toContain('You need a friend name before you can play together');
    expect(html()).toContain('data-nearby-code="WXYZ23"');
    expect(nameBox.focus).toHaveBeenCalled();
  });
  it('a join that fails says so on Play together, and that room does not ask again', async () => {
    const { nearby } = setup({ joinOk: false });
    nearby.receive(found(['WXYZ23', 'Robin']));
    await cardJoin().listeners.click();
    expect(html()).toContain('data-sheet="together"');
    expect(html()).toContain('Could not join that room');
    openSheet(null);
    expect(card()).toBeUndefined();
  });
});

describe('the card never stacks, and always gives way', () => {
  it('not under the boot splash: it waits for the greeting', () => {
    const { nearby, hb } = setup({ greeted: false });
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(card()).toBeUndefined();
    hb.showVisit({ milestone: null, visits: 2 });
    expect(card()).toBeTruthy();
  });
  it('not over a sheet; it comes up when she is back on the cat', () => {
    const { nearby } = setup();
    openSheet('together');
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(card()).toBeUndefined();
    openSheet(null);
    expect(card()).toBeTruthy();
    openSheet('menu');
    expect(card()).toBeUndefined();
  });
  it('not over the cat builder', () => {
    const { nearby } = setup();
    dressingMock.ui.builder = {};
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(card()).toBeUndefined();
  });
  it('not while a room is pending', () => {
    const { nearby, rooms } = setup();
    nearby.receive(found(['WXYZ23', 'Robin']));
    rooms.set(JOINED('QRST23'));
    expect(card()).toBeUndefined();
  });
  it('yields to a walk: gone without being dismissed, and back when home is', () => {
    const { nearby, hb } = setup();
    nearby.receive(found(['WXYZ23', 'Robin']));
    hb.hide();
    expect(card()).toBeUndefined();
    hb.show();
    expect(card()).toBeUndefined(); // looking has only just started again
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(card()).toBeTruthy();
  });
  it('nothing goes up over a walk', () => {
    const { nearby, hb } = setup();
    hb.hide();
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(card()).toBeUndefined();
  });
  it('waits for the news card, and shows when it is dismissed', () => {
    const { nearby, hb } = setup();
    expect(hb.showNews('<button id="colony-news-ok">ok</button>', null)).toBe(true);
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(card()).toBeUndefined();
    const news = doc.body.children.find((c) => c.id === 'colony-news');
    news.listeners.click({ target: { id: 'colony-news-ok' } });
    expect(card()).toBeTruthy();
  });
  it('steps aside for the news card (not dismissed) and comes back after it', () => {
    const { nearby, hb } = setup();
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(hb.showNews('<button id="colony-news-ok">ok</button>', null)).toBe(true);
    expect(card()).toBeUndefined();
    expect(doc.body.children.filter((c) => !c.removed && (c.id === 'colony-news' || c.id === 'nearby-card'))).toHaveLength(1);
    doc.body.children.find((c) => c.id === 'colony-news').listeners.click({ target: { id: 'colony-news-ok' } });
    expect(card()).toBeTruthy();
  });
  it('steps aside for the farewell notice, which is never refused because of it', () => {
    const { nearby, hb } = setup();
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(hb.showNotice('Bye Rosa')).toBe(true);
    expect(card()).toBeUndefined();
    const notice = doc.body.children.find((c) => c.id === 'home-notice');
    notice.children[0].children[1].listeners.click();
    expect(card()).toBeTruthy();
  });
  it('the clan moment goes first, and the card follows its "Not yet"', () => {
    const { nearby, hb } = setup({ greeted: false, state: woodsOpened });
    nearby.receive(found(['WXYZ23', 'Robin']));
    hb.showVisit({ milestone: null, visits: 2 });
    expect(moment()).toBeTruthy();
    expect(card()).toBeUndefined();
    moment().listeners.click({ target: { closest: (sel) => (sel === '.join-moment-later' ? {} : null) } });
    expect(moment()).toBeUndefined();
    expect(card()).toBeTruthy();
  });
  it('"Not now" lets the cards that waited behind it go up', () => {
    const { nearby, onCardsClosed } = setup();
    nearby.receive(found(['WXYZ23', 'Robin']));
    onCardsClosed.mockClear();
    cardLater().listeners.click();
    expect(onCardsClosed).toHaveBeenCalledTimes(1); // main.js shows unread news from here
  });
  it('a visit celebration goes first: no card while it is up, whatever arrives', () => {
    const { nearby, hb, progression } = setup({ greeted: false });
    nearby.receive(found(['WXYZ23', 'Robin']));
    const visit = progression.recordVisit(); // visit 1 is a milestone
    expect(hb.showVisit(visit, { onClosed: () => {} })).toBe(true);
    expect(hb.visitOpen()).toBe(true);
    expect(card()).toBeUndefined();
    nearby.receive(found(['WXYZ23', 'Robin'], ['QRST23', 'Tiger']));
    expect(card()).toBeUndefined();
  });
  it('Enter does not start a walk from under the card', () => {
    const { nearby } = setup();
    const start = { disabled: false, click: vi.fn() };
    doc.root.querySelector = (sel) => (sel === '#btn-start' ? start : null);
    nearby.receive(found(['WXYZ23', 'Robin']));
    const e = { key: 'Enter', repeat: false, preventDefault: vi.fn() };
    for (const l of doc.docListeners.filter((x) => x.t === 'keydown')) l.f(e);
    expect(start.click).not.toHaveBeenCalled();
  });
});

describe('pad layers: the nearby card', () => {
  it('carries data-pad-layer', () => {
    const { nearby } = setup();
    nearby.receive(found(['WXYZ23', 'Robin']));
    expect(card().attrs['data-pad-layer']).toBe('');
  });
});
