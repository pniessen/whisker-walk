// A small record of what went wrong, for a grown-up to read.
//
// On a child's iPad a console.warn goes nowhere, so the failures that matter
// (a frame that throws, the graphics lost, a save or a room that failed) are
// also noted here, and the perf readout (ui/perfhud.js) shows the last few.
//
// It stays on this device, in memory. (The crash log, src/crashlog.js, may
// keep a sanitised copy of the last few on this device, and sends one only
// while "Send play and speed reports" is on: see docs/PRIVACY.md and docs/telemetry.md.)
// An entry keeps only the kind, a short message and where it came from (the
// script's file name and line, never a full URL), so no pet name, room code
// or query string can end up in it. Repeats of the same failure collapse
// into one entry with a count, so a throw every frame cannot push everything
// else out. Every call is wrapped: noting a failure must never be a second
// failure.
//
// Beside the failures it keeps the renderer's memory counts read at each walk
// end (geometries, textures, shader programs: numbers only), in a small ring
// of their own so a reading can never push a failure out. They stay in
// memory like everything else here: never stored, never sent.

/** @typedef {import('./types/net.js').Diagnostics} Diagnostics */
/** @typedef {import('./types/net.js').DiagnosticsOptions} DiagnosticsOptions */
/** @typedef {import('./types/net.js').DiagEntry} DiagEntry */
/** @typedef {import('./types/net.js').DiagWhere} DiagWhere */
/** @typedef {import('./types/net.js').DiagSink} DiagSink */
/** @typedef {import('./types/net.js').RendererInfo} RendererInfo */
/** @typedef {import('./types/net.js').ErrorTarget} ErrorTarget */

export const DIAG_CAPACITY = 30;
export const DIAG_MESSAGE_MAX = 140;
export const DIAG_MEMORY_CAPACITY = 5;
export const CRUMB_CAPACITY = 8;
export const TRACK_EARLY = 60;

const count = (n) => (Number.isFinite(n) ? n : 0);

// A parser's message quotes the text it choked on, and for a damaged save that text is the save (a cat's name).
// So a SyntaxError keeps its name and, when the message ends with one, the position: nothing else of the message.
// The engines' wordings are listed for a bare string (window 'error', a rejected message) that does not say SyntaxError.
const PARSER_TEXT = /\bSyntaxError\b|JSON Parse error|JSON\.parse:|is not valid JSON|JSON at position \d/;
const PARSER_AT = / at (position \d+|line \d+ column \d+)(?: \(line \d+ column \d+\)| of the JSON data)?$/;
/** @param {string} text @returns {string} */
export function dropParserText(text) {
  if (!PARSER_TEXT.test(text)) return text;
  const tag = /^\[[a-z0-9-]+\] /i.exec(text)?.[0] ?? '', at = PARSER_AT.exec(text);
  return `${tag}SyntaxError${at ? ` at ${at[1]}` : ''}`;
}

// A one-line, bounded description of anything that can be thrown. Never
// throws itself: an object with a throwing getter or a circular object still
// gets a line.
export function describeError(err) {
  let text;
  try {
    if (err === null) text = 'null';
    else if (err === undefined) text = 'undefined';
    else if (typeof err === 'string') text = err;
    else if (typeof err === 'object' && typeof err.message === 'string') {
      const name = typeof err.name === 'string' && err.name ? err.name : 'Error';
      text = err.message ? `${name}: ${err.message}` : name;
    } else if (typeof err === 'object') {
      try { text = JSON.stringify(err); } catch { text = undefined; }
      if (typeof text !== 'string') text = Object.prototype.toString.call(err);
    } else text = String(err);
    text = dropParserText(text); // before the clip, which could cut the position off
  } catch {
    text = 'unreadable error';
  }
  return clip(text);
}

// URLs lose their query and fragment (they could carry a room code), then
// whitespace collapses and the line is cut to DIAG_MESSAGE_MAX.
function clip(text) {
  const flat = String(text)
    .replace(/(\bhttps?:\/\/[^\s?#]*)[?#]\S*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return flat.length > DIAG_MESSAGE_MAX ? `${flat.slice(0, DIAG_MESSAGE_MAX - 1)}…` : flat;
}

// "https://host/whisker-walk/assets/main-abc.js?v=1" → "main-abc.js".
function fileOf(source) {
  if (typeof source !== 'string' || !source) return '';
  const path = source.split(/[?#]/)[0];
  return path.slice(path.lastIndexOf('/') + 1).slice(0, 60);
}

// Where a thrown error came from, read off its stack when the caller gave no place: the first stack line that names a script and a line,
// as { source, line } (the file name only: fileOf drops the path and query when it is noted). Chrome and Edge write "at fn (https://host/a.js:12:34)"
// or "at https://host/a.js:12:34", Safari and Firefox "fn@https://host/a.js:12:34". The message line and any frame with no line number are skipped.
// Never throws; null when there is nothing to read.
export function whereFromStack(err) {
  try {
    const stack = err && typeof err === 'object' ? err.stack : null;
    if (typeof stack !== 'string') return null;
    const lines = stack.split('\n', 12);
    for (const raw of lines) {
      const m = /(?:\(|@|\bat\s+)([^()\s@]+?):(\d+):\d+\)?\s*$/.exec(raw.trim());
      if (m) return { source: m[1], line: Number(m[2]) };
    }
  } catch { /* nothing to read */ }
  return null;
}

/**
 * @param {DiagnosticsOptions} [opts]
 * @returns {Diagnostics}
 */
export function createDiagnostics({ capacity = DIAG_CAPACITY, now = () => Date.now(), clock = () => Date.now() } = /** @type {DiagnosticsOptions} */ ({})) {
  /** @type {DiagEntry[]} */
  const entries = []; // oldest first; the newest (or newest repeat) is last
  /** @type {import('./types/net.js').DiagMemoryReading[]} */
  const readings = []; // memory counts, oldest first
  let total = 0;
  // Breadcrumbs: the last few step names (a place id, a ride, a mission step),
  // never free text, kept so a crash can say what led up to it.
  /** @type {string[]} */
  const crumbs = [];
  // The crash log (src/crashlog.js, a lazy chunk) listens here once it has
  // loaded; entries from earlier loads of the page are kept in `earlier`.
  /** @type {DiagSink | null} */
  let sink = null;
  /** @type {DiagEntry[]} */
  let earlier = [];
  // Bumped on every note and every reading, so a reader can skip a redraw
  // when nothing changed.
  let version = 0;
  // The play and speed reports' tap (src/telemetry.js, a lazy chunk that loads only while "Send play and speed
  // reports" is on): every track(), every crumb and the kind of every note, with the time. Until a tap is set the
  // last TRACK_EARLY wait here. Content ids and numbers only; nothing here keeps or sends anything else.
  /** @type {import('./types/net.js').DiagTap | null} */
  let tap = null;
  /** @type {[string, unknown, number][]} */
  const early = [];
  function track(name, detail) {
    try {
      const at = clock();
      if (tap) { tap(name, detail, at); return; }
      early.push([name, detail, at]);
      if (early.length > TRACK_EARLY) early.shift();
    } catch { /* a report is never a failure */ }
  }

  function tell(entry) {
    if (!sink) return;
    try { sink(entry); } catch { /* the log is never a second failure */ }
  }

  // A step name: lower-case letters, digits and . _ : - only, 24 at most.
  function crumb(name) {
    try {
      const c = String(name).toLowerCase().replace(/[^a-z0-9._:-]/g, '').slice(0, 24);
      if (!c) return;
      crumbs.push(c);
      if (crumbs.length > CRUMB_CAPACITY) crumbs.splice(0, crumbs.length - CRUMB_CAPACITY);
      track('crumb', c);
    } catch { /* a crumb that cannot be dropped is simply not dropped */ }
  }

  // kind: a short word ('frame', 'error', 'rejection', 'gl', 'save', 'room',
  // 'cloud', 'resume'); err: anything; where: optional { source, line }.
  // Returns the entry, or null if even that failed.
  function note(kind, err, where) {
    try {
      const k = typeof kind === 'string' && kind ? kind.slice(0, 16) : 'error';
      // where.tag: a short place word ('moon', 'reef') put in front of the message, so a grown-up can see which place a frame failed in
      const tag = typeof where?.tag === 'string' ? where.tag.replace(/[^a-z0-9-]/gi, '').slice(0, 20) : '';
      const message = (tag ? `[${tag}] ` : '') + describeError(err);
      // no place given: the top of the thrown error's own stack (the file and line of the throw, never a path or a query)
      const at = where?.source ? where : (whereFromStack(err) ?? where);
      const source = fileOf(at?.source);
      const line = Number.isInteger(at?.line) && at.line > 0 ? at.line : 0;
      const time = now();
      total += 1;
      version += 1;
      track('note', k);
      for (let i = entries.length - 1; i >= 0; i--) {
        const e = entries[i];
        if (e.kind === k && e.message === message && e.source === source && e.line === line) {
          e.count += 1;
          e.time = time;
          // the repeat is the latest thing that happened: it moves to the end
          if (i !== entries.length - 1) { entries.splice(i, 1); entries.push(e); }
          tell(e);
          return e;
        }
      }
      const entry = { time, kind: k, message, source, line, count: 1 };
      entries.push(entry);
      if (entries.length > capacity) entries.splice(0, entries.length - capacity);
      tell(entry);
      return entry;
    } catch {
      return null;
    }
  }

  // info: a renderer's `info` ({ memory: { geometries, textures }, programs }).
  // A reading is not a failure: it moves the version, never the total.
  function noteMemory(info) {
    try {
      const time = now();
      const programs = info?.programs?.length ?? 0;
      readings.push({
        time,
        geometries: count(info?.memory?.geometries),
        textures: count(info?.memory?.textures),
        programs: count(programs),
      });
      if (readings.length > DIAG_MEMORY_CAPACITY) readings.splice(0, readings.length - DIAG_MEMORY_CAPACITY);
      version += 1;
    } catch {
      // a reading that cannot be taken is simply not kept
    }
  }

  return {
    note,
    noteMemory,
    crumb,
    crumbs: () => crumbs.slice(),
    track,
    setTap(fn) {
      tap = typeof fn === 'function' ? fn : null;
      if (tap) for (const [n, d, at] of early.splice(0)) { try { tap(n, d, at); } catch { /* the next one still goes */ } }
    },
    // The crash log's hook: sink(entry) on every note; returns nothing.
    setSink(fn) { sink = typeof fn === 'function' ? fn : null; },
    // Failures kept from earlier loads of the page (a copy), shown as 'earlier'.
    setEarlier(list) { earlier = Array.isArray(list) ? list.slice() : []; version += 1; },
    earlier: () => earlier.slice(),
    // A copy, newest last.
    entries: () => entries.slice(),
    // The memory readings: a copy, newest last.
    memory: () => readings.slice(),
    // Every failure noted, repeats included.
    get total() { return total; },
    get version() { return version; },
    clear() { entries.length = 0; readings.length = 0; crumbs.length = 0; total = 0; version += 1; },
  };
}

// The game's one record. Modules note into it with note() below.
export const diagnostics = createDiagnostics();

/**
 * @param {string} [kind]
 * @param {unknown} [err]
 * @param {DiagWhere} [where]
 * @returns {DiagEntry | null}
 */
export function note(kind, err, where) {
  return diagnostics.note(kind, err, where);
}

export function crumb(name) {
  diagnostics.crumb(name);
}

// One play or speed event for the reports (docs/telemetry.md): track('use', 'sheet:menu') counts a use,
// track('warn', 'audio-blocked') counts a problem that is not a crash, and track('job-step', { id, step, ... }) is one
// R&D step. Content ids and numbers only: never a name, a code, a save or anything typed.
/** @param {string} name @param {unknown} [detail] */
export function track(name, detail) {
  diagnostics.track(name, detail);
}

/** @param {RendererInfo | null} [info] */
export function noteMemory(info) {
  diagnostics.noteMemory(info);
}

// window 'error' and 'unhandledrejection', recorded but not swallowed: no
// preventDefault, so the browser still logs them to the console as before.
// `target` is anything with addEventListener (window in the game).
/**
 * @param {ErrorTarget | null | undefined} target
 * @param {Diagnostics} [diag]
 */
export function listenForErrors(target, diag = diagnostics) {
  if (!target || typeof target.addEventListener !== 'function') return;
  target.addEventListener('error', (e) => {
    // A resource that failed to load (an <img>) has no error and no message;
    // those are not this record's business.
    if (!e || (e.error === undefined && !e.message)) return;
    diag.note('error', e.error ?? e.message, { source: e.filename, line: e.lineno });
  });
  target.addEventListener('unhandledrejection', (e) => {
    diag.note('rejection', e ? e.reason : undefined);
  });
}
