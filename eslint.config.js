// Conservative flat config: real-bug rules only, zero errors on day one (typing-plan Step 4).
import globals from 'globals';

const bugRules = [
  'no-undef', 'no-dupe-keys', 'no-dupe-args', 'no-unreachable', 'no-self-assign', 'no-redeclare',
  'no-const-assign', 'no-unsafe-negation', 'no-cond-assign', 'use-isnan', 'valid-typeof',
  'no-func-assign', 'no-import-assign',
];

export default [
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      // Build-time constants injected by vite `define` (vite.config.js).
      globals: { ...globals.browser, __PRIVATE_FAMILY__: 'readonly', __BUILD_STAMP__: 'readonly' },
    },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules: {
      ...Object.fromEntries(bugRules.map((r) => [r, 'error'])),
      'no-unused-vars': 'off',
    },
  },
];
