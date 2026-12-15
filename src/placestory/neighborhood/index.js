// The Odd Sock Mystery, the Neighbourhood's story: socks vanish from a washing line; she reads two clues, sets a wool trap for
// each of three suspects, names the thief by carrying its stub to the woman, and finds the mouse's nest under the porch. Then the
// mouse is her helper, and on a later walk helps with the squirrel and the button. The state is rules.js, the world is scene.js;
// here: what interact does, what the prompt says, and what moves by itself. The guidance is in the world (marks, glints, the
// woman's shrug); the few words are what the woman says back when she is asked.
import { createSockScene, homeOf } from './scene.js';
import { createMouse, stepMouse, HEAR_R } from './mouse.js';
import { createAnswers, createLooseSocks } from './answers.js';
import { sockCue, SOFT_BIT } from './cue.js';
import { cuesOn } from '../../cues.js';
import { storyAnswers } from '../../answers/index.js';
import { FLAG, CLUES, HOOKS, SOCKS_HOME, SOCK_FLAGS, HOOK_OF, STUB_OF, LABELS, codeOf, readState, stepOf, show } from './rules.js';
import {
  WOMAN, LINE_Y, PEG, DRAG_FROM, TRAIL_END, WRONG_TRAILS, SUSPECTS, PATCHES, AWAY_R, AWAY_S, PORCH, NEST, CRACK, HOLLOW, SOFT, SHELLS, LAWN, R,
} from './layout.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('./rules.js').SockState} SockState */
/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {{ text: string, run: () => void }} Act */

export const SAY = Object.freeze({
  everybody: '“Everybody walks under my line.”',
  watching: '“They won’t come while you’re watching.”',
  socks: '“My socks! Thank you.”',
  button: '“Now a button has gone from my coat.”',
  sewn: '“My button! What a clever pair you are.”',
  crack: 'Only something tiny could squeeze in there.',
});
export const AWARD = 'The Odd Sock Mystery';
export const RUSH_SPEED = 1.5; // m/s, not creeping: too fast for the mouse
const CALM_S = 1.2;
const PUSH_S = 0.9;
const SHIVER_S = 1.2;
const SOFT_IDS = Object.keys(SOFT);

const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const label = (/** @type {string} */ id) => LABELS[/** @type {keyof typeof LABELS} */ (id)];
const family = (/** @type {string} */ id) => (id.startsWith('stub-') ? 'stub' : SOFT_IDS.includes(id) ? 'soft' : id);

// (?cues=1) the wait is over: heard from where she waits, and a round burst where the wool changed
function waitOver(/** @type {StoryHost} */ host, /** @type {{ chime?: () => void } | undefined} */ audio, /** @type {number} */ bits) {
  audio?.chime?.();
  for (const who of SUSPECTS) {
    if (!(bits & STUB_OF[who])) continue;
    const at = { x: PATCHES[who].x, y: host.ground.y(PATCHES[who].x, PATCHES[who].z) + 0.6, z: PATCHES[who].z };
    host.session.fx?.burst?.(at, 0xffffff, 14);
    host.session.fx?.burst?.(at, 0xff9fc8, 8);
  }
}

let lastPrompt = /** @type {{ text: string, run: () => void } | null} */ (null);

/** @param {StoryHost} host */
export function start(host) {
  let st = readState(host.record());
  const scene = createSockScene(host);
  const { session } = host;
  const walk = /** @type {{ audio?: { trill?: (v: number, p?: number) => void, landThump?: () => void, chime?: () => void }, player?: { speed?: number, stalking?: boolean } }} */ (/** @type {unknown} */ (host.walk));
  const squeak = () => walk.audio?.trill?.(0.45, 2.2);
  const away = /** @type {Record<string, number>} */ ({ dog: 0, squirrel: 0, mouse: 0 });
  const doneBefore = host.isDone(); // a new case opens on a later walk, not the one that finished the story
  let fetched = st.mouth === 'button';
  let blocked = false, calm = 0, shiver = 0, refused = 0; // (refused: SOFT_BIT, this walk only)
  let push = /** @type {{ id: string, t: number } | null} */ (null);
  const mouse = createMouse();

  const has = (/** @type {number} */ bits) => (st.flags & bits) === bits;
  const done = () => has(SOCKS_HOME);
  const refresh = () => scene.sync(st, fetched);

  function save() {
    host.setFlags(st.flags);
    host.advance(stepOf(st.flags));
    host.setSlot(0, codeOf(st.mouth));
    host.setSlot(1, st.trail);
    host.setSlot(2, st.open);
    if (done()) {
      host.finish(AWARD);
      host.keep(0); // the detective cap
      host.keep(1); // one odd sock
    }
  }
  function apply(/** @type {Partial<SockState>} */ change) {
    st = { ...st, ...change };
    save();
    refresh();
  }
  const set = (/** @type {number} */ bits) => apply({ flags: st.flags | bits });

  const answers = createAnswers(host, scene), say = storyAnswers(host, walk); // say: every press answers (src/answers/index.js), at the thing, with its sound and line
  // she sniffs a clue: the answer in the world, then what she has learnt
  const sniff = (/** @type {{ x: number, z: number }} */ at, /** @type {number} */ h, /** @type {number} */ bit) => { answers.sniff(at, h); set(bit); };
  const { hide: hideLoose, show: showLoose } = createLooseSocks(session, () => done());

  // ---- what she can do where she stands -------------------------------------
  const mouthFree = () => !session.carry?.mouth.held;
  const mine = () => mouthFree() || host.holding() !== null;
  const canOpenCase = () => doneBefore && done() && !st.open && !has(FLAG.BUTTON);
  const rushing = () => (walk.player?.speed ?? 0) > RUSH_SPEED && walk.player?.stalking !== true;
  const onRoof = (/** @type {At} */ p) => !!session.perched && p.y > PORCH.deck + 0.2 && dist(p, PORCH) < PORCH.w / 2 + 0.3;

  function giveStub() {
    const r = show(st);
    if (!r) return;
    if (r.result === 'wait') { answers.notYet(st.trail); return; }
    apply(r.st);
    if (r.result === 'right') { walk.audio?.chime?.(); squeak(); } else { scene.shrug(); walk.audio?.landThump?.(); }
  }
  function giveSock() {
    const i = Number(st.mouth.slice(4)) - 1;
    apply({ mouth: '', flags: st.flags | SOCK_FLAGS[i] });
    walk.audio?.trill?.(1);
    if (done()) {
      host.say(SAY.socks);
      answers.prize();
      mouse.mode = 'follow'; // the mouse comes out: her helper now
      mouse.t = 0;
      showLoose();
    }
  }

  /** @returns {Act | null} */
  function womanAct() {
    const held = st.mouth;
    if (held.startsWith('stub-')) return { text: 'E — show her the stub of wool', run: giveStub };
    if (held.startsWith('sock')) return { text: 'E — give her the sock', run: giveSock };
    if (held === 'button') return { text: 'E — give her the button', run: () => { apply({ mouth: '', open: 0, flags: st.flags | FLAG.BUTTON }); host.say(SAY.sewn); walk.audio?.chime?.(); } };
    if (canOpenCase()) return { text: 'E — see what is wrong', run: () => { apply({ open: 1 }); host.say(SAY.button); } };
    if (!has(FLAG.NAMED) && !held) return { text: 'E — talk to her', run: () => host.say(SAY.everybody) };
    return null;
  }

  /** The nearest thing lying about that her mouth may take. @returns {string | null} */
  function nearThing(/** @type {At} */ p) {
    let best = /** @type {string | null} */ (null), d = Infinity;
    for (const id of scene.lying) {
      if (id.startsWith('sock') && (!has(FLAG.WARM) || blocked)) continue; // (the babies still need them)
      const k = dist(p, homeOf(id));
      if (k <= (id.startsWith('sock') ? R.nest : R.thing) && k < d) { best = id; d = k; }
    }
    return best;
  }
  /** @returns {Act | null} */
  function thingAct(/** @type {At} */ p) {
    if (!mine()) return null;
    const id = nearThing(p), held = st.mouth;
    if (!id || (id === 'button' && !onRoof(p))) return null;
    if (!held) return { text: id.startsWith('sock') ? 'E — take a sock' : `E — pick up the ${label(id)}`, run: () => { apply({ mouth: id }); say('take', homeOf(id), { lineId: 'answer.take.thing' }); } };
    return family(id) === family(held) && (family(id) === 'stub' || family(id) === 'soft') ? { text: `E — take this ${label(id)} instead`, run: () => { apply({ mouth: id }); say('take', homeOf(id), { lineId: 'answer.take.thing' }); } } : null;
  }
  /** @returns {Act | null} */
  function putBackAct(/** @type {At} */ p) {
    const held = st.mouth;
    if (!['stub', 'soft'].includes(family(held)) || dist(p, homeOf(held)) > R.patch) return null;
    return { text: 'E — put it back', run: () => { apply({ mouth: '' }); say('give', homeOf(held), { lineId: 'answer.give.back' }); } };
  }
  /** @returns {Act | null} */
  function hookAct(/** @type {At} */ p) {
    if (!has(CLUES) || has(FLAG.NAMED) || st.mouth) return null;
    const who = SUSPECTS.find((s) => !(st.flags & HOOK_OF[s]) && dist(p, PATCHES[s]) <= R.patch);
    if (!who) return null;
    return {
      text: 'E — hook a strand of wool here',
      run() {
        const first = !(st.flags & HOOKS);
        away[who] = 0;
        set(HOOK_OF[who]);
        squeak();
        if (first || has(HOOKS)) host.say(SAY.watching);
      },
    };
  }
  /** @returns {Act | null} */
  function nestAct(/** @type {At} */ p) {
    if (!has(FLAG.NAMED) || done() || blocked || dist(p, NEST) > R.nest) return null;
    if (has(FLAG.WARM)) return null; // (the socks are taken by thingAct)
    const held = st.mouth;
    if (family(held) === 'soft') {
      return {
        text: 'E — give it to the mouse',
        run() {
          if (held === 'pompom') {
            apply({ mouth: '', flags: st.flags | FLAG.NEST | FLAG.WARM });
            walk.audio?.trill?.(0.9, 1.6); say('give', NEST, { lineId: 'answer.give.nest' });
          } else { // too wet, or too big: it comes straight back out
            apply({ mouth: '' });
            refused |= SOFT_BIT[/** @type {keyof typeof SOFT_BIT} */ (held)]; push = { id: held, t: 0 };
            squeak(); say('notyet', NEST, { lineId: 'answer.notyet.wet' });
          }
        },
      };
    }
    return held ? null : { text: 'E — tug a sock', run: () => { shiver = SHIVER_S; squeak(); say('use', NEST, { lineId: 'answer.use.tug' }); } };
  }
  /** The mouse at the porch roof's crack, or at the oak: the squirrel's case. @returns {Act | null} */
  function caseAct(/** @type {At} */ p) {
    if (!st.open || fetched || has(FLAG.BUTTON)) return null;
    const crack = onRoof(p) && dist(p, CRACK) <= R.crack;
    const hollow = !session.perched && dist(p, HOLLOW) <= R.hollow;
    if (!crack && !hollow) return null;
    if (mouse.mode === 'follow' && Math.hypot(mouse.x - p.x, mouse.z - p.z) < 2.2) {
      return { text: 'E — show the mouse', run: () => { mouse.mode = 'squeeze'; mouse.t = 0; mouse.at = crack ? 'crack' : 'hollow'; squeak(); say('give', { x: mouse.x, z: mouse.z }, { lineId: 'answer.give.show' }); } };
    }
    return crack && mouse.mode !== 'squeeze' ? { text: 'E — peek into the crack', run: () => host.say(SAY.crack) } : null;
  }

  /** @returns {Act | null} */
  function act(/** @type {At} */ p) {
    if (push) return null;
    if (session.perched) return caseAct(p) ?? thingAct(p);
    if (dist(p, WOMAN) <= R.woman) return mine() ? womanAct() : null;
    if (has(FLAG.NAMED)) {
      return nestAct(p) ?? thingAct(p) ?? putBackAct(p) ?? caseAct(p);
    }
    if (!(st.flags & FLAG.THREAD) && dist(p, PEG) <= R.clue) return { text: 'E — sniff the thread on the peg', run: () => { sniff(PEG, LINE_Y, FLAG.THREAD); say('look', PEG, { lineId: 'answer.look.thread' }); } };
    if (!(st.flags & FLAG.DRAG) && dist(p, DRAG_FROM) <= R.clue) return { text: 'E — sniff the line in the dirt', run: () => { sniff(DRAG_FROM, 0.15, FLAG.DRAG); say('look', DRAG_FROM, { lineId: 'answer.look.drag' }); } };
    return thingAct(p) ?? hookAct(p) ?? putBackAct(p);
  }

  // ---- what happens by itself ---------------------------------------------
  // a patch changes once she has stayed far enough from it for long enough
  function patches(/** @type {number} */ dt, /** @type {At} */ p) {
    if (has(FLAG.NAMED)) return;
    let bits = 0;
    for (const who of SUSPECTS) {
      if (!(st.flags & HOOK_OF[who]) || st.flags & STUB_OF[who]) continue;
      away[who] = dist(p, PATCHES[who]) > AWAY_R ? away[who] + dt : 0;
      if (away[who] >= AWAY_S) bits |= STUB_OF[who];
    }
    if (!bits) return;
    set(bits);
    if (cuesOn()) waitOver(host, walk.audio, bits);
  }
  function follows(/** @type {At} */ p) {
    if (has(FLAG.DRAG) && !has(FLAG.TRAIL) && dist(p, TRAIL_END) <= R.end) set(FLAG.TRAIL);
    if (st.trail && dist(p, WRONG_TRAILS[st.trail - 1].to) <= R.end) apply({ trail: 0 });
  }
  function porch(/** @type {number} */ dt, /** @type {At} */ p) {
    const d = dist(p, NEST);
    if (has(FLAG.NAMED) && !has(FLAG.WARM) && !session.perched) {
      if (d < R.porch && rushing()) {
        if (!blocked) squeak();
        blocked = true;
        calm = 0;
      } else if (blocked) {
        calm += dt;
        if (calm >= CALM_S || d > R.porch + 0.8) blocked = false;
      }
      if (!blocked && d <= R.nest && !has(FLAG.NEST)) { set(FLAG.NEST); squeak(); }
    } else blocked = false;
  }

  // a thing the mouse will not have, shoved back out to where it lay
  function shove(/** @type {number} */ dt) {
    if (!push) return;
    push.t += dt;
    const k = Math.min(1, push.t / PUSH_S), to = homeOf(push.id);
    const it = /** @type {{ mesh?: import('three').Object3D } | undefined} */ (session.carry?.items.list.find((i) => i.id === `story-neighborhood-${push?.id}`));
    it?.mesh?.position.set(NEST.x + (to.x - NEST.x) * k, 0.1 + Math.sin(Math.PI * k) * 0.8, NEST.z + (to.z - NEST.z) * k);
    if (k >= 1) { push = null; refresh(); }
  }

  /** Where the pale glints stand: what is worth a look now. */
  function targets() {
    const out = /** @type {{ x: number, z: number, h?: number }[]} */ ([]);
    const f = st.flags, held = st.mouth;
    const lying = scene.lying.filter((id) => !id.startsWith('sock'));
    if (held.startsWith('stub-') || held.startsWith('sock') || held === 'button') {
      if (st.trail) out.push({ ...WRONG_TRAILS[st.trail - 1].to, h: 0.4 });
      else out.push({ ...WOMAN, h: 1.9 });
    } else if (done()) {
      if (canOpenCase()) out.push({ ...WOMAN, h: 1.9 });
      if (st.open && !fetched) out.push({ x: PORCH.x - 0.4, z: PORCH.z + PORCH.d / 2 + 0.1, h: 1.1 }, { ...SHELLS[0], h: 0.35 });
      if (st.open && fetched) out.push({ ...CRACK, h: PORCH.roof + 0.45 });
    } else if (f & FLAG.NAMED) {
      if (!(f & FLAG.NEST)) out.push({ x: PORCH.x, z: PORCH.z + PORCH.d / 2 + 0.2, h: 0.35 });
      else if (!(f & FLAG.WARM)) out.push(...(held ? [{ ...NEST, h: 0.45 }] : lying.map((id) => ({ ...homeOf(id), h: 0.4 }))));
      else out.push({ ...NEST, h: 0.45 });
    } else if (st.trail) out.push({ ...WRONG_TRAILS[st.trail - 1].to, h: 0.4 });
    else if (!has(CLUES)) {
      if (!(f & FLAG.THREAD)) out.push({ ...PEG, h: 0.55 });
      if (!(f & FLAG.DRAG)) out.push({ ...DRAG_FROM, h: 0.3 });
      else if (!(f & FLAG.TRAIL)) out.push({ ...TRAIL_END, h: 0.35 });
    } else {
      for (const who of SUSPECTS) if (!(f & HOOK_OF[who]) || f & STUB_OF[who]) out.push({ ...PATCHES[who], h: 0.55 });
    }
    return out;
  }

  // Her mouth is wanted elsewhere (a job, a second cat): what she holds of the story's goes back where it lay.
  function letGo() { if (st.mouth) apply({ mouth: '' }); }

  // A job under way gets her mouth once she is off the story's lawn (it never shuts the story: she may carry on here, and come
  // back to it). Else what the record says she holds is put back in her mouth, if it is free.
  function mind(/** @type {At} */ p) {
    const off = p.x < LAWN.minX || p.x > LAWN.maxX || p.z < LAWN.minZ || p.z > LAWN.maxZ;
    if (off && host.jobBusy()) letGo();
    else if (st.mouth && host.holding() !== st.mouth && mouthFree()) refresh();
  }

  save(); // (what a merge of two devices left askew is put right once)
  refresh();

  // sockCue's input and lines, reused each frame
  const cueNow = { st, lying: scene.lying, fetched: false, following: false, canOpen: false, refused: 0 };
  const cueSay = { watching: () => host.say(SAY.watching), everybody: () => host.say(SAY.everybody) };

  return {
    settled: hideLoose,
    softPaws: () => !done(), // she may creep onto the dog's lawn, stop there and hook her wool
    paused() { blocked = false; letGo(); },
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {At} */ p) {
      hideLoose();
      mind(p);
      patches(dt, p);
      follows(p);
      porch(dt, p);
      stepMouse(mouse, dt, p, {
        named: has(FLAG.NAMED), caseOpen: st.open === 1, blocked, onRoof: onRoof(p), perched: !!session.perched, reducedMotion: host.reducedMotion,
        squeak, fetch: () => { fetched = true; walk.audio?.chime?.(); refresh(); },
      });
      scene.placeMouse(mouse.x, mouse.h, mouse.z, mouse.yaw, mouse.seen);
      shove(dt);
      shiver = Math.max(0, shiver - dt);
      scene.shiver(shiver);
      scene.seeThrough(!session.perched && Math.abs(p.x - PORCH.x) < PORCH.w / 2 + 0.2 && Math.abs(p.z - PORCH.z) < PORCH.d / 2 + 0.5, dt);
      scene.update(dt, p);
      scene.glint(host.marks ? [] : targets(), p); // (the cue marks instead, when they are here)
    },
    prompt: (/** @type {At} */ p) => { lastPrompt = act(p); return lastPrompt?.text ?? null; },
    cue() {
      cueNow.st = st; cueNow.lying = scene.lying; cueNow.fetched = fetched; cueNow.following = mouse.mode === 'follow'; cueNow.canOpen = canOpenCase(); cueNow.refused = refused;
      return sockCue(cueNow, session.cat.position, cueSay);
    },
    interact() { lastPrompt?.run?.(); },
    meow(/** @type {At} */ p) {
      if (!done() || mouse.mode === 'squeeze' || dist(p, NEST) > HEAR_R) return;
      mouse.mode = 'follow';
      mouse.t = 0;
      squeak();
    },
    dispose() {
      showLoose();
      scene.dispose();
    },
    // (for the tests)
    get state() { return st; },
    get mouse() { return mouse; },
    get blocked() { return blocked; },
    scene,
    targets,
  };
}

export const story = { start };
