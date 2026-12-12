// Day 0 (the pair): notice them. Day 1 (the nest): carry three soft things to the foot of the oak while walking softly.
import { THINGS, THING, ALL_THINGS, softly, MOVING, delivered } from './rules.js';
import { OAK, LIES, HIGH, CLOSE } from './spots.js';
import { NO_MARKS } from './stage.js';

/** @typedef {{ x: number, y: number, z: number }} At */
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const STILL_S = 5; // keeping still this long within 6 m: the hen takes no notice of her
const AWAY_S = 4; // scared off: they come back after this
const NAMES = Object.freeze({ wool: 'wool', moss: 'moss', feather: 'feather' });
const FOOT_R = 2.6; // set down within this of the oak's foot
const REACH = 1.7;
const SCARE_R = 7; // carrying a thing, rushing this near: the hen scolds
const HEN_FOOT = Object.freeze({ x: 0.9, z: -1.4 });

/** @typedef {import('./stage.js').Ctx} Ctx */

/** @param {Ctx} c */
export function createNotice(c) {
  const { S } = c;
  let still = 0, fled = 0;
  return {
    targets: () => NO_MARKS,
    update(/** @type {number} */ dt, /** @type {At} */ p, /** @type {number} */ sp) {
      const d = dist(p, OAK);
      if (fled > 0) {
        fled -= dt;
        if (fled <= 0) { S.send(S.cock, 1.8); S.send(S.hen, 1.8); }
        return;
      }
      if (d < CLOSE.scold && !softly(sp, c.stalking())) { // rushing in: up to a higher branch, scolding
        S.cock.fly(HIGH, 0.9, 0.7); S.hen.fly({ x: HIGH.x - 0.8, y: HIGH.y - 0.4, z: HIGH.z - 0.3 }, 1, 0.7);
        S.rest.set(S.cock, 'alarm'); S.rest.set(S.hen, 'alarm');
        S.voice.chatter(d);
        fled = AWAY_S; still = 0;
        c.scare();
        return;
      }
      still = d <= CLOSE.nearOak && sp <= MOVING ? still + dt : Math.max(0, still - dt * 2);
      if (still >= STILL_S) {
        // the hen hops down and goes on with her work beside the cat; a twig drops at her feet
        S.hen.fly({ x: p.x + 1.1, y: S.y(p), z: p.z - 0.6 }, 1.1, 0.5);
        S.rest.set(S.hen, 'peck');
        S.twigMesh.position.set(p.x - 0.5, S.y(p) + 0.04, p.z + 0.3);
        S.twigMesh.visible = true;
        S.pop(S.twigMesh);
        S.sparkle({ x: p.x - 0.5, y: S.y(p) + 0.2, z: p.z + 0.3 });
        S.voice.chink(d);
        c.complete();
      }
    },
  };
}

/** @param {Ctx} c */
export function createNestWork(c) {
  const { S, host } = c;
  const items = () => host.session.carry?.items;
  const full = (/** @type {string} */ id) => `story-park-${id}`;
  const lyingAt = /** @type {Record<string, { x: number, z: number }>} */ ({ ...LIES });
  const laid = () => THINGS.filter((id) => !(host.record().flags & THING[id]));
  let cool = 0, hop = 0, carrying = /** @type {string | null} */ (null);
  const show = () => { for (const id of laid()) if (host.holding() !== id) items()?.showAt(full(id), lyingAt[id].x, lyingAt[id].z); };
  show();

  const lyingNear = (/** @type {At} */ p) => laid().find((id) => host.holding() !== id && dist(p, lyingAt[id]) <= REACH) ?? null;
  // targets() is asked every frame: its lists and marks are made once and filled again. The flags are read as saved, since
  // host.record() makes a new record each time.
  const foot = [{ x: OAK.x, z: OAK.z, h: 1.6 }];
  const marks = THINGS.map(() => ({ x: 0, z: 0, h: 0.5 }));
  const left = /** @type {typeof marks} */ ([]);
  function targets() {
    if (host.holding()) return foot;
    const flags = host.progression.state.placeStories?.park?.flags ?? 0;
    let n = 0;
    for (let i = 0; i < THINGS.length; i++) {
      const id = THINGS[i];
      if (flags & THING[id]) continue;
      const m = marks[i];
      m.x = lyingAt[id].x; m.z = lyingAt[id].z;
      left[n++] = m;
    }
    left.length = n;
    return left;
  }
  return {
    targets,
    prompt(/** @type {At} */ p) {
      if (host.session.carry?.mouth.held) return null;
      const id = lyingNear(p);
      return id ? `E — pick up the ${NAMES[/** @type {'wool'} */ (id)]}` : null;
    },
    interact() {
      const id = lyingNear(c.cat.position);
      if (!id || host.session.carry?.mouth.held) return;
      host.removeItem(id);
      host.hold(id);
      c.audio?.trill?.(0.5, 1.6);
    },
    update(/** @type {number} */ dt, /** @type {At} */ p, /** @type {number} */ sp) {
      cool = Math.max(0, cool - dt);
      if (hop > 0) { hop -= dt; if (hop <= 0) S.send(S.hen, 1.2); }
      carrying = host.holding();
      if (!carrying) return;
      const d = dist(p, OAK);
      if (d <= FOOT_R && softly(sp, c.stalking()) && hop <= 0) { // set it down: the hen hops down, takes it and flies up
        const id = carrying;
        host.removeItem(id);
        const flags = host.record().flags | THING[/** @type {'wool'} */ (id)];
        host.setFlags(flags);
        S.hen.fly({ x: OAK.x + HEN_FOOT.x, y: S.y(OAK), z: OAK.z + HEN_FOOT.z }, 0.7, 0.4);
        hop = 1.6;
        S.voice.chink(d);
        S.sparkle({ x: OAK.x + HEN_FOOT.x, y: 0.5, z: OAK.z + HEN_FOOT.z });
        const nowIn = delivered(flags).length;
        S.nest.sync({ half: true, whole: false, eggs: false, chicks: false, grown: nowIn });
        S.pop(S.nest.layers[nowIn - 1]);
        if ((flags & ALL_THINGS) === ALL_THINGS) c.complete();
      } else if (d < SCARE_R && !softly(sp, c.stalking()) && cool <= 0) { // trotting in with it: scolded, and it is dropped where she is
        const id = carrying;
        host.removeItem(id);
        lyingAt[id] = { x: p.x, z: p.z };
        items()?.showAt(full(id), p.x, p.z);
        S.hen.fly({ x: HIGH.x - 0.6, y: HIGH.y - 0.5, z: HIGH.z }, 0.8, 0.6);
        S.rest.set(S.hen, 'alarm');
        S.voice.chatter(d);
        cool = AWAY_S;
        hop = AWAY_S;
        c.scare();
      }
    },
  };
}
