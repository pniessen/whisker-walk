// One play-test session: the player's tools on one side, the judge on the other. The tool results carry only what a player
// gets (pictures, the screen's words, sound captions); what the judge learns goes to the run folder and nowhere else. The one
// exception is the CONTROL player (players.mjs), who is told each step by its GUIDE line and whose runs are kept apart.
import { appendFileSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describeLook } from './game.mjs';
import { createJudge } from './judge.mjs';
import { PLACES } from './places.mjs';
import { observe, progressOf } from './observe.mjs';
import { PLAYERS, guideFor, loadJobStarts, moveFor, skim, walkTarget } from './players.mjs';

export const MAX_ACTIONS = 150;
// The most actions a session may take, by kind of item (a story has several steps, an errand one).
export const MAX_BY_GROUP = Object.freeze({ story: 220, job: 160, errand: 90 });
export const QUICK_STUCK_AFTER = 40; // an errand or a find has no steps to move between: she gets longer to get there and do it
export const STORY_WAIT_MS = 100_000; // a stuck story step: the judge first lets the game run this long (a story may take a step itself)
export const GIVE_UPS = 3; // the impatient player may give up this many times; after that the session ends
const picture = (/** @type {Buffer} */ b) => ({ type: 'image', data: b.toString('base64'), mimeType: 'image/jpeg' });
const AFTER_DONE = 3; // she may see the ending
const OVER = 'That is the end of today\'s play. Do not press anything else. Say goodbye in one sentence.';
const BACK = 'A little later, you come back to the game and want to play again. Keep playing until you are told it is the end.\n\n';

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
  tool('click', 'Click with the mouse: on a button, named by the words on it, or on a spot in the picture, given as x and y (pixels from the top left of the 960 by 600 picture).', { button: { type: 'string' }, x: { type: 'number' }, y: { type: 'number' } }),
  tool('wait', 'Do nothing and watch for a few seconds.', { seconds: { type: 'number', description: '1 to 4' } }, ['seconds']),
]);
export const GIVE_UP = Object.freeze({ name: 'give_up', description: 'Stop trying, because you are bored or stuck. Say why in a few words.', inputSchema: { type: 'object', properties: { why: { type: 'string', description: 'Why you are giving up.' } }, required: ['why'] } });
/** The control's own (never a newcomer's): the guide's NEXT MOVE, made from where the cat is at that moment. */
export const GO = Object.freeze(tool('go', 'Make the NEXT MOVE the guide gives: the turn and the walk, measured afresh from where you are now.'));
/** The tools a kind of player has: the same six for all; the impatient child may give up; the control may make the guide's move. */
export const toolsFor = (/** @type {string} */ kind) => {
  const p = PLAYERS[/** @type {keyof typeof PLAYERS} */ (kind)];
  return p?.giveUp ? [...TOOLS, GIVE_UP] : p?.guide ? [...TOOLS, GO] : TOOLS;
};

/** A short count of what the player tried, for the record. */
export const triedWords = (/** @type {{ tool: string, input?: Record<string, unknown> }[]} */ tried) => tried.map((t) => `${t.tool} ${Object.values(t.input ?? {}).join(' ')}`.trim()).join(', ');

export function createSession({ place, item = undefined, outDir, open, maxActions = undefined, player = 'careful' }) {
  mkdirSync(outDir, { recursive: true });
  const who = PLAYERS[/** @type {keyof typeof PLAYERS} */ (player)] ?? PLAYERS.careful;
  const what = item ?? { id: place, place, group: 'job', watch: { type: 'job', job: PLACES[/** @type {keyof typeof PLACES} */ (place)].job } };
  const { watch } = what;
  const most = maxActions ?? MAX_BY_GROUP[/** @type {keyof typeof MAX_BY_GROUP} */ (what.group)] ?? MAX_ACTIONS;
  const target = watch.type === 'job' ? watch.job : what.id;
  const story = watch.type === 'story';
  const quick = !['job', 'save', 'story'].includes(watch.type);
  const chapter = watch.type === 'save' && watch.unit === 'step' && watch.path.length === 2 && watch.path[1] === 'step'; // (a stuck step can be told for her)
  const keys = /** @type {string[]} */ ([]); // a story's steps met so far (its cue keys, in order)
  let last = /** @type {any} */ (null); // the seam's latest state
  const goalOf = (/** @type {any} */ s) => (story ? s?.story?.goal : s?.aim) ?? null;
  const far = () => { const g = goalOf(last), c = last?.cat; return g && c ? Math.hypot(g.x - c.x, g.z - c.z) : null; };
  const byGame = (/** @type {string} */ kind) => !!last?.story?.nudged?.includes(kind);
  const judge = createJudge({ target, ...(quick ? { stuckAfter: watch.type === 'scent' ? 90 : QUICK_STUCK_AFTER } : {}), ...(story ? { first: 1 } : {}), far, byGame });
  let over = false;
  let from = 0; // the units the planted save already holds
  let error = null;
  const barriers = [];
  const recent = [];
  let meant = /** @type {string[]} */ ([]); // the recipe's own line for each step, once the job has started
  let game = null;
  let looks = 0;
  let actions = 0;
  let afterDone = 0;
  let gaveUp = 0;
  const started = Date.now();
  const save = () => { writeFileSync(join(outDir, 'judge.json.tmp'), JSON.stringify({ place: what.id, player, ...judge.summary(), meant, keys, playerActions: actions, barriers, gaveUp, minutes: Math.round((Date.now() - started) / 6000) / 10, pageErrors: game?.errors ?? [], error }, null, 2)); renameSync(join(outDir, 'judge.json.tmp'), join(outDir, 'judge.json')); }; // (written whole, then renamed: a server stopped mid-write left an empty record, 2026-12-22)
  const log = (row) => appendFileSync(join(outDir, 'log.ndjson'), `${JSON.stringify(row)}\n`);
  const seenNow = async () => { last = await game.state(); return observe(what, last, from, keys); };

  /** What this player is told: a skimming child gets the first words of each line; the control gets its guide. */
  function tell(/** @type {any} */ l, /** @type {{ x: number, z: number }[] | null} */ route, /** @type {any} */ via, /** @type {any} */ aim = null) {
    const words = who.skim ? describeLook({ ...l, text: l.text.map((t) => skim(t, who.skim)), toasts: l.toasts.map((t) => skim(t, who.skim)) }) : describeLook(l);
    return who.guide && last ? `${words}\n\n${guideFor(what, last, route, via, aim)}` : words;
  }
  const passed = /** @type {Map<string, number>} */ (new Map()); // the control's walkthrough waypoints passed, per step
  async function view(note = '') {
    const l = await game.look();
    const file = `look-${String(++looks).padStart(3, '0')}.jpg`;
    writeFileSync(join(outDir, file), l.jpeg);
    last = await game.state();
    const aim = who.guide ? walkTarget(what, last, passed) : null;
    const route = aim?.to && (!aim.via || aim.via.n === 1) ? await game.route(aim.to.x, aim.to.z).catch(() => null) : null;
    const words = tell(l, route, aim?.via ?? null, aim);
    return { file, words, content: [...(l.before ?? []).map(picture), picture(l.jpeg), { type: 'text', text: `${note}${l.before?.length ? 'The pictures are a moment apart, in order: the last one is now.\n\n' : ''}${words}` }] };
  }

  async function moveOn(shown, why = null) {
    const before = await game.state();
    const step = judge.step;
    const barrier = { step, kind: judge.kind(), picture: shown.file, screen: shown.words, tried: recent.slice(-10), gaveUp: why, otherJob: before.job && before.job !== target ? before.job : null, cat: before.cat, aim: goalOf(before), gate: before.gate, holding: before.holding, story: before.story ? { key: before.story.key, words: before.story.words } : null };
    barriers.push(barrier);
    recent.length = 0;
    if (watch.type === 'job') {
      // Another job in the way is finished off first (one job at a time), then ours is started or moved on.
      if (before.job && before.job !== target && before.steps) await game.skip(before.job, before.steps.length - 1);
      await game.skip(target, before.job === target ? before.index : null);
    } else if (story) {
      // A story step: first the game runs on (a story may take the step itself after a while), then the cat is put at the step's goal.
      // A second barrier on the same step ends the session: the judge cannot do a story's press for her.
      if (barriers.filter((b) => b.step === step).length > 1) { over = true; barrier.movedOn = false; return; }
      for (let t = 0; t < STORY_WAIT_MS && !over; t += 10_000) {
        await game.idle(10_000);
        if (observe(what, (last = await game.state()), from, keys).index + 1 > step) break;
      }
      const s = observe(what, last, from, keys);
      if (s.index + 1 <= step && before.story?.goal) { await game.place(before.story.goal.x, before.story.goal.z); barrier.placed = true; }
    } else if (chapter) {
      // A chapter story is told one step further in her save, and the walk starts again.
      const [place] = watch.path;
      const to = (before.save?.[place]?.step | 0) + 1;
      await game.close();
      game = await open(what, (s) => { s[place] = { ...(before.save?.[place] ?? {}), step: to }; });
    } else { over = true; barrier.movedOn = false; return; }
    barrier.movedOn = judge.skipped(await seenNow());
    if (!barrier.movedOn && chapter) over = true;
  }

  async function act(name, a) {
    if (name === 'hold') await game.hold(a.keys, Number(a.seconds) * 1000);
    else if (name === 'press') await game.press(a.key);
    else if (name === 'turn') await game.turn(a.direction, a.degrees);
    else if (name === 'wait') await game.wait(Number(a.seconds) * 1000);
    else if (name === 'go' && who.guide) {
      last = await game.state();
      const aim = walkTarget(what, last, passed);
      const route = aim.to && (!aim.via || aim.via.n === 1) ? await game.route(aim.to.x, aim.to.z).catch(() => null) : null;
      const m = moveFor(last, route, aim.via, aim.goal);
      if (!m) return 'The guide has no move just now.\n\n';
      if (m.there) return 'You are at the goal: no move to make.\n\n';
      if (Math.abs(m.deg) > 3) await game.turn(m.deg > 0 ? 'right' : 'left', Math.abs(m.deg));
      await game.hold(aim.follow ? 'shift+w' : 'w', m.secs * 1000);
    } else if (name === 'click') {
      if (a.button && /head home/i.test(a.button)) return 'You decide to keep playing for now.\n\n';
      if (a.button) { if (!(await game.click(a.button))) return `There is no button with "${a.button}" on it.\n\n`; }
      else if (Number.isFinite(Number(a.x)) && Number.isFinite(Number(a.y))) await game.clickAt(Number(a.x), Number(a.y));
      else return 'Say which button (its words), or where in the picture (x and y).\n\n';
    } else throw new Error(`no such tool: ${name}`);
    return '';
  }

  return {
    async call(name, args = {}) {
      if (!game) {
        game = await open(what);
        if (who.guide && watch.type === 'job') await loadJobStarts(what.place).catch(() => {}); // (where an unnoticed job waits, for the guide)
        last = await game.state();
        if (watch.type === 'save') from = progressOf(watch, last).p;
        observe(what, last, from, keys);
        const card = who.skim ? game.card.map((x) => skim(x, who.skim)) : game.card;
        const first = await view(`The walk is starting. The card you read before it said:\n${card.map((x) => `- ${x}`).join('\n')}\n\n`);
        log({ n: 0, tool: 'start', player, picture: first.file, words: first.words, state: { ...last, save: undefined } });
        if (name === 'look') return first.content;
      }
      if (over || actions >= most || afterDone > AFTER_DONE) return [{ type: 'text', text: OVER }];
      if (name === 'look') return (await view()).content;
      if (name === 'give_up' && who.giveUp) {
        gaveUp += 1;
        const shown = await view();
        recent.push({ tool: 'give_up', input: { why: args.why }, think: args.why });
        log({ n: actions, tool: 'give_up', why: args.why, step: judge.step, picture: shown.file });
        if (gaveUp >= GIVE_UPS || judge.done) { over = true; barriers.push({ step: judge.step, kind: judge.kind(), picture: shown.file, screen: shown.words, tried: recent.slice(-10), gaveUp: args.why, movedOn: false }); save(); return [{ type: 'text', text: OVER }]; }
        await moveOn(shown, String(args.why ?? ''));
        save();
        if (over) return [{ type: 'text', text: OVER }];
        return (await view(BACK)).content;
      }
      let note = '';
      try { note = await act(name, args); } catch (e) { return [{ type: 'text', text: String(e.message) }]; }
      actions += 1;
      if (judge.done) afterDone += 1;
      const { see, think, try: attempt, ...input } = args;
      recent.push({ see, think, try: attempt, tool: name, input });
      const shown = await view(note);
      const raw = last;
      if (raw.job === target && raw.meant) meant = raw.meant;
      const verdict = judge.act(observe(what, raw, from, keys));
      log({ n: actions, tool: name, input, see, think, try: attempt, picture: shown.file, words: shown.words, step: judge.step, limit: judge.limit, state: { ...raw, save: undefined } });
      let result = shown;
      if (verdict.barrier !== undefined) {
        await moveOn(shown);
        if (over) { save(); return [{ type: 'text', text: OVER }]; }
        result = await view();
        log({ n: actions, tool: 'judge-moves-on', picture: result.file, words: result.words, step: judge.step });
      }
      save();
      return result.content;
    },
    async close() { if (game) { save(); await game.close(); game = null; } },
  };
}
