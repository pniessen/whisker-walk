// One play-test session: the player's tools on one side, the judge on the other. The tool results carry only what a player
// gets (a picture, the screen's words, sound captions); what the judge learns goes to the run folder and nowhere else.
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describeLook } from './game.mjs';
import { createJudge } from './judge.mjs';
import { PLACES } from './places.mjs';

export const MAX_ACTIONS = 150;
const AFTER_DONE = 3; // she may see the ending
const OVER = 'That is the end of today\'s play. Do not press anything else. Say goodbye in one sentence.';

const NOTES = {
  see: { type: 'string', description: 'What you can see and hear right now, in a few plain words.' },
  think: { type: 'string', description: 'What you think the game wants you to do, and why. Say so if you do not know.' },
  try: { type: 'string', description: 'What you are about to try.' },
};
const tool = (name, description, props = {}, required = []) => ({ name, description, inputSchema: { type: 'object', properties: { ...NOTES, ...props }, required: ['see', 'think', 'try', ...required] } });

export const TOOLS = Object.freeze([
  { name: 'look', description: 'Look at the screen again without doing anything.', inputSchema: { type: 'object', properties: {} } },
  tool('hold', 'Hold keys down for a while, then let go. Keys: w, s, a, d, up, down, left, right, space, shift. Several at once are joined with +.', { keys: { type: 'string' }, seconds: { type: 'number', description: '0.2 to 4' } }, ['keys', 'seconds']),
  tool('press', 'Press a key once: e, space, v, c, escape, enter, 1, 2, 3 or q.', { key: { type: 'string' } }, ['key']),
  tool('turn', 'Move the mouse sideways to look around.', { direction: { type: 'string', enum: ['left', 'right'] }, degrees: { type: 'number', description: '5 to 180' } }, ['direction', 'degrees']),
  tool('click', 'Click a button on the screen, named by the words on it.', { button: { type: 'string' } }, ['button']),
  tool('wait', 'Do nothing and watch for a few seconds.', { seconds: { type: 'number', description: '1 to 4' } }, ['seconds']),
]);

export function createSession({ place, outDir, open, maxActions = MAX_ACTIONS }) {
  mkdirSync(outDir, { recursive: true });
  const { job: target } = PLACES[/** @type {keyof typeof PLACES} */ (place)];
  const judge = createJudge({ target });
  const barriers = [];
  const recent = [];
  let meant = /** @type {string[]} */ ([]); // the recipe's own line for each step, once the job has started
  let game = null;
  let looks = 0;
  let actions = 0;
  let afterDone = 0;
  const save = () => writeFileSync(join(outDir, 'judge.json'), JSON.stringify({ place, ...judge.summary(), meant, playerActions: actions, barriers, pageErrors: game?.errors ?? [] }, null, 2));
  const log = (row) => appendFileSync(join(outDir, 'log.ndjson'), `${JSON.stringify(row)}\n`);

  async function view(note = '') {
    const l = await game.look();
    const file = `look-${String(++looks).padStart(3, '0')}.jpg`;
    writeFileSync(join(outDir, file), l.jpeg);
    return { file, words: describeLook(l), content: [{ type: 'image', data: l.jpeg.toString('base64'), mimeType: 'image/jpeg' }, { type: 'text', text: `${note}${describeLook(l)}` }] };
  }

  async function moveOn(shown) {
    const before = await game.state();
    const step = judge.step;
    barriers.push({ step, kind: judge.kind(), picture: shown.file, screen: shown.words, tried: recent.slice(-10), otherJob: before.job && before.job !== target ? before.job : null, cat: before.cat, aim: before.aim, gate: before.gate, holding: before.holding });
    // Another job in the way is finished off first (one job at a time), then ours is started or moved on.
    if (before.job && before.job !== target && before.steps) await game.skip(before.job, before.steps.length - 1);
    await game.skip(target, before.job === target ? before.index : null);
    barriers.at(-1).movedOn = judge.skipped(await game.state());
    recent.length = 0;
  }

  async function act(name, a) {
    if (name === 'hold') await game.hold(a.keys, Number(a.seconds) * 1000);
    else if (name === 'press') await game.press(a.key);
    else if (name === 'turn') await game.turn(a.direction, a.degrees);
    else if (name === 'wait') await game.wait(Number(a.seconds) * 1000);
    else if (name === 'click') {
      if (/head home/i.test(a.button)) return 'You decide to keep playing for now.\n\n';
      if (!(await game.click(a.button))) return `There is no button with "${a.button}" on it.\n\n`;
    } else throw new Error(`no such tool: ${name}`);
    return '';
  }

  return {
    async call(name, args = {}) {
      if (!game) {
        game = await open(place);
        const first = await view(`The walk is starting. The card you read before it said:\n${game.card.map((x) => `- ${x}`).join('\n')}\n\n`);
        log({ n: 0, tool: 'start', picture: first.file, words: first.words, state: await game.state() });
        if (name === 'look') return first.content;
      }
      if (actions >= maxActions || afterDone > AFTER_DONE) return [{ type: 'text', text: OVER }];
      if (name === 'look') return (await view()).content;
      let note = '';
      try { note = await act(name, args); } catch (e) { return [{ type: 'text', text: String(e.message) }]; }
      actions += 1;
      if (judge.done) afterDone += 1;
      const { see, think, try: attempt, ...input } = args;
      recent.push({ see, think, try: attempt, tool: name, input });
      const shown = await view(note);
      const seen = await game.state();
      if (seen.job === target && seen.meant) meant = seen.meant;
      const verdict = judge.act(seen);
      log({ n: actions, tool: name, input, see, think, try: attempt, picture: shown.file, words: shown.words, step: judge.step, state: await game.state() });
      let result = shown;
      if (verdict.barrier !== undefined) {
        await moveOn(shown);
        result = await view();
        log({ n: actions, tool: 'judge-moves-on', picture: result.file, words: result.words, step: judge.step, state: await game.state() });
      }
      save();
      return result.content;
    },
    async close() { if (game) { save(); await game.close(); game = null; } },
  };
}
