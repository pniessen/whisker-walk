// The contest: his slow showing of the tricks, the practice, and the show itself (he goes first, then she does; a tie is
// one more Ding! each; a lost show costs only the count; a won one makes him her friend). A show half way is not saved.
import * as L from './layout.js';
import { rollTrick, rollShow, verdict } from './rules.js';

/** @typedef {{ his: { ding: number, hop: number }, hers: { ding: number, hop: number }, best: [number, number], phase: 'his' | 'herDing' | 'herHop' | 'settle', tie: boolean, wait: number }} Show */

export const FRIEND = 1;   // the flag: he is her friend (the leg-up, the rosette)
const SHOWN_FOR = 3.5;     // s a practice go's ribbons stay up
const AFTER_SHOW = 6;      // s the show's ribbons stay up once it is settled

/**
 * @param {import('./types.js').Ctx} c @param {ReturnType<typeof import('./tricks.js').createTricks>} tricks
 * @param {(first: boolean) => void} lead  she has just won (first: he leads her to the bandstand)
 * @param {(n: number) => void} mark  runs the bell's marker up
 */
export function createContest(c, tricks, lead, mark) {
  const { host, session, fair, rival, crowd, audio, voice, ribbons } = c;
  const bell = fair.games.bell, mgr = fair.sim.mgr;
  /** @type {Show | null} */ let show = null;
  let demo = false, practice = false, lost = false, hersFor = 0, hisFor = 0;

  /** He shows each trick, slowly. */
  function showHow() {
    demo = true;
    lost = false;
    ribbons('his', 0);
    rival.do(
      ...tricks.getDown(),
      ...tricks.ding(3, true, () => ribbons('his', 3)),
      rival.then(() => ribbons('his', 0)),
      ...tricks.hop(3, true, () => ribbons('his', 3)),
      rival.then(() => ribbons('his', 0)),
      rival.walk(L.HOME, 1.8),
      rival.then(() => { demo = false; }),
    );
  }

  function startShow() {
    const his = rollShow(host.rng); // rolled first: nothing she does changes it
    demo = lost = practice = false;
    hersFor = hisFor = 0;
    lead(false);
    show = { his, hers: { ding: 0, hop: 0 }, best: [0, 0], phase: 'his', tie: false, wait: 0 };
    host.advance(2);
    c.read();
    bell.lent = true;
    mgr.offOnly = false;
    ribbons('his', 0);
    ribbons('hers', 0);
    crowd.gather(L.CROWD.ding, L.PAD);
    voice();
    rival.do(
      ...tricks.getDown(),
      ...tricks.ding(his.ding, false, () => { ribbons('his', his.ding); crowd.cheer(); }),
      rival.then(() => crowd.gather(L.CROWD.hop, L.FLAG)),
      ...tricks.hop(his.hop, false, () => { ribbons('his', his.ding + his.hop); crowd.cheer(); }),
      rival.then(herDing),
    );
  }
  function herDing() {
    if (!show) return;
    show.phase = 'herDing';
    crowd.gather(L.CROWD.ding, L.PAD);
    rival.also(rival.walk(L.padWatch(L.PAD), 3.2));
    voice(0.8, 1.15); // "your go"
  }
  function herDingDone(/** @type {number} */ n) {
    if (!show) return;
    show.hers.ding = n;
    ribbons('hers', n);
    mark(n);
    if (n) crowd.cheer();
    if (show.tie) { settle(); return; }
    show.phase = 'herHop';
    mgr.offOnly = true;
    crowd.gather(L.CROWD.hop, L.FLAG);
    rival.do(rival.hold('perch', 0.8, session.cat.position), rival.walk(L.HOME, 3.2));
  }
  function herHopDone(/** @type {number} */ n) {
    if (!show) return;
    show.hers.hop = n;
    ribbons('hers', show.hers.ding + n);
    mgr.offOnly = false;
    if (n) { crowd.cheer(); audio?.trill?.(0.6 + n * 0.13); }
    settle();
  }
  function settle() {
    if (!show) return;
    show.phase = 'settle';
    show.wait = 1.8;
  }
  function judge() {
    if (!show) return;
    const { his, hers, tie } = show;
    if (!tie) show.best = [hers.ding, hers.hop];
    const out = verdict(tie ? his.ding : his.ding + his.hop, tie ? hers.ding : hers.ding + hers.hop);
    if (out === 'tie') oneMore();
    else if (out === 'win') won();
    else lostIt();
  }
  /** A tie: one more Ding! each, he first. */
  function oneMore() {
    if (!show) return;
    show.tie = true;
    show.phase = 'his';
    const n = (show.his.ding = rollTrick(host.rng));
    ribbons('his', 0);
    ribbons('hers', 0);
    crowd.gather(L.CROWD.ding, L.PAD);
    rival.do(...tricks.ding(n, false, () => { ribbons('his', n); crowd.cheer(); }), rival.then(herDing));
  }
  function end() {
    show = null;
    demo = false;
    bell.lent = false;
    mgr.offOnly = false;
  }
  function won() {
    // (her best ribbons are written by a win: a lost show changes nothing but the count of them)
    if (show) { host.best(0, show.best[0]); host.best(1, show.best[1]); }
    end();
    const first = !c.friend();
    hersFor = hisFor = AFTER_SHOW;
    host.finish('Marmalade’s bow to the winner'); // paid once ever
    host.setFlags(FRIEND);
    host.keep(0); // the spangled collar
    host.keep(1); // his rosette, on the bandstand roof
    host.advance(3);
    c.read();
    crowd.cheer(3);
    session.fx?.burst({ x: session.cat.position.x, y: 1.2, z: session.cat.position.z }, 0xffd23a, 40);
    audio?.trill?.(1);
    voice(1, 1.1);
    lead(first); // (the first time he leads her to the bandstand, and waits there for her)
    rival.do(rival.hold('stretch', 2, session.cat.position), rival.then(() => crowd.release()), rival.walk(first ? L.BAND_WAIT : L.HOME, 2.8));
  }
  /** Nothing is lost but the count: he bows, and he and the crowd stay. */
  function lostIt() {
    end();
    host.best(2, c.saved().best[2] + 1);
    c.read();
    lost = true;
    hersFor = AFTER_SHOW; // (his stay: the total to beat, while he and the crowd wait)
    crowd.cheer(3);
    rival.do(rival.hold('stretch', 2.2, session.cat.position), rival.walk(L.HOME, 3));
  }

  return {
    startShow, showHow,
    get show() { return show; },
    get demo() { return demo; },
    get practice() { return practice; },
    get lost() { return lost; },
    /** Put off (a job, she has gone, a second cat): nothing counts. */
    putOff() {
      end();
      lost = false;
      ribbons('his', 0);
      ribbons('hers', 0);
      crowd.release();
      tricks.goHome(2.8);
    },
    /** She has gone off after a lost show: the crowd strolls on and his total comes down. */
    leftIt() {
      crowd.release();
      ribbons('his', 0);
    },
    /** The practice of the star hop, asked for or put away. */
    setPractice(/** @type {boolean} */ on) {
      practice = on;
      mgr.offOnly = on;
      if (on) ribbons('hers', 0);
    },
    /** A go of hers at Ding!, worth `n` ribbons. */
    ding(/** @type {number} */ n) {
      if (show) { if (show.phase === 'herDing') herDingDone(n); return; }
      if (c.saved().step < 1 || demo) return;
      ribbons('hers', n);
      hersFor = SHOWN_FOR;
    },
    /** And at the star. */
    hop(/** @type {number} */ n) {
      if (show) { if (show.phase === 'herHop') herHopDone(n); return; }
      if (!practice) return;
      practice = false;
      mgr.offOnly = false;
      ribbons('hers', n);
      hersFor = SHOWN_FOR;
      if (n) audio?.trill?.(0.6 + n * 0.13);
    },
    update(/** @type {number} */ dt) {
      if (show?.phase === 'settle') {
        show.wait -= dt;
        if (show.wait <= 0) judge();
      }
      if (show) return;
      if (hersFor > 0 && (hersFor -= dt) <= 0) ribbons('hers', 0);
      if (hisFor > 0 && (hisFor -= dt) <= 0) ribbons('his', 0);
    },
    /** The walk is ending, or the story is shut: the Fair's own things are its own again. */
    shut() {
      end();
      practice = false;
    },
  };
}
