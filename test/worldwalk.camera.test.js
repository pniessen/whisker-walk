// The world map's camera (src/worldwalk/camera.js) and what a hand means (src/worldwalk/gestures.js): zoom between today's close
// view and the whole map, pan over the land only and back to the cat when she walks, tilt from low to a paper map, the camera
// never under the ground or inside a landmark; one finger walks, two fingers move the camera, the wheel, the keys and the pad.
import { describe, it, expect } from 'vitest';
import { createCameraRig, clampToLand, inside, NEAR, TILT_MIN, TILT_MAX, TILT_START, CLEAR, PAN_SHOWN } from '../src/worldwalk/camera.js';
import { createHopper } from '../src/worldwalk/boardhop.js';
import { createGestures, wheelIntent, keyIntent, TAP_PX, TILT_PER_PX } from '../src/worldwalk/gestures.js';
import { padCamera } from '../src/worldwalk/padcam.js';
import { groundHeight } from '../src/worldwalk/scene.js';
import { groundH, SEA_Y } from '../src/worldwalk/terrain.js';

const LAND = [[12, 2], [184, 2], [185, 38], [174, 44.5], [160, 45.5], [159, 86], [150, 93.5], [130, 93.8], [70, 93.8], [12, 90]];
const FAR = 200;
const settle = (rig, secs = 5) => { for (let t = 0; t < secs; t += 1 / 60) rig.step(1 / 60); };
const rigAt = (o = {}) => { const r = createCameraRig({ land: LAND, ...o }); r.setRange(NEAR, FAR); r.follow(60, 30, 0); settle(r); return r; };

describe('the camera rig', () => {
  it('zooms only between today\'s close view and the whole map, and the far end is the whole map', () => {
    const r = rigAt();
    expect(r.dist).toBeCloseTo(NEAR, 3);
    expect(r.whole).toBe(false);
    r.zoomBy(0.1); settle(r);
    expect(r.dist).toBeCloseTo(NEAR, 3); // no closer than today's close view
    r.zoomBy(100); settle(r);
    expect(r.dist).toBeCloseTo(FAR, 3);
    expect(r.whole).toBe(true);
    const p = r.pose();
    expect(p.look.x).toBeCloseTo(93, 1); // the overview's point, whatever the cat does
    expect(p.look.z).toBeCloseTo(36, 1);
    r.zoomBy(0.7); settle(r);
    expect(r.dist).toBeGreaterThan(NEAR);
    expect(r.dist).toBeLessThan(FAR);
    expect(r.whole).toBe(false);
  });
  it('the whole-map button glides to the far end and back, and a resize keeps it all the way out', () => {
    const r = rigAt();
    r.setWhole(true);
    r.step(1 / 60);
    expect(r.dist).toBeGreaterThan(NEAR);
    expect(r.dist).toBeLessThan(FAR); // a glide, not a jump
    settle(r);
    expect(r.dist).toBeCloseTo(FAR, 3);
    r.setRange(NEAR, 260);
    settle(r);
    expect(r.dist).toBeCloseTo(260, 3);
    r.setWhole(false); settle(r);
    expect(r.dist).toBeCloseTo(NEAR, 3);
  });
  it('under reduced motion every change is a jump', () => {
    const r = rigAt({ reduced: true });
    r.setWhole(true); r.step(1 / 60);
    expect(r.dist).toBeCloseTo(FAR, 6);
    r.tiltBy(0.3); expect(r.tilt).toBeCloseTo(TILT_START + 0.3, 6);
    r.panBy(10, 0); expect(r.pan.x).toBeCloseTo(10, 6);
    r.backToCat(); r.step(1 / 60); expect(r.pose().look.x).toBeCloseTo(93, 3);
  });
  it('tilts from low over her shoulder to straight down, no further', () => {
    const r = rigAt();
    r.tiltBy(-5, true);
    expect(r.tilt).toBeCloseTo(TILT_MIN, 6);
    r.tiltBy(5, true);
    expect(r.tilt).toBeCloseTo(TILT_MAX, 6);
    const p = r.pose();
    expect(Math.abs(p.pos.x - p.look.x)).toBeLessThan(1e-6);
    expect(Math.abs(p.pos.z - p.look.z)).toBeLessThan(1); // over the point: a paper map
  });
  it('pans over the land only, and shows "back to cat" only when moved off her', () => {
    const r = rigAt();
    r.panBy(2, 0, true);
    expect(r.panned).toBe(false);
    r.panBy(PAN_SHOWN + 3, 0, true);
    expect(r.panned).toBe(true);
    r.panBy(-5000, 5000, true); // far into the sea
    const p = r.pose();
    expect(inside(LAND, p.look.x, p.look.z) || Math.min(...LAND.map(([x, z]) => Math.hypot(x - p.look.x, z - p.look.z))) < 1e-6).toBe(true);
    expect(p.look.x).toBeCloseTo(12, 3); // held at the coast, the south-west corner
    expect(p.look.z).toBeCloseTo(90, 0);
    r.panBy(10, -10, true); // and comes straight back inland
    expect(r.pose().look.x).toBeCloseTo(22, 3);
  });
  it('a drag moves the ground under the finger, foreshortened by the tilt', () => {
    const r = rigAt();
    const a = r.pose().look;
    r.panPx(-100, 0, 500);
    const b = r.pose().look;
    const k = (2 * NEAR * Math.tan((38 * Math.PI) / 360)) / 500;
    expect(b.x - a.x).toBeCloseTo(100 * k, 3); // the finger went left: the view looks east
    r.panPx(0, 100, 500);
    expect(r.pose().look.z - b.z).toBeCloseTo(-(100 * k) / Math.sin(TILT_START), 3); // the finger went down: the view looks north
  });
  it('glides back to the cat when she walks', () => {
    const r = rigAt();
    r.panBy(30, 10, true);
    r.backToCat();
    r.step(1 / 60);
    expect(Math.abs(r.pose().look.x - 60)).toBeGreaterThan(1); // gliding
    settle(r);
    expect(r.pose().look.x).toBeCloseTo(60, 2);
    expect(r.pose().look.z).toBeCloseTo(36, 2);
    expect(r.panned).toBe(false);
  });
  it('gives the same pose and hop over a scripted glide, into a reused pose or a fresh one (finding 12: no garbage per frame)', () => {
    // [pos x, y, z, look x, y, z, tilt, dist, hop], recorded before the per-frame objects were reused
    const WAS = [
      [84.86353, 47.62434, 76.78064, 84.86353, 0, 43.67591, 0.96335, 58, 0],
      [46.06181, 52.03667, 109.50891, 46.06181, 0, 83.89281, 1.11335, 58, 0.63525],
      [57.69485, 91.7483, 110.54125, 57.69485, 0, 76.27434, 1.21335, 97.93861, 0.561],
      [36.06536, 94.51031, 146.49806, 36.06536, 0, 80.80187, 0.96335, 115.10078, 1.09725],
      [16.35945, 80.43845, 173.06037, 16.35945, 0, 89.54227, 0.76662, 115.95523, 0.704],
      [18.63901, 53.40688, 192.95037, 18.63901, 0, 89.97607, 0.47845, 116, 0.48125],
    ];
    const r = createCameraRig({ land: LAND, groundAt: (x, z) => (z > 110 && z < 160 ? 90 : 0) });
    r.setRange(NEAR, FAR); r.follow(60, 30, 0);
    const h = createHopper();
    h.setRoads([{ pts: [[20, 80], [80, 80]], cum: [0, 60], ds: [0, 8, 16, 24, 32, 40, 48, 60] }]);
    const mine = r.pose(), { pos, look } = mine;
    for (let i = 0; i <= 90; i++) {
      const x = 40 + i * 0.3;
      r.follow(x, 80, 0);
      if (i === 30) r.zoomBy(2);
      if (i === 50) r.panBy(-500, 500);
      if (i === 70) r.tiltBy(-0.5);
      r.step(1 / 30);
      const y = h.lift(x, 80); h.step(1 / 30);
      if (i % 18) continue;
      const fresh = r.pose();
      expect(r.pose(mine)).toBe(mine);
      expect([mine.pos, mine.look]).toEqual([pos, look]);
      expect([mine.pos, mine.look]).toEqual([fresh.pos, fresh.look]);
      expect(fresh.pos).not.toBe(pos);
      [fresh.pos.x, fresh.pos.y, fresh.pos.z, fresh.look.x, fresh.look.y, fresh.look.z, fresh.tilt, fresh.dist, y].forEach((v, k) => expect(v, `frame ${i}, value ${k}`).toBeCloseTo(WAS[i / 18][k], 4));
    }
  });
  it('clamps the land to the nearest point of the coast', () => {
    expect(clampToLand(LAND, 50, 50)).toEqual({ x: 50, z: 50 });
    expect(clampToLand(LAND, 50, -20)).toEqual({ x: 50, z: 2 });
    expect(clampToLand([], 5, 5)).toEqual({ x: 5, z: 5 });
  });
  it('never puts the camera under the ground or inside a landmark, whatever the height function', () => {
    const grounds = [
      () => 0,
      (x, z) => 30 + 20 * Math.sin(x / 7) * Math.cos(z / 5), // hills
      (x, z) => (Math.hypot(x - 60, z - 90) < 15 ? 45 : 0), // a tall landmark just south of her
      () => 500, // a wall of rock: it backs off upward
    ];
    for (const g of grounds) {
      const r = rigAt({ groundAt: g });
      for (const tilt of [-5, 0.2, 5]) for (const z of [1, 3, 100]) {
        r.tiltBy(tilt, true); r.zoomBy(z, true);
        const p = r.pose();
        expect(p.pos.y).toBeGreaterThanOrEqual(g(p.pos.x, p.pos.z) + CLEAR - 1e-9);
      }
    }
  });
  it('the scene\'s height seam is the land (its hills, as drawn) and stands tall over each plaza\'s landmark', () => {
    const stops = [{ x: 50, z: 50, h: 0 }, { x: 120, z: 30, h: 7 }];
    expect(groundHeight(stops, 90, 80)).toBe(Math.max(groundH(90, 80), SEA_Y));
    expect(groundHeight([], 87, 21.5)).toBeGreaterThan(6); // (the Gorge's mesa: the camera keeps above the hills)
    expect(groundHeight([], 87, 21.5)).toBe(groundH(87, 21.5));
    expect(groundHeight(stops, 50, 50)).toBeGreaterThan(12);
    expect(groundHeight(stops, 120, 30)).toBeGreaterThan(19);
  });
});

describe('what a hand means', () => {
  const pt = (id, x, y, o = {}) => ({ id, x, y, type: 'touch', ...o });
  it('with oneFingerPans off, one finger walks like a stick, and a short still touch is a tap', () => {
    let t = 0;
    const g = createGestures({ now: () => t, oneFingerPans: false });
    expect(g.down(pt(1, 100, 100))).toEqual([{ stop: true }]);
    expect(g.move(pt(1, 104, 100))).toEqual([{ walk: null }]); // still inside the tap
    const [w] = g.move(pt(1, 100 + TAP_PX + 30, 100));
    expect(w.walk.x).toBeCloseTo(1);
    expect(w.walk.mag).toBeGreaterThan(0.35);
    expect(g.up(pt(1, 140, 100))).toEqual([{ walk: null }]); // a drag is no tap
    g.down(pt(2, 50, 60)); t += 100;
    expect(g.up(pt(2, 52, 61))).toEqual([{ walk: null }, { tap: { x: 52, y: 61 } }]);
    g.down(pt(3, 50, 60)); t += 2000;
    expect(g.up(pt(3, 50, 60)).some((i) => i.tap)).toBe(false); // too long a press
  });
  it('one finger drags to look around by default: the ground follows it, nobody is walked, and a drag is no tap', () => {
    let t = 0;
    const g = createGestures({ now: () => t });
    expect(g.down(pt(1, 100, 100))).toEqual([{ stop: true }]);
    expect(g.move(pt(1, 104, 100))).toEqual([]); // still inside the tap: nothing yet
    expect(g.move(pt(1, 130, 100))).toEqual([{ pan: { dx: 30, dy: 0 } }]); // from where it landed, so no step is lost
    expect(g.mode).toBe('pan');
    const rest = [...g.move(pt(1, 140, 110)), ...g.move(pt(1, 90, 120))];
    expect(rest.every((i) => !i.walk && !i.tap)).toBe(true);
    const sum = [{ pan: { dx: 30, dy: 0 } }, ...rest].reduce((s, i) => ({ dx: s.dx + i.pan.dx, dy: s.dy + i.pan.dy }), { dx: 0, dy: 0 });
    expect(sum).toEqual({ dx: -10, dy: 20 }); // the finger ends 10 left and 20 down of where it landed: the pans add up to that
    t += 100;
    expect(g.up(pt(1, 90, 120))).toEqual([{ walk: null }]); // a drag is no tap
    expect(g.mode).toBe('none');
  });
  it('a finger that wandered out and came back to its start is still no tap, and a still touch is one by default', () => {
    let t = 0;
    const g = createGestures({ now: () => t });
    g.down(pt(1, 100, 100)); g.move(pt(1, 130, 100)); g.move(pt(1, 100, 100));
    expect(g.up(pt(1, 100, 100)).some((i) => i.tap)).toBe(false);
    g.down(pt(2, 50, 60)); t += 100;
    expect(g.up(pt(2, 52, 61))).toEqual([{ walk: null }, { tap: { x: 52, y: 61 } }]);
  });
  it('a second finger landing on a one-finger pan takes the camera (no walk), and the mouse still walks', () => {
    const g = createGestures();
    g.down(pt(1, 100, 100)); g.move(pt(1, 140, 100));
    expect(g.down(pt(2, 300, 100))).toEqual([{ walk: null }]);
    expect(g.mode).toBe('two');
    const m = createGestures();
    m.down({ id: 1, x: 0, y: 0, type: 'mouse', button: 0 });
    expect(m.move({ id: 1, x: 80, y: 0 })[0].walk).toBeTruthy(); // a mouse's left drag walks her, as before
  });
  it('a second finger mid-drag lets go of the stick at once, and the camera takes over', () => {
    const g = createGestures();
    g.down(pt(1, 100, 100));
    g.move(pt(1, 160, 100)); // walking east
    expect(g.down(pt(2, 300, 100))).toEqual([{ walk: null }]);
    const after = [...g.move(pt(1, 170, 100)), ...g.move(pt(2, 330, 100))]; // and on, no walking
    expect(after.some((i) => i.walk)).toBe(false);
    // the finger left after a two-finger gesture walks nobody until every finger is up
    g.up(pt(2, 330, 100));
    expect(g.mode).toBe('spent');
    expect(g.move(pt(1, 400, 400))).toEqual([]);
    expect(g.up(pt(1, 400, 400)).some((i) => i.tap)).toBe(false);
    expect(g.mode).toBe('none');
  });
  it('two fingers pinch to zoom and drag to look around, together', () => {
    const g = createGestures();
    g.down(pt(1, 100, 200)); g.down(pt(2, 200, 200));
    const out = [...g.move(pt(1, 70, 200)), ...g.move(pt(2, 230, 200))]; // spread from 100 to 160 px apart
    const zoom = out.filter((i) => i.zoom).reduce((k, i) => k * i.zoom, 1);
    expect(zoom).toBeCloseTo(100 / 160, 3); // apart: closer
    expect(g.mode).toBe('pinch');
    const pan = [...g.move(pt(1, 90, 230)), ...g.move(pt(2, 250, 230))].filter((i) => i.pan).reduce((s, i) => ({ dx: s.dx + i.pan.dx, dy: s.dy + i.pan.dy }), { dx: 0, dy: 0 });
    expect(pan.dx).toBeCloseTo(20, 3);
    expect(pan.dy).toBeCloseTo(30, 3);
  });
  it('two fingers side by side moved straight down tilt toward a paper map (up: lower)', () => {
    const g = createGestures();
    g.down(pt(1, 100, 200)); g.down(pt(2, 220, 200));
    const out = [];
    for (let y = 205; y <= 230; y += 5) out.push(...g.move(pt(1, 100, y)), ...g.move(pt(2, 220, y))); // (they move in turns, a few px each)
    expect(g.mode).toBe('tilt');
    const tilt = out.filter((i) => i.tilt).reduce((s, i) => s + i.tilt, 0);
    expect(tilt).toBeCloseTo(30 * TILT_PER_PX, 6);
    expect(out.some((i) => i.pan || i.zoom)).toBe(false);
    expect(g.move(pt(1, 100, 190)).every((i) => i.tilt < 0)).toBe(true);
  });
  it('two fingers one above the other moved down look around instead of tilting', () => {
    const g = createGestures();
    g.down(pt(1, 100, 100)); g.down(pt(2, 110, 220));
    g.move(pt(1, 100, 130)); g.move(pt(2, 110, 250));
    expect(g.mode).toBe('pinch');
  });
  it('a right or middle mouse drag looks around without walking', () => {
    const g = createGestures();
    expect(g.down(pt(1, 10, 10, { type: 'mouse', button: 2 }))).toEqual([]);
    expect(g.move(pt(1, 30, 15, { type: 'mouse' }))).toEqual([{ pan: { dx: 20, dy: 5 } }]);
    g.up(pt(1, 30, 15, { type: 'mouse' }));
    expect(g.mode).toBe('none');
    g.down(pt(1, 10, 10, { type: 'mouse', button: 1 }));
    expect(g.mode).toBe('mouse');
    g.cancel(1);
    expect(g.mode).toBe('none');
  });
  it('the wheel zooms (a trackpad pinch too), Shift+wheel tilts, + = and - zoom', () => {
    expect(wheelIntent({ deltaY: 100 }).zoom).toBeGreaterThan(1); // down: out
    expect(wheelIntent({ deltaY: -100 }).zoom).toBeLessThan(1);
    expect(wheelIntent({ deltaY: -3, deltaMode: 1 }).zoom).toBeCloseTo(wheelIntent({ deltaY: -48 }).zoom, 6);
    expect(wheelIntent({ deltaY: -10, ctrlKey: true }).smooth).toBeUndefined(); // a pinch follows the fingers
    expect(wheelIntent({ deltaY: 100, shiftKey: true }).tilt).toBeGreaterThan(0);
    expect(wheelIntent({ deltaX: -100, shiftKey: true }).tilt).toBeLessThan(0);
    expect(wheelIntent({ deltaY: 0 })).toBeNull();
    expect(keyIntent('+').zoom).toBeLessThan(1);
    expect(keyIntent('=').zoom).toBeLessThan(1);
    expect(keyIntent('-').zoom).toBeGreaterThan(1);
    expect(keyIntent('a')).toBeNull();
  });
  it('the pad: right stick looks around, L2 / R2 zoom out / in, L1 / R1 tilt', () => {
    const b = (on = []) => Array.from({ length: 16 }, (_, i) => ({ value: on.includes(i) ? 1 : 0, pressed: on.includes(i) }));
    expect(padCamera({ axes: [0.9, 0, 0, 0], buttons: b() }, 1 / 60)).toBeNull(); // the left stick walks
    const look = padCamera({ axes: [0, 0, 1, 0], buttons: b() }, 1 / 60);
    expect(look.pan.dx).toBeLessThan(0); // pushed right: the ground slides left, the view looks east
    expect(padCamera({ axes: [0, 0, 0, 0], buttons: b([7]) }, 1 / 60).zoom).toBeLessThan(1);
    expect(padCamera({ axes: [0, 0, 0, 0], buttons: b([6]) }, 1 / 60).zoom).toBeGreaterThan(1);
    expect(padCamera({ axes: [0, 0, 0, 0], buttons: b([5]) }, 1 / 60).tilt).toBeGreaterThan(0);
    expect(padCamera({ axes: [0, 0, 0, 0], buttons: b([4]) }, 1 / 60).tilt).toBeLessThan(0);
    expect(padCamera(null, 1 / 60)).toBeNull();
  });
});
