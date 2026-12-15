// "Send play and speed reports" off: nothing gathered while it is off is sent later (src/boot/devicelogs.js, src/telemetry.js).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { memoryStorage } from './helpers/storage.js';
import { startReports } from '../src/boot/devicelogs.js';
import { createSettings } from '../src/settings.js';
import { diagnostics } from '../src/diagnostics.js';
import { createTelemetry, TELEMETRY_KEY } from '../src/telemetry.js';

const sent = vi.hoisted(() => /** @type {any[]} */ ([]));
vi.mock('../src/logsend.js', async (real) => ({ ...(await real()), reportSender: () => async (_table, rows) => { sent.push(...rows); } }));

const store = () => memoryStorage({}, { removeItem: true });

// The loader as the game runs it (it never loads the report chunk under MODE 'test').
function boot(storage) {
  vi.stubEnv('MODE', 'production');
  vi.stubGlobal('window', {});
  vi.stubGlobal('document', { documentElement: { classList: { contains: () => false } } });
  const settings = createSettings(storage, { quiet: false });
  const reports = startReports({ renderer: null, settings, storage, rung: () => ({}), readyMs: 1 });
  return { settings, reports };
}
const loaded = (reports) => vi.waitFor(() => expect(reports.get()).toBeTruthy(), { timeout: 8000 });
const uses = () => sent.filter((r) => r.kind === 'use').map((r) => r.detail);

afterEach(() => {
  diagnostics.setTap(null);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  sent.length = 0;
});

describe('the switch off: nothing is kept for later', () => {
  it('off, then events, then on: none of the earlier events are sent', async () => {
    const storage = store();
    createSettings(storage).set('crashUpload', false);
    const { settings, reports } = boot(storage);
    diagnostics.track('use', 'sheet:while-off');
    settings.set('crashUpload', true);
    diagnostics.track('use', 'sheet:while-on');
    await loaded(reports);
    reports.get()?.hidden();
    await vi.waitFor(() => expect(uses()).toEqual([{ 'sheet:while-on': 1 }]));
  });

  it('on at start: the events before the chunk has loaded are still sent', async () => {
    const { reports } = boot(store());
    diagnostics.track('use', 'sheet:early');
    expect(reports.get()).toBeNull();
    await loaded(reports);
    reports.get()?.hidden();
    await vi.waitFor(() => expect(uses()).toEqual([{ 'sheet:early': 1 }]));
  });

  it('once loaded: what happens between off and on is not sent', async () => {
    const { settings, reports } = boot(store());
    diagnostics.track('use', 'sheet:before');
    await loaded(reports);
    settings.set('crashUpload', false);
    diagnostics.track('use', 'sheet:while-off');
    diagnostics.track('note', 'frame');
    diagnostics.track('job-step', { id: 'woods-carry', step: 1 });
    settings.set('crashUpload', true);
    diagnostics.track('use', 'sheet:after');
    reports.get()?.hidden();
    await vi.waitFor(() => expect(uses()).toEqual([{ 'sheet:after': 1 }]));
    expect(sent.filter((r) => r.kind === 'step' || r.kind === 'warn')).toEqual([]);
  });

  // A walk kept when the page was hidden, as the last run left it.
  function keptWalk() {
    const storage = store();
    const tel = createTelemetry({ enabled: () => true, send: async () => {}, storage });
    tel.begin();
    tel.frame(0, { areaId: 'reef' });
    tel.hidden();
    expect(JSON.parse(storage.getItem(TELEMETRY_KEY) ?? '{}').walk.place).toBe('reef');
    return storage;
  }

  it('a hidden walk, then off, then on: no old walk is sent at the next start', async () => {
    const storage = keptWalk();
    createSettings(storage).set('crashUpload', false);
    const first = boot(storage);
    first.settings.set('crashUpload', true);
    diagnostics.setTap(null);
    const next = boot(storage);
    diagnostics.track('use', 'sheet:menu');
    await loaded(next.reports);
    await vi.waitFor(() => expect(sent.some((r) => r.kind === 'session')).toBe(true));
    expect(sent.filter((r) => r.kind === 'walk')).toEqual([]);
  });

  it('switched off while running: the kept walk is removed at once', () => {
    const storage = keptWalk();
    const { settings } = boot(storage);
    settings.set('crashUpload', false);
    expect(storage.getItem(TELEMETRY_KEY)).toBeNull();
  });
});
