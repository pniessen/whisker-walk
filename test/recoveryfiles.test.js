import { describe, it, expect } from 'vitest';
import { readFileSync, mkdtempSync, writeFileSync, chmodSync, existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// docs/RECOVERY.md and scripts/backup-cloud.sh: the backup holds children's saves and this repository is public, so
// the script's safety rules are pinned. A fake pg_dump keeps the tests off any database.
const root = new URL('../', import.meta.url).pathname;
const read = (f) => readFileSync(join(root, f), 'utf8');
const script = join(root, 'scripts/backup-cloud.sh');
const run = (env, args = []) => spawnSync('bash', [script, ...args], { env: { PATH: process.env.PATH, HOME: tmpdir(), ...env }, encoding: 'utf8' });

describe('scripts/backup-cloud.sh', () => {
  it('is valid bash', () => {
    expect(spawnSync('bash', ['-n', script]).status).toBe(0);
  });

  it('refuses to run without a connection string, and says how to get one', () => {
    const r = run({});
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('SUPABASE_DB_URL is not set');
    expect(r.stdout).toBe('');
  });

  it('refuses to write inside a git checkout (the repository is public)', () => {
    const bin = mkdtempSync(join(tmpdir(), 'fakebin-'));
    writeFileSync(join(bin, 'pg_dump'), '#!/bin/sh\necho should-not-run > "$5"\n');
    chmodSync(join(bin, 'pg_dump'), 0o755);
    const r = run({ PATH: `${bin}:${process.env.PATH}`, SUPABASE_DB_URL: 'postgresql://u:secret-pw@h/db', BACKUP_DIR: join(root, 'backups') });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('refusing');
    expect(existsSync(join(root, 'backups', 'whisker-walk-should.dump'))).toBe(false);
    expect(r.stderr + r.stdout).not.toContain('secret-pw'); // the password never reaches the output
  });

  it('writes outside the repo by default and never keeps a plaintext dump when nothing can encrypt', () => {
    const bin = mkdtempSync(join(tmpdir(), 'fakebin-'));
    // a PATH holding only a fake pg_dump and the basics: no age, no gpg
    for (const t of ['bash', 'sh', 'date', 'mkdir', 'rm', 'chmod', 'wc', 'tr', 'git', 'env', 'dirname', 'basename']) {
      // the real binary, not a wrapper some environments put first on PATH
      const p = ['/usr/bin', '/bin'].map((d) => `${d}/${t}`).find((f) => existsSync(f)) || spawnSync('bash', ['-c', `command -v ${t}`], { encoding: 'utf8' }).stdout.trim();
      if (p) spawnSync('ln', ['-s', p, join(bin, t)]);
    }
    writeFileSync(join(bin, 'pg_dump'), '#!/bin/sh\nwhile [ $# -gt 0 ]; do [ "$1" = "--file" ] && { echo data > "$2"; }; shift; done\n');
    chmodSync(join(bin, 'pg_dump'), 0o755);
    const out = mkdtempSync(join(tmpdir(), 'bk-'));
    const r = spawnSync('/bin/bash', [script], { env: { PATH: bin, HOME: out, BACKUP_DIR: out, SUPABASE_DB_URL: 'postgresql://x' }, encoding: 'utf8' });
    expect(r.status).toBe(3);
    expect(r.stderr).toContain('no encryption tool');
    expect(readdirSync(out).filter((f) => f.endsWith('.dump'))).toEqual([]); // the plaintext was removed
  });
});

describe('the recovery docs', () => {
  it('RECOVERY.md and the backend README agree with the live project (35 functions, 26 callable by the public key)', () => {
    expect(read('docs/RECOVERY.md')).toContain('is 35;');
    expect(read('supabase/README.md')).toContain('all 35 public functions');
    expect(read('supabase/README.md')).toContain('Exactly 26');
  });
  it('says plainly what was not done, and where the dump must never go', () => {
    const d = read('docs/RECOVERY.md');
    expect(d).toMatch(/I have \*\*not\*\* run this drill/);
    expect(d).toMatch(/Never commit a dump/);
  });
  it('git ignores dumps and backup folders', () => {
    const g = read('.gitignore');
    for (const p of ['backups/', '*.dump', '*.dump.age', '*.dump.gpg']) expect(g).toContain(p);
  });
});

describe('scripts/backup-cloud.sh with only openssl to encrypt (no age, no gpg)', () => {
  const real = (t) => ['/usr/bin', '/bin'].map((d) => `${d}/${t}`).find((f) => existsSync(f)) || spawnSync('bash', ['-c', `command -v ${t}`], { encoding: 'utf8' }).stdout.trim();
  const hasOpenssl = !!real('openssl');

  it.runIf(hasOpenssl)('encrypts the dump, removes the plaintext, and the passphrase decrypts it', () => {
    const bin = mkdtempSync(join(tmpdir(), 'fakebin-'));
    for (const t of ['bash', 'sh', 'date', 'mkdir', 'rm', 'chmod', 'wc', 'tr', 'git', 'env', 'dirname', 'basename', 'openssl']) {
      const p = real(t);
      if (p) spawnSync('ln', ['-s', p, join(bin, t)]);
    }
    writeFileSync(join(bin, 'pg_dump'), '#!/bin/sh\nwhile [ $# -gt 0 ]; do [ "$1" = "--file" ] && { echo "pretend-dump-contents" > "$2"; }; shift; done\n');
    chmodSync(join(bin, 'pg_dump'), 0o755);
    const out = mkdtempSync(join(tmpdir(), 'bk-'));
    const r = spawnSync('/bin/bash', [script], { env: { PATH: bin, HOME: out, BACKUP_DIR: out, SUPABASE_DB_URL: 'postgresql://u:secret-pw@h/db', BACKUP_PASSPHRASE: 'correct horse' }, encoding: 'utf8' });
    expect(r.status, r.stderr).toBe(0);
    const files = readdirSync(out);
    const enc = files.find((f) => f.endsWith('.dump.enc'));
    expect(enc).toBeTruthy();
    expect(files.filter((f) => f.endsWith('.dump'))).toEqual([]); // no plaintext left behind
    expect(readFileSync(join(out, enc)).includes('pretend-dump-contents')).toBe(false); // really encrypted
    expect(r.stderr + r.stdout).not.toContain('secret-pw');
    expect(r.stderr + r.stdout).not.toContain('correct horse');
    const dec = spawnSync(real('openssl'), ['enc', '-d', '-aes-256-cbc', '-pbkdf2', '-iter', '600000', '-pass', 'pass:correct horse', '-in', join(out, enc)], { encoding: 'utf8' });
    expect(dec.stdout.trim()).toBe('pretend-dump-contents');
    // A wrong passphrase must not recover the plaintext. Do NOT assert that openssl exits non-zero: with AES-CBC a wrong key
    // yields valid PKCS#7 padding about 1 time in 256, so openssl then exits 0 with garbage output (a random flake).
    for (const wrong of ['wrong', 'correct horse ', 'Correct Horse']) {
      const bad = spawnSync(real('openssl'), ['enc', '-d', '-aes-256-cbc', '-pbkdf2', '-iter', '600000', '-pass', 'pass:' + wrong, '-in', join(out, enc)], { encoding: 'utf8' });
      expect(bad.status !== 0 || !bad.stdout.includes('pretend-dump-contents')).toBe(true);
    }
  });

  it('git ignores the .enc dumps too', () => {
    expect(read('.gitignore')).toContain('*.dump.enc');
  });
});
