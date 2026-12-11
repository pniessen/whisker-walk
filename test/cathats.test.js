import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { HAT_IDS, HAT_SHAPES, buildHat } from '../src/cat/hats.js';
import { defaultPoseCat } from '../src/ui/catstage.js';
import { grid, cover } from './helpers/grid.js';

// Accessories polish, Task 1 (2026-11-03): the owner said "Many of the hats
// float above the cat's ears". Every hat is now one vertex-coloured mesh, in
// head-local space, seated ON the skull: its lowest rim lies on the skull
// ellipsoid all round, and the ears poke through brims and bands (ear holes).

const SKULL_R = [0.21, 0.193, 0.1995];
const rho = (v) => Math.hypot(v.x / SKULL_R[0], v.y / SKULL_R[1], v.z / SKULL_R[2]);
const TABBY_EAR_TIP = 0.18 + 0.15 / 2; // ear centre + half its height
// The old top hat's crown cylinder topped out at head-local 0.3 + 0.14/2.
const OLD_TOPHAT_TOP = 0.37;

function hatOf(cat) {
  const { head } = cat.userData.parts;
  return head.children.filter((o) => o.isMesh && o.userData.hat);
}
function verts(mesh) {
  const p = mesh.geometry.attributes.position, out = [];
  for (let i = 0; i < p.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(p, i));
  return out;
}
describe('hats sit on the head (accessories polish Task 1)', () => {
  it('buildHat returns null for an unknown id', () => {
    expect(buildHat('nonsense')).toBeNull();
    expect(buildHat(null)).toBeNull();
  });

  it.each(HAT_IDS)('%s is one vertex-coloured mesh on the head', (id) => {
    const hats = hatOf(buildCat('tabby', { head: id }));
    expect(hats).toHaveLength(1);
    expect(hats[0].userData.hat).toBe(id);
    expect(hats[0].material.vertexColors).toBe(true);
    // head-local: added straight to the head, no transform of its own
    expect(hats[0].position.length()).toBe(0);
    expect(hats[0].quaternion.w).toBe(1);
    expect(hats[0].scale.x).toBe(1);
  });

  it.each(HAT_IDS)('%s stays in budget: <= 900 triangles, <= 450 simple', (id) => {
    const tris = (m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    expect(tris(buildHat(id))).toBeLessThanOrEqual(900);
    expect(tris(buildHat(id, { simple: true }))).toBeLessThanOrEqual(450);
  });

  const WREATHS = ['crown', 'leafcrown'];
  const ALL_CASES = ['tabby', 'digit', 'persian', 'mainecoon'].flatMap((b) => [false, true].flatMap((simple) => HAT_IDS.map((id) => [b, id, simple])));
  const CASES = grid(ALL_CASES, { keep: [ALL_CASES[0], ALL_CASES[ALL_CASES.length - 1], ...cover(ALL_CASES)], sample: 8, seed: 'cathats' }); // PRs: the edges, every breed, both builds, every state once, plus a seeded sample; WW_TEST_GRID=full runs all
  it.each(CASES)('%s %s (simple %s) sits on the skull, not above it', (breed, id, simple) => {
    const hats = hatOf(buildCat(breed, { head: id }, { simple }));
    expect(hats).toHaveLength(1);
    const V = verts(hats[0]).sort((a, b) => a.y - b.y);
    for (const v of V) expect(rho(v)).toBeGreaterThanOrEqual(0.97);
    // the wreaths lie on top of the head and tip down behind it, so their
    // lowest points are leaf tips at the nape; their seat is tested below
    if (WREATHS.includes(id)) return;
    const low = V.slice(0, Math.max(1, Math.ceil(V.length * 0.05)));
    for (const v of low) expect(Math.abs(rho(v) - 1) * 0.2).toBeLessThanOrEqual(0.012);
  }, 120_000);

  it('the candle hat\'s cake sits on the dome: its lowest ring touches the skull, under the ear tips', () => {
    for (const simple of [false, true]) {
      const V = verts(buildHat('candlehat', { simple }));
      const minY = Math.min(...V.map((v) => v.y));
      expect(minY).toBeGreaterThan(0.15); // nothing but the cake (no elastic since the final review)
      expect(minY).toBeLessThan(TABBY_EAR_TIP);
      const ring = V.filter((v) => v.y < minY + 0.004);
      expect(ring.length).toBeGreaterThanOrEqual(8);
      for (const v of ring) expect(Math.abs(rho(v) - 1) * 0.2).toBeLessThanOrEqual(0.012);
    }
  });

  it('the laurel is leaves all round, seated as low at the back as at the front (final review)', () => {
    for (const simple of [false, true]) {
      const hat = buildHat('leafcrown', { simple });
      const c = hat.geometry.attributes.color, V = verts(hat);
      const az = (v) => Math.atan2(v.x, -v.z);          // 0 front, ±pi the nape
      const leaves = V.filter((v, i) => c.getY(i) > c.getX(i) * 1.2);   // green, not the brown twig
      const twig = V.filter((v, i) => !(c.getY(i) > c.getX(i) * 1.2));
      // leaves reach round to the nape: the bare V there is under 0.2 rad a side
      const back = Math.max(...leaves.map((v) => Math.abs(az(v))));
      expect(Math.PI - back, `simple ${simple}`).toBeLessThan(0.2);
      // and no stretch of bare twig longer than 0.6 rad anywhere round the head
      const a = leaves.map(az).sort((x, y) => x - y);
      let gap = a[0] + 2 * Math.PI - a[a.length - 1];
      for (let i = 1; i < a.length; i++) gap = Math.max(gap, a[i] - a[i - 1]);
      expect(gap).toBeLessThan(0.6);
      // the twig's back half sits no higher than its front
      const yAt = (lo, hi) => { const s = twig.filter((v) => Math.abs(az(v)) >= lo && Math.abs(az(v)) <= hi); return s.reduce((t, v) => t + v.y, 0) / s.length; };
      expect(yAt(2.8, Math.PI)).toBeLessThanOrEqual(yAt(0, 0.35) + 1e-6);
    }
  });

  it('nothing floats: every hat starts below the ear tips', () => {
    for (const id of HAT_IDS) {
      const [hat] = hatOf(buildCat('tabby', { head: id }));
      const minY = Math.min(...verts(hat).map((v) => v.y));
      expect(minY, id).toBeLessThan(TABBY_EAR_TIP);
    }
  });

  it('the crowns show their band from the side', () => {
    for (const id of ['crown', 'partycrown', 'leafcrown', 'papercrown']) {
      for (const simple of [false, true]) {
        const V = verts(buildHat(id, { simple }));
        const near = V.filter((v) => Math.abs(rho(v) - 1) * 0.2 <= 0.03).length;
        expect(near / V.length, `${id} simple ${simple}`).toBeGreaterThanOrEqual(0.3);
      }
    }
  });

  it('hats stay under the shop thumbnail top (the old top hat\'s top)', () => {
    const bare = buildCat('tabby', { head: 'tophat' });
    const { head } = bare.userData.parts;
    bare.updateMatrixWorld(true);
    const limit = head.localToWorld(new THREE.Vector3(0, OLD_TOPHAT_TOP, 0)).y;
    for (const id of HAT_IDS) {
      const cat = buildCat('tabby', { head: id });
      cat.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(hatOf(cat)[0]);
      expect(box.max.y, id).toBeLessThanOrEqual(limit + 1e-6);
    }
  });
  // polish-crown (2026-11-06): the flower and leaf crowns rode a band at the
  // brow and on the home stage and in Dress up read as green goggles over the
  // eyes. They are wreaths on top of the head now.
  it.each(WREATHS)('%s is a wreath seated on top of the head: it touches the skull all the way round', (id) => {
    const { cz } = HAT_SHAPES.WREATH;
    for (const simple of [false, true]) {
      const V = verts(buildHat(id, { simple }));
      const bins = new Array(12).fill(Infinity);
      for (const v of V) {
        const k = Math.floor(((Math.atan2(v.x, cz - v.z) + Math.PI) / (2 * Math.PI)) * 12) % 12;
        bins[k] = Math.min(bins[k], Math.abs(rho(v) - 1) * 0.2);
      }
      for (const d of bins) expect(d, `${id} simple ${simple}`).toBeLessThanOrEqual(0.006);
    }
  });

  const BREEDS = ['tabby', 'siamese', 'persian', 'black', 'calico', 'mainecoon', 'zeetoo', 'robbie', 'd2', 'digit'];
  // 2026-11-15, realism 3 (owner's picks: soft eyes, shell ears): the eye is a slanted lens, found by its tag; its top is its highest vertex (head space), not a ball's radius.
  const eyeOf = (head) => head.children.filter((m) => m.isMesh && m.userData.eye);
  const topOf = (e) => { e.updateMatrix(); return new THREE.Box3().setFromBufferAttribute(e.geometry.attributes.position).applyMatrix4(e.matrix).max.y; };
  it.each(WREATHS)('%s: its lowest front point stays well above the eye line on every cat', (id) => {
    for (const breed of BREEDS) {
      const cat = buildCat(breed, { head: id });
      const { head } = cat.userData.parts;
      const eyes = eyeOf(head);
      expect(eyes, breed).toHaveLength(2);
      // head-local: the eye's top (its ball's radius times its y scale)
      const eyeTop = Math.max(...eyes.map(topOf));
      const eyeZ = eyes[0].position.z;
      const [hat] = hatOf(cat);
      // the front half of the head, where a hat could cross the brow
      const front = verts(hat).filter((v) => v.z < 0);
      const lowFront = Math.min(...front.map((v) => v.y));
      expect(lowFront, breed).toBeGreaterThan(eyeTop + 0.08);
      // and nothing of the wreath reaches forward toward the face
      expect(Math.min(...verts(hat).map((v) => v.z)), breed).toBeGreaterThan(eyeZ + 0.03);
    }
  });

  it.each(WREATHS)('%s clears the eyes on screen from the front, the 3/4 stage view, from above and from the side', (id) => {
    // view directions (toward the camera); 'stage' is catstage.js's CAM_DIR - CAM_TARGET
    const VIEWS = { front: [0, 0, -1], stage: [1.85, 0.83, -2.45], stageL: [-1.85, 0.83, -2.45], above: [0, 1.2, -1], side: [1, 0.1, 0] };
    for (const breed of BREEDS) {
      for (const pose of ['stand', 'sit']) {
        const cat = buildCat(breed, { head: id });
        if (pose === 'sit') defaultPoseCat(cat);
        cat.updateMatrixWorld(true);
        const { head } = cat.userData.parts;
        const [hat] = hatOf(cat);
        // the wreath's front half (head-local z < 0): its back half dips to the
        // nape, behind the head from these views and nowhere near the eyes
        const hatW = verts(hat).filter((v) => v.z < 0).map((v) => v.applyMatrix4(hat.matrixWorld));
        const eyeW = eyeOf(head).map((e) => {
          e.geometry.computeBoundingBox();
          const b = e.geometry.boundingBox, out = [];
          for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) out.push(new THREE.Vector3(x, y, z).applyMatrix4(e.matrixWorld));
          return out;
        }).flat();
        for (const [name, d] of Object.entries(VIEWS)) {
          const dir = new THREE.Vector3(...d).normalize();
          const up = new THREE.Vector3(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
          const hatLow = Math.min(...hatW.map((v) => v.dot(up)));
          const eyeHigh = Math.max(...eyeW.map((v) => v.dot(up)));
          // (head scale ~0.9: 3 cm of clear brow in the picture)
          expect(hatLow - eyeHigh, `${breed} ${pose} ${name}`).toBeGreaterThan(0.03);
        }
      }
    }
  }, 120_000);

  // polish-catlight (Pass 10): from exactly side-on the wreath read as a line.
  // Its leaves and petals now stand up off the skull along the sides of the
  // ring (the +-x flanks, where a side view looks across them).
  it.each([['leafcrown', 0.03], ['crown', 0.017]])('%s stands up off the skull on its flanks (side-on profile)', (id, want) => {
    const { cz } = HAT_SHAPES.WREATH;
    const V = verts(buildHat(id));
    const flank = V.filter((v) => { const a = Math.abs(Math.atan2(v.x, cz - v.z)); return a > 1.1 && a < 2.0; });
    const lift = Math.max(...flank.map((v) => (rho(v) - 1) * 0.2));
    expect(lift).toBeGreaterThanOrEqual(want);
  });
});

describe('the Acorn Cap (found outfits step 1)', () => {
  it('is in HAT_IDS, so every hat sweep above covers it', () => {
    expect(HAT_IDS).toContain('acorncap');
  });
  it('its stalk is the top, near the middle of the crown, under the old top hat', () => {
    for (const simple of [false, true]) {
      const V = verts(buildHat('acorncap', { simple }));
      const top = V.reduce((a, b) => (b.y > a.y ? b : a));
      expect(Math.hypot(top.x, top.z)).toBeLessThan(0.06);
      expect(top.y).toBeGreaterThan(0.22);
      expect(top.y).toBeLessThan(OLD_TOPHAT_TOP);
    }
  });
  it('is browns: the cup and its darker scales', () => {
    const c = buildHat('acorncap').geometry.attributes.color;
    const hexes = new Set();
    for (let i = 0; i < c.count; i++) hexes.add(new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHex());
    expect(hexes.size).toBeGreaterThanOrEqual(2);
    for (const h of hexes) { const col = new THREE.Color(h); expect(col.r).toBeGreaterThan(col.g); expect(col.g).toBeGreaterThan(col.b); }
  });
  it('sits on the crown, clear of the eyes on every cat', () => {
    const breeds = ['tabby', 'siamese', 'persian', 'black', 'calico', 'mainecoon', 'zeetoo', 'robbie', 'd2', 'digit'];
    for (const breed of breeds) {
      const cat = buildCat(breed, { head: 'acorncap' });
      const { head } = cat.userData.parts;
      const eyes = head.children.filter((m) => m.isMesh && m.userData.eye);
      expect(eyes, breed).toHaveLength(2);
      const eyeTop = Math.max(...eyes.map((e) => { e.updateMatrix(); return new THREE.Box3().setFromBufferAttribute(e.geometry.attributes.position).applyMatrix4(e.matrix).max.y; }));
      const [hat] = hatOf(cat);
      // the brow side (z < -0.1, where the eyes are): the cap's front rim (0.11, lip edge ~0.092) leaves ~2 cm over the eye lens; +0.04 is not reachable with the specified rim values (see the task-1 report)
      const lowBrow = Math.min(...verts(hat).filter((v) => v.z < -0.1).map((v) => v.y));
      expect(lowBrow, breed).toBeGreaterThan(eyeTop + 0.015);
    }
  });
});

// Found outfits step 2, lane H: five hats with brims. The seat, triangle and
// ear-tip sweeps above already run over them (they are in HAT_IDS).
describe('found hats with brims (found outfits step 2)', () => {
  const BRIMMED = [['paperboycap', 0x7d6b58], ['buckethat', 0xe9c46a], ['sailorcap', 0xf2f2ee], ['strawhat', 0xe3c26b], ['stripedboater', 0xe8cf86]];
  const IDS = BRIMMED.map(([id]) => id);
  const breeds = ['tabby', 'siamese', 'persian', 'black', 'calico', 'mainecoon', 'zeetoo', 'robbie', 'd2', 'digit'];
  it.each(IDS)('%s is in HAT_IDS', (id) => {
    expect(HAT_IDS).toContain(id);
  });
  it.each(IDS)('%s: the brim or peak clears the eyes on every preset', (id) => {
    for (const breed of breeds) {
      const cat = buildCat(breed, { head: id });
      const { head } = cat.userData.parts;
      const eyes = head.children.filter((m) => m.isMesh && m.userData.eye);
      expect(eyes, breed).toHaveLength(2);
      const eyeTop = Math.max(...eyes.map((e) => { e.updateMatrix(); return new THREE.Box3().setFromBufferAttribute(e.geometry.attributes.position).applyMatrix4(e.matrix).max.y; }));
      const [hat] = hatOf(cat);
      const lowBrow = Math.min(...verts(hat).filter((v) => v.z < -0.1).map((v) => v.y));
      expect(lowBrow, breed).toBeGreaterThan(eyeTop + 0.015);
    }
  });
  it.each(BRIMMED)('%s: its own colours (the vertex colours include %s)', (id, first) => {
    const c = buildHat(id).geometry.attributes.color;
    const hexes = new Set();
    for (let i = 0; i < c.count; i++) hexes.add(new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHex());
    expect(hexes.has(first)).toBe(true);
  });
  it('the paperboy cap\'s peak is at the front only', () => {
    const V = verts(buildHat('paperboycap'));
    const peak = V.filter((v) => v.z < -SKULL_R[2] * 1.02);
    expect(peak.length).toBeGreaterThan(0);
    for (const v of peak) expect(Math.abs(Math.atan2(v.x, -v.z))).toBeLessThan(0.95);
  });
});

// Found outfits step 2, lane H, Task 3: two clips, not hats. The sweeps above
// (seat, triangles, ear tips, thumbnail top) already run over them.
describe('the Starfish Clip and the Feather Plume (found outfits step 2)', () => {
  const breeds = ['tabby', 'siamese', 'persian', 'black', 'calico', 'mainecoon', 'zeetoo', 'robbie', 'd2', 'digit'];
  it.each(['starfishclip', 'featherplume'])('%s is in HAT_IDS', (id) => {
    expect(HAT_IDS).toContain(id);
  });
  it('the starfish lies on the right of the crown, clear of the right ear\'s tip', () => {
    for (const simple of [false, true]) {
      for (const v of verts(buildHat('starfishclip', { simple }))) expect(v.x).toBeGreaterThan(0);
    }
    for (const breed of breeds) {
      const cat = buildCat(breed, { head: 'starfishclip' });
      const ear = cat.userData.parts.head.userData.earR;
      ear.updateMatrix();
      // the tip: the ear's highest point in head space; the clip keeps 3 cm from it
      const tip = verts(ear).map((v) => v.applyMatrix4(ear.matrix)).reduce((m, v) => (v.y > m.y ? v : m));
      for (const v of verts(hatOf(cat)[0])) expect(v.distanceTo(tip), breed).toBeGreaterThan(0.03);
    }
  });
  it('the starfish keeps 5 mm from every vertex of the right ear, on every preset', () => {
    for (const simple of [false, true]) {
      for (const breed of breeds) {
        const cat = buildCat(breed, { head: 'starfishclip' }, { simple });
        const ear = cat.userData.parts.head.userData.earR;
        ear.updateMatrix();
        const E = verts(ear).map((v) => v.applyMatrix4(ear.matrix));
        let min = Infinity;
        for (const v of verts(hatOf(cat)[0])) for (const e of E) min = Math.min(min, v.distanceTo(e));
        expect(min, `${breed} simple ${simple}`).toBeGreaterThan(0.005);
      }
    }
  });
  it('the starfish is orange with paler dots', () => {
    const c = buildHat('starfishclip').geometry.attributes.color;
    const hexes = new Set();
    for (let i = 0; i < c.count; i++) hexes.add(new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHex());
    expect(hexes.has(0xf28a3c)).toBe(true);
    expect(hexes.has(0xf7c08a)).toBe(true);
  });
  it('the feather stands behind the left ear and is the hat\'s top', () => {
    for (const simple of [false, true]) {
      const top = verts(buildHat('featherplume', { simple })).reduce((a, b) => (b.y > a.y ? b : a));
      expect(top.x).toBeLessThan(0);
      expect(top.z).toBeGreaterThan(0);
      expect(top.y).toBeLessThan(OLD_TOPHAT_TOP);
      expect(top.y).toBeGreaterThan(0.26);
    }
  });
  it('the feather\'s vane runs from russet to dark brown', () => {
    const c = buildHat('featherplume').geometry.attributes.color;
    const reds = [];
    for (let i = 0; i < c.count; i++) {
      const col = new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHex();
      if (col !== 0xf2e6c8 && col !== 0x5a3a1c) reds.push(c.getX(i)); // not the quill or the band
    }
    // linear red: 0xa0522d is about 0.35, 0x3b2a20 about 0.04
    expect(Math.max(...reds)).toBeGreaterThan(0.25);
    expect(Math.min(...reds)).toBeLessThan(0.09);
  });
});
