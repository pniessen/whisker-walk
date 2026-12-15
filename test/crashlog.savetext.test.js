// A save that cannot be read never puts its text in a report: the browser's SyntaxError quotes the save around the damage.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { memoryStorage } from './helpers/storage.js';
import { createDiagnostics, diagnostics, describeError, listenForErrors } from '../src/diagnostics.js';
import { startCrashLog, loadRecords, reportText, CRASH_KEY } from '../src/crashlog.js';
import { loadState } from '../src/progbackups.js';

const NAME = 'Zq'; // made up, two letters: too short for any pattern to take out
const DAMAGED = `{"version":4,"petName":"${NAME}"x}`;
// The wordings of the browser engines; null leaves the real parser of the engine running the test.
const WORDINGS = {
  'this engine': null,
  Chrome: `Unexpected token 'x', ..."tName":"${NAME}"x}" is not valid JSON`,
  Safari: `JSON Parse error: Unexpected identifier "${NAME}"`,
  Firefox: `JSON.parse: expected ',' or '}' after property value "${NAME}" at line 1 column 28 of the JSON data`,
};
const settings = { get: () => true };

afterEach(() => { vi.restoreAllMocks(); diagnostics.setSink(null); diagnostics.clear(); });

function startLog(diag) {
  const storage = memoryStorage(), sent = [];
  startCrashLog({ diag, storage, settings, context: () => ({}), send: async (row) => { sent.push(row); } });
  return { storage, sent };
}
const everything = ({ storage, sent }, diag) =>
  JSON.stringify([diag.entries(), loadRecords(storage), storage.getItem(CRASH_KEY), reportText(storage, 'b1'), sent]);

describe('a damaged save never reaches a report', () => {
  for (const [engine, wording] of Object.entries(WORDINGS)) {
    it(`${engine} wording: no part of the save in the local record or the uploaded row`, async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const log = startLog(diagnostics);
      if (wording) {
        const real = JSON.parse;
        vi.spyOn(JSON, 'parse').mockImplementation((t, r) => { if (t === DAMAGED) throw new SyntaxError(wording); return real(t, r); });
      }
      const save = memoryStorage();
      save.setItem('whisker-walk-save', DAMAGED);
      expect(loadState(save).failed).toBe(true);
      await Promise.resolve();
      expect(log.sent).toHaveLength(1);
      expect(log.sent[0].message).toMatch(/^SyntaxError/);
      expect(everything(log, diagnostics)).not.toContain(NAME);
    });
  }

  it('the window handlers drop it too, with or without an error object', async () => {
    const diag = createDiagnostics();
    const log = startLog(diag);
    const on = {};
    listenForErrors({ addEventListener: (type, fn) => { on[type] = fn; } }, diag);
    Object.values(WORDINGS).filter(Boolean).forEach((wording, i) => {
      on.error({ message: `Uncaught SyntaxError: ${wording}`, filename: 'a.js', lineno: i + 1 });
      on.error({ error: new SyntaxError(wording), filename: 'b.js', lineno: i + 1 });
      on.unhandledrejection({ reason: new SyntaxError(wording) });
      on.unhandledrejection({ reason: wording });
      on.unhandledrejection({ reason: new Error(`load failed: ${wording}`) });
    });
    await Promise.resolve();
    expect(log.sent.length).toBeGreaterThan(0);
    expect(everything(log, diag)).not.toContain(NAME);
  });

  it('keeps the position when the message ends with one, and the place tag', () => {
    expect(describeError(new SyntaxError('Unterminated string in JSON at position 31 (line 1 column 32)'))).toBe('SyntaxError at position 31');
    expect(describeError(new SyntaxError('JSON.parse: unterminated string at line 2 column 7 of the JSON data'))).toBe('SyntaxError at line 2 column 7');
    expect(createDiagnostics().note('frame', new SyntaxError(WORDINGS.Chrome), { tag: 'moon' }).message).toBe('[moon] SyntaxError');
    expect(describeError(new TypeError('x is not a function'))).toBe('TypeError: x is not a function');
  });

  it('cleans a record stored before this rule when it is read back', () => {
    const storage = memoryStorage();
    storage.setItem(CRASH_KEY, JSON.stringify([{ kind: 'save', msg: `SyntaxError: ${WORDINGS.Safari}`, t: 1 }]));
    expect(loadRecords(storage)[0].msg).toBe('SyntaxError');
  });
});
