// What the two cats do together and what cat two reaches: calm, grooming and tag, the fight's one line, and the finds' prompt.
// Lifted out of start() (src/coop/index.js).
import { GROOM_CALM_S, GROOM_NEAR } from './verbs.js';
import { SECOND_ID } from './second.js';
import { padText } from './padtext.js';
import { phrase } from '../clanphrases.js';
import { revealRange } from '../catstats/effects.js';
import { SIT_AT, GROOM_AT, nowSec } from './run.js';
/** @typedef {import('../types/coop.js').CoopKit} CoopKit */

export function createTogether(/** @type {CoopKit} */ kit) {
  const { ctx, state, w, toasts, fights, groom, tagGame, rides, air, own, nameOne, nameTwo } = kit;

  // Both cats have stood still a moment: the time for a groom.
  const calm = () => w.idle >= GROOM_CALM_S && (w.cur?.idleTime ?? 0) >= GROOM_CALM_S && !ctx.player.inputActive && !w.mover?.player.inputActive;

  // Grooming and tag, every frame the second cat is in the walk (src/coop/verbs.js).
  function verbs(/** @type {import('../types/coop.js').CoopSession} */ s, /** @type {number} */ dt) {
    const names = [nameOne(), nameTwo()];
    tagGame.tick(dt);
    const hopping = [ctx.player.hopY > 0.01, /** @type {NonNullable<typeof w.mover>} */ (w.mover).player.hopY > 0.01];
    for (let i = 0; i < 2; i++) {
      if (air[i] && !hopping[i]) { // landed: beside the friend is a tag
        const r = tagGame.land(i, state.apart);
        if (r === 'start') toasts.push({ slot: i, one: phrase('coop.tagstart', names[i], names[1 - i]), found: false });
        else if (r === 'done') {
          const line = phrase('coop.tagdone', names[0], names[1]);
          ctx.log?.awardOnce('tag', 'tag-couch', line);
          s.fx?.burst?.(s.cat.position, 0xffd166, 10);
          toasts.push({ slot: i, one: line, found: false });
        }
      }
      air[i] = hopping[i];
    }
    if (fights.on) groom.cancel();
    if (groom.active) { // both cats groom: the walk's own idle ladder, held at its groom rung
      w.idle = GROOM_AT + 0.2;
      s.idleTime = GROOM_AT + 0.2;
    }
    const g = groom.step(dt, { apart: state.apart, moving: ctx.player.inputActive || /** @type {NonNullable<typeof w.mover>} */ (w.mover).player.inputActive || hopping[0] || hopping[1] });
    if (g.done) {
      const line = phrase('coop.groomed', names[0], names[1]);
      ctx.log?.awardOnce('groom', 'groom-couch', line);
      s.fx?.burst?.(s.cat.position, 0xd8b4e2, 8);
      toasts.push({ slot: 0, one: line, found: false });
    }
  }

  // The fight sheet came up: one line says who fights and who cheers.
  function announceFight(/** @type {import('../types/coop.js').CoopSession} */ s) {
    if (!fights.on) { w.fightSaid = false; return; }
    if (w.fightSaid) return;
    w.fightSaid = true;
    const f = fights.fighter, names = [nameOne(), nameTwo()];
    toasts.push({ slot: f, one: phrase('coop.fightstart', names[f], names[1 - f]), found: false });
  }

  // After the walk's own interactions: what cat two reaches, finds and smells, and the finds' prompt.
  function late(/** @type {number} */ dt) {
    const s = w.cur;
    if (!state.joined || !w.mover || !s) return;
    const body = w.mover.body;
    announceFight(s);
    rides.look(dt, nowSec(), s, s.remotes.list.find((e) => e.playerId === SECOND_ID)?.group);
    if (fights.twoFights) { // the fight wrote cat two's picture: its body follows, and cat one sits and cheers
      const g = s.remotes.list.find((e) => e.playerId === SECOND_ID)?.group;
      if (g) { g.position.x = fights.spot.x; g.position.z = fights.spot.z; g.rotation.y = fights.spot.yaw; body.position.x = g.position.x; body.position.z = g.position.z; body.rotation.y = g.rotation.y; }
      s.idleTime = SIT_AT + 0.5;
    }
    const near = !fights.showing && !groom.active && state.apart <= GROOM_NEAR && calm();
    own[0] = near && !s.prompt ? phrase('coop.groomhint', nameTwo()) : null; // cat one's own prompt wins
    if (!w.finds) { w.areaOffer = false; own[1] = near ? phrase('coop.groomhint', nameOne()) : null; return; }
    w.hopT = Math.max(0, w.hopT - dt);
    const reveal = revealRange(w.pick?.breed, body.userData.stars);
    for (const [id, m] of s.collectibleMeshes) { // a find lying near cat two shows, as it does near cat one
      if (m.visible) continue;
      const c = s.areaData.collectibles.find((x) => x.id === id);
      if (c && Math.hypot(c.x - body.position.x, c.z - body.position.z) < reveal) m.visible = true;
    }
    w.finds.frame(dt, s, w.mover, body, w.hopT > 0 || w.mover.player.hopY > 0.01);
    w.acts?.late(dt);
    const r = w.finds.reach(s, w.mover, body);
    const text = !r || w.seat?.over ? null : r.kind === 'collect' ? phrase('coop.pick', r.label) : r.kind === 'carry' ? phrase('coop.carry', r.label) : r.kind === 'drop' ? phrase('coop.drop', r.label) : r.kind === 'dig' ? phrase('coop.dig') : r.kind === 'farm' ? r.label : null;
    let area = null; // the seat's offer for cat two (src/coop/seats.js, through the per-cat arbiter): a find in reach comes first
    if (!text && w.seat && !fights.showing && !w.acts?.first()) area = w.seat.promptAt(body.position);
    w.areaOffer = !!area;
    const ride = !fights.showing && !w.acts?.first() ? rides.reach(s, w.mover) : null; // what the jump does at a fair ride: said, so the press matches the words
    own[1] = (ride === 'on' ? phrase('coop.ride.on') : ride === 'off' ? phrase('coop.ride.off') : ride === 'up' ? phrase('coop.ride.up') : ride === 'slide' ? phrase('coop.ride.slide') : ride === 'wait' ? phrase('coop.ride.wait') : null) ?? w.acts?.line(r, area) /* what cat one's button would do here */ ?? text ?? (area ? padText(area) : null) ?? (near ? phrase('coop.groomhint', nameOne()) : null);
  }

  return { calm, verbs, late };
}
