// The Ginger Show-off, the Fairground's story (docs/story-drafts/fairground.md): Marmalade shows off by the merry-go-round.
// Two tricks, Ding! and the horse hop, each 0 to 3 ribbons; she practises as she likes, then comes the show, in which he
// goes first. A lost show costs nothing and a meow starts the next; a won one makes him her friend, and from then on he
// gives her a leg-up to the bandstand roof. Everything is told in the world: the only words are the prompt lines.
// The numbers are rules.js and the places layout.js; the cat is rival.js and what he does tricks.js; the visitors
// crowd.js; the show contest.js, her goes goes.js, the leg-up legup.js, the picture view.js, a clear line from the camera
// clearview.js, the sign that a job comes first busy.js. Here they are wired.
import { buildFairCast } from './things.js';
import { createRival } from './rival.js';
import { createCrowd } from './crowd.js';
import { createWays } from './ways.js';
import { createTricks } from './tricks.js';
import { createContest, FRIEND } from './contest.js';
import { createGoes } from './goes.js';
import { createLegUp } from './legup.js';
import { createFairView } from './view.js';
import { createClearView } from './clearview.js';
import { createBusyCue } from './busy.js';
import { fairCue } from './cue.js';
import * as L from './layout.js';
import { callVoice } from '../../catvoice.js';
import { coop } from '../../coopseam.js';
import { claimOwn, releaseOwn } from '../../jobgate.js';
import { answer } from '../../answers/index.js';

/** @typedef {import('./types.js').StoryHost} StoryHost */
/** @typedef {import('./types.js').At} At */
/** @typedef {import('./types.js').Spot} Spot */

const GATE = 'story-fair'; // its hold on the walk's one-job-at-a-time gate (src/jobgate.js)

const flat = (/** @type {Spot} */ a, /** @type {Spot} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** The cast put in the world, and what every part of the story is given. */
function setUp(/** @type {StoryHost} */ host) {
  const session = /** @type {import('./types.js').Session} */ (host.session);
  const fair = session.fair;
  if (!fair?.sim || !fair.show) return null;
  const walk = /** @type {{ player: import('./types.js').Player, audio?: import('./types.js').Audio, camera?: import('three').PerspectiveCamera }} */ (/** @type {unknown} */ (host.walk));
  const area = /** @type {{ colliders: { x: number, z: number, r: number }[], bounds?: { minX: number, maxX: number, minZ: number, maxZ: number }, anchors: { visitorLoop: Spot[] } }} */ (/** @type {unknown} */ (host.areaData));
  const cast = buildFairCast(host.ground);
  for (const o of cast.all) host.add(o);
  const solid = { colliders: area.colliders, swept: fair.sim.swept, bounds: area.bounds };
  const rival = createRival(cast.rival, createWays(solid, L.CAT_CLEAR, L.CAT_NODES), host.ground);
  rival.place(L.HOME, L.MGR);
  // (he takes the little ginger stray's place while he is here)
  const stray = host.scene.getObjectByName('fair:stray');
  if (stray) { stray.userData.away = true; stray.visible = false; }
  let saved = host.record();
  /** @type {import('./types.js').Ctx} */
  const c = {
    host, session, fair, cast, rival,
    player: walk.player,
    audio: walk.audio,
    crowd: createCrowd(fair.show, createWays(solid, L.PERSON_CLEAR, area.anchors.visitorLoop)),
    saved: () => saved,
    read: () => { saved = host.record(); },
    friend: () => (saved.flags & FRIEND) !== 0,
    voice: (volume = 0.9, pitch = 1) => { if (walk.audio) callVoice(walk.audio, 'tabby', { volume, pitch }); },
    ribbons: (who, n) => cast.ribbons(cast.props[who], n),
  };
  return { c, camera: walk.camera, stray };
}

/** @param {StoryHost} host */
export function start(host) {
  const set = setUp(host);
  if (!set) return null;
  const { c, camera, stray } = set;
  const { session, fair, rival, crowd, voice } = c;
  const bell = fair.games.bell;
  const roof = host.scene.getObjectByName('bandstandRoof');
  let lastPrompt = /** @type {{ text: string, run: () => void } | null} */ (null);
  /** The bell's marker, run up as high as the ribbons. */
  const mark = (/** @type {number} */ n) => {
    bell.level = [0.18, 0.45, 0.75, 1][n];
    bell.rung = n === 3;
    bell.hits += 1;
    if (n === 3) c.audio?.trill?.(1);
  };
  const tricks = createTricks(fair, rival, mark);
  const legUp = createLegUp(c, tricks);
  const contest = createContest(c, tricks, legUp.lead, mark);
  // (?cues=1: which tricks she has tried on this walk, so the marks lead on from the pad to the star to him)
  const tried = { ding: false, hop: false };
  const goes = createGoes(c, { ding: (n) => { tried.ding = true; contest.ding(n); }, hop: (n) => { if (contest.practice) tried.hop = true; contest.hop(n); } });
  const wonBefore = host.isDone();
  const view = createFairView(c, camera, roof);
  const clear = createClearView(camera, c.player, host.reducedMotion);
  const waits = createBusyCue(c);
  const atHome = () => flat(rival.position, L.HOME) < 0.6 && !rival.busy;

  function rivalLine() {
    if (c.saved().step < 1) return 'E — take up his challenge';
    if (contest.lost) return 'E — one more show';
    return c.friend() ? 'E — ask for a rematch' : 'E — start the show';
  }
  function meet() {
    if (c.saved().step >= 1) { contest.startShow(); return; }
    host.advance(1);
    c.read();
    voice();
    contest.showHow();
    // every press answers: he straightens up to her, a ring at him, the trill and "Challenge accepted!"
    answer('accept', { x: rival.position.x, z: rival.position.z }, {
      session, audio: c.audio, scene: host.scene, ground: host.ground, reduced: !!host.reducedMotion,
      lineId: 'answer.accept.challenge',
      pose: () => rival.rest('perch', session.cat.position), // (he turns to her when he is idle: a rest, so the show steps just queued are not dropped)
    });
  }
  /** What interact does where she stands, and its prompt line; the show waits while a job runs. */
  function act(/** @type {At} */ p) {
    if (contest.show) return null;
    const onMark = legUp.act(p);
    if (onMark) return onMark;
    if (host.jobBusy() || session.perched || fair.riding) return null;
    const toRival = flat(p, rival.position), toFlag = flat(p, L.FLAG);
    const his = toRival < L.R.rival && (contest.demo || atHome());
    const flag = c.saved().step >= 1 && toFlag < L.R.flag;
    if (his && (!flag || toRival <= toFlag)) return { text: rivalLine(), run: meet };
    if (!flag) return null;
    return { text: contest.practice ? 'E — stop the star hop' : 'E — practise the star hop', run: () => {
      contest.setPractice(!contest.practice);
      answer('use', { x: L.FLAG.x, z: L.FLAG.z }, { session, audio: c.audio, scene: host.scene, ground: host.ground, reduced: !!host.reducedMotion, lineId: contest.practice ? 'answer.use.practiceon' : 'answer.use.practiceoff' });
    } };
  }
  function dress(/** @type {number} */ dt) {
    const phase = contest.show?.phase;
    const turn = phase === 'herDing' ? 'hers' : phase === 'his' ? 'his' : null;
    view.update(dt, {
      turn,
      pad: !coop.two && c.saved().step >= 1 && (!contest.show || turn !== null),
      open: c.friend() && !coop.two,
      need: goes.need(),
      helped: goes.helped(),
      onRoof: legUp.onRoof,
    });
  }
  /** How he is when there is nothing to do: while a job runs napping (up for her when she comes), else watching her or the ride. */
  function restPose(/** @type {At} */ p) {
    const facing = legUp.facing;
    if (waits.pose(host.jobBusy() && atHome(), p)) return;
    if (facing) rival.rest('stalk', facing);
    else if (contest.show?.phase === 'herDing' || flat(rival.position, L.BAND) < 6) rival.rest('perch', session.cat.position);
    else rival.rest('perch', L.MGR);
  }
  function putOff() {
    goes.forget();
    contest.putOff();
  }

  // No place job begins while he shows, she practises or the show is on: the music box's trouble waits by the near side of
  // the ride, where she comes for the star, and a job begun there would put the show off with no word of why.
  const gate = () => { if (contest.show || contest.demo || contest.practice) claimOwn(session, GATE); else releaseOwn(session, GATE); };

  return {
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {At} */ p) {
      if ((contest.show || contest.demo) && host.jobBusy()) putOff();
      if (contest.show && flat(p, L.SHOW_MID) > L.SHOW_FAR) putOff();
      if (contest.lost && crowd.count && flat(p, rival.position) > 22) contest.leftIt();
      if (contest.practice && !fair.riding && flat(p, L.FLAG) > 14) contest.setPractice(false);
      goes.update();
      contest.update(dt);
      legUp.update(dt, p, contest.demo);
      restPose(p);
      rival.update(dt, p);
      crowd.update(dt, p);
      clear(dt, p, !!session.cameraMode || !!fair.riding);
      dress(dt);
      gate();
    },
    prompt: (/** @type {At} */ p) => { lastPrompt = act(p); return lastPrompt?.text ?? null; },
    cue: () => (host.jobBusy() ? null : fairCue({
      step: c.saved().step, show: contest.show, demo: contest.demo, practice: contest.practice, lost: contest.lost, friend: c.friend(), wonNow: !wonBefore, tried,
      rival: rival.position, perched: session.perched ?? null, onRoof: legUp.onRoof, crouched: legUp.what() === 'back',
    })),
    interact() { lastPrompt?.run?.(); },
    meow(/** @type {At} */ p) {
      if (contest.show || flat(p, rival.position) > 2.5) return;
      if (host.jobBusy()) { voice(0.4, 0.8); waits.ask(); return; } // (a sleepy answer, and the clue again: the job comes first)
      if (!atHome() || c.saved().step < 1) voice(0.8);
      else if (contest.lost || c.friend()) contest.startShow();
      else contest.showHow();
    },
    jump: () => !contest.show && legUp.jump(),
    paw: () => (!contest.show && legUp.what() ? /** @type {const} */ ('up') : null),
    // A second cat on this screen: the show is off, and nothing the story opened stays open.
    paused() {
      if (contest.show || contest.demo) putOff();
      contest.shut();
      crowd.dispose();
      legUp.shut();
      c.ribbons('his', 0);
      c.ribbons('hers', 0);
      dress(0);
      releaseOwn(session, GATE);
    },
    dispose() {
      releaseOwn(session, GATE);
      contest.shut();
      crowd.dispose();
      if (stray) { stray.userData.away = false; stray.visible = true; }
      view.restore();
    },
  };
}

export const story = { start };
