import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// Text checks on .github/workflows/release.yml and CHANGELOG.md (no YAML parser is installed, so these are
// regex assertions over the file). The release workflow drafts a release for a v* tag and must never deploy.
const ROOT = new URL('..', import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), 'utf8');
const release = read('.github/workflows/release.yml');
const deploy = read('.github/workflows/deploy.yml');
const changelog = read('CHANGELOG.md');

// Lines of a workflow with comments dropped, so a comment that says "deploy" cannot trip a check.
const code = (text) =>
  text
    .split('\n')
    .map((l) => l.replace(/(^|\s)#.*$/, ''))
    .filter((l) => l.trim() !== '')
    .join('\n');

// The text of one top-level key's block (from `key:` to the next top-level key).
function topBlock(text, key) {
  const m = new RegExp(`^${key}:\\n((?:[ \\t]+.*\\n|\\n)*)`, 'm').exec(code(text) + '\n');
  return m ? m[1] : '';
}

// The `run:` commands of a workflow, one per command line, with block scalars flattened.
function runCommands(text) {
  const out = [];
  const lines = code(text).split('\n');
  for (let i = 0; i < lines.length; i++) {
    const m = /^\s*(?:- )?run:\s*(.*)$/.exec(lines[i]);
    if (!m) continue;
    if (m[1] === '|' || m[1] === '>') {
      const indent = /^\s*/.exec(lines[i + 1] || '')[0].length;
      for (i++; i < lines.length && /^\s*/.exec(lines[i])[0].length >= indent; i++) out.push(lines[i].trim());
      i--;
    } else out.push(m[1].trim());
  }
  return out;
}

describe('release workflow', () => {
  it('triggers only on a push of v* tags', () => {
    const on = topBlock(release, 'on');
    expect(on).toMatch(/^\s+push:\s*\n\s+tags:\s*\[\s*'v\*'\s*\]\s*$/m);
    const triggers = on.split('\n').filter((l) => /^ {2}\S/.test(l));
    expect(triggers.map((l) => l.trim())).toEqual(['push:']);
    expect(on).not.toMatch(/branches|pull_request|schedule|workflow_dispatch/);
  });

  it('is read-only by default; only the publish job has contents: write, and it runs no repo code', () => {
    const perms = (block) => block.split('\n').map((l) => l.trim()).filter(Boolean);
    expect(perms(topBlock(release, 'permissions'))).toEqual(['contents: read']);
    const jobs = topBlock(release, 'jobs');
    const parts = jobs.split(/^ {2}(?=\w[\w-]*:\s*$)/m).filter(Boolean);
    const byName = Object.fromEntries(parts.map((p) => [/^(\w[\w-]*):/.exec(p)[1], p]));
    expect(Object.keys(byName).sort()).toEqual(['build', 'publish']);
    // Exactly one `contents: write` in the file, and it is inside publish.
    expect((code(release).match(/contents:\s*write/g) || []).length).toBe(1);
    expect(byName.publish).toMatch(/permissions:\s*\n\s+contents: write\s*\n/);
    expect(byName.build).not.toMatch(/write/);
    expect(byName.build).toMatch(/permissions:\s*\n\s+contents: read\s*\n/);
    // publish needs build, and checks out nothing and installs nothing.
    expect(byName.publish).toMatch(/needs:\s*build\b/);
    expect(byName.publish).not.toMatch(/actions\/checkout|actions\/setup-node|npm |npx |node /);
    expect(byName.publish).toMatch(/actions\/download-artifact@[0-9a-f]{40}/);
    expect(byName.build).toMatch(/actions\/upload-artifact@[0-9a-f]{40}/);
    // The release is created only in publish.
    expect(byName.build).not.toMatch(/gh release/);
    expect(byName.publish).toMatch(/gh release create/);
  });

  it('does not deploy or touch Pages', () => {
    const c = code(release);
    expect(c).not.toMatch(/pages|deploy|id-token|environment:/i);
    expect(c).not.toMatch(/actions\/(configure-pages|upload-pages-artifact|deploy-pages)/);
    expect(c).not.toMatch(/gh-pages|git push/);
  });

  it('pins checkout and setup-node the way deploy.yml does', () => {
    for (const name of ['actions/checkout', 'actions/setup-node']) {
      const re = new RegExp(`uses: ${name}@(v\\d+)`);
      expect(deploy.match(re)?.[1]).toBeTruthy();
      expect(release.match(re)?.[1]).toBe(deploy.match(re)?.[1]);
    }
    expect(release).toMatch(/fetch-depth:\s*0/);
    expect(release).toMatch(/node-version:\s*26\b/);
    expect(release).toMatch(/cache:\s*npm\b/);
  });

  it('runs the same gate commands as deploy.yml, in order, then builds', () => {
    const rel = runCommands(release);
    const gate = ['npm ci', 'npm run typecheck', 'npm run lint', 'npm run anycheck'];
    const depRuns = runCommands(deploy);
    for (const cmd of gate) expect(depRuns).toContain(cmd);
    const at = (cmd) => rel.indexOf(cmd);
    for (const cmd of [...gate, 'npm test', 'npm run build']) expect(at(cmd), cmd).toBeGreaterThanOrEqual(0);
    const order = [...gate, 'npm test', 'npm run build'].map(at);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    // deploy.yml runs the full suite as vitest shards (all of them together); release runs the whole suite in one go.
    expect(depRuns.some((c) => c.startsWith('npx vitest run --shard='))).toBe(true);
  });

  it('drafts the release from the changelog section and attaches a tarball', () => {
    const c = code(release);
    expect(c).toMatch(/gh release create "\$TAG" --draft\b[^\n]*--notes-file notes\.md dist\.tar\.gz/);
    expect(c).toMatch(/GH_TOKEN:\s*\$\{\{\s*github\.token\s*\}\}/);
    expect(c).toMatch(/TAG:\s*\$\{\{\s*github\.ref_name\s*\}\}/);
    expect(c).toMatch(/tar -czf dist\.tar\.gz -C dist \./);
    // A missing section stops the run with a message.
    expect(c).toMatch(/::error::[^\n]*CHANGELOG/);
    expect(c).toMatch(/exit 1/);
    expect(runCommands(release).join('\n')).not.toMatch(/--draft=false|--latest/);
  });

  it('extracts the section for a tag with its own awk', () => {
    const awkSrc = /awk -v ver="\$ver" '\n([\s\S]*?)\n\s*' CHANGELOG\.md/.exec(release);
    expect(awkSrc).not.toBeNull();
    // Same matching rule as the awk program, in JS, over this repo's changelog: "## [X]" or "## [vX]".
    const sectionOf = (ver) => {
      const lines = changelog.split('\n');
      const out = [];
      let found = false;
      for (const l of lines) {
        if (l.startsWith('## [')) {
          if (found) break;
          if (l.startsWith(`## [${ver}]`) || l.startsWith(`## [v${ver}]`)) {
            found = true;
            continue;
          }
        }
        if (found) out.push(l);
      }
      return out.join('\n');
    };
    expect(sectionOf('Unreleased').trim().length).toBeGreaterThan(200);
    expect(sectionOf('1999.01.01')).toBe('');
  });
});

describe('CHANGELOG.md', () => {
  it('has an Unreleased section with entries', () => {
    expect(changelog).toMatch(/^## \[Unreleased\]\s*$/m);
    const after = changelog.split(/^## \[Unreleased\]\s*$/m)[1] || '';
    const body = after.split(/^## /m)[0];
    expect(body).toMatch(/^### (Added|Changed|Fixed|Removed)/m);
    expect(body).toMatch(/^- /m);
  });

  it('has an Earlier section and notes the Reef weather behavior change', () => {
    expect(changelog).toMatch(/^## Earlier\s*$/m);
    expect(changelog).toMatch(/Reef weather/);
  });

  it('every released heading looks like ## [YYYY.MM.DD(.N)] - YYYY-MM-DD', () => {
    const headings = changelog.split('\n').filter((l) => /^## \[/.test(l) && !/^## \[Unreleased\]/.test(l));
    for (const h of headings) expect(h).toMatch(/^## \[\d{4}\.\d{2}\.\d{2}(\.\d+)?\] - \d{4}-\d{2}-\d{2}$/);
  });
});
