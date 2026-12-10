// The holiday errand (H7; docs/superpowers/specs/2026-11-27-holiday-merch-design.md D4, D7, D20): small holiday things to find on a walk,
// inside a window only. An ornament in the Christmas window, a dreidel or a gold gelt coin in the Hanukkah window, two a walk at most;
// and in the Winter Lights window one snow-star more. From the place's hand-placed ground spots (holidayspots.js; the snow-star's are
// its own). Three kept finds (one counts a walk, for each holiday apart) give the holiday's earned piece (the Little Gold Star, the
// Menorah Glow); every three snow-stars give the next Winter Lights piece she does not have (four in all; the same pieces the lit places
// give, src/foundwear/holidayapi.js). A counter and a kind line, never paws; nothing is missed and nothing counts down.
//
// The ENTRY of the lazy chunk walk.js fetches inside a window: it re-exports the decor (holidaydecor.js, which it draws with) and adds
// the finds. Pure planning and the pick-up rules follow found outfits (src/foundwear/rules.js): the find comes from its own salted
// stream off the walk's seed (the room seed on a co-walk, so both devices put the same finds on the same spots, and never the walk's
// shared stream), it twinkles from 20 m, chimes within 6 m, is picked up at the golden mouse's distance, never sits within 15 m of the
// spawn and needs no skill. A partner's cat reaching one counts for this child too, as it does for her. The rules' numbers are copied
// here, not imported (this chunk imports no start-up module: see holidaydecor.js); test/holidayfinds.test.js holds them equal.
import './holidayfindwords.js';
import { phrase } from '../clanphrases.js';
import { HOLIDAY_FIND_SPOTS, HOLIDAY_STAR_SPOTS } from './holidayspots.js';
import { KIT, decorSet } from './holidaydecor.js';
import { activeHolidays } from '../holidays.js';
import { planMonthlyFinds, handleMonthly, monthlyIntro, MONTHLY_KIND, LOOKS as MONTHLY_LOOKS } from './monthlyfinds.js'; // the monthly errand (src/monthly.js), behind ?monthly=1

export { bind, NEEDS, dress, decorSet, DECOR_PLACES, setLit } from './holidaydecor.js';

export const HOLIDAY_FIND_SALT = 0x48f1d5a7;
export const HOLIDAY_FIND_KINDS = Object.freeze({ ornament: 'christmas', dreidel: 'hanukkah', gelt: 'hanukkah', snowstar: 'winter' });
export const FINDS_A_WALK = 2; // Christmas and Hanukkah finds; a snow-star comes on top
export const PICKUP = Object.freeze({ r: 1.0, dy: 0.9 });
export const TWINKLE_RANGE = 20;
export const CHIME_RANGE = 6;
export const CHIME_REARM = 10;
export const SPAWN_CLEAR = 15;
const TWINKLE_FULL_AT = 12.5;
const TWINKLE_LIFT = 0.6;
export const WALK_KEY = 'holiday-find'; // the walk log: one Christmas or Hanukkah find counted this walk
export const WINTER_WALK_KEY = 'holiday-find-winter'; // and one snow-star, counted apart
const takenKey = (/** @type {string} */ id) => `hf:${id}`;

// The shared cap (calendar spec D6c): however many holidays are open on a day, a walk offers `cap` finds at most, taken from the open
// holidays in turn (the shown one first). `open` is the holiday ids in that order; returns the id each find belongs to. With one open
// holiday both finds are its own, with two one each, as the live Christmas and Hanukkah plan does. Winter Lights' snow-star is on top.
/** @type {(open: readonly string[], cap?: number) => string[]} */
export function shareFindCap(open, cap = FINDS_A_WALK) {
  const ids = [...new Set(open)].filter((id) => id !== 'winter');
  return ids.length ? Array.from({ length: cap }, (_, n) => ids[n % ids.length]) : [];
}

// Is Winter Lights on for the snow-star? Its window is open and the Settings choice is not Off (whichever holiday is chosen).
const winterOpen = (/** @type {string} */ pick, /** @type {Date | undefined} */ now) => pick !== 'off' && activeHolidays(now).includes('winter');

// planHolidayFinds({ areaId, set, winter, seed, ... }) -> [{ id, kind, holiday, x, z }]: up to two for Christmas and Hanukkah (`set`,
// decorSet's) and one snow-star when `winter`; none in the den, on the guided first walk, in a place with no spots or with no usable
// seed. Three draws from the find's own stream, always in this order, then the snow-star's fourth (so a snow-star never moves the others).
export function planHolidayFinds({ areaId, set, winter = false, seed, isDen = false, lessonKind = null, spots = HOLIDAY_FIND_SPOTS, starSpots = HOLIDAY_STAR_SPOTS } = /** @type {any} */ ({})) {
  const christmas = !!set?.christmas, hanukkah = !!set?.hanukkah;
  if (isDen || lessonKind === 'first' || (!christmas && !hanukkah && !winter)) return [];
  if (typeof seed !== 'number' || !Number.isFinite(seed)) return [];
  const list = typeof areaId === 'string' && Object.hasOwn(spots, areaId) ? spots[areaId] : null;
  if (!Array.isArray(list) || list.length < 2) return [];
  const r = KIT.mulberry32((seed ^ HOLIDAY_FIND_SALT) >>> 0);
  const i = Math.floor(r() * list.length);
  const j = (i + 1 + Math.floor(r() * (list.length - 1))) % list.length;
  const roll = r();
  const wants = /** @type {string[]} */ ([]);
  if (christmas) wants.push('ornament');
  if (hanukkah) wants.push(roll < 0.5 ? 'dreidel' : 'gelt');
  if (wants.length === 1) wants.push(wants[0] === 'ornament' ? 'ornament' : wants[0] === 'dreidel' ? 'gelt' : 'dreidel');
  const find = (/** @type {string} */ id, /** @type {keyof typeof HOLIDAY_FIND_KINDS | string} */ kind, /** @type {number[]} */ [x, z]) => ({ id, kind, holiday: /** @type {Record<string, string>} */ (HOLIDAY_FIND_KINDS)[kind], x, z });
  const out = wants.length ? [i, j].slice(0, FINDS_A_WALK).map((at, n) => find(`hf-${areaId}-${at}`, wants[n], list[at])) : [];
  const stars = winter && Object.hasOwn(starSpots, areaId) ? starSpots[areaId] : null;
  if (stars?.length) {
    const at = Math.floor(r() * stars.length);
    out.push(find(`hf-${areaId}-star${at}`, 'snowstar', stars[at]));
  }
  return out;
}

// A snow-star about 0.5 across, standing upright: three crossed bars (six arms, a snowflake: no Star of David, D18) with a bead at each
// end and a soft centre, in ice blues that glow.
function snowstar(/** @type {ReturnType<typeof KIT.makeKit>} */ kit) {
  const F = kit.at(0, 0, 0, 0, 1);
  for (const turn of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
    F.box(0.5, 0.06, 0.05, 0, 0.12, 0, 0x74bcff, { tilt: turn, glow: true });
    for (const s of [-0.25, 0.25]) F.ball(0.055, s * Math.cos(turn), 0.12 + s * Math.sin(turn), 0, 0xeaf6ff, { glow: true, d: 0 });
  }
  F.ball(0.09, 0, 0.12, 0, 0xffffff, { glow: true, d: 0 });
}

// The four winter pieces' names (literal ids, so the phrase-table test sees each one).
const WINTER_NAMES = Object.freeze({
  lanterncharm: () => phrase('wear.lanterncharm.name'), snowcap: () => phrase('wear.snowcap.name'),
  lightscarf: () => phrase('wear.lightscarf.name'), startopper: () => phrase('wear.startopper.name'),
});
const winterName = (/** @type {unknown} */ id) => (typeof id === 'string' && Object.hasOwn(WINTER_NAMES, id) ? /** @type {Record<string, () => string>} */ (WINTER_NAMES)[id]() : '');

const ORNAMENT_COLOURS = [0xc23a3a, 0x2f7a4a, 0x2f5fa8, 0xb48ad8];

// createHolidayFinds(scene, { plan, ground, reducedMotion, onNear }) -> { finds, update(dt, t, frame), arrive(arrival, ctx), restore(log), dispose() }
//   frame { x, z, pawsY, camera, remotes, busy }, the same object found outfits use; update returns the arrival { find, by, petName }
//   (one object, reused) or null.
export function createHolidayFinds(/** @type {import('three').Scene} */ scene, { plan, ground = { y: () => 0 }, reducedMotion = false, onNear = () => {} } = /** @type {any} */ ({})) {
  const THREE = /** @type {typeof import('three')} */ (KIT.three());
  const finds = /** @type {import('../types/festivalfinds.js').HolidayFindEntry[]} */ ([]);
  KIT.withLocalUuids(`holiday-finds-${plan[0]?.id ?? 'none'}`, () => {
    for (const p of plan) {
      const kit = KIT.makeKit();
      if (p.kind === 'ornament') KIT.ornament(kit, 0, 0, 0, 0, 1.6, ORNAMENT_COLOURS[Math.abs(Math.round(p.x + p.z)) % ORNAMENT_COLOURS.length]);
      else if (p.kind === 'dreidel') KIT.dreidel(kit, 0, -0.12, 0, 0, 2.4, KIT.BLUE);
      else if (p.kind === 'snowstar') snowstar(kit);
      else if (p.kind === MONTHLY_KIND) MONTHLY_LOOKS[p.look](kit.at(0, 0, 0, 0, 1));
      else KIT.gelt(kit, 0, -0.04, 0, 6, 3);
      const group = new THREE.Group();
      for (const m of KIT.meshesOf(kit.solid, kit.glow, 'holidayFind', { reducedMotion: true, sparse: true })) group.add(m);
      const worldY = ground.y(p.x, p.z);
      group.position.set(p.x, worldY + 0.35, p.z);
      const twinkle = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.85, depthWrite: false }));
      twinkle.position.y = TWINKLE_LIFT;
      twinkle.visible = false;
      twinkle.userData.noCast = true;
      group.add(twinkle);
      group.userData.holidayFind = p.id;
      scene.add(group);
      finds.push({ ...p, worldY, group, twinkle, taken: false, armed: true });
    }
  });
  const arrival = { find: /** @type {import('../types/festivalfinds.js').HolidayFindEntry | null} */ (null), by: 'me', petName: /** @type {string | null | undefined} */ (null) };

  function take(/** @type {import('../types/festivalfinds.js').HolidayFindEntry} */ f) {
    if (f.taken) return;
    f.taken = true;
    scene.remove(f.group);
    f.group.traverse((/** @type {import('three').Object3D} */ o0) => {
      const o = /** @type {import('three').Mesh<import('three').BufferGeometry, import('three').Material>} */ (o0);
      if (!o.isMesh) return;
      o.geometry.dispose();
      o.material.dispose();
    });
  }

  function update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {import('../types/festivalfinds.js').FindFrame} */ frame) {
    for (const f of finds) {
      if (f.taken) continue;
      const dist = Math.hypot(frame.x - f.x, frame.z - f.z);
      if (dist < TWINKLE_RANGE) {
        f.twinkle.visible = true;
        let floor = 1;
        const cp = frame.camera?.position;
        if (cp) floor = Math.max(1, Math.hypot(cp.x - f.x, cp.y - (f.worldY + 0.35 + TWINKLE_LIFT), cp.z - f.z) / TWINKLE_FULL_AT);
        const s = reducedMotion ? 0 : 0.5 + 0.5 * Math.sin(3.1 * t);
        f.twinkle.scale.setScalar(floor * (0.85 + 0.15 * s));
        f.twinkle.material.opacity = reducedMotion ? 0.85 : 0.6 + 0.35 * s;
      } else f.twinkle.visible = false;
      if (!reducedMotion) {
        f.group.rotation.y = t * 0.8;
        f.group.position.y = f.worldY + 0.35 + Math.sin(t * 2 + f.x) * 0.04;
      }
      if (f.armed && dist < CHIME_RANGE) { f.armed = false; onNear(); } else if (!f.armed && dist > CHIME_REARM) f.armed = true;
      if (!frame.busy && dist < PICKUP.r && Math.abs(frame.pawsY - f.worldY) < PICKUP.dy) return arrive(f, 'me', null);
      const rem = frame.remotes;
      if (rem) {
        for (let i = 0; i < rem.length; i++) {
          const r = rem[i];
          if (r?.water?.placed && r.toPos && Math.hypot(r.toPos.x - f.x, r.toPos.z - f.z) < PICKUP.r) return arrive(f, 'partner', r.petName);
        }
      }
    }
    return null;
  }
  function arrive(/** @type {import('../types/festivalfinds.js').HolidayFindEntry} */ f, /** @type {string} */ by, /** @type {string | null | undefined} */ petName) {
    arrival.find = f;
    arrival.by = by;
    arrival.petName = petName;
    return arrival;
  }

  // The find is kept: it leaves the ground, one counts for the walk, and she is told (no paws). Returns true when it wrote to the save
  // or the walk (the caller notes the walk).
  function handle(/** @type {{ find: import('../types/festivalfinds.js').HolidayFindEntry | null, by: string, petName: string | null }} */ a, /** @type {{ progression: ReturnType<typeof import('../progression.js').createProgression>, log: import('../types/festivalfinds.js').FindLog, hud: import('../types/festivalfinds.js').FindHud, audio?: import('../types/festivalfinds.js').FestivalSounds, fx?: { burst?: (at: unknown, colour: number, n: number) => void }, cat?: { position?: unknown }, now?: Date }} */ { progression, log, hud, audio, fx, cat, now = new Date() }) {
    const f = a.find;
    if (!f || f.taken || log.count(takenKey(f.id)) > 0) return false;
    take(f);
    log.mark(takenKey(f.id));
    fx?.burst?.(cat?.position, 0xf2c14e, 12);
    if (f.kind === MONTHLY_KIND) return handleMonthly(/** @type {{ n: number, look: string, monthly?: string }} */ (/** @type {unknown} */ (f)), null, { progression, log, hud, audio, by: a.by, petName: a.petName });
    const walkKey = f.holiday === 'winter' ? WINTER_WALK_KEY : WALK_KEY;
    const first = log.count(walkKey) === 0;
    log.mark(walkKey);
    // Light the Lights: an ornament, dreidel or gelt kept is a spark's kind this walk (game/winterlights.js). A snow-star is its own
    // route to the winter pieces and lights nothing.
    if (f.holiday !== 'winter') log.mark('winter-spark-find');
    let line;
    if (!first) line = phrase('holiday.find.again');
    else {
      const r = progression.recordHolidayFind(/** @type {string} */ (f.holiday), now);
      if (!r) return true;
      if (r.earned) {
        audio?.fanfare?.();
        if (f.holiday === 'winter') line = phrase(r.next ? 'holiday.find.done.winter' : 'holiday.find.done.winterall', winterName(r.piece));
        else line = f.holiday === 'christmas' ? phrase('holiday.find.done.christmas', phrase('wear.littlegoldstar.name')) : phrase('holiday.find.done.hanukkah', phrase('wear.menorahglow.name'));
      } else if (r.done) line = phrase('holiday.find.kept');
      else if (f.kind === 'snowstar') line = phrase('holiday.find.snowstar', ((r.count - 1) % 3) + 1, winterName(r.next));
      else line = f.kind === 'ornament' ? phrase('holiday.find.ornament', r.count) : f.kind === 'dreidel' ? phrase('holiday.find.dreidel', r.count) : phrase('holiday.find.gelt', r.count);
    }
    hud.toast(a.by === 'partner' && a.petName ? `${phrase('holiday.find.partner', a.petName)} ${line}` : line);
    return true;
  }

  // A walk picked up again: what was kept is not on the ground.
  function restore(/** @type {import('../types/festivalfinds.js').FindLog} */ log) { for (const f of finds) if (log.count(takenKey(f.id)) > 0) take(f); }
  function dispose() { for (const f of finds) take(f); }
  return { finds, update, handle, restore, dispose };
}

// holidayFinds(scene, { areaId, pick, seed, now, ... }) -> the walk's finds, or null when it has none (outside a window, Off, no
// spots, the den, the guided first walk).
export function holidayFinds(/** @type {import('three').Scene} */ scene, { areaId, pick = 'auto', seed, now = new Date(), isDen = false, lessonKind = null, ground, reducedMotion = false, onNear, owned = [], monthly = null } = /** @type {any} */ ({})) {
  const plan = [...planHolidayFinds({ areaId, set: decorSet(pick, now), winter: winterOpen(pick, now), seed, isDen, lessonKind }), ...planMonthlyFinds({ areaId, owned, monthly, isDen, lessonKind, now })];
  // `intro`: the monthly hunt's card, shown once on arrival (walkstart.js sends it as the arrival line); '' when there is no hunt.
  return plan.length ? Object.assign(createHolidayFinds(scene, { plan, ground, reducedMotion, onNear }), { intro: monthlyIntro(plan) || null }) : null;
}
