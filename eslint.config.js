// Conservative flat config: real-bug rules only, zero errors on day one (typing-plan Step 4).
import globals from 'globals';

const bugRules = [
  'no-undef', 'no-dupe-keys', 'no-dupe-args', 'no-unreachable', 'no-self-assign', 'no-redeclare',
  'no-const-assign', 'no-unsafe-negation', 'no-cond-assign', 'use-isnan', 'valid-typeof',
  'no-func-assign', 'no-import-assign',
];

// HTML-sink bans (docs/htmlsink-check.md, docs/security-audit.md "Layer 1"). Each selector has an id so
// an override can drop exactly one for a file the audit judged safe (no src edits, no inline disables).
const HTML_SINK_BANS = {
  outerHTML: { selector: "AssignmentExpression[left.property.name='outerHTML']", message: 'outerHTML assignment: needs review (build the markup with escapeHtml and add an override in eslint.config.js with the reason)' },
  innerHTMLPlus: { selector: "AssignmentExpression[operator='+='][left.property.name=/^(innerHTML|outerHTML)$/]", message: 'Build the whole string once and assign it; += re-parses the element and hides escaping.' },
  insertAdjacent: { selector: "CallExpression[callee.property.name='insertAdjacentHTML'][arguments.1.type!='Literal']", message: 'insertAdjacentHTML with a non-literal needs review: escape every interpolation and add an override in eslint.config.js.' },
  urlAttrs: { selector: "AssignmentExpression[left.property.name=/^(href|srcdoc)$/][right.type!='Literal']", message: 'Assigning href/srcdoc from a non-literal is banned: untrusted text must never become a URL or a document.' },
  setAttrDynamic: { selector: "CallExpression[callee.property.name='setAttribute'][arguments.0.value=/^(on.*|href|src|srcdoc|style|formaction|xlink:href)$/i][arguments.1.type!='Literal']", message: 'setAttribute of href/src/srcdoc/style/on*/formaction with a non-literal value is banned.' },
  // Not banned: setAttribute with a computed NAME. three.js geometry.setAttribute(name, attr) is everywhere (32 hits), so the
  // rule cannot tell it from the DOM one; the literal-name ban above plus the scan test cover the real risk.
};
const sinkBans = (skip = []) => [
  'error',
  ...Object.entries(HTML_SINK_BANS).filter(([id]) => !skip.includes(id)).map(([, v]) => v),
];

export default [
  // the private family submodule's tests are tests, like test/ (never linted here), not game source
  { ignores: ['src/family/private/test/**'] },
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      // Build-time constants injected by vite `define` (vite.config.js).
      globals: { ...globals.browser, __PRIVATE_FAMILY__: 'readonly', __BUILD_STAMP__: 'readonly', __BOARD__: 'readonly', __DAD_SHOW_SIGNS__: 'readonly' },
    },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules: {
      ...Object.fromEntries(bugRules.map((r) => [r, 'error'])),
      'no-unused-vars': 'off',
      // HTML-sink bans. All of these are green on the tree today (audit "Sinks reviewed and judged safe").
      'no-eval': 'error',
      'no-new-func': 'error',
      'no-implied-eval': 'error', // setTimeout/setInterval with a string
      'no-restricted-properties': ['error',
        { object: 'document', property: 'write', message: 'document.write is banned' },
        { object: 'document', property: 'writeln', message: 'document.writeln is banned' },
      ],
      'no-restricted-syntax': sinkBans(),
    },
  },
  // Line-length ratchet: the file-size ratchet counts lines, so without this code gets packed onto one line.
  // Today's long lines are counted per file in scripts/linelength-baseline.json (ESLint bulk suppressions): a file
  // with more of them than recorded fails `npm run lint`; `npm run linelength:lower` lowers the counts, never raises.
  // The private family submodule is left out: CI does not check it out, so its lines cannot be recorded here.
  {
    files: ['src/**/*.js'],
    ignores: ['src/family/private/**'],
    rules: { 'max-len': ['error', { code: 200 }] },
  },
  // The reviewed exceptions. Each names the one ban it lifts and why; everything else still applies.
  {
    files: ['src/ui/homecolony.js'],
    // Audit "outerHTML =": the player-pets roster is replaced from the escaped rowsHtml built just above.
    rules: { 'no-restricted-syntax': sinkBans(['outerHTML']) },
  },
  {
    files: ['src/ui/freshcat.js', 'src/main.js', 'src/boot/frameloop.js'],
    // Audit "insertAdjacentHTML": freshcat uses escapeHtml/e() and the phrase catalog (x3); main.js inserts the
    // constant WALK_ENDED_LINE (that code now lives in boot/frameloop.js).
    rules: { 'no-restricted-syntax': sinkBans(['insertAdjacent']) },
  },
];
