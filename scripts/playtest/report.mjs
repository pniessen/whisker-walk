// Turns a run folder's judge.json into the report (docs/reviews/playtest/<date>-<place>.md). The "Suggested fix" lines are
// for whoever reads the run: the harness leaves them to be written.
const WHAT = {
  story: 'The story\'s next step',
  quick: 'Do it',
  errand: 'Finish the errand she started',
  quest: 'Finish the neighbour\'s quest',
  tally: 'Finish a tally',
  find: 'Find the trouble: walk up to whoever needs help, so the job starts',
  listen: 'Go to the one who is calling or showing something',
  follow: 'Follow it to where it goes',
  reach: 'Get up to it',
  carry: 'Pick the thing up, or take it where it belongs',
  sneak: 'Creep past without being seen',
  hunt: 'Chase it and pounce',
};
export const RESULT_WORDS = Object.freeze({ unaided: 'done unaided', confused: 'done after confusion', blocked: '**BLOCKED**' });
export const stepWords = (kind) => WHAT[kind] ?? kind;

export function report({ date, judge, usage, wish = /** @type {string | null} */ (null) }) {
  const meantAt = (/** @type {number} */ step) => (judge.meant?.[step - 1] ? `. Meant: “${judge.meant[step - 1]}”` : '');
  const rows = judge.steps.map((s) => `| ${s.step + 1} | ${stepWords(s.kind)}${meantAt(s.step)} | ${RESULT_WORDS[s.result]} | ${s.actions || 'skipped over'} |`);
  if (judge.stoppedAt) rows.push(`| ${judge.stoppedAt.step + 1} | ${stepWords(judge.stoppedAt.kind)} | not finished when the session ended | ${judge.stoppedAt.actions} |`);
  const barriers = judge.barriers.map((b, i) => {
    const last = b.tried.at(-1) ?? {};
    const keys = b.tried.map((t) => `${t.tool} ${Object.values(t.input ?? {}).join(' ')}`.trim()).join(', ');
    const kind = judge.steps.find((s) => s.step === b.step)?.kind ?? b.kind;
    return [`### Barrier ${i + 1}: step ${b.step + 1}, ${stepWords(kind)}`,
      judge.meant?.[b.step - 1] ? `- The game means the child to think: “${judge.meant[b.step - 1]}”` : null,
      `- The player believed: ${last.think ?? '(no words)'}`,
      `- The player saw: ${last.see ?? '(no words)'}`,
      `- Last tries: ${keys || '(none)'}`,
      b.gate?.length ? `- The game was holding another job at the time (one job at a time): ${b.gate.join(', ')}` : null,
      b.holding ? `- The cat was carrying: ${b.holding}` : null,
      b.movedOn === false ? '- The judge could not move the game past this step.' : null,
      `- Picture: ${b.picture}`,
      b.otherJob ? `- It had started another job instead: ${b.otherJob}` : null,
      '- In plain words: _to be written_',
      '- Suggested fix: _to be written_'].filter(Boolean).join('\n');
  });
  return [`# Play-test: ${judge.place}, ${date}`,
    `Job watched: \`${judge.target}\`. Player: ${usage?.model ?? 'unknown'} with only the screen, its words and sound captions. ${judge.done ? 'The job was finished (blocked steps were moved on by the judge).' : 'The job was NOT finished.'}`,
    ...(wish ? [`The player's wish: “${wish}”.`] : []),
    `Player actions: ${judge.playerActions}. Tokens: ${usage ? `${usage.input} input, ${usage.cacheRead} cache read, ${usage.cacheWrite} cache write, ${usage.output} output (about $${usage.cost.toFixed(2)} at list price)` : 'unknown'}.${judge.otherJobs.length ? ` Other jobs it wandered into: ${judge.otherJobs.join(', ')}.` : ''}`,
    '## Steps', '| Step | What it asks | Result | Actions |\n|---|---|---|---|', rows.join('\n'),
    '## Barriers', barriers.join('\n\n') || 'None.',
    ...(judge.pageErrors?.length ? ['## Page errors', judge.pageErrors.map((e) => `- ${e}`).join('\n')] : []),
  ].join('\n\n').replace('|---|---|---|---|\n\n', '|---|---|---|---|\n');
}
