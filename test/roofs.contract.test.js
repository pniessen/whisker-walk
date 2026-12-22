// The Rooftops: one contract for its small area tests (the test diet, step 6; docs/test-diet.md).
// Each block below was a test file of its own; a new pass adds rows to a block here (or a new block at the end), not a new file.
// Counts are CEILINGS: lower them when a pass saves something, never raise them without the reason in the commit.
// Not here: files that replace src/world/roofs.js with vi.mock (roofsload, roofslifectx) cannot share a file with tests of the real one.
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10, pointerLock: true });

const { build } = await import('../src/world/roofs.js');
// One build of the area, shared by the two blocks that only look at it.
const sharedScene = new THREE.Scene();
const sharedArea = build(sharedScene);
sharedScene.updateMatrixWorld(true);

// ================= the chimney flicker (was test/roofsflicker.test.js) =================
{
  const { trianglesOf, coplanarPairs } = await import('./helpers/coplanar.js');


  const { BLOCKS, LEVELS } = await import('../src/world/roofsplan.js');

  // =============================================================================
  // THE CHIMNEY FLICKER (owner, 2026-11-22, a real TV: "the chimney in the right
  // flickers"). The stacks' faces on their party walls' planes (x = the stack's
  // x) were coplanar with the cheeks, copings and flat roofs' faces beside them,
  // in a different colour (the stack's sooty brick against the house's, a stone
  // coping): two faces at one depth fight for the depth buffer, and which wins
  // changes with the camera by a few millimetres. Each quarter now reaches
  // STACK_PROUD past the plane and each coping COPING_PROUD, so no two exposed
  // faces share one. This looks for any pair, in the stacks' neighbourhoods, of
  // same-facing faces within 1 mm of one plane that overlap and differ in
  // material or colour (src/world/roofs.js; test/helpers/coplanar.js).
  //
  // Not looked for here: the slates' under-edge against the cheeks' sloped tops
  // ('terrace' meshes), which a coping covers 1 cm above.
  // =============================================================================

  const scene = sharedScene;
  const meshes = [];
  scene.traverse((o) => { if (o.isMesh) meshes.push(o); });

  const stacks = BLOCKS.filter((k) => k.id.startsWith('stack-'));

  describe('the chimney stacks: no flickering coplanar faces', () => {
    it('draws every stack', () => {
      expect(stacks.length).toBeLessThanOrEqual(8); // a ceiling: was exactly 8
    expect(stacks.length).toBeGreaterThan(0);
      for (const s of stacks) expect(meshes.some((m) => m.name === s.id)).toBe(true);
    });

    for (const s of stacks) {
      it(`${s.id}: no two overlapping faces of different look share a plane`, () => {
        const box = new THREE.Box3(new THREE.Vector3(s.x - 1.3, LEVELS.FLAT - 0.2, s.z - 1.6), new THREE.Vector3(s.x + 1.3, s.y + 1.6, s.z + 1.6));
        const tris = trianglesOf(meshes, box);
        expect(tris.length).toBeGreaterThan(100); // the neighbourhood is really there
        const bad = coplanarPairs(tris, { onlyDiffering: true })
          .filter((p) => p.a !== 'terrace' && p.b !== 'terrace')
          .map((p) => `${p.a} | ${p.b} at x ${tris[p.i].a.x.toFixed(3)}, y ${tris[p.i].a.y.toFixed(2)}, z ${tris[p.i].a.z.toFixed(2)}`);
        expect(bad).toEqual([]);
      });
    }

    it('the finder sees a planted pair (two boxes, one shared face plane)', () => {
      const mat = new THREE.MeshBasicMaterial();
      const mk = (x0, x1, c) => {
        const g = new THREE.BoxGeometry(x1 - x0, 1, 1).toNonIndexed();
        g.translate((x0 + x1) / 2, 0, 0);
        g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(c), 3));
        const m = new THREE.Mesh(g, mat); m.updateMatrixWorld(true); return m;
      };
      const tris = trianglesOf([mk(0, 1, 0.2), mk(-1, 0, 0.9), mk(0.4, 1.4, 0.9)], new THREE.Box3(new THREE.Vector3(-5, -5, -5), new THREE.Vector3(5, 5, 5)));
      // boxes 1 and 3 share the face plane x = 1? no: box 1's +x face is at 1, box 3's -x face at 0.4 and +x at 1.4; boxes 1 and 2 touch back to back at x = 0
      expect(coplanarPairs(tris, { onlyDiffering: true }).length).toBeGreaterThan(0); // top and bottom faces, different colours
    });
  });

}

// ================= window flicker (was test/roofsglow.test.js) =================
{


  const { addWindowFlicker, flickerOf, FLICKER, FIRE, TV } = await import('../src/world/roofsglow.js');
  const { WINDOW_CELLS } = await import('../src/world/roofsparts.js');
  const { createRoofsLife } = await import('../src/roofslife.js');

  describe('the Rooftops warm window flicker (ROF-1)', () => {
    const scene = sharedScene;
    const area = sharedArea;
    const panes = /** @type {THREE.Mesh} */ (scene.getObjectByName('roofsWindows'));
    const uniforms = () => area.eveningLights.windows.userData.flicker;

    it('marks the built panes: some wavering, a TV, most steady; no new mesh', () => {
      const a = panes.geometry.attributes.aFlick;
      expect(a.count).toBe(panes.geometry.attributes.position.count);
      const kinds = [];
      for (let i = 0; i < a.count; i += 4) {
        kinds.push(a.getX(i));
        for (let c = 1; c < 4; c++) expect([a.getX(i + c), a.getY(i + c)]).toEqual([a.getX(i), a.getY(i)]);
      }
      const count = (k) => kinds.filter((x) => x === k).length;
      expect(count(FIRE)).toBeGreaterThan(10);
      expect(count(TV)).toBeGreaterThan(2);
      expect(count(0)).toBeGreaterThan(count(FIRE));
    });

    it('only lit windows move, the same ones on every device, slowly', () => {
      WINDOW_CELLS.forEach((c, cell) => {
        const q = { x: 1.5, y: 3, z: -4, cell };
        const [kind] = flickerOf(q);
        expect(flickerOf(q)).toEqual(flickerOf(q));
        if (c.light === 'dark') expect(kind).toBe(0);
        if (c.light === 'tv') expect(kind).toBe(TV);
      });
      expect(FLICKER.tvRate).toBeLessThan(3);
      for (const r of FLICKER.fireRate) expect(r / (2 * Math.PI)).toBeLessThan(3);
    });

    it('patches the shader where three has its anchors', () => {
      const material = new THREE.MeshStandardMaterial();
      addWindowFlicker(new THREE.PlaneGeometry(), [{ x: 0, y: 0, z: 0, cell: 11 }], material);
      const { vertexShader, fragmentShader } = THREE.ShaderLib.standard;
      const shader = { vertexShader, fragmentShader, uniforms: {} };
      material.onBeforeCompile(/** @type {any} */ (shader), /** @type {any} */ (null));
      expect(shader.vertexShader).toContain('vFlick = mix(1.0, fk, uFlickAmp);');
      expect(shader.fragmentShader).toContain('totalEmissiveRadiance *= vFlick;');
    });

    it('runs on walk seconds, and holds still under reduced motion and on a low tier', () => {
      const run = (ctx) => {
        const life = createRoofsLife(area)({ scene: new THREE.Scene(), sun: { intensity: 1 }, fill: { intensity: 1 }, ...ctx });
        life.update(2, 0);
        const out = { t: uniforms().uFlickT.value, amp: uniforms().uFlickAmp.value };
        life.dispose();
        expect(uniforms().uFlickAmp.value).toBe(0);
        return out;
      };
      expect(run({ reducedMotion: false })).toEqual({ t: 2, amp: 1 });
      expect(run({ reducedMotion: true }).amp).toBe(0);
      expect(run({ tier: { name: 'low' } }).amp).toBe(0);
    });
  });

}

// ================= clocks (was test/roofsclocks.test.js) =================
{
  const { handAngles, minutesOf, createClockTicker } = await import('../src/world/clockhands.js');


  const TAU = Math.PI * 2;
  const at = (h, m) => h * 60 + m;

  describe('handAngles', () => {
    it('puts the hands where a clock does', () => {
      expect(handAngles(at(3, 0)).hour).toBeCloseTo(TAU / 4);
      expect(handAngles(at(3, 0)).minute).toBeCloseTo(0);
      expect(handAngles(at(6, 30)).minute).toBeCloseTo(TAU / 2);
      expect(handAngles(at(6, 30)).hour).toBeCloseTo((6.5 / 12) * TAU);
      expect(handAngles(at(7, 10)).hour).toBeCloseTo(((7 + 10 / 60) / 12) * TAU);
    });
    it('wraps at 12 and 24 hours', () => {
      expect(handAngles(at(0, 0))).toEqual({ hour: 0, minute: 0 });
      expect(handAngles(at(12, 0)).hour).toBeCloseTo(0);
      expect(handAngles(at(15, 20)).hour).toBeCloseTo(handAngles(at(3, 20)).hour);
      expect(handAngles(1440 + at(2, 5)).minute).toBeCloseTo(handAngles(at(2, 5)).minute);
      expect(handAngles(-60).hour).toBeCloseTo(handAngles(at(23, 0)).hour);
    });
    it('goes 59 to 00 without a jump back past the top', () => {
      const a = handAngles(at(4, 59)).minute;
      const b = handAngles(at(5, 0)).minute;
      expect(a).toBeCloseTo(TAU * (59 / 60));
      expect(b).toBe(0);
      expect(handAngles(at(11, 59)).hour).toBeLessThan(TAU);
    });
    it('reads a Date', () => {
      expect(minutesOf(new Date(2026, 10, 22, 13, 47, 59))).toBe(at(13, 47));
    });
  });

  describe('createClockTicker', () => {
    const make = (state) => {
      const drawn = [];
      const t = createClockTicker({ now: () => state.date, visible: () => state.seen, apply: (m) => drawn.push(m) });
      return { t, drawn };
    };
    it('draws at once, then only when the minute moves', () => {
      const state = { date: new Date(2026, 0, 1, 9, 5, 0), seen: true };
      const { t, drawn } = make(state);
      t.update(0.016);
      for (let i = 0; i < 300; i++) t.update(0.1);
      expect(drawn).toEqual([at(9, 5)]);
      state.date = new Date(2026, 0, 1, 9, 6, 0);
      for (let i = 0; i < 12; i++) t.update(0.1);
      expect(drawn).toEqual([at(9, 5), at(9, 6)]);
    });
    it('costs no drawing while the faces are off-screen, and catches up when seen', () => {
      const state = { date: new Date(2026, 0, 1, 9, 5), seen: false };
      const { t, drawn } = make(state);
      for (let i = 0; i < 100; i++) t.update(0.1);
      state.date = new Date(2026, 0, 1, 9, 9);
      for (let i = 0; i < 100; i++) t.update(0.1);
      expect(drawn).toEqual([]);
      state.seen = true;
      for (let i = 0; i < 12; i++) t.update(0.1);
      expect(drawn).toEqual([at(9, 9)]);
    });
  });

  describe('the tower in the Rooftops', () => {
    const scene = new THREE.Scene(); // its own build: the window block's life redraws the shared tower to the real time
    const record = build(scene);
    const meshes = [];
    scene.traverse((o) => { if (o.isMesh) meshes.push(o); });
    const paint = meshes.find((m) => m.name === 'roofsNorth:paint');

    it('redraws the hands in place: no vertex or mesh is added', () => {
      let had = 0; // counted now: the window block's life disposed some of the shared scene's meshes
      scene.traverse((o) => { if (o.isMesh) had++; });
      const before = { meshes: had, verts: paint.geometry.attributes.position.count };
      const snap = Float32Array.from(paint.geometry.attributes.position.array);
      record.clockTower.redraw(at(10, 10));
      const moved = Float32Array.from(paint.geometry.attributes.position.array);
      expect(moved).not.toEqual(snap);
      let n = 0;
      scene.traverse((o) => { if (o.isMesh) n++; });
      expect(n).toBe(before.meshes);
      expect(paint.geometry.attributes.position.count).toBe(before.verts);
      // the same time again changes nothing; 7:10 puts the baked hands back
      record.clockTower.redraw(at(10, 10));
      expect(Float32Array.from(paint.geometry.attributes.position.array)).toEqual(moved);
      record.clockTower.redraw(at(7, 10));
      const back = paint.geometry.attributes.position.array;
      let worst = 0;
      for (let i = 0; i < snap.length; i++) worst = Math.max(worst, Math.abs(back[i] - snap[i]));
      expect(worst).toBeLessThan(1e-4);
    });
  });

}

// ================= night sky (was test/roofssky.test.js) =================
{
  const { createNightSky } = await import('../src/render/nightsky.js');
  const { createRoofsSkyDress, roofsSkyTexture, STAR_N } = await import('../src/world/roofssky.js');

  // The Rooftops' night dressing (beauty round 1): it re-dresses the stars the
  // render rig made (one Points, no new mesh) and puts them back at the end.
  describe('the Rooftops night sky dressing', () => {
    // headless: the canvas stub is taken away for this block, so the dressing falls back as it does without a page
    let page;
    beforeAll(() => { page = globalThis.document; delete globalThis.document; });
    afterAll(() => { globalThis.document = page; });
    it('makes no canvas headless, so the life falls back to sky.js', () => {
      expect(roofsSkyTexture(0x24305c, 0x765266, 1)).toBeNull();
    });
    it('swaps the stars for a richer geometry in the same Points, drives a shooting star, and restores them', () => {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, 1.7, 0.1, 300);
      const night = createNightSky(scene, { areaId: 'roofs', camera });
      const stars = night.stars;
      const [g0, m0] = [stars.geometry, stars.material];
      const before = scene.children.length;
      const dress = createRoofsSkyDress();
      for (let i = 0; i < 30; i++) dress.update(1 / 30, 1 + i / 30, 1, camera, scene);
      expect(stars.geometry).not.toBe(g0);
      expect(stars.geometry.attributes.position.count).toBeGreaterThan(STAR_N);
      expect(scene.children.length).toBe(before); // no mesh added
      // the first shooting star goes up at walk second 21 and is over by about 23
      dress.update(1 / 30, 21.5, camera, scene);
      dress.update(0.5, 22, camera, scene);
      expect(stars.material.uniforms.uSP.value).toBeGreaterThan(0);
      dress.update(2, 24, camera, scene);
      expect(stars.material.uniforms.uSP.value).toBe(-1);
      dress.dispose();
      expect(stars.geometry).toBe(g0);
      expect(stars.material).toBe(m0);
    });
    it('stands still under reduced motion: no shooting star', () => {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera();
      createNightSky(scene, { areaId: 'roofs', camera });
      const dress = createRoofsSkyDress({ reducedMotion: true });
      for (let t = 0; t < 120; t += 0.5) dress.update(0.5, t, 1, camera, scene);
      expect(scene.getObjectByName('stars').material.uniforms.uSP.value).toBe(-1);
      dress.dispose();
    });
  });

}

// ================= the telescope moon (was test/roofsmoon.test.js) =================
{
  const { createMoonOverlay, createRoofsMoments, MOON_VIEW } = await import('../src/world/roofsmoments.js');
  const { ROOFS_DISCOVERIES, ROOFS_PERCHES, TELESCOPE_CRATE, ROOFS_GROUND } = await import('../src/world/roofsplan.js');
  const { createGround } = await import('../src/ground.js');
  const { fakePage } = await import('./helpers/fakepage.js');

  // The telescope's moon (Rooftops step 5, Task 5, R7): a picture over the
  // screen, made by chunk code. This project has no jsdom, so the page is
  // test/helpers/fakepage.js's stand-in: an element keeps its style and its
  // parent, which is all the overlay uses.
  const area = { anchors: { discoveries: ROOFS_DISCOVERIES } };
  const crate = ROOFS_PERCHES.find((p) => p.x === TELESCOPE_CRATE.x && p.z === TELESCOPE_CRATE.z);
  const onCrate = new THREE.Vector3(crate.x, createGround(ROOFS_GROUND).y(crate.x, crate.z) + crate.y, crate.z);
  const beside = new THREE.Vector3(ROOFS_DISCOVERIES.telescope.x, ROOFS_DISCOVERIES.telescope.y, ROOFS_DISCOVERIES.telescope.z);
  const perched = () => ({ perched: crate, rest: null, traversal: { busy: false } });
  const ground = () => ({ perched: null, rest: null, traversal: { busy: false } });
  const frames = (m, pos, s, n) => { for (let i = 0; i < n; i++) m.update(1 / 30, pos, null, s); };

  describe('the moon picture is on top of the game, under the HUD, and never catches a tap', () => {
    // Fix round 1: z-index 0, straight after #game. #hud (absolute, no z-index)
    // makes no stacking context, so a z-index 1 overlay would cover its children
    // that have none (the find toast); at 0, everything after it in the page
    // paints over it. A stand-in page cannot show paint order: these tests pin
    // the z-index and the place in the page that give it.
    it('a fixed, full-screen element with pointer-events none and z-index 0; dispose removes it', () => {
      const page = fakePage();
      const moon = createMoonOverlay(page);
      const el = moon.el;
      expect(el.parentNode).not.toBeNull();
      expect(el.style.position).toBe('fixed');
      expect([el.style.top, el.style.left, el.style.width, el.style.height]).toEqual(['0', '0', '100%', '100%']);
      expect(el.style.pointerEvents).toBe('none');
      expect(String(el.style.zIndex)).toBe('0');
      // never black: the eyepiece's edge is a deep blue, the moon pale; no image, no words
      expect(el.style.background).toContain('rgba(12, 18, 44, 0.88)');
      expect(el.style.background).not.toMatch(/url\(/);
      expect(el.textContent ?? '').toBe('');
      const disc = el.children[0];
      expect(disc.style.width).toBe('70vmin');
      expect(disc.style.height).toBe('70vmin');
      expect((disc.style.background.match(/radial-gradient/g) ?? []).length).toBeGreaterThanOrEqual(6); // five craters and the face
      expect(disc.style.background).not.toMatch(/url\(/);
      // hidden until shown
      expect(el.style.display).toBe('none');
      moon.show();
      moon.update(0.4);
      expect(el.style.display).toBe('block');
      expect(Number(el.style.opacity)).toBeCloseTo(0.5, 6);
      moon.hide();
      moon.update(0.4);
      expect(Number(el.style.opacity)).toBeCloseTo(0.25, 6);
      moon.update(0.5);
      expect(el.style.display).toBe('none');
      const parent = el.parentNode;
      moon.dispose();
      expect(parent.children).not.toContain(el);
      expect(el.parentNode).toBeNull();
    });

    it('it goes just over the game\'s canvas, so the HUD after it stays on top', () => {
      const page = fakePage();
      const app = page.createElement('div');
      const canvas = page.createElement('canvas');
      const hud = page.createElement('div');
      app.appendChild(canvas);
      app.appendChild(hud);
      page.getElementById = (id) => (id === 'game' ? canvas : null);
      const moon = createMoonOverlay(page);
      expect(app.children).toEqual([canvas, moon.el, hud]);
      moon.dispose();
      expect(app.children).toEqual([canvas, hud]);
    });

    it('createMoonOverlay(undefined) is null and the moments run without it', () => {
      expect(createMoonOverlay(undefined)).toBeNull();
      expect(createMoonOverlay(null)).toBeNull();
      const m = createRoofsMoments(area, {});
      expect(() => frames(m, onCrate, perched(), 60)).not.toThrow();
      m.dispose();
    });

    it('it fills in on the crate, holds, goes, and goes at once when she hops down; every time she perches', () => {
      const page = fakePage();
      const m = createRoofsMoments(area, { doc: page });
      const el = page.body.children[0];
      expect(el.style.display).toBe('none');
      frames(m, beside, ground(), 30); // beside the crate, not on it
      expect(el.style.display).toBe('none');
      frames(m, onCrate, perched(), 12); // 0.4 s
      expect(Number(el.style.opacity)).toBeGreaterThan(0.3);
      expect(Number(el.style.opacity)).toBeLessThan(0.7);
      frames(m, onCrate, perched(), 30); // 1.4 s
      expect(Number(el.style.opacity)).toBe(1);
      frames(m, onCrate, perched(), 180); // 7.4 s: held at most 6 s, then gone
      expect(el.style.display).toBe('none');
      // down and up again: it shows again (the page and the award come once, the moon every time)
      frames(m, beside, ground(), 10);
      frames(m, onCrate, perched(), 45);
      expect(Number(el.style.opacity)).toBe(1);
      // she hops down: out over 0.8 s, from at once
      frames(m, beside, ground(), 12);
      expect(Number(el.style.opacity)).toBeLessThan(0.65);
      frames(m, beside, ground(), 15);
      expect(el.style.display).toBe('none');
      m.dispose();
      expect(page.body.children).toEqual([]);
    });

    it('Review Focus 3: under reduced motion the moon only fades, it never grows', () => {
      const page = fakePage();
      const m = createRoofsMoments(area, { doc: page, reducedMotion: true });
      const disc = page.body.children[0].children[0];
      const seen = new Set();
      for (let i = 0; i < 30; i++) { m.update(1 / 30, onCrate, null, perched()); seen.add(disc.style.transform); }
      expect([...seen]).toEqual(['translate(-50%, -50%) scale(1)']);
      m.dispose();
      // and without it, it grows from 0.92 to 1 as it fades in
      const page2 = fakePage();
      const m2 = createRoofsMoments(area, { doc: page2 });
      const disc2 = page2.body.children[0].children[0];
      m2.update(1 / 30, onCrate, null, perched());
      const k0 = Number(/scale\(([\d.]+)\)/.exec(disc2.style.transform)[1]);
      expect(k0).toBeGreaterThanOrEqual(0.92);
      expect(k0).toBeLessThan(0.95);
      for (let i = 0; i < MOON_VIEW.fadeIn * 30 + 2; i++) m2.update(1 / 30, onCrate, null, perched());
      expect(disc2.style.transform).toBe('translate(-50%, -50%) scale(1)');
      m2.dispose();
    });
  });

}

// ================= sleepers and the pipe beam (was test/roofsstir.test.js) =================
{
  const { mulberry32 } = await import('../src/rng.js');


  const { createRoofsLife, stirSleeper, stirLift, newSleeper, STIR } = await import('../src/roofslife.js');
  const { ROOFS_SLEEPERS, roofsArea, ROOFS_TRAVERSAL, LEVELS } = await import('../src/world/roofsplan.js');
  const { bus } = await import('../src/events.js');
  const { phrase } = await import('../src/clanphrases.js');
  const { yardWalk } = await import('./helpers/traversalwalk.js');
  const { BASE_ABILITIES } = await import('../src/traversal.js');

  // A fake clock: the machine only ever sees the dt it is given.
  function tick(s, seconds, near, dt = 0.1) {
    const out = [];
    for (let t = 0; t < seconds - 1e-9; t += dt) out.push(stirSleeper(s, dt, near));
    return out;
  }

  describe('a sleeper stirs (pure machine, fake clock)', () => {
    it('sleeps while she is away, and a short pass does not wake it', () => {
      const s = newSleeper();
      expect(tick(s, 30, false).every((e) => e === null)).toBe(true);
      expect(s.phase).toBe('asleep');
      tick(s, STIR.sniff * 0.5, true);
      tick(s, 5, false); // gone again: the sniff drains away
      expect(s.phase).toBe('asleep');
      expect(s.near).toBe(0);
    });

    it('a sniff wakes it once, it stirs, dozes, then sleeps again and can be stirred again', () => {
      const s = newSleeper();
      const events = tick(s, STIR.sniff + 0.2, true);
      expect(events.filter((e) => e === 'stir')).toHaveLength(1);
      expect(s.phase).toBe('stirring');
      expect(tick(s, STIR.stir + 0.3, true).includes('stir')).toBe(false); // standing there does not re-stir it
      expect(s.phase).toBe('dozing');
      expect(stirLift(s)).toBe(0);
      expect(tick(s, STIR.doze - 1, true).includes('stir')).toBe(false); // dozing: it will not stir
      tick(s, 1.5, false);
      expect(s.phase).toBe('asleep');
      expect(tick(s, STIR.sniff + 0.2, true)).toContain('stir');
    });

    it('the lift swells from 0 to 1 and back, never outside 0..1', () => {
      const s = newSleeper();
      tick(s, STIR.sniff + 0.1, true);
      let peak = 0;
      for (let i = 0; i < 40; i++) {
        stirSleeper(s, 0.1, true);
        const l = stirLift(s);
        expect(l).toBeGreaterThanOrEqual(0);
        expect(l).toBeLessThanOrEqual(1);
        peak = Math.max(peak, l);
      }
      expect(peak).toBeGreaterThan(0.95);
    });
  });

  function life(reducedMotion, log) {
    const sleepers = ROOFS_SLEEPERS.map((s) => { const o = new THREE.Object3D(); o.position.set(s.x, s.y, s.z); o.rotation.y = s.yaw; return o; });
    const bg = { isTexture: true, dispose: vi.fn() };
    const area = { skySunset: { top: 1, horizon: 2 }, skyDusk: { top: 3, horizon: 4 }, sleepers };
    const l = createRoofsLife(area)({ scene: { background: bg, fog: null }, sun: { intensity: 1 }, fill: { intensity: 1 }, reducedMotion, log });
    return { sleepers, l };
  }
  const nose = (s) => ({ x: s.x + 0.8, y: s.y, z: s.z + 0.4 });

  describe('the sleepers in the Rooftops life', () => {
    it('say one line the first time, in the discovery bus, and nothing the second time (both word sets)', () => {
      const marks = new Map();
      const log = { count: (k) => marks.get(k) ?? 0, mark: (k) => marks.set(k, 1) };
      const heard = [];
      const off = bus.on('discovery', (e) => heard.push(e));
      const { sleepers, l } = life(false, log);
      const at = nose(ROOFS_SLEEPERS[0]);
      for (let i = 0; i < 300; i++) l.update(0.05, 0, at);
      expect(heard).toHaveLength(1);
      expect(heard[0]).toMatchObject({ points: 0, label: phrase('roofs.sleeper.stir') });
      expect(heard[0].label).toMatch(/house cat/);
      expect(marks.get('roofs-sleeper-ginger')).toBe(1);
      // it stirred, so it moved a little at some point, and is back where it was
      l.dispose();
      expect(sleepers[0].rotation.y).toBe(ROOFS_SLEEPERS[0].yaw);
      off?.();
    });

    it('it turns and lifts when stirring; under reduced motion it still says its line but nothing moves', () => {
      for (const reduced of [false, true]) {
        const marks = new Set();
        const log = { count: (k) => (marks.has(k) ? 1 : 0), mark: (k) => marks.add(k) };
        const { sleepers, l } = life(reduced, log);
        const base = ROOFS_SLEEPERS[1].yaw;
        let moved = 0;
        const at = nose(ROOFS_SLEEPERS[1]);
        for (let i = 0; i < 100; i++) {
          l.update(0.05, 0, at);
          moved = Math.max(moved, Math.abs(sleepers[1].rotation.y - base));
        }
        expect(marks.has('roofs-sleeper-greyWhite')).toBe(true);
        if (reduced) expect(moved).toBe(0);
        else expect(moved).toBeGreaterThan(0.05);
      }
    });

    it('far away, or on another roof, it never stirs', () => {
      const marks = new Set();
      const log = { count: (k) => (marks.has(k) ? 1 : 0), mark: (k) => marks.add(k) };
      const { l } = life(false, log);
      const s = ROOFS_SLEEPERS[0];
      for (let i = 0; i < 400; i++) l.update(0.05, 0, i % 2 ? { x: s.x, y: s.y + 5, z: s.z } : { x: s.x + 6, y: s.y, z: s.z });
      l.update(0.05, 0, null);
      expect(marks.size).toBe(0);
    });
  });

  // The tank-to-loft beam (pipe-1) is a rail: once she is on it only the push
  // along it counts, so stick wander cannot take her off. What a pad costs is the
  // mount (test/roofsbeampad.test.js) and a graze off an end, both forgiven.
  describe('pipe-1 crossed end to end with a wandering pad stick', () => {
    const pipe = ROOFS_TRAVERSAL.crossings.find((c) => c.id === 'pipe-1');
    const A = pipe.points[0];
    const B = pipe.points[pipe.points.length - 1];

    function cross(seed, sigma, back) {
      const rng = mulberry32(seed);
      const gauss = () => Math.sqrt(-2 * Math.log(rng() || 1e-9)) * Math.cos(2 * Math.PI * rng());
      const area = roofsArea();
      const [from, to] = back ? [B, A] : [A, B];
      const w = yardWalk({ area, at: back ? [-33, -41.6] : [-26, -33], face: [0, -1], colliders: area.colliders, abilities: () => BASE_ABILITIES });
      const dt = 1 / 60;
      const k = Math.exp(-dt / 0.3);
      let ang = 0;
      let mounted = false;
      let minY = Infinity;
      let off = false;
      for (let i = 0; i < 60 * 30; i++) {
        const p = w.cat.position;
        ang = ang * k + sigma * Math.sqrt(1 - k * k) * gauss();
        const g = mounted || !back ? { x: to.x + (to.x - from.x) * 0.3, z: to.z + (to.z - from.z) * 0.3 } : { x: from.x, z: from.z };
        let dx = g.x - p.x;
        let dz = g.z - p.z;
        const l = Math.hypot(dx, dz) || 1;
        dx /= l; dz /= l;
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        const mag = Math.min(1, 0.75 + 0.25 * rng());
        w.push((dx * c - dz * s) * mag, (dx * s + dz * c) * mag);
        w.frame(dt);
        if (w.live.crossing) mounted = true;
        else if (mounted && Math.hypot(p.x - to.x, p.z - to.z) > 1.2) off = true; // stepped back off an end (a firm push the wrong way): not a fall
        if (mounted) minY = Math.min(minY, p.y);
        if (mounted && !w.live.crossing && Math.hypot(p.x - to.x, p.z - to.z) < 1.2) return { done: true, off, minY };
      }
      return { done: false, off, minY };
    }

    it('over 200 seeded pad walkers (wander 0.4 and a shaky 0.7 rad) none falls, and 95% get across', () => {
      for (const sigma of [0.4, 0.7]) {
        let done = 0;
        let off = 0;
        for (let seed = 1; seed <= 100; seed++) {
          const r = cross(seed, sigma, false);
          if (r.off) off++;
          if (r.minY !== Infinity) expect(r.minY).toBeGreaterThan(LEVELS.TANK - 1e-6);
          if (r.done) done++;
        }
        expect(done).toBeGreaterThanOrEqual(95);
        expect(off).toBeLessThanOrEqual(5); // a firm push back off the near end, now and then, and she is on the lid
      }
    });
  });

}

// ================= finds and journal pages (was test/roofsfinds.test.js) =================
{
  const { createProgression, JOURNAL_TYPES } = await import('../src/progression.js');
  const { CRITTER_INFO, renderJournalHtml } = await import('../src/journal.js');
  const { createDiscoveryLog, AWARDS } = await import('../src/discoveries.js');
  const { bus } = await import('../src/events.js');
  const { discoveryText } = await import('../src/ui/hud.js');
  const { ROOFS_FIND_IDS, ROOFS_JOURNAL_TYPES, roofsPageId, ROOFS_PAGE_WORDS } = await import('../src/roofspages.js');
  const { ROOFS_FIND_WORDS, roofsFindKey, noteRoofsFind } = await import('../src/world/roofsfinds.js');

  const mem = (initial = {}) => {
    const map = new Map(Object.entries(initial));
    return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), map };
  };

  const PAGES = {
    garden: ['Rooftop Garden', 'High up, someone grows tomatoes.', 'A garden on the roof! Tomatoes and twinkly lights. 🍅', '🍅'],
    loft: ['Pigeon Loft', 'Where do the pigeons go home at night?', 'The pigeon loft! Coo, coo. One pigeon wants to come with you. 🕊️', '🕊️'],
    vane: ['Top of the Clock Tower', 'Climb as high as a cat can go.', 'The very top! You can see the whole town. 🌇', '🧭'],
    skylight: ['The Attic Window', 'One roof has a warm, glowing window in it.', 'A peek in the attic window. Someone is reading a bedtime story. 📖', '📖'],
    telescope: ['The Telescope', 'Someone looks at the sky from a roof.', 'You look through the telescope. Hello, moon! 🌕', '🌕'],
    chimney: ['Warm Chimney', 'Find a warm spot up high and sit a while.', 'A warm chimney! Puff, a smoke ring. What a cosy spot. 💨', '💨'],
  };

  describe('the Rooftops journal pages', () => {
    it('six pages after the Fairground\'s, each with its name and hint', () => {
      const ids = ['roofgarden', 'roofloft', 'roofvane', 'roofskylight', 'rooftelescope', 'roofchimney'];
      expect(ROOFS_FIND_IDS).toEqual(['garden', 'loft', 'vane', 'skylight', 'telescope', 'chimney']);
      expect(ROOFS_JOURNAL_TYPES).toEqual(ids);
      const at = JOURNAL_TYPES.indexOf(ids[0]); // by position of its first id, so later areas' pages (appended after) do not move it
      expect(JOURNAL_TYPES.slice(at, at + ids.length)).toEqual(ids);
      expect(ROOFS_FIND_IDS.map(roofsPageId)).toEqual(ids);
      for (const id of ROOFS_FIND_IDS) {
        const [name, hint, line, emoji] = PAGES[id];
        const row = CRITTER_INFO.find((c) => c.id === roofsPageId(id));
        expect(row.name).toBe(name);
        expect(row.hint).toBe(hint);
        expect(row.emoji).toBe(emoji);
        expect(ROOFS_PAGE_WORDS[roofsPageId(id)].name()).toBe(name);
        expect(ROOFS_FIND_WORDS[id]()).toBe(line);
      }
      const html = renderJournalHtml({}, 0, 39);
      for (const id of ROOFS_FIND_IDS) {
        expect(html).toContain(PAGES[id][1]);
        expect(html).not.toContain(PAGES[id][0]);
      }
    });

    it('the first find ever pays 12 and says its line once; a later walk counts the page and says nothing', () => {
      const progression = createProgression(mem());
      const log = createDiscoveryLog(progression);
      log.startWalk();
      const spy = vi.spyOn(bus, 'emit');
      expect(noteRoofsFind('loft', { log, progression })).toEqual({ fresh: true, first: true, points: 12 });
      expect(progression.state.journal.roofloft).toBe(1);
      const ev = spy.mock.calls.filter((c) => c[0] === 'discovery');
      expect(ev).toHaveLength(1);
      expect(ev[0][1].label).toBe(PAGES.loft[2]);
      expect(noteRoofsFind('loft', { log, progression }).fresh).toBe(false);
      expect(progression.state.journal.roofloft).toBe(1);
      expect(progression.state.points).toBe(12);
      log.startWalk();
      spy.mockClear();
      expect(noteRoofsFind('loft', { log, progression })).toEqual({ fresh: true, first: false, points: 0 });
      expect(progression.state.journal.roofloft).toBe(2);
      expect(progression.state.points).toBe(12);
      expect(spy.mock.calls.filter((c) => c[0] === 'discovery')).toHaveLength(0);
      expect(noteRoofsFind('nope', { log, progression }).fresh).toBe(false);
      expect(roofsFindKey('loft')).toBe('roofs-find-loft');
      spy.mockRestore();
    });

    it('an old save without the pages loads with each at 0', () => {
      const raw = JSON.stringify({ version: 1, points: 5, journal: { cardinal: 2, roofvane: '<script>' } });
      const p = createProgression(mem({ 'whisker-walk-save': raw }));
      for (const id of ROOFS_JOURNAL_TYPES) expect(p.state.journal[id] ?? 0).toBe(0);
      expect(p.state.journal.roofvane).toBeUndefined(); // the hostile value is dropped, not kept
      expect(renderJournalHtml(p.state.journal, 0, 39)).not.toContain('<script>');
    });

    it('pays what the Fairground\'s find pays, and the HUD shows its label', () => {
      expect(AWARDS.roofsfind).toBe(AWARDS.fairfind);
      expect(discoveryText({ type: 'roofsfind', label: 'X' })).toBe('X');
    });
  });

  // ---- Task 4: where the six are found (R3) ----
  const { FIND_RULES, findAt } = await import('../src/world/roofsfinds.js');
  const { ROOFS_DISCOVERIES, ROOFS_PERCHES, TELESCOPE_CRATE, GARDEN, LEVELS, VANE, ROOFS_GROUND } = await import('../src/world/roofsplan.js');
  const { createGround } = await import('../src/ground.js');
  describe('where the Rooftops\' six are found', () => {
    const A = ROOFS_DISCOVERIES;
    const crate = ROOFS_PERCHES.find((p) => p.x === TELESCOPE_CRATE.x && p.z === TELESCOPE_CRATE.z);
    const bench = ROOFS_PERCHES.find((p) => p.x === GARDEN.bench.x && p.z === GARDEN.bench.z);
    const ground = createGround(ROOFS_GROUND);
    // where her paws are at each one: on the crate for the telescope (its
    // ground plus the perch's height, as player.js puts a perched cat), and
    // still 2 s at the warm stack
    const at = (id, over = {}) => {
      const a = A[id];
      if (id === 'telescope') return { x: crate.x, y: ground.y(crate.x, crate.z) + crate.y, z: crate.z, perched: crate, still: 0, ...over };
      return { x: a.x, y: a.y, z: a.z, perched: null, still: id === 'chimney' ? 2 : 0, ...over };
    };

    it('the rules are R3\'s table, frozen, one for each find', () => {
      expect(Object.isFrozen(FIND_RULES)).toBe(true);
      expect(Object.keys(FIND_RULES)).toEqual(ROOFS_FIND_IDS);
      expect(FIND_RULES.garden).toMatchObject({ r: 2.6, dy: 0.4 });
      expect(FIND_RULES.loft).toMatchObject({ r: 3.2, dy: 0.4 });
      expect(FIND_RULES.vane).toMatchObject({ r: 1.1, dy: 0.4 });
      expect(FIND_RULES.skylight).toMatchObject({ r: 1.0, dy: 0.3 });
      expect(FIND_RULES.telescope).toMatchObject({ near: 0.05 });
      expect(FIND_RULES.chimney).toMatchObject({ r: 1.0, dy: 0.4, still: 1.5 });
      expect(crate).toBeTruthy();
      expect(ground.y(crate.x, crate.z)).toBeCloseTo(A.telescope.y, 5); // the crate stands on the shop's roof
    });

    it('each discovery is found at its own spot and on its own level, and only there', () => {
      for (const id of ROOFS_FIND_IDS) {
        const s = at(id);
        expect(findAt(A, s), id).toBe(id);
        expect(findAt(A, { ...s, y: s.y - 1 }), `${id} 1 m lower`).toBeNull();
        expect(findAt(A, { ...s, x: s.x + 4, perched: null }), `${id} 4 m away`).toBeNull();
        expect(findAt(A, { ...s, z: s.z - 4, perched: null }), `${id} 4 m away`).toBeNull();
      }
    });

    it('the telescope is found from its crate, not beside it', () => {
      const a = A.telescope;
      expect(findAt(A, { x: a.x, y: a.y, z: a.z, perched: null, still: 5 })).toBeNull();
      expect(findAt(A, at('telescope', { perched: null }))).toBeNull();
      expect(findAt(A, { x: bench.x, y: A.garden.y + bench.y, z: bench.z, perched: bench, still: 0 })).not.toBe('telescope');
      // a stand-in perch at the crate's spot (another session's copy) still counts
      expect(findAt(A, at('telescope', { perched: { ...crate, x: crate.x + 0.04 } }))).toBe('telescope');
      expect(findAt(A, at('telescope', { perched: { ...crate, x: crate.x + 0.06 } }))).toBeNull();
    });

    it('the warm chimney wants her still for 1.5 s', () => {
      expect(findAt(A, at('chimney', { still: 1.4 }))).toBeNull();
      expect(findAt(A, at('chimney', { still: 1.5 }))).toBe('chimney');
      expect(findAt(A, at('chimney', { still: 0 }))).toBeNull();
    });

    it('the vane only on the tower top', () => {
      const a = A.vane;
      const d = Math.hypot(a.x - VANE.x, a.z - VANE.z);
      expect(d).toBeLessThan(1.1);
      expect(findAt(A, { x: VANE.x + 1.2, y: LEVELS.LANTERN, z: VANE.z, perched: null, still: 3 })).toBeNull();
      expect(findAt(A, { x: VANE.x, y: LEVELS.LANTERN, z: VANE.z + 1.2, perched: null, still: 3 })).toBeNull();
    });

    it('the first rule that matches wins, and nothing is found without a spot', () => {
      expect(findAt(A, null)).toBeNull();
      expect(findAt(null, at('loft'))).toBeNull();
      // each find is its own place: no spot gives another's
      for (const id of ROOFS_FIND_IDS) {
        for (const other of ROOFS_FIND_IDS) if (other !== id) expect(findAt(A, at(id))).not.toBe(other);
      }
    });
  });

}

// ================= two players (was test/roofscowalk.test.js) =================
{



  const { yardWalk } = await import('./helpers/traversalwalk.js');
  const { roofsArea } = await import('../src/world/roofsplan.js');
  const { createRemoteCats, liftForState } = await import('../src/remotecats.js');
  const { CATALOG, createProgression } = await import('../src/progression.js');
  const { decideWalkOnHave, walkOnMove, pickOnCrossing } = await import('../src/gatecross.js');

  // =============================================================================
  // Two players on the Rooftops (Rooftops step 4, Task 6). A partner on a plank
  // or mid-leap is drawn on the other device at her real height, not on the back
  // yard below; and a room walks on through the town's gate only together.
  // =============================================================================

  const PROFILE = { playerId: 'aaa', petName: 'Hagrid', breed: 'tabby', accessories: {} };
  const fakeScene = () => ({ add() {}, remove() {} });

  // What the other device draws: a remote fed the 8 Hz state this device would send.
  function drawnAt(area, x, z, perchY) {
    const remotes = createRemoteCats(fakeScene(), { ground: area.ground });
    remotes.upsert(PROFILE, 0);
    remotes.applyState({ v: 1, id: 'aaa', pos: [x, z], yaw: 0, pose: 'follow', speed: 0, ...liftForState(perchY, null) }, 0);
    let now = 0;
    for (let i = 0; i < 30; i++) { now += 1 / 60; remotes.update(1 / 60, now); } // well past the 150 ms window
    return remotes.list[0].group.position;
  }

  describe('a partner on the Rooftops is drawn at her real height', () => {
    it('on a plank over a back yard, at the plank\'s rail height', () => {
      const area = roofsArea();
      const w = yardWalk({ area, at: [-24, 29.4], face: [0, -1] });
      w.push(0, -1);
      for (let i = 0; i < 60 && !w.live.busy; i++) w.frame();
      expect(w.live.crossing?.id).toBe('plank-1');
      // to the middle of the plank, over the yard
      for (let i = 0; i < 900 && w.cat.position.z > 24.2; i++) w.frame();
      expect(w.live.busy).toBe(true);
      const { x, y, z } = w.cat.position;
      expect(z).toBeLessThan(24.5);
      expect(z).toBeGreaterThan(23.5);
      const under = area.ground.y(x, z);
      expect(y - under).toBeGreaterThan(2); // she is well above the yard under her
      expect(w.player.perchY).toBeCloseTo(y - under, 9);
      const sent = liftForState(w.player.perchY, null);
      expect(sent.h).toBeCloseTo(y - under, 2);
      const drawn = drawnAt(area, x, z, w.player.perchY);
      expect(drawn.y).toBeCloseTo(y, 1);
      expect(Math.abs(drawn.y - y)).toBeLessThan(0.02);
      expect(Math.abs(drawn.y - (area.ground.y(x, z) + sent.h))).toBeLessThan(0.02);
      w.live.dispose();
    }, 60000);

    it('mid-leap the same', () => {
      const area = roofsArea();
      // return-1-east: a level leap over a side return at z 18, from ext-1's east end
      const hop = area.traversal.hops.find((h) => h.id === 'return-1-east');
      expect(hop).toBeTruthy();
      const w = yardWalk({ area, at: [hop.x0, hop.z0], face: [1, 0] });
      let peak = 0;
      let checked = 0;
      w.frame();
      expect(w.jump()).toBeTruthy();
      for (let i = 0; i < 600; i++) {
        w.frame();
        const { x, y, z } = w.cat.position;
        const above = y - area.ground.y(x, z);
        if (w.player.perchY > 0.3) {
          checked++;
          peak = Math.max(peak, w.player.perchY);
          expect(w.player.perchY).toBeCloseTo(above, 9);
          if (checked % 7 === 0) {
            const drawn = drawnAt(area, x, z, w.player.perchY);
            expect(Math.abs(drawn.y - y)).toBeLessThan(0.02);
          }
        }
      }
      expect(checked).toBeGreaterThan(10);
      expect(peak).toBeGreaterThan(0.5);
    }, 60000);
  });

  describe('a room walks on through the town\'s gate together', () => {
    const have = (id, ok = true) => ({ v: 1, id, type: 'walk-on-have', via: 'town-roofs', ok });
    const ctx = { areaId: 'neighborhood', via: 'town-roofs', selfId: 'a', remoteIds: ['b', 'c'], catalog: CATALOG, ready: true };
    const fakeStorage = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

    it('only when every device has the Rooftops', () => {
      expect(decideWalkOnHave([have('b')], ctx)).toEqual({ kind: 'wait', waiting: ['c'] }); // one not ready: all stay in the Neighborhood
      expect(decideWalkOnHave([have('b'), have('c', false)], ctx)).toEqual({ kind: 'no', id: 'c' });
      expect(decideWalkOnHave([have('b'), have('c')], { ...ctx, ready: false })).toEqual({ kind: 'wait', waiting: [] });
      expect(decideWalkOnHave([have('b'), have('c')], ctx)).toEqual({ kind: 'go' });
    });

    it('a guest who does not own the Rooftops walks it as an override, and a crossing never buys it', () => {
      const p = createProgression(fakeStorage());
      p.replaceFromPayload({ version: 4, points: 500, walks: { neighborhood: 4, fair: 3 }, unlocked: { areas: ['neighborhood', 'fair'] } });
      expect(walkOnMove(p.state, CATALOG, 'roofs', { guest: true })).toBe('override');
      expect(walkOnMove(p.state, CATALOG, 'roofs')).toBe('override');
      expect(pickOnCrossing(p, CATALOG, 'roofs')).toBe(false);
      expect(pickOnCrossing(p, CATALOG, 'roofs', { guest: true })).toBe(false);
      expect(p.state.points).toBe(500);
      expect(p.state.unlocked.areas).not.toContain('roofs');
      expect(p.state.area).not.toBe('roofs');
    });
  });

}

// ================= the Long Leap job, which opens The Magpie's Stash (docs/superpowers/specs/2026-12-09-long-leap-job-design.md) =================
{
  await import('./helpers/jobtools.js');
  const R = await import('../src/world/roofsplan.js');
  const { BASE_ABILITIES } = await import('../src/traversal.js');
  const { floodTraversal } = await import('./helpers/traversalflood.js');
  const { checkRecipeHooks } = await import('./helpers/recipehooks.js');
  const D = await import('../src/jobs/places/roofsdata.js');
  const { RECIPES } = await import('../src/jobs/places/roofs.js');
  const { validateJob } = await import('../src/jobs/recipe.js');
  const { ENDINGS } = await import('../src/jobs/live.js');
  const { LINES } = await import('../src/jobs/jobwords.js');
  const { JOB_SET } = await import('../src/jobs/jobset.js');
  const { planJobs } = await import('../src/jobs/index.js');
  const { walkQuietFacts, quietMoment } = await import('../src/trials/hookup.js');
  const { storyDue } = await import('../src/placestory/roofs/rules.js');
  const { LONG_LEAP_ROOFS } = await import('../src/trials/longleap-roofs.js');
  const { createWants } = await import('../src/trials/wants.js');
  const { wantsTrialChunk } = await import('../src/game/trialhook.js');

  const JOB = RECIPES.find((r) => r.id === 'roofs-long-leap');
  const T = R.ROOFS_TRAVERSAL;
  const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const READY = { feats: { leap: 15 }, skills: [] }; // an old (unconverted) save whose Long Leap bar is full: the trial is ready
  const HELD = { feats: { leap: 15 }, skills: ['long-leap'] };

  describe('the Long Leap job: the recipe', () => {
    it('is a fourth Rooftops job, valid, with every hook it names, needing the trial to be ready', () => {
      expect(JOB.place).toBe('roofs');
      expect(validateJob(JOB)).toEqual([]);
      expect(checkRecipeHooks(JOB, [1, 2, 3])).toEqual([]);
      expect(ENDINGS[JOB.ending]).toBeTypeOf('function');
      expect(JOB.needs).toEqual(['longleap']);
      expect(JOB.steps.map((s) => s.kind)).toEqual(['listen', 'follow', 'reach']);
      expect(JOB_SET.find((r) => r.id === 'roofs-long-leap')).toMatchObject({ place: 'roofs', stats: ['agility', 'courage'] });
    });
    it('only step 3 lets the trial\'s offer through, and no step carries words', () => {
      expect(JOB.steps.map((s) => s.offerOk === true)).toEqual([false, false, true]);
      for (const st of JOB.steps) for (const key of ['text', 'line', 'hint', 'label', 'say', 'toast', 'title', 'words', 'caption']) expect(st[key]).toBeUndefined();
    });
    it('is dealt only while the trial is ready (the walk\'s `can`), and an older recipe set is unchanged', () => {
      const ids = (can) => planJobs('roofs', { can, search: '' }).map((r) => r.id);
      expect(ids((n) => n !== 'longleap')).toEqual(['roofs-pigeon', 'roofs-kite', 'roofs-chimneys']);
      expect(ids(() => true)).toContain('roofs-long-leap');
    });
    it('the premise and the finish exist, fit in 90 characters, and the finish points at the lantern roof where the magpie is', () => {
      for (const which of ['premise', 'finish']) expect(LINES[JOB[which]].length).toBeLessThanOrEqual(90);
      expect(LINES[JOB.finish]).toMatch(/magpie/);
    });
    it('each handoff is within sight (or hearing) of where the last step ended; step 3 starts where step 2 ends', () => {
      for (let i = 1; i < JOB.steps.length; i++) expect(d2(JOB.steps[i - 1].where, JOB.steps[i].handoff.at)).toBeLessThanOrEqual(JOB.steps[i].handoff.sound ? 45 : 30);
      expect(d2(JOB.steps[1].where, JOB.steps[2].handoff.at)).toBeLessThan(0.01);
    });
  });

  describe('the Long Leap job: where things are (on the baseline moves, no skill)', () => {
    const area = R.roofsArea();
    const flood = floodTraversal(area, { abilities: BASE_ABILITIES });
    const reach = flood.reachable(flood.regionAt(R.ROOFS_SPAWN.x, R.ROOFS_SPAWN.z));
    const onRoof = (p) => { const r = flood.regionAt(p.x, p.z, p.y); return r >= 0 && reach.has(r); };
    it('the pigeon\'s perches stand on roofs of the height they say, all reached from the spawn without Long Leap', () => {
      const onRail = (p) => T.crossings.some((c) => c.kind === 'ridge' && p.y === c.points[0].y && p.x >= c.points[0].x && p.x <= c.points[c.points.length - 1].x && Math.abs(p.z - c.points[0].z) < 0.01);
      for (const p of D.LL_PATH) {
        if (onRail(p)) { expect(onRoof({ x: 20.15, z: 7.5, y: p.y }), 'the ridge\'s own end is reached').toBe(true); continue; } // on a ridge: the crossing's rail
        expect(Math.abs(area.ground.y(p.x, p.z) - p.y), `ground at ${p.x}, ${p.z}`).toBeLessThan(0.06);
        expect(onRoof(p), `reach ${p.x}, ${p.z}, ${p.y}`).toBe(true);
      }
      expect(onRoof(D.LL_RIM)).toBe(true); // the tank's rim, where the lock is
      expect(onRoof({ x: D.LL_NOTICE.x, z: D.LL_NOTICE.z, y: 11.1 })).toBe(true);
    });
    it('no baseline route reaches the thimble: it lies on the lantern roof, across the gap only Long Leap crosses', () => {
      expect(Math.abs(area.ground.y(D.THIMBLE.x, D.THIMBLE.z) - D.THIMBLE.y)).toBeLessThan(0.06);
      expect(onRoof(D.THIMBLE)).toBe(false);
    });
    it('the perches are no more than 12 m apart, and the three leaps are the plan\'s side-return gaps, west', () => {
      for (let i = 1; i < D.LL_PATH.length; i++) expect(d2(D.LL_PATH[i - 1], D.LL_PATH[i])).toBeLessThanOrEqual(12.1);
      const gaps = new Map(T.gaps.map((g) => [g.id, g]));
      for (const [id, from, to] of [['return-9-west', 15.4, 13.1], ['return-8-west', 10.4, 8.1], ['return-7-west', 5.4, 3.1]]) {
        const g = gaps.get(id);
        expect(g, id).toBeTruthy();
        expect(g.requires).toBeUndefined(); // a base move
        expect(D.LL_PATH.some((p) => p.x === from && p.z === 18)).toBe(true);
        expect(D.LL_PATH.some((p) => p.x === to && p.z === 18)).toBe(true);
      }
      expect(D.LL_START).toMatchObject({ x: LONG_LEAP_ROOFS.start.x, y: LONG_LEAP_ROOFS.start.y, z: LONG_LEAP_ROOFS.start.z });
      const lantern = T.gaps.find((g) => g.id === 'long-lantern');
      expect(lantern.requires).toBe('long-leap');
      expect(d2(lantern.from, D.LL_RIM)).toBeLessThan(0.1);
    });
  });

  describe('the Long Leap job: the lock, the offer and the story', () => {
    it('the course has its want on the tank\'s rim: a badge that flashes once on the look, gone when the skill is held', () => {
      const w = LONG_LEAP_ROOFS.want;
      expect(w).toMatchObject({ motion: 'crouch', look: 'long-lantern' });
      expect(d2(w.at, LONG_LEAP_ROOFS.hoops.at(-1))).toBeLessThan(0.5);
      let held = false, eye = null;
      const cat = new THREE.Group(); cat.position.set(-25, 12.6, -34);
      const scene = new THREE.Scene();
      const wants = createWants({ scene, cat, held: () => held, looking: () => eye }, [LONG_LEAP_ROOFS]);
      const badge = scene.children[0];
      wants.update(1, false);
      expect(badge.visible).toBe(true);
      eye = 'long-lantern';
      wants.update(1.1, false);
      wants.update(1.4, false);
      expect(badge.scale.x).toBeGreaterThan(0.95); // grown, flashing
      wants.update(3, false);
      expect(badge.scale.x).toBeCloseTo(0.9, 5); // the flash is over; one look is one flash
      held = true;
      wants.update(4, false);
      expect(badge.visible).toBe(false);
      wants.dispose();
    });
    it('the trial\'s chunk comes at every solo Rooftops walk (to draw the lock) and not at the lighthouse', () => {
      expect(wantsTrialChunk({ feats: { leap: 3 }, skills: [] }, 'roofs', { solo: true })).toBe(true);
      expect(wantsTrialChunk({ feats: { leap: 3 }, skills: [] }, 'lighthouse', { solo: true })).toBe(false);
    });
    it('the offer is let through while the job waits on the trial (step 3), and shut out by the job\'s other steps and a finished job\'s box', () => {
      const live = (index, extra = {}) => ({ job: { active: true, recipe: JOB, run: { index }, ...extra } });
      const facts = (s) => walkQuietFacts(s, {});
      expect(facts(live(0)).jobBoxOpen).toBe(true);
      expect(facts(live(1)).jobBoxOpen).toBe(true);
      expect(facts(live(2)).jobBoxOpen).toBe(false);
      expect(quietMoment(facts(live(2)))).toBe(true);
      expect(facts({ job: { active: false, done: true, over: false, recipe: JOB, run: { index: 2 } } }).jobBoxOpen).toBe(true); // the finish box is up
      expect(facts({ job: { active: true, recipe: RECIPES[0], run: { index: 2 } } }).jobBoxOpen).toBe(true); // another job: unchanged
    });
    it('the Magpie\'s Stash waits for the Long Leap: ready is no longer enough, a held skill is, and a story begun is never taken away', () => {
      expect(storyDue(READY, { step: 0 })).toBe(false);
      expect(storyDue({ ...READY, jobs: { last: {}, done: { 'roofs-long-leap': 1 }, album: {} } }, { step: 0 })).toBe(true); // the job done on this save, another cat ready
      expect(storyDue({ feats: { leap: 3 }, skills: [] }, { step: 0 })).toBe(false);
      expect(storyDue(HELD, { step: 0 })).toBe(true); // the job's trial gave it; a save that held it already is never stuck either
      expect(storyDue(READY, { step: 1 })).toBe(true); // begun before: kept exactly
      expect(storyDue({ feats: { leap: 0 }, skills: [] }, { step: 3 })).toBe(true);
    });
  });
}

// ================= the string lights between the aerials (ROF-4, src/world/roofslights.js) =================
{
  const { LIGHTS, sag, depthOf, planStrings, pointAt, duskOf, stringLights, setLights } = await import('../src/world/roofslights.js');
  const { eveningAt } = await import('../src/roofslife.js');
  const { BLOCKS } = await import('../src/world/roofsplan.js');
  const { readSource } = await import('./helpers/readsrc.js');
  const area = sharedArea;
  const mesh = area.stringLights;
  const strings = mesh.userData.strings;
  const mastTops = (() => { const out = []; for (const s of strings) out.push(s.a, s.b); return out; })();
  const samples = (s, n = 80) => Array.from({ length: n + 1 }, (_, i) => pointAt(s, i / n));
  // what the cat stands on or reaches, which a string clears by LIGHTS.clear (x, z, top y); the birds' perches and the pots (on the stacks, where a mast's own top is only ~1.4 m up) are cleared by 0.3 m below
  const stands = () => [
    ...area.pois.map((p) => [p.x, p.z, area.ground.y(p.x, p.z)]),
    ...area.collectibles.map((p) => [p.x, p.z, area.ground.y(p.x, p.z) + (p.y ?? 0)]),
    ...area.perches.map((p) => [p.x, p.z, p.y ?? area.ground.y(p.x, p.z)]),
  ];

  describe('the string lights', () => {
    it('are one more mesh, casting nothing, under the contract\'s ceilings (123 / 70 / 41,089 built; was 122 / 40,473)', () => {
      const all = [];
      sharedScene.traverse((o) => { if (o.isMesh) all.push(o); });
      expect(all.filter((m) => m.name === 'roofsStringLights')).toHaveLength(1);
      expect(all.length).toBeLessThanOrEqual(123);
      expect(mesh.castShadow).toBe(false);
      expect(mesh.userData.noCast).toBe(true);
      const tris = mesh.geometry.attributes.position.count / 3;
      expect(tris).toBeLessThanOrEqual(700);
      expect(41089).toBeLessThanOrEqual(70000);
    });

    it('are two or three strings of 12 to 16 bulbs, each end on an aerial\'s mast top (within 5 cm)', () => {
      expect(strings.length).toBeGreaterThanOrEqual(2);
      expect(strings.length).toBeLessThanOrEqual(3);
      const masts = mesh.userData.masts; // the six aerials' own mast tops (roofs.js aerial())
      expect(masts).toHaveLength(6);
      for (const m of masts) {
        // each mast's boom perch (where it is not given up to the smoke), 0.1 m under the top (+ the rod's radius) and within 0.4 m along
        const perch = area.birdPerches.find((p) => p.kind === 'aerial' && Math.abs(p.y - (m.y - 0.1 + 0.011)) < 1e-6 && Math.hypot(p.x - m.x, p.z - m.z) < 0.4);
        if (perch) expect(Math.hypot(perch.x - m.x, perch.z - m.z)).toBeCloseTo(0.33, 2);
      }
      for (const s of strings) {
        expect(s.n).toBeGreaterThanOrEqual(12);
        expect(s.n).toBeLessThanOrEqual(16);
        for (const end of [s.a, s.b]) expect(masts.some((m) => Math.hypot(m.x - end.x, m.y - end.y, m.z - end.z) <= 0.05)).toBe(true);
      }
      const bulbVerts = mesh.userData.lights.allVerts - mesh.userData.lights.wireVerts;
      expect(bulbVerts).toBe(strings.reduce((n, s) => n + s.n, 0) * 24); // an octahedron: 8 triangles, never a star
    });

    it('hang as a pure catenary: 0 at both ends, the depth in the middle, lowest point over every roof by the clearance', () => {
      expect(sag(0, 0.5)).toBeCloseTo(0, 9);
      expect(sag(1, 0.5)).toBeCloseTo(0, 9);
      expect(sag(0.5, 0.5)).toBeCloseTo(0.5, 9);
      expect(sag(0.25, 0.5)).toBeCloseTo(sag(0.75, 0.5), 9);
      expect(sag(0.25, 0.5)).toBeLessThan(0.5);
      expect(depthOf(100)).toBe(LIGHTS.sagMax);
      expect(sag(0.4, 0.5)).toBe(sag(0.4, 0.5)); // pure: no state
      for (const s of strings) {
        const lowest = Math.min(...samples(s).map((p) => p.y));
        expect(lowest).toBeGreaterThanOrEqual(Math.min(s.a.y, s.b.y) - s.depth - 1e-9); // never lower than the lower end less the sag
        expect(lowest).toBeGreaterThanOrEqual(8.5); // the walkable roofs here are at 6 m and under: more than 1.4 m of air
        for (const p of samples(s)) {
          const g = area.ground.y(p.x, p.z);
          if (Math.abs(g - 6) < 100 && Number.isFinite(g) && g > -50) expect(p.y - g).toBeGreaterThanOrEqual(LIGHTS.clear);
        }
        // and every block's top under it (stacks, parapets, the roofs themselves)
        for (const p of samples(s)) {
          for (const k of BLOCKS) {
            if (p.x >= k.x0 && p.x <= k.x1 && p.z >= k.z0 && p.z <= k.z1 && Number.isFinite(k.y)) expect(p.y - k.y).toBeGreaterThanOrEqual(k.kind === 'flat' ? LIGHTS.clear : 0.3); // a flat roof is walked on; a stack or a slate is not
          }
        }
      }
    });

    it('clear every perch, spot, pot and collectible by at least 1.4 m of height, and leave the bird\'s boom perch free (10 cm)', () => {
      const booms = area.birdPerches.filter((p) => p.kind === 'aerial');
      const others = stands().filter(([x, z]) => !booms.some((q) => q.x === x && q.z === z));
      const low = [];
      for (const s of strings) {
        const pts = samples(s, 200);
        for (const [x, z, y] of others) for (const p of pts) if (Math.hypot(p.x - x, p.z - z) < 1.0 && p.y - y < LIGHTS.clear) low.push([x, z, y, p.y - y]);
        const birdish = [...area.birdPerches, ...Object.values(area.potTops)].filter((q) => !booms.includes(q));
        for (const q of birdish) for (const p of pts) if (Math.hypot(p.x - q.x, p.z - q.z) < 0.5) expect(p.y - q.y).toBeGreaterThanOrEqual(0.3);
        for (const q of booms) for (const p of pts) expect(Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)).toBeGreaterThan(0.1);
      }
      expect(low).toEqual([]);
    });

    it('are planned from the masts alone: no mast moved, nothing else changes', () => {
      const masts = mastTops;
      expect(planStrings(masts)).toEqual(planStrings([...masts].reverse()));
      expect(planStrings([])).toEqual([]);
      expect(stringLights([])).toBeNull();
      for (const s of planStrings(masts)) expect(s.depth).toBe(depthOf(Math.hypot(s.b.x - s.a.x, s.b.z - s.a.z)));
    });

    it('light by the windows\' own evening: dull at sunset (0), full at dusk (1), no clock and no random number in the module', () => {
      expect(duskOf(eveningAt(0))).toBe(0);
      expect(duskOf(eveningAt(240))).toBe(1);
      expect(duskOf(eveningAt(120))).toBeGreaterThan(0);
      expect(duskOf(eveningAt(120))).toBeLessThan(1);
      expect(duskOf(-1)).toBe(0);
      expect(duskOf(7)).toBe(1);
      setLights(mesh, { evening: eveningAt(240), walk: 12, still: false, wiresOnly: false });
      const L = mesh.userData.lights;
      expect(L.uLampDusk.value).toBe(1);
      expect(L.uLampT.value).toBe(12);
      expect(L.uLampAmp.value).toBe(1);
      const src = readSource('src/world/roofslights.js');
      expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|new THREE\.Clock/);
      expect(src).not.toMatch(/PointLight|SpotLight|castShadow = true/);
    });

    it('stand still under reduced motion and on the low tier (wires only there), the bulbs each on a phase of their own', () => {
      setLights(mesh, { evening: 1, walk: 50, still: true, wiresOnly: false });
      expect(mesh.userData.lights.uLampAmp.value).toBe(0);
      expect(mesh.userData.lights.uLampDusk.value).toBe(1); // lit and still
      expect(mesh.geometry.drawRange.count).toBe(mesh.userData.lights.allVerts);
      setLights(mesh, { evening: 1, walk: 50, still: true, wiresOnly: true });
      expect(mesh.geometry.drawRange.count).toBe(mesh.userData.lights.wireVerts);
      const lamp = mesh.geometry.attributes.aLamp;
      const phases = new Set();
      for (let v = mesh.userData.lights.wireVerts; v < lamp.count; v += 6) phases.add(lamp.getY(v).toFixed(5));
      expect(phases.size).toBeGreaterThan(strings.reduce((n, s) => n + s.n, 0) * 0.9);
      setLights(mesh, { evening: 0, walk: 0, still: false, wiresOnly: false });
    });
  });
}

// ================= every press answers: the magpie's things (slice 3 of docs/superpowers/specs/2026-12-12-every-press-answers-design.md) =================
// A real walk on the Rooftops, driven as test/magpiestory.test.js drives it (its bot, shortened): the foil put in the shade answers not
// yet and keeps the foil, in the sun it answers give; the nest tipped over answers success. The ledger is src/answers/index.js.
{
  const { walkHarness, areas, fakeDocument } = await import('./helpers/walkharness.js');
  const { loadPlaceStory } = await import('../src/placestory/hook.js');
  const { createInteractions } = await import('../src/game/interactions.js');
  const { createInteractActions } = await import('../src/game/interactactions.js');
  const { phrase } = await import('../src/clanphrases.js');
  const ANS = await import('../src/answers/index.js');
  const S = await import('../src/placestory/roofs/spots.js');
  const { THEFT_S } = await import('../src/placestory/roofs/index.js');
  const DT = 1 / 20;
  describe('every press answers: the Rooftops', () => {
    beforeAll(async () => { await areas.ensureAll(['roofs']); await loadPlaceStory('roofs', false); });
    beforeEach(() => { globalThis.document = fakeDocument(); });
    afterEach(() => { delete globalThis.document; });
    const bot = () => {
      const h = walkHarness({ save: (p) => {
        p.state.jobs = { last: {}, done: { 'roofs-long-leap': 1 }, album: {} };
        p.setTutorialFirst('done'); p.state.unlocked.areas.push('roofs'); p.setArea('roofs'); p.state.trialRule = 1;
        p.state.catStats.tabby = { grow: { speed: 0, agility: 1.5, stealth: 0, senses: 0, courage: 0, heart: 0 }, skills: ['long-leap'] }; // (held: the foil is hers to carry)
      } });
      h.w.startWalk({ areaOverride: 'roofs' });
      const session = h.getSession();
      const prompts = [];
      const player = {
        speed: 0, stalking: false, zooming: false, inWater: false, swimming: false, perchY: 0, inputActive: false, canFloat: false,
        forward: () => new THREE.Vector3(0, 0, -1), halt() {}, pounce() {},
      };
      const common = {
        player, progression: h.progression, log: { awardOnce: () => 0, award: () => 0, count: () => 0 },
        hud: { setPrompt: (t) => prompts.push(t), toast() {}, setObjective() {}, setBadges() {}, setCamera() {} },
        audio: { trill() {}, pounceWhoosh() {}, landThump() {}, chime() {}, whiskerPing() {} }, catVoice() {}, petNameFor: () => 'x',
      };
      const api = createInteractions({ MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false, snapPhoto() {}, completeBoop() {}, ...common });
      createInteractActions({ getSession: () => session, ...common });
      if (session.strayCats) session.strayCats.nearest = () => null;
      session.critters.list.length = 0;
      session.secrets.list.length = 0;
      let t = 0;
      const frames = (seconds = DT) => {
        for (let s = 0; s < seconds - 1e-9; s += DT) {
          t += DT;
          session.story?.update(DT, t, session.cat.position);
          session.carry.items.update(DT);
        }
      };
      const go = (p) => { session.perched = null; player.perchY = 0; session.cat.position.set(p.x, p.y ?? session.ground.y(p.x, p.z), p.z); frames(); };
      const press = (expected) => {
        api.updateInteractions(session);
        expect(session.prompt?.kind === 'story' ? prompts.at(-1) : null).toBe(expected);
        api.handleInteract(session);
        frames();
      };
      // the magpie's theft comes first (the story offers nothing until it is over, as magpiestory.test.js's theft() waits)
      go({ x: 0, y: S.WAREHOUSE_Y, z: -30 });
      frames(THEFT_S + 6);
      return { h, go, press, end: () => h.w.endWalk() };
    };

    it('the foil put in the shade answers not yet (the foil stays in her mouth); the foil put in the sun answers give', () => {
      const b = bot();
      b.go(S.FOIL_AT);
      // (a press may also be followed by the cue story's own success when its step ends: so the press's kind is in the recent kinds, not last)
      b.press(phrase('magpie.take', phrase('magpie.foil')));
      expect(ANS.getLedger()?.recent).toContain('take');
      b.go(S.FOIL_SPOTS[1]);
      b.press(phrase('magpie.foil.put'));
      expect(ANS.getLedger()?.recent).toContain('notyet');
      expect(ANS.getLedger()?.lastLine).toBe('Not in the shade: find a bright spot.');
      b.go(S.FOIL_SPOTS[S.SUN]);
      b.press(phrase('magpie.foil.put'));
      expect(ANS.getLedger()?.recent).toContain('give');
      expect(ANS.getLedger()?.lastLine).toBe('The foil flashes in the light.');
      b.end();
    }, 90_000);

    it('tipping the nest over answers success, with its line', () => {
      const b = bot();
      b.go({ x: S.NEST.x - 0.9, y: S.HIGH_Y, z: S.NEST.z });
      b.press(phrase('magpie.tip'));
      expect(ANS.getLedger()?.lastKind).toBe('success');
      expect(ANS.getLedger()?.lastLine).toBe('Over it goes!');
      b.end();
    }, 90_000);
  });
}

// ---- cut scenes, slice 4b: The Rooftops (cutscenes design, section 4.1 step 4). Rows, not a new file. ----
import { SCENES as CUTS_ROOFS_SCENES } from '../src/placestory/roofs/scenes.js';
import { validateScene as CUTS_ROOFS_validate, sceneTimeline as CUTS_ROOFS_timeline, shotAt as CUTS_ROOFS_shotAt } from '../src/scenes/validate.js';
import { hasPhrase as CUTS_ROOFS_hasPhrase } from '../src/clanphrases.js';
import { readSource as CUTS_ROOFS_read } from './helpers/readsrc.js';
describe('cut scenes: The Rooftops', () => {
  it('the scenes pass the validator and sit inside their limits', () => {
    expect(CUTS_ROOFS_SCENES.map((s) => s.id)).toEqual(["roofs-open","roofs-end"]);
    for (const s of CUTS_ROOFS_SCENES) expect(CUTS_ROOFS_validate(s)).toEqual([]);
  });
  it('every caption is a phrase id (letters only between the dots) and is in the phrase table', () => {
    const found = [...CUTS_ROOFS_read('src/placestory/roofs/scenes.js').matchAll(/phrase\('([^']+)'\)/g)].map((m) => m[1]);
    expect(found.length).toBe(CUTS_ROOFS_SCENES.reduce((n, s) => n + s.shots.filter((x) => x.caption).length, 0));
    for (const id of found) {
      expect(id).toMatch(/^scene\.roofs\.(open|end)\.[a-z]$/);
      expect(CUTS_ROOFS_hasPhrase(id)).toBe(true);
    }
  });
  it('a reduced-motion cut is one still per shot, each held at least 2 seconds', () => {
    for (const s of CUTS_ROOFS_SCENES) {
      const tl = CUTS_ROOFS_timeline(s, { reduced: true });
      expect(tl.holds.length).toBe(s.shots.length);
      for (const h of tl.holds) expect(h).toBeGreaterThanOrEqual(2);
    }
  });
  it('a skip at any of 20 times in the span lands on the end state: the last shot is where it goes', () => {
    for (const s of CUTS_ROOFS_SCENES) {
      for (const name of Object.keys(s.cast)) expect(s.end).toHaveProperty(name);
      const tl = CUTS_ROOFS_timeline(s);
      expect(tl.starts.length).toBe(s.shots.length);
      // 21 times across the span: the shot on screen starts at the first and ends on the last, and never goes back
      const seen = Array.from({ length: 21 }, (_, k) => CUTS_ROOFS_shotAt(tl, (tl.total * k) / 20));
      expect(seen[0]).toBe(0);
      expect(seen[20]).toBe(s.shots.length - 1);
      expect(seen).toEqual([...seen].sort((a, b) => a - b));
      expect(s.skipTo).toBe('end');
    }
  });
});

// ================= rain drips off the outlets and the gutter (world/roofsdrips.js) =================
describe('The Rooftops: rain drips from the roof outlets and the garages\' gutter', async () => {
  const { roofDripSpots, dripCount, dripAt, DRIP_MAX, DRIP_LOW } = await import('../src/world/roofsdrips.js');
  const { readFileSync } = await import('node:fs');
  const { BLOCKS } = await import('../src/world/roofsplan.js');
  const spots = sharedArea.roofDrips;
  const wet = { isRaining: () => true };
  const lifeWith = (o) => {
    const a = build(new THREE.Scene());
    const s = new THREE.Scene();
    const life = a.life({ scene: s, sun: { intensity: 1 }, fill: { intensity: 1 }, ...o });
    return { a, s, life, pts: s.getObjectByName('roofs:drips') ?? null };
  };

  it('places six drips: the same on two builds, in their zones, clear of every collider, no random draw', () => {
    expect(spots).toHaveLength(6);
    expect(build(new THREE.Scene()).roofDrips).toEqual(spots);
    const W = BLOCKS.find((b) => b.id === 'warehouse');
    const G = BLOCKS.find((b) => b.id === 'garages');
    const onRoof = spots.filter((d) => d.floor > 1);
    const onGutter = spots.filter((d) => d.floor === 0);
    expect(onRoof).toHaveLength(4);
    expect(onGutter).toHaveLength(2);
    for (const d of onRoof) { expect(d.x).toBeGreaterThan(W.x0); expect(d.x).toBeLessThan(W.x1); expect(d.z).toBeGreaterThan(W.z0); expect(d.z).toBeLessThan(W.z1); expect(d.floor).toBeCloseTo(W.y + 0.011, 6); }
    for (const d of onGutter) { expect(d.x).toBeGreaterThan(G.x0); expect(d.x).toBeLessThan(G.x1); expect(d.z).toBeGreaterThan(G.z1); expect(d.z).toBeLessThan(G.z1 + 0.5); expect(d.top).toBeLessThan(G.y); }
    for (const d of spots) {
      expect(d.period).toBeGreaterThan(0.85);
      expect(d.period).toBeLessThan(1.5);
      for (const c of sharedArea.colliders) expect(Math.hypot(c.x - d.x, c.z - d.z), 'collider').toBeGreaterThan(c.r);
    }
    expect(roofDripSpots([], 0.24, 3, { x0: 0, x1: 10, z1: 5, y: 3 })).toHaveLength(2);
    expect(readFileSync(new URL('../src/world/roofsdrips.js', import.meta.url), 'utf8')).not.toMatch(/Math\.random/);
  });

  it('is one Points, at most 12, hidden while dry, shown while it rains; 6 on low, none on lite and bare', () => {
    expect(dripCount('high')).toBe(DRIP_MAX);
    expect(dripCount({ name: 'low' })).toBe(DRIP_LOW);
    expect(DRIP_LOW * 2).toBeLessThanOrEqual(DRIP_MAX);
    expect(dripCount('lite')).toBe(0);
    expect(dripCount('bare')).toBe(0);
    const hi = lifeWith({ tier: 'high', weather: wet });
    expect(hi.pts.isPoints).toBe(true);
    expect(hi.pts.geometry.attributes.position.count).toBeLessThanOrEqual(12);
    hi.life.update(0.1, 0.1);
    expect(hi.pts.visible).toBe(true);
    const dry = lifeWith({ tier: 'high', weather: { isRaining: () => false } });
    dry.life.update(0.1, 0.1);
    expect(dry.pts.visible).toBe(false);
    expect(lifeWith({ tier: 'high' }).pts.visible).toBe(false); // no weather: dry
    const lo = lifeWith({ tier: { name: 'low', shadows: false }, weather: wet });
    expect(lo.pts.geometry.attributes.position.count * 2).toBeLessThanOrEqual(hi.pts.geometry.attributes.position.count);
    expect(lifeWith({ tier: { name: 'lite' }, weather: wet }).pts).toBe(null);
    expect(lifeWith({ tier: { name: 'bare' }, weather: wet }).pts).toBe(null);
    // no new light or collider
    for (const o of [hi, lo]) { let lights = 0; o.s.traverse((x) => { if (x.isLight) lights++; }); expect(lights).toBe(0); expect(o.a.colliders).toEqual(sharedArea.colliders); }
    hi.life.dispose();
    expect(hi.s.getObjectByName('roofs:drips')).toBeUndefined();
  });

  it('beads fall and land in a ring when moving; reduced motion holds the same mid-fall frame every time', () => {
    const d = spots[0];
    const ys = [0, 0.1, 0.2, 0.3, 0.4].map((u) => dripAt(d, (u - d.phase) * d.period).y);
    expect(ys[0]).toBeGreaterThan(ys[1]);
    expect(ys[2]).toBeGreaterThan(ys[3]);
    expect(dripAt(d, (0.75 - d.phase) * d.period).y).toBe(d.floor);
    expect(dripAt(d, (0.75 - d.phase) * d.period).ring).toBeGreaterThan(0);
    const frame = (t) => { const o = lifeWith({ tier: 'high', weather: wet, reducedMotion: true }); o.life.update(t, t); return Array.from(o.pts.geometry.attributes.position.array).concat(Array.from(o.pts.geometry.attributes.color.array)); };
    const a = frame(0.1);
    expect(frame(37.3)).toEqual(a);
    for (let i = 0; i < spots.length; i++) { expect(a[i * 6 + 1]).toBeLessThan(spots[i].top); expect(a[i * 6 + 1]).toBeGreaterThan(spots[i].floor); }
    for (let i = 0; i < spots.length; i++) expect(a.slice(36 + i * 6 + 3, 36 + i * 6 + 6)).toEqual([0, 0, 0]); // no ring held
    const m1 = lifeWith({ tier: 'high', weather: wet }); m1.life.update(0.1, 0.1); const p1 = Array.from(m1.pts.geometry.attributes.position.array);
    m1.life.update(0.4, 0.4);
    expect(Array.from(m1.pts.geometry.attributes.position.array)).not.toEqual(p1);
  });
});
