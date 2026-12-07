// The page's Content-Security-Policy (index.html <meta>, docs/csp.md) must keep meaning what it says: no
// 'unsafe-inline'/'unsafe-eval' for scripts, the inline boot script covered by its hash, only the expected
// origins in connect-src, and no inline event-handler attributes in any template under src/ (CSP blocks them,
// so one added later would silently do nothing in the browser).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { applyCsp, IOS_MODE, FAMILY_MODE } from '../vite.config.js';

const ROOT = new URL('../', import.meta.url).pathname;
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const content = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/)?.[1] ?? '';
const parse = (policy) => Object.fromEntries(policy.split(';').map((d) => d.trim()).filter(Boolean).map((d) => {
  const [name, ...values] = d.split(/\s+/);
  return [name, values];
}));
const policy = parse(content);
const sha = (s) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;

function jsFiles(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? jsFiles(p) : p.endsWith('.js') ? [p] : [];
  });
}

describe('CSP meta in index.html', () => {
  it('is there, and comes before every script', () => {
    expect(content).not.toBe('');
    expect(html.indexOf('Content-Security-Policy')).toBeLessThan(html.indexOf('<script'));
  });
  it('starts from default-src self and shuts the dangerous doors', () => {
    expect(policy['default-src']).toEqual(["'self'"]);
    expect(policy['object-src']).toEqual(["'none'"]);
    expect(policy['base-uri']).toEqual(["'self'"]);
    expect(policy['form-action']).toEqual(["'self'"]);
  });
  it('script-src has no unsafe-inline, unsafe-eval or wildcard origin', () => {
    const src = policy['script-src'];
    expect(src).toContain("'self'");
    for (const bad of ["'unsafe-inline'", "'unsafe-eval'", "'wasm-unsafe-eval'", "'strict-dynamic'", '*', 'data:', 'blob:', 'https:', 'http:']) expect(src).not.toContain(bad);
    expect(src.filter((v) => v !== "'self'" && !v.startsWith("'sha256-"))).toEqual([]);
  });
  it('the inline boot script is the only inline script, and its hash is current', () => {
    const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    expect(inline).toHaveLength(1);
    expect(policy['script-src']).toContain(sha(inline[0]));
  });
  it('connect-src is self only in the source (the build adds the Supabase origin)', () => {
    expect(policy['connect-src']).toEqual(["'self'"]);
  });
  it('no directive names a host or a wildcard in the source', () => {
    for (const [name, values] of Object.entries(policy)) {
      for (const v of values) expect(v, `${name} ${v}`).toMatch(/^('self'|'none'|'unsafe-inline'|'sha256-[A-Za-z0-9+/=]+'|data:|blob:)$/);
    }
  });
  it("only style-src may use 'unsafe-inline' (the game builds <style> elements and style attributes)", () => {
    for (const [name, values] of Object.entries(policy)) if (name !== 'style-src') expect(values, name).not.toContain("'unsafe-inline'");
  });
});

describe('applyCsp (what the build does to the meta)', () => {
  const env = { VITE_SUPABASE_URL: 'https://abcd.supabase.co', VITE_SUPABASE_ANON_KEY: 'k' };
  const connect = (out) => parse(out.match(/content="([^"]*)"/)[1])['connect-src'];
  const page = html.replace(/'sha256-[^']*'/, "'sha256-STALE'");
  it('re-computes a stale inline-script hash', () => {
    const out = applyCsp(page, { mode: 'production' });
    expect(out).not.toContain('STALE');
    expect(out.match(/content="([^"]*)"/)[1]).toContain(sha(html.match(/<script>([\s\S]*?)<\/script>/i)[1]));
  });
  it('adds exactly the Supabase https and wss origins to connect-src', () => {
    expect(connect(applyCsp(html, { mode: 'production', env }))).toEqual(["'self'", 'https://abcd.supabase.co', 'wss://abcd.supabase.co']);
  });
  it('adds nothing without a Supabase URL', () => {
    expect(connect(applyCsp(html, { mode: 'production' }))).toEqual(["'self'"]);
    expect(connect(applyCsp(html, { mode: FAMILY_MODE }))).toEqual(["'self'"]);
  });
  it('the family builds get the https origin alone, for the play and speed reports: no realtime (wss), no cloud client', () => {
    for (const mode of [FAMILY_MODE, 'board-family']) {
      expect(connect(applyCsp(html, { mode, env }))).toEqual(["'self'", 'https://abcd.supabase.co']);
    }
  });
  it('a malformed Supabase URL fails the build instead of shipping a broken policy', () => {
    expect(() => applyCsp(html, { mode: 'production', env: { VITE_SUPABASE_URL: 'not a url' } })).toThrow();
  });
  it('the iOS build also names its own scheme origin', () => {
    const p = parse(applyCsp(html, { mode: IOS_MODE, env }).match(/content="([^"]*)"/)[1]);
    expect(p['script-src']).toContain('whiskerwalk://app');
    expect(p['script-src']).not.toContain("'unsafe-inline'");
  });
});

describe('no inline handlers in src templates', () => {
  // An attribute written into markup: ` onerror="..."`, ` onclick='...'`. A property assignment (`img.onerror = fn`)
  // has no quote straight after the equals sign and a dot before the name, so it does not match.
  const HANDLER = /\son[a-z]{3,}\s*=\s*(?:"|'|\\"|\\')/;
  const files = jsFiles(join(ROOT, 'src'));
  it('finds the source tree', () => expect(files.length).toBeGreaterThan(100));
  it('has no onerror=/onclick=/onload=-style attribute in any src file', () => {
    const hits = [];
    for (const f of files) readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return; // a comment may say what used to be there
      if (HANDLER.test(line)) hits.push(`${f.slice(ROOT.length)}:${i + 1}: ${line.trim().slice(0, 100)}`);
    });
    expect(hits).toEqual([]);
  });
  it('has no javascript: URLs', () => {
    const hits = files.filter((f) => /["'`]javascript:/i.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
  it('the broken-picture fallback is a data attribute handled by one listener, not an attribute handler', () => {
    const card = readFileSync(join(ROOT, 'src/ui/placecard.js'), 'utf8');
    expect(card).toContain('data-hide-on-error');
    expect(card).toContain("addEventListener('error'");
  });
});
