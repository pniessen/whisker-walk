// Is the screen asleep? A locked or blanked Wayland session stops frame callbacks, so a headed Chrome never
// draws and requestAnimationFrame stops: the bot never reaches a walk and every plant that waits for one is MISSED.
// Two jobs here, both pure so test/soakdisplay.test.js can feed them text:
//   1. displayState(): read loginctl and GNOME's screensaver once (precheck.sh does the same in shell; soak-night
//      calls this when it starts).
//   2. noFrames(): the in-run check soak.mjs makes on the page's own heartbeat.
// This file NEVER unlocks anything or types anything. It only reads.
import { execFile } from 'node:child_process';

export const NO_FRAMES_MESSAGE = 'no frames: the screen is probably locked or blank';
export const NO_FRAMES_AFTER_MS = 60e3; // a headed page that has drawn at most 2 frames after this long, with no walk, is not drawing
export const NO_FRAMES_MAX = 2;

// `loginctl show-session <id> -p LockedHint -p IdleHint -p Type -p Active` text -> { locked, idle, type, active } (null = not said)
export function parseLoginctl(text) {
  const out = { locked: null, idle: null, type: null, active: null };
  for (const line of String(text ?? '').split('\n')) {
    const m = /^(\w+)=(.*)$/.exec(line.trim());
    if (!m) continue;
    const yes = m[2].trim().toLowerCase() === 'yes';
    if (m[1] === 'LockedHint') out.locked = yes;
    else if (m[1] === 'IdleHint') out.idle = yes;
    else if (m[1] === 'Active') out.active = yes;
    else if (m[1] === 'Type') out.type = m[2].trim();
  }
  return out;
}

// `gdbus call ... org.gnome.ScreenSaver.GetActive` prints "(true,)" or "(false,)"; anything else is "not known"
export function parseScreenSaver(text) {
  const m = /\((true|false)\s*,?\s*\)/i.exec(String(text ?? ''));
  return m ? m[1].toLowerCase() === 'true' : null;
}

// { asleep, reason, locked, idle, saver }. Asleep when the session says locked or idle, or the screensaver is active.
export function displayVerdict({ loginctl = null, saver = null } = {}) {
  const parts = [];
  if (loginctl?.locked) parts.push('the session is locked (loginctl LockedHint=yes)');
  if (loginctl?.idle) parts.push('the session is idle (loginctl IdleHint=yes)');
  if (saver === true) parts.push('the GNOME screensaver is active');
  return { asleep: parts.length > 0, reason: parts.join('; '), locked: loginctl?.locked ?? null, idle: loginctl?.idle ?? null, saver };
}

const run = (cmd, args, timeout = 4000) => new Promise((res) => {
  execFile(cmd, args, { timeout }, (err, stdout) => res(err ? null : String(stdout)));
});

// Reads the graphical session of this user. Not on linux, or nothing readable: { asleep: false, known: false }.
export async function displayState({ platform = process.platform, exec = run, env = process.env, uid = process.getuid?.() } = {}) {
  if (platform !== 'linux') return { asleep: false, known: false, reason: '' };
  let sid = env.XDG_SESSION_ID;
  if (!sid) sid = (await exec('loginctl', ['show-user', String(uid), '-p', 'Display', '--value']))?.trim();
  const lc = sid ? await exec('loginctl', ['show-session', sid, '-p', 'LockedHint', '-p', 'IdleHint', '-p', 'Type', '-p', 'Active']) : null;
  const gs = await exec('gdbus', ['call', '--session', '--dest', 'org.gnome.ScreenSaver', '--object-path', '/org/gnome/ScreenSaver', '--method', 'org.gnome.ScreenSaver.GetActive']);
  const v = displayVerdict({ loginctl: lc === null ? null : parseLoginctl(lc), saver: gs === null ? null : parseScreenSaver(gs) });
  return { ...v, known: lc !== null || gs !== null, session: sid || null };
}

// The in-run check: a headed page, alive, that has drawn <= 2 frames after 60 s of run time and never reached a walk.
export function noFrames({ headed, runMs, frames, walkSeen, alive = true }) {
  return !!headed && alive && !walkSeen && runMs >= NO_FRAMES_AFTER_MS && (frames ?? 0) <= NO_FRAMES_MAX;
}
