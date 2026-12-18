// The Ginger Show-off, the Fairground story (src/placestory/fair/): its one contract (the test diet, docs/test-diet.md).
// Folded from placestoryfair.layout, .rules, .seams and .things: one describe per former file, same rows.
// The walk simulation (placestoryfair.walk) and the view (placestoryfair.view) stay their own files. The Fair's beauty
// passes are test/fair.contract.test.js, not here. New Fair-story rows go here, not in a new test file.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

const canvasDoc = stubCanvasDocument();
const { build } = await import('../src/world/fair.js');
const { createFairSim, RIDE } = await import('../src/fairsim.js');
const { createFairGames, GAME } = await import('../src/fairgames.js');
const { createFairVisitors } = await import('../src/fairvisitors.js');
const { createFairPals } = await import('../src/fairpals.js');
const { createPeopleKit } = await import('../src/people/index.js');
const { propsFor, frameColliders } = await import('../src/propsets.js');
const { isWalkableAt } = await import('../src/player.js');
const { climbBudget, canReach, SPRING_PAWS_CLIMB } = await import('../src/climbing.js');
const { mulberry32 } = await import('../src/rng.js');
const L = await import('../src/placestory/fair/layout.js');
const { createWays } = await import('../src/placestory/fair/ways.js');
const { runNeeded, middleRadius, dingRibbons, hopWindows, hopRibbons, hopOffBy, rollTrick, rollShow, verdict, HELP_AFTER, HIT_R, MGR_TURN } = await import('../src/placestory/fair/rules.js');
const { buildFairCast, RIBBONS_MAX } = await import('../src/placestory/fair/things.js');

// ---------- layout: the story's spots and ways (src/placestory/fair/layout.js, ways.js) against the real Fair ----------
// Every spot is free ground, every way the rival and the crowd walk keeps clear of colliders and of everything a ride
// sweeps over, and the roof is out of reach of every ordinary jump. This Fair has the flaps' frames as colliders.
describe('layout', () => {
  const area = build(new THREE.Scene());
  for (const f of propsFor('fair').flaps) for (const c of frameColliders(f)) area.colliders.push({ ...c });
  const sim = createFairSim(area);
  const pad = area.anchors.bellPad;
  const ways = createWays({ colliders: area.colliders, swept: sim.swept, bounds: area.bounds }, L.CAT_CLEAR, L.CAT_NODES);
  const solid = (x, z, r) => area.colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r);

  // every point of a walked way, 10 cm apart
  function samples(from, path) {
    const out = [];
    let a = from;
    for (const b of path) {
      const d = Math.hypot(b.x - a.x, b.z - a.z);
      for (let s = 0; s <= d; s += 0.1) out.push({ x: a.x + ((b.x - a.x) * s) / (d || 1), z: a.z + ((b.z - a.z) * s) / (d || 1) });
      a = b;
    }
    return out;
  }

  const spots = () => ({
    home: L.HOME, ask: L.FLAG_ASK, board: L.boardSpot(), land: L.hopLandSpot(), watch: L.padWatch(pad),
    run: L.runStart(pad, runNeeded(2)), runShort: L.runStart(pad, 3),
    ...Object.fromEntries(L.MARKS.map((m, i) => [`mark${i}`, m.mark])),
    ...Object.fromEntries(L.MARKS.map((m, i) => [`crouch${i}`, m.crouch])),
    waits: L.BAND_WAIT,
  });

  describe('where he and she stand', () => {
    it('is free ground, clear of every ride', () => {
      for (const [name, p] of Object.entries(spots())) {
        expect(isWalkableAt(area, p.x, p.z), name).toBe(true);
        expect(sim.swept(p.x, p.z), `${name} under a ride`).toBe(false);
      }
    });
    it('is the pad the Fair built', () => {
      expect(Math.hypot(pad.x - L.PAD.x, pad.z - L.PAD.z)).toBeLessThan(0.01);
    });
    it('the star stands where nobody lands, beside the merry-go-round, and its tall flag is passed on the way down', () => {
      const r = Math.hypot(L.FLAG.x - sim.mgr.cx, L.FLAG.z - sim.mgr.cz);
      expect(sim.swept(L.FLAG.x, L.FLAG.z)).toBe(true);
      expect(r).toBeGreaterThan(sim.mgr.baseR);
      expect(r).toBeLessThan(sim.mgr.baseR + 0.4);
      expect(L.FLAG.h).toBeGreaterThan(2.2); // above the horses and the cat on one
      // a horse at the star lets her off straight out, past it
      const seat = sim.mgr.horses[0];
      const at = { ...seat, x: 3.45, z: 0 };
      const to = sim.dismountSpot(at, null, {});
      expect(Math.abs(Math.atan2(to.z, to.x) - L.HOP_ANGLE)).toBeLessThan(0.2);
    });
    it('the run-up line is a leap further back than the run asked, so a run from the line is a full one when she presses', async () => {
      // the real player running at the pad, the paw pressed a leap short of its middle (measured in the browser: about 1.8 m)
      vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {}, pointerLockElement: null, activeElement: null });
      try {
        const { createPlayer, pounceArc } = await import('../src/player.js');
        const player = createPlayer(new THREE.PerspectiveCamera(), { addEventListener() {} });
        const cat = new THREE.Group();
        cat.position.set(-8, 0, 0);
        player.setAvatar(cat, 3.8);
        player.enable();
        player.setViewYaw(0);
        player.setTouchMove({ x: 1, z: 0, mag: 1 }); // east
        for (let i = 0; i < 90; i++) player.update(1 / 60);
        const from = cat.position.x;
        player.pounce(pounceArc({}));
        for (let i = 0; i < 18; i++) player.update(1 / 60);
        const leap = cat.position.x - from;
        expect(leap).toBeGreaterThan(1.3);
        expect(leap).toBeLessThan(2.4);
        for (const speed of [2, 5]) {
          const line = L.runStart(pad, runNeeded(speed));
          const pressedAt = pad.x - leap;
          expect(pressedAt - line.x, `Speed ${speed}`).toBeGreaterThanOrEqual(runNeeded(speed));
        }
      } finally {
        vi.stubGlobal('document', canvasDoc); // the other rows build canvases
      }
    });
    it('the run-up lane has nothing in it and no perch a jump there would take her to', () => {
      for (let x = L.runStart(pad, 6.5).x; x <= pad.x; x += 0.2) {
        expect(solid(x, pad.z, 0.35), `x ${x}`).toBe(false);
        for (const p of area.perches) expect(Math.hypot(p.x - x, p.z - pad.z), p.label).toBeGreaterThan(2.7);
      }
    });
  });

  describe('his ways', () => {
    it('between any two of his spots, there is one, and it keeps clear all the way', () => {
      const all = Object.entries(spots()).filter(([n]) => !n.startsWith('mark') && n !== 'ask');
      for (const [an, a] of all) {
        for (const [bn, b] of all) {
          if (an === bn) continue;
          const path = ways.find(a, b);
          expect(path, `${an} to ${bn}`).toBeTruthy();
          expect(path.at(-1)).toEqual({ x: b.x, z: b.z });
          for (const p of samples(a, path)) {
            expect(solid(p.x, p.z, 0.24), `${an} to ${bn} through something at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBe(false);
            expect(sim.swept(p.x, p.z), `${an} to ${bn} under a ride at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBe(false);
          }
        }
      }
    });
    it('the crowd can walk from the visitors’ own stroll to every place it gathers', () => {
      const crowdWays = createWays({ colliders: area.colliders, swept: sim.swept, bounds: area.bounds }, L.PERSON_CLEAR, area.anchors.visitorLoop);
      for (const [set, list] of Object.entries(L.CROWD)) {
        for (const [i, to] of list.entries()) {
          expect(solid(to.x, to.z, L.PERSON_CLEAR), `${set} ${i}`).toBe(false);
          expect(sim.swept(to.x, to.z), `${set} ${i}`).toBe(false);
          for (const from of [...area.anchors.visitorLoop, ...area.anchors.visitorWatch]) {
            const path = crowdWays.find(from, to);
            expect(path, `${set} ${i} from ${from.x}, ${from.z}`).toBeTruthy();
            for (const p of samples(from, path)) expect(sim.swept(p.x, p.z), `${set} ${i} under a ride`).toBe(false);
          }
        }
      }
    });
  });

  describe('the roof', () => {
    it('is out of reach of every perch and of the ground, even with Spring Paws', () => {
      const spring = { ...climbBudget({}), climb: SPRING_PAWS_CLIMB };
      for (const p of area.perches) {
        if (Math.hypot(p.x - L.ROOF.x, p.z - L.ROOF.z) < 8) expect(canReach(L.ROOF, p, p.y, spring), p.label).toBe(false);
      }
      expect(canReach(L.ROOF, L.ROOF, 0, spring)).toBe(false);
    });
    it('is out of reach of an ordinary jump from his back, but about 3 m up from it', () => {
      const spring = { ...climbBudget({}), climb: SPRING_PAWS_CLIMB };
      expect(canReach(L.ROOF, L.MARKS[0].crouch, L.BACK_Y, spring)).toBe(false);
      expect(L.ROOF.y - L.BACK_Y).toBeGreaterThan(2.5);
      expect(L.ROOF.y - L.BACK_Y).toBeLessThanOrEqual(3.1);
    });
    it('is over the eave, so hopping down she comes down on free grass, not inside the bandstand', () => {
      expect(isWalkableAt(area, L.ROOF.x, L.ROOF.z)).toBe(true);
      expect(L.ROOF.y).toBeGreaterThan(3.3);
    });
    it('has three chalk marks round the bandstand, one of them under the rosette’s side', () => {
      const b = area.anchors.bandstand;
      expect(L.MARKS).toHaveLength(3);
      const toRosette = L.MARKS.map((m) => Math.hypot(m.mark.x - L.ROSETTE.x, m.mark.z - L.ROSETTE.z));
      expect(toRosette.indexOf(Math.min(...toRosette))).toBe(L.ROSETTE_MARK);
      for (const m of L.MARKS) {
        expect(Math.hypot(m.mark.x - b.x, m.mark.z - b.z)).toBeGreaterThan(b.r + 0.4);
        expect(Math.hypot(m.mark.x - m.crouch.x, m.mark.z - m.crouch.z)).toBeLessThan(1);
      }
      for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) expect(Math.hypot(L.MARKS[i].mark.x - L.MARKS[j].mark.x, L.MARKS[i].mark.z - L.MARKS[j].mark.z)).toBeGreaterThan(3);
    });
    it('and the ride’s turn is the one the story counts with', () => {
      expect(RIDE.MGR_TURN).toBe(13);
    });
  });
});

// ---------- rules: the numbers ----------
// Ribbons for both tricks, what the walked cat's Speed and Agility change, the help after three lost shows, and the
// rival's dice (seeded: never rigged to lose).
describe('rules', () => {
  describe('Ding!: one ribbon for a hit, one for a full run-up, one for the middle', () => {
    const rule = { need: 5.4, middle: 0.55 };
    it('a miss is no ribbon, however good the run', () => {
      expect(dingRibbons({ nearest: 1.4, landed: 1.4, run: 7 }, rule)).toBe(0);
    });
    it('counts the three apart', () => {
      expect(dingRibbons({ nearest: 0.8, landed: 0.9, run: 2 }, rule)).toBe(1);
      expect(dingRibbons({ nearest: 0.8, landed: 0.9, run: 5.5 }, rule)).toBe(2);
      expect(dingRibbons({ nearest: 0.2, landed: 0.3, run: 2 }, rule)).toBe(2);
      expect(dingRibbons({ nearest: 0.2, landed: 0.3, run: 5.5 }, rule)).toBe(3);
    });
    it('a hit is the stall game’s own pad', () => {
      expect(HIT_R).toBe(GAME.PAD_R);
    });
    it('the full run-up is about 5.5 m, shorter with Speed and never under 4.5', () => {
      expect(runNeeded(1)).toBeCloseTo(5.4);
      expect(runNeeded(2)).toBeCloseTo(5.4);
      expect(runNeeded(3)).toBeLessThan(runNeeded(2));
      expect(runNeeded(5)).toBeLessThan(runNeeded(3));
      expect(runNeeded(5)).toBeGreaterThanOrEqual(4.5);
    });
  });

  describe('the horse hop: right at the star 3, close 2, nearby 1', () => {
    it('"right at the star" is about half a second at no stars to speak of', () => {
      const [best, close, near] = hopWindows(2, false);
      expect(2 * best).toBeCloseTo(0.5);
      expect(close).toBeGreaterThan(best);
      expect(near).toBeGreaterThan(close);
      expect(hopRibbons(0, [best, close, near])).toBe(3);
      expect(hopRibbons(best + 0.01, [best, close, near])).toBe(2);
      expect(hopRibbons(close + 0.01, [best, close, near])).toBe(1);
      expect(hopRibbons(near + 0.01, [best, close, near])).toBe(0);
    });
    it('Agility widens it, and nothing else is needed', () => {
      expect(hopWindows(4, false)[0]).toBeGreaterThan(hopWindows(2, false)[0]);
      expect(hopWindows(1, false)).toEqual(hopWindows(2, false)); // (nobody gets less)
    });
    it('after three lost shows the bull’s-eye and the star window grow', () => {
      expect(HELP_AFTER).toBe(3);
      expect(hopWindows(2, true)[0]).toBeGreaterThan(hopWindows(2, false)[0] * 1.4);
      expect(middleRadius(true)).toBeGreaterThan(middleRadius(false) * 1.3);
      expect(middleRadius(true)).toBeLessThan(HIT_R);
    });
    it('how far off, in seconds of the ride’s turn, either side', () => {
      expect(MGR_TURN).toBe(RIDE.MGR_TURN);
      expect(hopOffBy(0, 0)).toBe(0);
      expect(hopOffBy(Math.PI / 2, 0)).toBeCloseTo(RIDE.MGR_TURN / 4);
      expect(hopOffBy(-Math.PI / 2, 0)).toBeCloseTo(RIDE.MGR_TURN / 4);
      expect(hopOffBy(Math.PI * 2 + 0.1, 0)).toBeCloseTo((0.1 / (Math.PI * 2)) * RIDE.MGR_TURN);
    });
  });

  describe('his score is rolled first', () => {
    it('each trick is 2 half the time, else 1 or 3', () => {
      expect(rollTrick(() => 0.1)).toBe(2);
      expect(rollTrick(() => 0.6)).toBe(1);
      expect(rollTrick(() => 0.9)).toBe(3);
    });
    it('a good run of 5 wins about two shows in three and ties most of the rest (seeded)', () => {
      const rng = mulberry32(20261204);
      const seen = { win: 0, tie: 0, lose: 0 };
      const N = 20000;
      for (let i = 0; i < N; i++) {
        const his = rollShow(rng);
        seen[verdict(his.ding + his.hop, 5)] += 1;
      }
      expect(seen.win / N).toBeGreaterThan(0.66);
      expect(seen.win / N).toBeLessThan(0.72);
      expect(seen.tie / N).toBeGreaterThan(0.22);
      expect(seen.tie / N).toBeLessThan(0.28);
      expect(seen.lose / N).toBeGreaterThan(0.03); // never rigged: he can still beat a good run
    });
    it('the verdict is hers against his', () => {
      expect(verdict(4, 5)).toBe('win');
      expect(verdict(4, 4)).toBe('tie');
      expect(verdict(4, 3)).toBe('lose');
    });
  });
});

// ---------- seams: the small switches the story turns in the Fair's own modules ----------
// Each is off unless a story turns it on: a horse jump means get off; the bell pad is borrowed; a led visitor is left to
// the story; a person is held far; the stray is away. This is the plain Fair (no flap colliders), as these rows had it.
describe('seams', () => {
  const area = build(new THREE.Scene());

  describe('jump on a horse means get off', () => {
    it('only while asked, and only from a horse', () => {
      const sim = createFairSim(area);
      sim.setTime(100);
      const horse = sim.mgr.horses[0];
      const deck = sim.mgr.deck[0];
      const at = (s) => ({ x: s.x, y: s.y, z: s.z });
      expect(sim.jumpTarget(at(horse), horse).type).toBe('hop'); // as ever: on to the next horse
      sim.mgr.offOnly = true;
      expect(sim.jumpTarget(at(horse), horse).type).toBe('off');
      expect(sim.jumpTarget(at(deck), deck).type).toBe('hop'); // from the platform she still gets onto a horse
      sim.mgr.offOnly = false;
      expect(sim.jumpTarget(at(horse), horse).type).toBe('hop');
    });
  });

  describe('the bell pad, borrowed', () => {
    const cat = (over = {}) => ({ x: area.anchors.bellPad.x, z: area.anchors.bellPad.z, y: 0, perched: false, perch: null, inWater: false, speed: 0, pouncing: false, fx: 1, fz: 0, mouthFull: false, ...over });
    it('is not the stall game’s while it is lent: no go, no third-try ring, no offer; the run-up is still counted', () => {
      const games = createFairGames(area, { seed: 'lent' });
      games.bell.lent = true;
      for (let i = 0; i < 4; i++) {
        games.step(0.1, cat({ speed: 3 }));
        games.step(0.1, cat({ speed: 3 }));
        games.step(0.1, cat({ pouncing: true }));
        expect(games.bell.primed).toBeGreaterThan(0.5);
        games.step(0.1, cat());
      }
      expect(games.takeEvents().filter((e) => e.type === 'bell-hit' || e.type === 'game-start' || e.type === 'game-won')).toEqual([]);
      expect(games.state.bell).toBe('offer');
      expect(games.bell.hits).toBe(0);
      expect(games.actionFor(cat())).toBeNull();
      games.bell.lent = false;
      expect(games.actionFor(cat())).toMatchObject({ kind: 'play', game: 'bell' });
      games.step(0.1, cat({ pouncing: true }));
      expect(games.takeEvents().some((e) => e.type === 'bell-hit')).toBe(true);
    });
  });

  describe('a visitor led by the story', () => {
    it('is left where the story puts it, and walks on as before when let go', () => {
      const visitors = createFairVisitors(area, { count: 4, seed: 'led' });
      const v = visitors.list[0];
      v.led = true;
      v.x = 3; v.z = 14; v.moving = true;
      for (let i = 0; i < 60; i++) visitors.step(1 / 30, { x: 40, z: 40, y: 0 });
      expect([v.x, v.z, v.moving]).toEqual([3, 14, true]);
      v.led = false;
      const walked = v.walked;
      for (let i = 0; i < 90; i++) visitors.step(1 / 30, { x: 40, z: 40, y: 0 });
      expect(v.walked).toBeGreaterThan(walked);
    });
  });

  describe('a person held far', () => {
    it('stays the far figure however near she comes, until let go', () => {
      const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
      const kit = createPeopleKit({ camera });
      const spot = kit.buildSpot({ x: 3, z: 4 });
      const p = spot.people[0];
      camera.position.set(0, 1, 2);
      p.holdFar = true;
      kit.update();
      expect(p.detail).toBe('far');
      p.holdFar = false;
      kit.update();
      expect(p.detail).toBe('near');
      p.holdFar = true;
      kit.update();
      expect(p.detail).toBe('far');
      kit.dispose();
    });
  });

  describe('the ginger stray, away', () => {
    it('is not drawn while the story’s rival has its place', () => {
      const into = new THREE.Scene();
      const points = (count) => { const geo = new THREE.BufferGeometry(); const pos = new Float32Array(count * 3); const col = new Float32Array(count * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return { pts: new THREE.Points(geo, new THREE.PointsMaterial()), geo, pos, col, siz: new Float32Array(count) }; };
      const pals = createFairPals({ scene: into, makePoints: points });
      const stray = into.getObjectByName('fair:stray');
      const far = { x: 30, z: 30 };
      pals.update(1 / 30, 1, far);
      expect(stray.visible).toBe(true);
      stray.userData.away = true;
      pals.update(1 / 30, 2, far);
      expect(stray.visible).toBe(false);
      stray.userData.away = false;
      pals.update(1 / 30, 3, far);
      expect(stray.visible).toBe(true);
      pals.dispose();
    });
  });
});

// ---------- things: what the story adds to the picture (src/placestory/fair/things.js) ----------
// The walking rival and the props, inside the spec's room under the Fair's triangle cap. (The whole Fair is counted in
// test/fairgames.test.js.)
describe('things', () => {
  function count(objects) {
    let triangles = 0, meshes = 0, casters = 0;
    for (const o of objects) {
      o.traverse((m) => {
        if (!m.isMesh) return;
        meshes += 1;
        triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
        if (!m.userData.noCast || m.castShadow) casters += 1;
      });
    }
    return { triangles, meshes, casters };
  }

  describe('the story’s cast and props', () => {
    const cast = buildFairCast();
    it('the rival is the stray’s simple cat, short-furred ginger: 5,016 triangles in 25 meshes, casting nothing', () => {
      expect(count([cast.rival])).toEqual({ triangles: 5016, meshes: 25, casters: 0 });
      expect(cast.rival.userData.breed).toBe('tabby');
    });
    it('every other story thing together is at most 700 triangles in 10 meshes, casting nothing', () => {
      const props = count(Object.values(cast.props));
      expect(props.triangles).toBeLessThanOrEqual(700);
      expect(props.meshes).toBeLessThanOrEqual(10);
      expect(props.casters).toBe(0);
    });
    it('freeing him at the walk’s end frees nothing her own cat shares', async () => {
      const { buildCat } = await import('../src/cat/model.js');
      const used = (o) => { const set = new Set(); o.traverse((m) => { if (m.geometry) set.add(m.geometry); for (const x of [].concat(m.material ?? [])) set.add(x); }); return set; };
      for (const simple of [false, true]) {
        const hers = used(buildCat('tabby', undefined, { simple }));
        expect([...used(cast.rival)].filter((x) => hers.has(x))).toEqual([]);
      }
    });
    it('all is the rival and the props, nothing else', () => {
      expect(cast.all).toHaveLength(1 + Object.keys(cast.props).length);
    });
    it('a row of ribbons shows as many as it is told', () => {
      const row = cast.props.hers;
      cast.ribbons(row, 0);
      expect(row.visible).toBe(false);
      cast.ribbons(row, 2);
      const one = row.geometry.attributes.position.count / RIBBONS_MAX;
      expect(row.visible).toBe(true);
      expect(row.geometry.drawRange.count).toBe(2 * one);
      cast.ribbons(row, 99);
      expect(row.geometry.drawRange.count).toBe(RIBBONS_MAX * one);
    });
    it('building it throws none of the walk’s dice', () => {
      const real = Math.random;
      let drawn = 0;
      Math.random = () => { drawn += 1; return real(); };
      try { buildFairCast(); } finally { Math.random = real; }
      expect(drawn).toBe(0);
    });
  });
});

// ---- cut scenes, slice 4a: the Fair (cutscenes design, section 4.1 step 4). Rows, not a new file. ----
import { SCENES as FAIR_SCENES } from '../src/placestory/fair/scenes.js';
import { validateScene as FAIR_validate, sceneTimeline as FAIR_timeline, shotAt as shotAt_FAIR } from '../src/scenes/validate.js';
import { hasPhrase as FAIR_hasPhrase } from '../src/clanphrases.js';
import { readSource as FAIR_readSource } from './helpers/readsrc.js';
describe('cut scenes: Fair', () => {
  it('the opening and the ending pass the validator and sit inside their limits', () => {
    expect(FAIR_SCENES.map((s) => s.id)).toEqual(['fair-open', 'fair-end']);
    for (const s of FAIR_SCENES) expect(FAIR_validate(s)).toEqual([]);
  });
  it('every caption is a phrase id (letters only between the dots) and is in the phrase table', () => {
    const ids = [...FAIR_readSource('src/placestory/fair/scenes.js').matchAll(/phrase\('([^']+)'\)/g)].map((m) => m[1]);
    expect(ids.length).toBe(FAIR_SCENES.reduce((n, s) => n + s.shots.filter((x) => x.caption).length, 0));
    for (const id of ids) {
      expect(id).toMatch(/^scene\.fair\.(open|end)\.[a-z]$/);
      expect(FAIR_hasPhrase(id)).toBe(true);
    }
  });
  it('a reduced-motion cut is one still per shot, each held at least 2 seconds', () => {
    for (const s of FAIR_SCENES) {
      const tl = FAIR_timeline(s, { reduced: true });
      expect(tl.holds.length).toBe(s.shots.length);
      for (const h of tl.holds) expect(h).toBeGreaterThanOrEqual(2);
    }
  });
  it('a skip at any of 20 times in the span lands on the end state: the last shot is where it goes', () => {
    for (const s of FAIR_SCENES) {
      for (const name of Object.keys(s.cast)) expect(s.end).toHaveProperty(name);
      const tl = FAIR_timeline(s);
      expect(tl.starts.length).toBe(s.shots.length);
      // 21 times across the span: the shot on screen starts at the first and ends on the last, and never goes back
      const seen = Array.from({ length: 21 }, (_, k) => shotAt_FAIR(tl, (tl.total * k) / 20));
      expect(seen[0]).toBe(0);
      expect(seen[20]).toBe(s.shots.length - 1);
      expect(seen).toEqual([...seen].sort((a, b) => a - b));
      expect(s.skipTo).toBe('end');
    }
  });
});
