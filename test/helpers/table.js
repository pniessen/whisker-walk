// Table tests (docs/test-diet.md): many rows, one test, and a failure that names every row that broke.
//
//   rowsIt(name, rows, fn)       one test; fn runs for each row, and every failing row is listed in the message.
//   describeRows(title, rows, declare)
//                                like describe.each, but each `it` declared by `declare` becomes ONE test over
//                                all the rows. declare gets { it, beforeAll, afterAll } to use in place of
//                                vitest's, then the row's values. The rows run one after the other (the row's
//                                beforeAll, its tests, its afterAll), so only one row's world is alive at a time.
import { describe, it, expect, beforeAll } from 'vitest';

// The real timers: a test may have fake ones installed when a row runs.
const realSetTimeout = setTimeout;
const realClearTimeout = clearTimeout;
/** The default per-row limit; vite.config.js's testTimeout. */
const ROW_MS = 30_000;

/** A row's values, spread like it.each spreads them. */
const values = (/** @type {any} */ row) => (Array.isArray(row) ? row : [row]);

/** A row's name in a failure message: its first value, plus any other short strings, numbers and booleans. */
export function rowLabel(/** @type {any} */ row) {
  const v = values(row);
  const plain = v.filter((x) => ['string', 'number', 'boolean'].includes(typeof x) && String(x).length <= 200);
  if (plain.length) return plain.join(' ');
  const named = ['name', 'pass', 'id'].find((k) => v[0]?.[k] !== undefined); // an object row says which it is
  return named ? `${named} ${v[0][named]}` : JSON.stringify(v[0])?.slice(0, 120) ?? String(v[0]);
}

/** Runs one step with the hang guard a single test had. -> null, or what went wrong. */
async function attempt(/** @type {() => unknown} */ fn, /** @type {number} */ ms) {
  /** @type {any} */ let timer;
  try {
    const done = fn();
    if (done && typeof (/** @type {any} */ (done).then) === 'function') {
      await Promise.race([done, new Promise((_, no) => { timer = realSetTimeout(() => no(new Error(`timed out after ${ms} ms`)), ms); })]);
    }
    return null;
  } catch (e) {
    const err = /** @type {any} */ (e);
    const at = String(err?.stack ?? '').split('\n').find((l) => /\.test\.js:\d+/.test(l));
    return `${err?.message ?? err}${at ? `\n    ${at.trim()}` : ''}`;
  } finally {
    realClearTimeout(timer);
  }
}

/** The failure message for the rows that broke. */
export function report(/** @type {string[]} */ failures, /** @type {number} */ total) {
  return `${failures.length} of ${total} rows failed:\n  ${failures.join('\n  ')}`;
}

/** Runs fn over every row, never stopping at a failure. -> one line for each row that failed. */
export async function failingRows(/** @type {any[]} */ rows, /** @type {(...a: any[]) => unknown} */ fn, ms = ROW_MS) {
  /** @type {string[]} */ const failures = [];
  for (const row of rows) {
    const bad = await attempt(() => fn(...values(row)), ms);
    if (bad !== null) failures.push(`[${rowLabel(row)}] ${bad}`);
  }
  return failures;
}

/** One test over every row; `ms` is the limit for each row. An empty table fails: it would check nothing. */
export function rowsIt(/** @type {string} */ name, /** @type {any[]} */ rows, /** @type {(...a: any[]) => unknown} */ fn, ms = ROW_MS) {
  it(name, async () => {
    expect(rows.length, 'the table has rows').toBeGreaterThan(0);
    const failures = await failingRows(rows, fn, ms);
    if (failures.length) throw new Error(report(failures, rows.length));
  }, ms * Math.max(1, rows.length));
}

/** Every row's hooks and tests, as `declare` states them, gathered by test name. */
export function collectRows(/** @type {any[]} */ rows, /** @type {(hooks: any, ...a: any[]) => void} */ declare) {
  /** @type {Set<string>} */ const names = new Set();
  const plans = rows.map((row) => {
    const plan = { label: rowLabel(row), before: /** @type {[Function, number][]} */ ([]), tests: /** @type {[string, Function, number][]} */ ([]), after: /** @type {[Function, number][]} */ ([]) };
    declare({
      it: (/** @type {string} */ name, /** @type {Function} */ fn, ms = ROW_MS) => {
        if (plan.tests.some(([n]) => n === name)) throw new Error(`describeRows: "${name}" declared twice for ${plan.label}`);
        names.add(name);
        plan.tests.push([name, fn, ms]);
      },
      beforeAll: (/** @type {Function} */ fn, ms = ROW_MS) => plan.before.push([fn, ms]),
      afterAll: (/** @type {Function} */ fn, ms = ROW_MS) => plan.after.push([fn, ms]),
    }, ...values(row));
    return plan;
  });
  return { names: [...names], plans };
}

/** Runs the rows one after the other. -> { [test name]: lines for the rows that failed it }. */
export async function runRows(/** @type {ReturnType<typeof collectRows>} */ { names, plans }) {
  /** @type {Map<string, string[]>} */ const failures = new Map(names.map((n) => [n, []]));
  while (plans.length) {
    const plan = /** @type {typeof plans[number]} */ (plans.shift()); // (dropped once run, and its world with it)
    let broken = null;
    for (const [fn, ms] of plan.before) broken ??= await attempt(() => fn(), ms);
    for (const [name, fn, ms] of plan.tests) {
      const bad = broken === null ? await attempt(() => fn(), ms) : `its beforeAll failed: ${broken}`;
      if (bad !== null) failures.get(name)?.push(`[${plan.label}] ${bad}`);
    }
    for (const [fn, ms] of plan.after) {
      const bad = await attempt(() => fn(), ms);
      if (bad !== null) for (const [name] of plan.tests) failures.get(name)?.push(`[${plan.label}] its afterAll failed: ${bad}`);
    }
  }
  return failures;
}

/** describe.each, folded: one test per `it` in `declare`, run over every row. */
export function describeRows(/** @type {string} */ title, /** @type {any[]} */ rows, /** @type {(hooks: any, ...a: any[]) => void} */ declare) {
  describe(title, () => {
    const collected = collectRows(rows, declare);
    const { names } = collected;
    const total = Object.fromEntries(names.map((n) => [n, collected.plans.filter((p) => p.tests.some(([m]) => m === n)).length]));
    const ms = collected.plans.reduce((sum, p) => sum + [...p.before, ...p.after].reduce((s, [, t]) => s + t, 0) + p.tests.reduce((s, [, , t]) => s + t, 0), 0);
    /** @type {Map<string, string[]>} */ let failures;
    beforeAll(async () => { failures = await runRows(collected); }, Math.max(ROW_MS, ms));
    if (!names.length) it('has rows to check', () => { expect(names.length).toBeGreaterThan(0); });
    for (const name of names) {
      it(name, () => {
        const bad = failures.get(name) ?? [];
        if (bad.length) throw new Error(report(bad, total[name]));
      });
    }
  });
}
