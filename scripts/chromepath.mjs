// Which Chrome the picture scripts start (record-page.mjs, make-icons.mjs, picture pages).
// Order: $WW_CHROME if set; else Google's chrome-headless-shell in ~/soak/chrome-headless-shell (it is a plain program,
// so on a Mac it never shows a Chrome icon in the Dock, which the installed Google Chrome does even with --headless);
// else the installed Google Chrome. Download the shell from Chrome for Testing
// (https://googlechromelabs.github.io/chrome-for-testing/, "chrome-headless-shell", your platform) into that folder.
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const APP_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const SHELL_CHROME = join(homedir(), 'soak', 'chrome-headless-shell', 'chrome-headless-shell');

/** @param {Record<string, string | undefined>} [env] @param {(p: string) => boolean} [exists] @returns {string} */
export function pickChrome(env = process.env, exists = existsSync) {
  if (env.WW_CHROME) return env.WW_CHROME;
  return exists(SHELL_CHROME) ? SHELL_CHROME : APP_CHROME;
}
