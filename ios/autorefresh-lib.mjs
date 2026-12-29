// Decisions for the nightly refresh (ios/refresh.mjs --auto), kept free of
// side effects so test/iosautorefresh.test.js can pin them.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { day } from './refresh-lib.mjs';

const DAY = 24 * 60 * 60 * 1000;
/** A device is renewed on its last RENEW_NIGHTS nights. */
export const RENEW_NIGHTS = 3;
/** With more than WAIT_NIGHTS left, an open game is left alone until another night. */
const WAIT_NIGHTS = 1;
/** A due device still away (or failing) on its last ALERT_NIGHTS nights gets an alert. */
const ALERT_NIGHTS = 2;

/**
 * Installs happen between 7 and 11 pm, so on any evening a device has within
 * a few hours of a whole number of days left: round to the nearest night.
 */
export const nightsLeft = (daysLeft) => Math.round(daysLeft);

/**
 * Tonight's plan for every device the refresh has installed on before
 * (`history`: udid → ISO expiry of its last install) plus any other device
 * the Mac lists. Actions:
 *   fine     more than 3 nights left: not touched
 *   renew    due and reachable: install tonight
 *   waiting  due, but the game is open and more than one night is left
 *   away     due, but asleep, locked or out of range
 *   new      never set up by the refresh: needs the cable and `npm run ios:refresh`
 */
export function planNight({ devices, history, playing, now }) {
  const listed = new Map(devices.map((d) => [d.udid, d]));
  const udids = [...new Set([...Object.keys(history), ...devices.map((d) => d.udid)])];
  const planned = udids.map((udid) => {
    const d = listed.get(udid);
    const name = d?.name ?? udid;
    if (!history[udid]) return { udid, name, action: 'new' };
    const expiry = new Date(history[udid]);
    const daysLeft = (expiry.getTime() - now.getTime()) / DAY;
    let action;
    const nights = nightsLeft(daysLeft);
    if (nights > RENEW_NIGHTS) action = 'fine';
    else if (!d?.reachable) action = 'away';
    else if (playing.has(udid) && nights > WAIT_NIGHTS) action = 'waiting';
    else action = 'renew';
    return { udid, name, action, expiry, daysLeft };
  });
  return { devices: planned, toRenew: planned.filter((d) => d.action === 'renew').map((d) => d.udid) };
}

/** Each device's latest install result, in the order devices first appeared. */
export function latestResults(results) {
  const byDevice = new Map();
  for (const r of results) byDevice.set(r.udid, r);
  return [...byDevice.values()];
}

/** Due devices not yet installed tonight: worth another try later in the evening. */
export function stillPending(plan, results) {
  const installed = new Set(latestResults(results).filter((r) => r.status === 'installed').map((r) => r.udid));
  return plan.devices
    .filter((d) => ['renew', 'waiting', 'away'].includes(d.action) && !installed.has(d.udid))
    .map((d) => d.udid);
}

/** True when Whisker Walk is open (or paused in the background) on the device. */
export function isGameRunning(processesJson) {
  const procs = processesJson?.result?.runningProcesses ?? [];
  return procs.some((p) => /\/WhiskerWalk\.app\/WhiskerWalk$/.test(p?.executable ?? ''));
}

const list = (names) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

/**
 * The Mac notification for tonight, or null when there is nothing to say.
 * `build` is null when nothing was due, else { kind: 'fresh' | 'fallback' |
 * 'failed', reason }. `historyProblem` / `listProblem` say the device list
 * (ios/installs.json) or devicectl could not be read. `urgent` notifications
 * play an alert sound.
 */
export function nightNotice({ plan, results, expiry, build, now, historyProblem, listProblem }) {
  const parts = [];
  let urgent = false;

  if (historyProblem) {
    urgent = true;
    parts.push(`${historyProblem}, so no device can be renewed. Wake each device and run npm run ios:refresh in cat-game.`);
  }
  if (listProblem) {
    urgent = true;
    parts.push(`${listProblem} all evening. Run npm run ios:refresh in cat-game to see why.`);
  }

  const installed = results.filter((r) => r.status === 'installed').map((r) => r.name);
  // A failed install (often just a locked iPad) is retried tomorrow; it is
  // worth an alert only on the device's last 2 nights.
  const late = (daysLeft) => !(nightsLeft(daysLeft) > ALERT_NIGHTS);
  const daysLeft = new Map(plan.devices.map((d) => [d.udid, d.daysLeft]));
  const failed = results.filter((r) => r.status === 'failed' && late(daysLeft.get(r.udid)));

  if (build?.kind === 'failed') {
    urgent = true;
    parts.push(`Couldn't renew Whisker Walk: ${build.reason}. Run npm run ios:refresh in cat-game.`);
  }
  if (installed.length > 0) {
    parts.push(`Renewed ${list(installed)}, good until ${day(expiry)}.`);
    if (expiry.getTime() - now.getTime() < 6 * DAY) {
      urgent = true;
      parts.push('But the 7-day signing was not renewed: run npm run ios:refresh in cat-game.');
    }
    if (build?.kind === 'fallback') {
      urgent = true;
      parts.push(`Not updated: ${build.reason}, so the last good version went on instead.`);
    }
  }
  for (const r of failed) {
    urgent = true;
    parts.push(`${r.name} failed: ${r.detail || 'unknown error'}.`);
  }
  for (const d of plan.devices) {
    if (d.action === 'away' && late(d.daysLeft)) {
      urgent = true;
      parts.push(`${d.name} hasn't been reachable; its app stops opening ${day(d.expiry)}. Wake it, unlock it and keep it on home Wi-Fi.`);
    }
  }

  if (parts.length === 0) return null;
  return { title: urgent ? 'Whisker Walk needs you' : 'Whisker Walk', message: parts.join(' '), urgent };
}

const appleString = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

/** The AppleScript (for `osascript -e`) that shows a notice. */
export function notifyScript({ title, message, urgent }) {
  return `display notification ${appleString(message)} with title ${appleString(title)}${urgent ? ' sound name "Basso"' : ''}`;
}

const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Where the nightly job looks for programs. launchd gives it almost nothing, so
 * this names the folders: node, the system, and the two where `gh` is installed.
 * Without `gh` the refresh cannot see that CI passed and runs every test itself,
 * which times out on a busy Mac.
 */
export function jobPath(nodeBin) {
  return [nodeBin, '/usr/bin', '/bin', '/usr/sbin', '/sbin', '/opt/homebrew/bin', '/usr/local/bin'].join(':');
}

/**
 * The launchd agent that runs the nightly refresh: under caffeinate, so the
 * Mac stays awake through the retries, and through /bin/sh, so a refresh that
 * crashes (or a checkout whose refresh has no nightly mode) still raises an
 * alert. The nightly run itself exits 0 whenever it has reported.
 */
export function launchAgentPlist({ label, node, repo, log, path, hour, minute, args = ['--auto'] }) {
  const crashed = notifyScript({
    title: 'Whisker Walk needs you',
    message: `The nightly refresh stopped with an error. See ${log}`,
    urgent: true,
  }).replace(/'/g, `'\\''`);
  const program = [
    '/usr/bin/caffeinate', '-i', '/bin/sh', '-c', `"$0" "$@" || /usr/bin/osascript -e '${crashed}'`,
    node, `${repo}/ios/refresh.mjs`, ...args,
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${xml(label)}</string>
  <key>ProgramArguments</key>
  <array>
${program.map((a) => `    <string>${xml(a)}</string>`).join('\n')}
  </array>
  <key>WorkingDirectory</key>
  <string>${xml(repo)}</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>${xml(path)}</string>
  </dict>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key>
    <integer>${hour}</integer>
    <key>Minute</key>
    <integer>${minute}</integer>
  </dict>
  <key>LimitLoadToSessionType</key>
  <string>Aqua</string>
  <key>StandardOutPath</key>
  <string>${xml(log)}</string>
  <key>StandardErrorPath</key>
  <string>${xml(log)}</string>
</dict>
</plist>
`;
}

/**
 * mise installs node at installs/node/26.7.0/ and keeps an alias at
 * installs/node/26/ that follows patch upgrades; the nightly job should point
 * at the alias so a Node update doesn't silently break it.
 */
export function stableNode(execPath, exists) {
  const m = /^(.*\/mise\/installs\/node\/)(\d+)\.\d+(?:\.\d+)?(\/bin\/node)$/.exec(execPath);
  if (!m) return execPath;
  const alias = `${m[1]}${m[2]}${m[3]}`;
  return exists(alias) ? alias : execPath;
}

/**
 * One refresh at a time (by hand or nightly): the lock file holds the pid of
 * the process that took it. A lock whose process has died is taken over.
 * Returns { ok: true } or { ok: false, pid } naming the holder.
 */
export function takeLock(lock) {
  mkdirSync(dirname(lock), { recursive: true });
  for (let tries = 0; tries < 2; tries += 1) {
    try {
      writeFileSync(lock, `${process.pid}\n`, { flag: 'wx' });
      return { ok: true };
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      let pid = NaN;
      try { pid = Number(readFileSync(lock, 'utf8').trim()); } catch { /* just removed */ }
      let alive = false;
      try { process.kill(pid, 0); alive = pid !== process.pid; } catch (k) { alive = k.code === 'EPERM'; }
      if (alive) return { ok: false, pid };
      rmSync(lock, { force: true });
    }
  }
  return { ok: false };
}

/** Release the lock, only if this process holds it. */
export function dropLock(lock) {
  try { if (readFileSync(lock, 'utf8').trim() === String(process.pid)) rmSync(lock); } catch { /* gone */ }
}
