import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import * as THREE from 'three';
import { buildCat, coatColor, CAT_LOOK_Y, catStyle } from '../src/cat/model.js';
import { samples, lum as lumC, meshCount, surfaceHit, PRESETS, triangles, colourDistance } from './helpers/catfingerprint.js';
import { animateCat } from '../src/cat/animator.js';
import { LEG_BLEND, CLAW_HEX } from '../src/cat/limbs.js';
import { CATALOG } from '../src/progression.js';
import { isPieceOf } from '../src/foundwear/display.js';
import { foundRecord } from '../src/foundwear/index.js';
import { VISIT_PRIZES } from '../src/visits.js';
import { ruffGeometry, RUFF, jawFluffColour } from '../src/cat/ruff.js';
import { gridCover } from './helpers/grid.js';
import { DEFAULT_LOOK, lookToStyle } from '../src/customcats.js';
import { SKULL, TORSO, TAIL, tailR, tailRadius, PLUME } from '../src/cat/torso.js';
import { WHISKERS } from '../src/cat/face.js';
import { GLASSES, buildGlasses } from '../src/cat/glasses.js';
import { HEN_SKULL, henBeakGeometry } from '../src/cat/hen.js';

// Wave 6 (docs/VISUAL-PASS.md) reshaped the cat. These are the properties that
// wave established and that a later edit could silently undo — none of them are
// visible to animator.test.js, which tests poses rather than the model.
//
// Everything here is measured off a really-built model. There are no fixtures:
// the whole point of the wave was that the numbers in the source did not match
// the numbers on screen, so a test that asserted against hand-copied numbers
// would reproduce exactly the bug it is meant to catch.

const BREEDS = ['tabby', 'siamese', 'persian', 'black', 'calico', 'mainecoon', 'zeetoo', 'robbie', 'd2', 'digit'];
const ALL = [...BREEDS, 'hagrid'];
const FEET = ['booties', 'sneakers', 'rainboots', 'socks', 'puddlewellies'];
const STATES = ['follow', 'nap', 'stretch', 'groom', 'requestPet', 'perch', 'sniff', 'stalk', 'pounce', 'scared', 'cross', 'land'];

// The published shape of the cat rig: buildCat's radius and the scale it puts
// on the body/skull meshes. A marking generated on a sphere of THIS radius, and
// parented to THAT mesh, is deformed by the scene graph exactly as the surface
// under it — which is the whole mechanism. If the model's numbers move, the
// assertions below fail rather than quietly passing against stale ones.
const BODY_R = 0.32;
const SKULL_R = 0.21;
const PATCH_LIFT = 1.008;

const boxOf = (cat) => {
  cat.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(cat);
};

describe('cat model: the parts contract the animator depends on', () => {
  for (const breed of ALL) {
    it(`${breed} exposes every part animateCat reaches for`, () => {
      const cat = buildCat(breed);
      const p = cat.userData.parts;
      // Destructured verbatim by animateCat's first line.
      expect(p.body).toBeTruthy();
      expect(p.head).toBeTruthy();
      expect(p.tail).toBeTruthy();
      expect(p.earL).toBeTruthy();
      expect(p.earR).toBeTruthy();
      expect(p.legs).toHaveLength(4);       // indexed 0..3 by the 4-beat gait
      expect(p.tailPivots).toHaveLength(5); // iterated whole, and [0] indexed by 'perch'
      expect(Array.isArray(p.whiskers)).toBe(true);
      // Read as `cat.userData.base ?? CAT_BASE`, then destructured.
      expect(cat.userData.base.bodyScale).toHaveLength(3);
      expect(cat.userData.base.headPos).toHaveLength(3);
      expect(typeof cat.userData.base.bodyY).toBe('number');
      expect(typeof cat.userData.base.tailRotX).toBe('number');
    });

    it(`${breed} survives every pose, in both motion modes, dressed and bare`, () => {
      for (const acc of [{}, { collar: 'bell', head: 'tophat', face: 'glasses', neck: 'scarf', body: 'sweater', back: 'backpack', feet: 'sneakers' }]) {
        const cat = buildCat(breed, acc);
        for (const state of STATES) {
          expect(() => animateCat(cat, state, 1.3, 0, false)).not.toThrow();
          expect(() => animateCat(cat, state, 2.7, 2.0, true)).not.toThrow();
        }
      }
    });
  }

  it('pivot positions are never written by the animator', () => {
    // The tail's resting curl is a bend the animator applies each frame
    // (Task 5, R3), so the pivots carry no shape in their positions: pivot 0
    // sits at the tail's root, every other one at the end of the link before.
    const cat = buildCat('tabby'); const before = cat.userData.parts.tailPivots.map((p) => p.position.toArray());
    for (const s of STATES) animateCat(cat, s, 2.2, 1.5, false);
    expect(cat.userData.parts.tailPivots.map((p) => p.position.toArray())).toEqual(before);
    expect(before.slice(1).every(([x, y, z]) => x === 0 && y === 0 && z === 0.14)).toBe(true);
  });
});

describe('cat model: markings lie ON the surface they mark', () => {
  // The Wave 6 headline. Before it, a marking was a separate squashed ellipsoid
  // parked near the body: a tabby's stripes stood 6cm proud of the flank, and
  // under Wave 1's 19.1-degree sun they caught a rim of light and cast their own
  // shadow onto the fur beneath — the "stegosaurus plates" read. The fix is
  // structural, and so is this test: a marking must be a patch of the host
  // sphere, parented to the host mesh.
  // Task 4 painted the body's coat into the torso's vertex colours, so the
  // markings left as meshes are the head's: the M, the blaze, the calico's
  // head patch (on the skull) and Digit's chin (on the muzzle).
  for (const breed of ['calico', 'robbie', 'd2', 'digit']) {
    it(`${breed}'s skull markings are children of the skull, at its own radius`, () => {
      const skull = buildCat(breed).userData.parts.head.children[0];
      expect(skull.children.length).toBeGreaterThan(0); // parented to the MESH...
      let checked = 0;
      for (const mark of skull.children) {
        const pos = mark.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          // ...and every vertex sits on that mesh's own sphere. Because the
          // host's non-uniform scale is applied by the scene graph and not by
          // the marking, this single property makes the patch follow the
          // surface in every pose, on every breed, for free.
          expect(Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i))).toBeCloseTo(SKULL_R * PATCH_LIFT, 5);
          checked++;
        }
      }
      expect(checked).toBeGreaterThan(50);
    });
  }

  it('the lift is small enough that a marking can never cast onto its own host', () => {
    // sun.shadow.bias is -0.00015 over the fitted frustum — centimetres of depth
    // slack. The patch stands 0.8% of the sphere radius off the surface, i.e.
    // ~2.6mm on the body, an order of magnitude inside that. This is why the
    // hard self-shadow rim the old blobs had cannot come back.
    expect((PATCH_LIFT - 1) * BODY_R).toBeLessThan(0.005);
    expect((PATCH_LIFT - 1) * BODY_R).toBeGreaterThan(0.0005); // ...but not zero, or it z-fights
  });

  it('an unmarked breed has no markings at all', () => {
    for (const breed of ['siamese', 'persian', 'black', 'mainecoon']) {
      const cat = buildCat(breed);
      expect(cat.userData.parts.body.children).toEqual([cat.userData.parts.underside]);
    }
  });
});

describe("cat model: Robbie's real coat", () => {
  // Robbie was drawn as a white cat with black splashes — the reverse of the
  // real one, who is black on top (cap, ears, back) with a white blaze, white
  // muzzle and chest, white legs and paws, and big white patches on his flanks.
  // Luminance is read off the built material, so this checks what is drawn,
  // not what the STYLE table says.
  const lum = (m) => 0.2126 * m.color.r + 0.7152 * m.color.g + 0.0722 * m.color.b;

  it('is a dark cat with white legs, white paws and a white-marked painted body', () => {
    const cat = buildCat('robbie');
    const { legs } = cat.userData.parts;
    for (const leg of legs) {
      // The limb is vertex-coloured (body refinement Task 3): white below its
      // top blend, which meets his dark coat at the hip (R7).
      const limb = leg.children[0].geometry;
      const col = limb.attributes.color;
      limb.userData.t.forEach((t, i) => {
        if (t >= LEG_BLEND) expect(lumC(new THREE.Color(col.getX(i), col.getY(i), col.getZ(i)))).toBeGreaterThan(0.8);
      });
      // The paw is vertex-coloured too (Task 4): white but for its claw tips.
      const paw = leg.userData.paw.geometry.attributes.color;
      const claw = new THREE.Color(CLAW_HEX);
      for (let i = 0; i < paw.count; i++) {
        const c = new THREE.Color(paw.getX(i), paw.getY(i), paw.getZ(i));
        if (c.getHex() === claw.getHex()) continue;
        expect(lumC(c)).toBeGreaterThan(0.8);
      }
    }
    // The coat is painted (Task 4): read the torso's own vertex colours.
    const s = samples('robbie');
    const back = s.filter(({ u: [, y] }) => y > 0.9).map(({ c }) => lumC(c));
    expect(back.length).toBeGreaterThan(0);
    expect(Math.max(...back)).toBeLessThan(0.2); // black saddle
    expect(s.some(({ c }) => lumC(c) > 0.8)).toBe(true); // white flanks and bib
  });

  it('has a white bib on the front of his chest', () => {
    // The eye check against the photo: his chest was black.
    const front = samples('robbie').filter(({ u: [x, , z] }) => z < -0.9 && Math.abs(x) < 0.1);
    expect(front.length).toBeGreaterThan(0);
    for (const { c } of front) expect(lumC(c)).toBeGreaterThan(0.8);
  });
});

describe('cat model: D2 and Digit, from the photos', () => {
  // D2 is a big, fluffy grown-up; Digit is a slender young cat who is all legs
  // and ears. Both are measured off the built model, never off STYLE.
  const lengthOf = (cat) => { const b = boxOf(cat); return b.max.z - b.min.z; };
  const COLLAR = (o) => o.isMesh && o.geometry.type === 'TorusGeometry'
    && o.geometry.parameters.radius === 0.15 && o.geometry.parameters.tube === 0.028;

  it('digit is smaller than d2', () => {
    expect(lengthOf(buildCat('digit'))).toBeLessThan(lengthOf(buildCat('d2')));
  });

  it("digit's legs are longer for its body than a tabby's", () => {
    // Paw-to-belly height over body length, both in the cat's own frame, so
    // the breed scale cancels out.
    const legginess = (breed) => {
      const cat = buildCat(breed);
      animateCat(cat, 'follow', 0, 0, false);
      cat.updateMatrixWorld(true);
      const body = new THREE.Box3().setFromObject(cat.userData.parts.body);
      const paw = new THREE.Box3().setFromObject(cat.userData.parts.legs[0].userData.paw);
      return (body.min.y - paw.min.y) / (body.max.z - body.min.z);
    };
    expect(legginess('digit')).toBeGreaterThan(legginess('tabby') * 1.5);
  });

  it('digit rests at ground level in every pose, dressed and bare, like a tabby', () => {
    // Digit's longer legs raise its hips. A pose that folds the legs by
    // scaling them would leave its paws hovering if the model only fixed the
    // standing pose — so every state is checked against the tabby's own
    // resting height in that same state (normalised by breed scale), the
    // tabby wearing Digit's tag collar so both are dressed alike.
    //
    // The floor is "no deeper than the tabby", not a flat -0.001: a standard
    // cat already dips below y = 0 in some poses (the sit, -0.098; the
    // stretch, -0.027; a collar in the nap, -0.031). Those are the existing
    // rig's, and Digit is held to matching them, not to beating them.
    for (const acc of [{}, { body: 'sweater' }, { back: 'cape' }, { back: 'backpack' }]) {
      for (const state of STATES) {
        const lowest = (breed, outfit) => {
          const cat = buildCat(breed, outfit);
          animateCat(cat, state, 1.3, 0, false);
          // 2026-11-15 (cat realism A7): the stretch is a play bow whose torso
          // pitches steeper on a long-legged cat (0.75 rad on Digit, 0.44 on a
          // tabby), so the loose box of each turned part (boxOf) reaches a
          // different depth under two cats that both rest on the ground. In
          // the stretch the cat's own vertices are measured.
          if (state === 'stretch') { cat.updateMatrixWorld(true); return new THREE.Box3().setFromObject(cat, true).min.y / cat.scale.x; }
          return boxOf(cat).min.y / cat.scale.x;
        };
        const digit = lowest('digit', acc);
        const tabby = lowest('tabby', { collar: 'tag', ...acc });
        const label = `${state} ${JSON.stringify(acc)}`;
        expect(digit, label).toBeGreaterThanOrEqual(Math.min(-0.001, tabby - 0.001));
        expect(Math.abs(digit - tabby), label).toBeLessThan(0.01);
      }
    }
  });

  it('digit stays as grounded as a tabby through the walk cycle', () => {
    // The per-pose test above holds still (moveSpeed 0). Walking swings every
    // leg each frame, and fitLongLegs re-fits each swung leg to land its sole
    // where a standard leg's would — so over a stride's worth of frames, in
    // every state that falls through to the gait, Digit's lowest point tracks
    // the tabby's to within a centimetre (normalised by breed scale).
    for (const state of ['follow', 'stalk', 'sniff', 'cross']) {
      for (let t = 0; t <= 3; t += 0.25) {
        const lowest = (breed, outfit) => {
          const cat = buildCat(breed, outfit);
          animateCat(cat, state, t, 1.5, false);
          return boxOf(cat).min.y / cat.scale.x;
        };
        const digit = lowest('digit', {});
        const tabby = lowest('tabby', { collar: 'tag' });
        expect(Math.abs(digit - tabby), `${state} t=${t}`).toBeLessThan(0.01);
      }
    }
  });

  it('digit is narrower for its length than a tabby — slender, not a small stocky cat', () => {
    // Width over length of the torso as drawn after a pose, so it reads what
    // the animator actually wrote to body.scale (it rewrites it every frame
    // from userData.base.bodyScale), not what the model built.
    const slimness = (breed) => {
      const cat = buildCat(breed);
      animateCat(cat, 'follow', 0, 0, false);
      cat.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(cat.userData.parts.body);
      return (b.max.x - b.min.x) / (b.max.z - b.min.z);
    };
    expect(slimness('digit')).toBeLessThan(slimness('tabby') * 0.85);
  });

  it('digit wears its own tag collar, and exactly one collar when it buys a bell', () => {
    const count = (cat) => { let n = 0; cat.traverse((o) => { if (COLLAR(o)) n++; }); return n; };
    expect(count(buildCat('digit'))).toBe(1);
    expect(count(buildCat('digit', { collar: 'bell' }))).toBe(1);
    expect(count(buildCat('d2'))).toBe(0);
  });

  it("Digit's built-in tag gives way to a found collar", () => {
    const rings = (cat) => { const out = []; cat.traverse((o) => { if (o.name === 'collarRing') out.push(o); }); return out; };
    for (const id of ['bottletopcollar', 'ropecollar', 'anchorcharm']) {
      const cat = buildCat('digit', { collar: id });
      expect(rings(cat), id).toHaveLength(1);
      expect(rings(cat)[0].userData.foundWear, id).toBe(id);
    }
  });
});

describe('cat model: the cat stands on the ground', () => {
  // Every breed used to sink ~2cm into whatever it was standing on (measured
  // off the model's own bounding box: tabby -0.0196, maine coon -0.0255). With
  // Wave 2's contact decal drawn on the ground directly under the cat, a paw
  // that goes THROUGH the ground is the one place that grounding pass can be
  // caught lying.
  for (const breed of ALL) {
    it(`${breed} rests its feet at ground level, not through it`, () => {
      const cat = buildCat(breed);
      animateCat(cat, 'follow', 1.3, 0, false);
      const min = boxOf(cat).min.y;
      expect(min).toBeGreaterThanOrEqual(-0.001);
      expect(min).toBeLessThan(0.02); // and is actually touching, not hovering
    });
  }

  for (const feet of FEET) {
    it(`'${feet}' keeps the cat on the ground on the largest breed`, () => {
      // The maine coon is the 1.3x breed, so it magnifies any residual sink.
      const cat = buildCat('mainecoon', { feet });
      animateCat(cat, 'follow', 1.3, 0, false);
      // Boots and socks are bulkier than the paw they wrap; a couple of
      // millimetres of the sole inside the ground reads as a sole compressing.
      // Two CENTIMETRES, which is what every one of these used to do, reads as
      // a foot missing.
      expect(boxOf(cat).min.y).toBeGreaterThan(-0.02);
    });
  }
});

describe('cat model: budget and determinism', () => {
  // VISUAL-PASS.md section 0: draw calls are the budget, triangles are not. A
  // wave that adds meshes to the hero asset — which is on screen 100% of the
  // time, and is also cloned for every stray, ghost and co-walker — is spending
  // the scarce resource. Wave 6 spent triangles and RECLAIMED meshes.
  // The final ceilings (Global Constraints): the belly, chest and ruff are one mesh.
  // polish-faces (2026-11-06): the tabby and zeetoo wear the forehead M, one
  // mesh like D2's bars and Robbie's blaze, so they move 30 -> 31 (simple 25).
  // 2026-11-15, realism 3 (owner's picks: soft eyes, shell ears): every detailed cat's ceiling comes DOWN by 2 (a shell ear has no inner-ear mesh); the crowd cat's is unchanged.
  const CEILING = { tabby: 29, siamese: 28, persian: 28, black: 28, calico: 29, mainecoon: 28, zeetoo: 29, robbie: 29, d2: 29, digit: 32, hagrid: 19 };
  const CEILING_SIMPLE = Object.fromEntries(Object.entries(CEILING).map(([b, n]) => [b, b === 'hagrid' ? 19 : n - 4]));

  for (const breed of ALL) {
    it(`${breed} draws no more meshes than its ceiling (${CEILING[breed]})`, () => {
      let meshes = 0;
      buildCat(breed).traverse((o) => { if (o.isMesh) meshes++; });
      expect(meshes).toBeLessThanOrEqual(CEILING[breed]);
    });
    it(`${breed} built { simple: true } draws no more meshes than ${CEILING_SIMPLE[breed]}`, () => {
      let meshes = 0;
      buildCat(breed, undefined, { simple: true }).traverse((o) => { if (o.isMesh) meshes++; });
      expect(meshes).toBeLessThanOrEqual(CEILING_SIMPLE[breed]);
    });
  }

  // A scarred cat (fight moves and scars, Task 4): one mesh more, never two.
  const SCARRED = [{ site: 'face', stage: 'full', side: 'l' }, { site: 'shoulder', stage: 'half', side: 'r' }];
  for (const breed of BREEDS) {
    it(`${breed} scarred draws no more than its ceiling + 1, full and simple, inside the triangle caps`, () => {
      expect(meshCount(buildCat(breed, undefined, { scars: SCARRED }))).toBeLessThanOrEqual(CEILING[breed] + 1);
      expect(meshCount(buildCat(breed, undefined, { scars: SCARRED, simple: true }))).toBeLessThanOrEqual(CEILING_SIMPLE[breed] + 1);
      expect(triangles(buildCat(breed, undefined, { scars: SCARRED }))).toBeLessThanOrEqual(10350); // 2026-11-15, realism 3/A3: 9,000 -> 10,350, the owner's +15% for the detailed cat (rounder head, eyes and pads, the snout and mouth: about +860); the crowd cap stays
      expect(triangles(buildCat(breed, undefined, { scars: SCARRED, simple: true }))).toBeLessThanOrEqual(5500);
    });
  }

  it('a stray built { simple: true } is cheaper than a full cat', () => {
    const count = (c) => { let n = 0; c.traverse((o) => { if (o.isMesh) n++; }); return n; };
    expect(count(buildCat('tabby', undefined, { simple: true }))).toBeLessThan(count(buildCat('tabby')));
  });

  it('is deterministic: the same breed builds byte-identical geometry every time', () => {
    // Co-walkers share a seed and see each other's cats, so a cat whose shape
    // differed between clients would be a desync of the visible world. Nothing
    // in the model may draw from Math.random() or walkRng; this is the assertion
    // that says so.
    const fingerprint = (breed) => {
      const parts = [];
      buildCat(breed).traverse((o) => {
        if (!o.isMesh) return;
        const p = o.geometry.attributes.position.array;
        let sum = 0;
        for (let i = 0; i < p.length; i++) sum += p[i] * (i % 7 + 1);
        parts.push(`${p.length}:${sum.toFixed(6)}:${o.position.toArray().join(',')}`);
      });
      return parts.join('|');
    };
    for (const breed of ALL) expect(fingerprint(breed)).toBe(fingerprint(breed));
  });
});

describe('visit prizes', () => {
  const meshCount = (c) => { let n = 0; c.traverse((o) => { if (o.isMesh) n++; }); return n; };
  const bareSet = { collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null };
  it.each(VISIT_PRIZES)('prize %s adds geometry to the cat', (id) => {
    const slot = CATALOG.accessories[id].slot;
    expect(meshCount(buildCat('tabby', { ...bareSet, [slot]: id }))).toBeGreaterThan(meshCount(buildCat('tabby', bareSet)));
  });
  it.each(VISIT_PRIZES.filter((id) => ['collar', 'head', 'face', 'neck'].includes(CATALOG.accessories[id].slot)))(
    'prize %s fits Hagrid', (id) => {
      const slot = CATALOG.accessories[id].slot;
      expect(meshCount(buildCat('hagrid', { ...bareSet, [slot]: id }))).toBeGreaterThan(meshCount(buildCat('hagrid', bareSet)));
    });
});

describe('visit prize placement', () => {
  const boxOfMesh = (c) => { c.updateMatrixWorld(true); return new THREE.Box3().setFromObject(c); };
  const bareSet = { collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null };
  it('balloon bunch stays inside the whole-cat thumbnail framing (top < 1.1)', () => {
    const bare = boxOfMesh(buildCat('tabby', bareSet));
    const worn = boxOfMesh(buildCat('tabby', { ...bareSet, back: 'balloonbunch' }));
    expect(worn.max.y).toBeLessThan(1.1);
    expect(worn.max.y).toBeGreaterThan(bare.max.y);
  });
  it.each(['kitetailribbon', 'candyflosspuff'])('%s stays inside the whole-cat thumbnail framing (top < 1.1)', (back) => {
    const bare = boxOfMesh(buildCat('tabby', bareSet));
    const worn = boxOfMesh(buildCat('tabby', { ...bareSet, back }));
    expect(worn.max.y).toBeLessThan(1.1);
    // the ribbon's top (0.86) is under the head's (0.95); only the puff rises over the cat
    if (back === 'candyflosspuff') expect(worn.max.y).toBeGreaterThan(bare.max.y);
    else expect(worn.max.y).toBeGreaterThanOrEqual(bare.max.y);
  });
  // Accessories polish Task 1: the head prizes are one hat mesh each, seated
  // on the skull (cathats.test.js has the full sweep). The cake and the crown's
  // points rise over the skull's top but start on it, and stay under the top
  // hat's top. The laurel is a wreath on top of the head (polish-crown), its
  // leaves curled up a little over the skull's top.
  it.each([['partycrown', true], ['leafcrown', true], ['candlehat', true], ['papercrown', true]])('%s is one hat mesh, seated, under the top hat (rises over the skull: %s)', (id, rises) => {
    const cat = buildCat('tabby', { ...bareSet, head: id });
    cat.updateMatrixWorld(true);
    const { head } = cat.userData.parts;
    const hats = head.children.filter((o) => o.isMesh && o.userData.hat === id);
    expect(hats).toHaveLength(1);
    const skullTop = new THREE.Box3().setFromObject(head.children[0]).max.y;
    const p = hats[0].geometry.attributes.position;
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i);
      v.applyMatrix4(hats[0].matrixWorld);
      minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
    }
    if (rises) expect(maxY).toBeGreaterThan(skullTop);
    else expect(maxY).toBeLessThan(skullTop);
    expect(minY).toBeLessThan(skullTop);
    expect(maxY).toBeLessThanOrEqual(boxOfMesh(buildCat('tabby', { ...bareSet, head: 'tophat' })).max.y);
  });
});

describe('Hagrid wears the ring-shaped head prizes on his head, not above it', () => {
  const bareSet = { collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null };
  const hex = (o) => o.material?.color?.getHex?.();
  // The skull is the head group's first child; the beak (the first orange
  // mesh, before the orange feet) finds the head.
  function skullAndItem(id, colours) {
    const c = buildCat('hagrid', { ...bareSet, head: id });
    c.updateMatrixWorld(true);
    let head = null;
    c.traverse((o) => { if (!head && o.isMesh && hex(o) === 0xf2a04e) head = o.parent; });
    const skull = new THREE.Box3().setFromObject(head.children[0]);
    const item = new THREE.Box3();
    head.traverse((o) => { if (o.isMesh && colours.includes(hex(o))) item.expandByObject(o); });
    const tophat = new THREE.Box3().setFromObject(buildCat('hagrid', { ...bareSet, head: 'tophat' }));
    return { skull, item, tophat };
  }
  it.each([
    ['partycrown', [0xf5c518]],
    ['leafcrown', [0x3f9e4d, 0x6cc070, 0x2f7d3e, 0x6b4a2a]],
  ])('%s starts below the top of his skull (round the comb) and stays under the top hat', (id, colours) => {
    const { skull, item, tophat } = skullAndItem(id, colours);
    expect(item.isEmpty()).toBe(false);
    expect(item.min.y).toBeLessThan(skull.max.y);
    expect(item.max.y).toBeLessThanOrEqual(tophat.max.y);
  });
});

// The corner map draws a remote sibling's dot in their cat's coat colour.
describe('coatColor', () => {
  it('is the breed base colour, and tabby for an unknown breed', () => {
    expect(coatColor('black')).toBe(0x2a2a30);
    expect(coatColor('nonsense')).toBe(0x9c7a4f);
  });

  // Hagrid is a chicken with no STYLE entry: his dot is his russet feathers,
  // not the tabby fallback.
  it('is Hagrid\'s feather colour for hagrid', () => {
    expect(coatColor('hagrid')).toBe(0xb06a30);
  });
});

describe('cat model: the Version 2 proportions', () => {
  it('stands on longer legs with air under the belly', () => {
    const cat = buildCat('tabby'); animateCat(cat, 'follow', 0, 0, false); cat.updateMatrixWorld(true);
    expect(new THREE.Box3().setFromObject(cat.userData.parts.body).min.y).toBeGreaterThan(0.18); // was 0.10
    expect(cat.userData.parts.head.position.toArray()).toEqual([0, 0.70, -0.40]);
    // 2026-11-15: 1.06 x 0.92, the owner's pick of the 8% smaller head (cat realism B3).
    expect(cat.userData.parts.head.scale.x).toBeCloseTo(1.06 * 0.92, 10);
    expect(cat.userData.base.legLift).toBeCloseTo(0.09, 6);
    expect(cat.userData.base.hipY).toBeCloseTo(0.39, 6);
  });
  it.each(['tabby', 'digit'])('%s: feet items hang from the paw, not from the old leg', (breed) => {
    const paw = (leg) => leg.userData.paw.position.y;
    for (const leg of buildCat(breed, { feet: 'goldbooties' }).userData.parts.legs) {
      const cuff = leg.children.find((m) => m.geometry?.type === 'CylinderGeometry' && m.geometry.parameters.height === 0.035);
      expect(cuff.position.y - paw(leg)).toBeCloseTo(0.0385, 6);
    }
    for (const leg of buildCat(breed, { feet: 'sneakers' }).userData.parts.legs) {
      const stripe = leg.children.find((m) => m.geometry?.type === 'BoxGeometry');
      expect(stripe.position.y - paw(leg)).toBeCloseTo(-0.0115, 6);
    }
  });
  // R2 binds dressed cats too: no point of a cat more than 1 cm below y = 0, in every pose.
  it.each(['tabby', 'digit', 'mainecoon'])('%s: every feet item stays on the ground in every pose', (breed) => {
    for (const feet of ['booties', 'goldbooties', 'sneakers', 'rainboots', 'socks', 'puddlewellies']) {
      for (const state of STATES) {
        const cat = buildCat(breed, { feet }); animateCat(cat, state, 1.3, 0, false);
        cat.updateMatrixWorld(true);
        expect(new THREE.Box3().setFromObject(cat, true).min.y / cat.scale.x, `${feet} ${state}`).toBeGreaterThanOrEqual(-0.01); // precise box
      }
    }
  });
});

describe('cat model: strong hind legs and a tail that grows out of the rump (Task 5)', () => {
  const W = (m) => { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return b.max.x - b.min.x; };
  it('a hind leg has a thick thigh, a front leg a shoulder (one limb mesh + paw each)', () => {
    const { legs } = buildCat('tabby').userData.parts;
    expect(W(legs[2].children[0])).toBeGreaterThan(0.18);   // the thigh: 2 × 0.10
    const front = W(legs[0].children[0]);                     // the shoulder: 2 × 0.085
    expect(front).toBeGreaterThanOrEqual(0.15);
    expect(front).toBeLessThanOrEqual(0.19);
    for (const leg of legs) expect(meshCount(leg)).toBe(2);   // limb + paw
  });
  it('the tail is rooted at the rump surface, not deep inside (no dorsal fin)', () => {
    const cat = buildCat('tabby'); animateCat(cat, 'follow', 0, 0, false); cat.updateMatrixWorld(true);
    const { body, tail } = cat.userData.parts;
    const c = body.getWorldPosition(new THREE.Vector3()), r = tail.getWorldPosition(new THREE.Vector3());
    const hit = surfaceHit([body], c, r);
    // 2026-11-15 (cat realism B2): the rump is now drawn out round the root in
    // a tail base (torso.js TORSO.SHAPE.tailBase, up to 5 cm of body at the
    // root). The root is where it was, within 3 cm of the rump UNDER that base
    // (the same torso without it), and no deeper under the base than its height.
    const depth = hit.distanceTo(c) - r.distanceTo(c);
    const base = TORSO.SHAPE.tailBase * TORSO.R * TORSO.SCALE[2];
    expect(depth).toBeGreaterThan(-0.03);
    expect(depth).toBeLessThan(base + 0.03);
    expect(tail.scale.x).toBe(0.85);
  });
  it('the tail is still five meshes (root, joints and tip merged in)', () => {
    expect(meshCount(buildCat('tabby').userData.parts.tail)).toBe(5);
  });
});

describe('cat model: the chest, merged with the belly and ruff, kept under the head (Task 6)', () => {
  const box = (o) => { o.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(o); };
  it('the chest and belly are one mesh, a child of the torso', () => {
    for (const b of PRESETS) {
      const { body, underside } = buildCat(b).userData.parts;
      expect(underside.parent).toBe(body);
      expect(body.children).toEqual([underside]);
    }
  });
  it('the chest bridges the head and the body', () => {
    const cat = buildCat('tabby'); animateCat(cat, 'follow', 0, 0, false);
    const { underside, head, body } = cat.userData.parts;
    expect(box(underside).intersectsBox(box(head.children[0]))).toBe(true);
    expect(box(underside).intersectsBox(box(body))).toBe(true);
  });
  it('the underside moves with the body when it naps', () => {
    const at = (s) => { const c = buildCat('tabby'); animateCat(c, s, 1, 0, false); return box(c.userData.parts.underside).min.y; };
    expect(at('nap')).toBeLessThan(at('follow') - 0.05);
  });
  it('the chest stays under the head when the torso turns cross (R4), standing and walking', () => {
    for (const b of PRESETS) for (const [t, speed] of [[1.3, 0], [0.7, 1.5]]) {
      const cat = buildCat(b); animateCat(cat, 'cross', t, speed, false); cat.updateMatrixWorld(true);
      const { underside, head } = cat.userData.parts;
      const chest = new THREE.Vector3(...underside.userData.chestCentre).applyMatrix4(underside.matrixWorld);
      expect(Math.abs(chest.x - head.getWorldPosition(new THREE.Vector3()).x), `${b} speed ${speed}`).toBeLessThan(0.02);
    }
  });
  it('the counter-yaw leaves nothing behind once the torso faces forward again', () => {
    const cat = buildCat('tabby'); animateCat(cat, 'cross', 1.3, 0, false); animateCat(cat, 'follow', 1.3, 0, false);
    const { underside } = cat.userData.parts;
    expect(underside.rotation.y).toBe(0);
    expect(underside.position.toArray()).toEqual([0, 0, 0]);
    expect(Object.is(underside.rotation.y, -0)).toBe(false);
  });
  // Re-pinned polish-catlooks Task 1 (2026-11-02): the chest is no longer one
  // solid colour (it eases into the coat at its rim, catcoat.test.js), so the
  // check is on its front: the vertex facing most along the chest's front axis.
  it("robbie's chest is white; a black cat's chest is its belly colour", () => {
    const chestFront = (b) => {
      const { body, underside: u } = buildCat(b).userData.parts;
      const pos = u.geometry.attributes.position, col = u.geometry.attributes.color, [a, z] = u.userData.ranges.chest;
      const centre = new THREE.Vector3(...u.userData.chestCentre).multiply(body.scale);
      const front = new THREE.Vector3(0, 0.15, -1).normalize(), v = new THREE.Vector3();
      let best = -2, at = a;
      for (let i = a; i < z; i++) {
        const d = v.fromBufferAttribute(pos, i).multiply(body.scale).sub(centre).normalize().dot(front);
        if (d > best) { best = d; at = i; }
      }
      return new THREE.Color(col.getX(at), col.getY(at), col.getZ(at));
    };
    expect(colourDistance(chestFront('robbie'), new THREE.Color(0xf5f5f5))).toBeLessThan(0.02);
    expect(colourDistance(chestFront('black'), new THREE.Color(0x3a3a42))).toBeLessThan(0.02);
  });
  it('final mesh ceilings, fluffy cats included', () => {
    // 2026-11-15, realism 3 (owner's picks: soft eyes, shell ears): full builds 2 fewer each (no inner-ear meshes); simple builds as they were (full - 4 now)
    const FINAL = { tabby: 29, siamese: 28, persian: 28, black: 28, calico: 29, mainecoon: 28, zeetoo: 29, robbie: 29, d2: 29, digit: 32 }; // tabby, zeetoo: +1 for the M (polish-faces)
    for (const [b, n] of Object.entries(FINAL)) {
      expect(meshCount(buildCat(b))).toBe(n);
      expect(meshCount(buildCat(b, undefined, { simple: true }))).toBe(n - 4);
    }
  });
  it('stays inside the triangle budget', () => {
    for (const b of PRESETS) {
      expect(triangles(buildCat(b))).toBeLessThanOrEqual(10350); // 2026-11-15, realism 3/A3: 9,000 -> 10,350, the owner's +15% for the detailed cat (rounder head, eyes and pads, the snout and mouth: about +860); the crowd cap stays
      expect(triangles(buildCat(b, undefined, { simple: true }))).toBeLessThanOrEqual(5500);
    }
  });
});

describe('cat model: shells take the new torso shape (Task 7)', () => {
  const shellOf = (cat, hex) => cat.userData.parts.body.children.find((m) => m !== cat.userData.parts.underside && (m.material.color.getHex() === hex || m.material.vertexColors));
  const SHELLS = [['hoodie', 0x6a4c93], ['raincoat', 0xf2c94e], ['sweater', null], ['fishermansjumper', null]];
  it.each(gridCover(PRESETS.flatMap((b) => SHELLS.map((s) => [b, ...s])), { seed: 'catmodel-shells' }))('%s %s hugs the new torso: 5 mm-4 cm outside the fur (belly side: not inside)', (breed, id, hex) => {
    const cat = buildCat(breed, { body: id }); animateCat(cat, 'follow', 0, 0, false); cat.updateMatrixWorld(true);
    const { body } = cat.userData.parts, shell = shellOf(cat, hex), c = body.getWorldPosition(new THREE.Vector3());
    const torsoOnly = body.clone(false); torsoOnly.matrixWorld.copy(body.matrixWorld);
    const p = shell.geometry.attributes.position, unit = shell.geometry.userData.unit;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(shell.matrixWorld);
      const gap = v.distanceTo(c) - surfaceHit([torsoOnly], c, v).distanceTo(c);
      if (unit[i * 3 + 1] > -0.3) { expect(gap).toBeGreaterThanOrEqual(0.005); expect(gap).toBeLessThanOrEqual(0.04); }
      else expect(gap).toBeGreaterThanOrEqual(0);
    }
  });
  it('raincoat buttons ride the coat: within 1.5 cm outside the shell in every state', () => {
    for (const breed of ['tabby', 'digit']) for (const st of STATES) {
      const cat = buildCat(breed, { body: 'raincoat' }); animateCat(cat, st, 1.3, 0, false); cat.updateMatrixWorld(true);
      const { body } = cat.userData.parts, shell = shellOf(cat, 0xf2c94e), c = body.getWorldPosition(new THREE.Vector3());
      const buttons = body.children.filter((m) => m !== shell && m !== cat.userData.parts.underside && !m.userData.hood);
      expect(buttons).toHaveLength(2);
      for (const b of buttons) {
        const bp = b.getWorldPosition(new THREE.Vector3());
        const off = bp.distanceTo(c) - surfaceHit([shell], c, bp).distanceTo(c);
        expect(off, `${breed} ${st}`).toBeGreaterThanOrEqual(-0.002); expect(off, `${breed} ${st}`).toBeLessThanOrEqual(0.015);
      }
    }
  });
  it('a sweater is one mesh now, not four', () => {
    expect(meshCount(buildCat('tabby', { body: 'sweater' })) - meshCount(buildCat('tabby'))).toBe(1);
  });
  // Accessories polish Task 3: the hood lies down on the coat behind the head
  // (backitems.js buildHood), one mesh on the body, not a ball on the cat.
  it.each(['hoodie', 'raincoat'])('%s hood lies on the coat behind the head, hung on the body', (id) => {
    const cat = buildCat('tabby', { body: id });
    const hoods = cat.userData.parts.body.children.filter((m) => m.userData.hood);
    expect(hoods).toHaveLength(1);
    expect(cat.children.some((m) => m.isMesh && m.geometry.type === 'SphereGeometry' && m.geometry.parameters.radius === 0.17)).toBe(false);
  });
});

describe('cat model: back items, neck items and collars on the new body (Task 8)', () => {
  const ACCESSORY_DELTA = JSON.parse(fs.readFileSync(new URL('./fixtures/accessory-mesh-delta.json', import.meta.url), 'utf8'));
  const COLOURS = {
    cape: [0xd8303c, 0xf2c14e], confetticape: [0x5b3fa8, 0xf5c518],
    bandana: [0x3a6ea5], necktie: [0x7a2436], bowtie: [0x2c3e6b], scarf: [0xd6602f], streamerscarf: [0xe0405a, 0xf2c14e, 0x4ec9d4, 0x8a6cf2],
    bell: [0xf2c14e], heart: [0xe0447a],
    prizerosette: [0x2f6fc0, 0x6fa6e6, 0xf5c518], // the Fairground's rosette: its disc and tails, and its gold button
    // the found neck pieces: their ring's (or knot's) plain colour; what is vertex-coloured is found by isPieceOf
    daisychain: [0x5a9a3c], gardenglovescarf: [0x6a9a4a], shellnecklace: [0x8a6a4a], neckerchief: [0xd8403a], ticketgarland: [0xf5f5f5],
    anchorcharm: [0xc8ccd4], // the Anchor Charm's silver anchor, found by isPieceOf with its id
  };
  // (a found piece is found by isPieceOf when given its id: much of it is vertex-coloured, and the
  // colours list names only its first plain material; with no colours it falls back to isPieceOf too)
  const itemMeshes = (cat, hexes, id) => {
    const byId = id && (!hexes || foundRecord(id)), out = [];
    cat.traverse((o) => { if (o.isMesh && (byId ? isPieceOf(o, id) : !o.material.vertexColors && hexes.includes(o.material.color.getHex()))) out.push(o); });
    return out;
  };
  const posed = (acc, breed = 'tabby') => { const c = buildCat(breed, acc); animateCat(c, 'follow', 0, 0, false); c.updateMatrixWorld(true); return c; };
  // Each back item (accessories polish Task 2: backitems.js) is hung on the
  // body and rests on the back: every vertex is outside the fur, the nearest
  // touches it (within 2 cm) and the item stands over 5 cm off it. catbackitems.test.js sweeps
  // them through the poses and over the coats and capes.
  it.each(['backpack', 'jetpack', 'wings'])('%s rests on the back: on the body, touching, not sinking', (id) => {
    const slot = CATALOG.accessories[id].slot, cat = posed({ [slot]: id }), { body } = cat.userData.parts;
    const c = body.getWorldPosition(new THREE.Vector3());
    const meshes = []; body.traverse((m) => { if (m.isMesh && m.userData.backItem === id) meshes.push(m); });
    expect(meshes.length).toBe(ACCESSORY_DELTA[id]);
    for (const m of meshes) {
      // (not the bounding box's centre: the straps wrap round the shoulders)
      // (the fur alone: surfaceHit would also hit the items hung on the body)
      const p = m.geometry.attributes.position, v = new THREE.Vector3(), ray = new THREE.Raycaster();
      let nearest = Infinity, farthest = -Infinity;
      for (let i = 0; i < p.count; i += 3) {
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
        const d = v.clone().sub(c).normalize();
        ray.set(c.clone().addScaledVector(d, 3), d.clone().negate());
        const out = v.distanceTo(c) - ray.intersectObject(body, false)[0].point.distanceTo(c);
        nearest = Math.min(nearest, out); farthest = Math.max(farthest, out);
      }
      expect(nearest).toBeGreaterThanOrEqual(0);                                                 // out of the fur
      expect(nearest).toBeLessThanOrEqual(0.02);                                                 // and touching it
      expect(farthest).toBeGreaterThan(0.05);                                                    // standing on it, not painted on
    }
  });
  // A cape (polish-pose Task 2) rests on the back: hung on the torso, its
  // cloth lies over the spine from the shoulders to the hips, out of the fur
  // and within 3 cm of it, and its clasp is on the body too (since the owner's
  // 2026-11-04 throat clasp: one vertex-coloured mesh with the front bands,
  // found by userData.capeClasp; catcape.test.js measures it).
  it.each(['cape', 'confetticape'])('%s rests on the back: on the torso, over the spine, touching, not sinking', (id) => {
    const cat = posed({ body: id }), { body } = cat.userData.parts;
    const [cape] = itemMeshes(cat, COLOURS[id].slice(0, 1)), clasp = body.children.find((c) => c.userData.capeClasp);
    expect(cape.parent).toBe(body);
    expect(clasp.parent).toBe(body);
    const c = body.getWorldPosition(new THREE.Vector3());
    for (const dz of [-0.15, 0, 0.15]) {
      const from = new THREE.Vector3(c.x, c.y + 2, c.z + dz), down = new THREE.Vector3(0, -1, 0);
      const onCape = new THREE.Raycaster(from, down).intersectObject(cape, false)[0];
      const onFur = new THREE.Raycaster(from, down).intersectObject(body, false)[0];
      expect(onCape, `over the spine at ${dz}`).toBeTruthy();
      const gap = onFur.distance - onCape.distance;
      expect(gap, `out of the fur at ${dz}`).toBeGreaterThan(0);
      expect(gap, `touching it at ${dz}`).toBeLessThanOrEqual(0.03);
    }
  });
  const onChest = (cat, meshes) => {
    const { body } = cat.userData.parts;
    const zs = meshes.map((m) => new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()).z);
    const ringZ = zs.reduce((a, z) => a + z, 0) / zs.length;   // a one-mesh item is never skipped
    expect(meshes.length).toBeGreaterThan(0);
    for (const m of meshes) {
      const b = new THREE.Box3().setFromObject(m), mid = b.getCenter(new THREE.Vector3());
      const hits = new THREE.Raycaster(new THREE.Vector3(mid.x, mid.y, -2), new THREE.Vector3(0, 0, 1)).intersectObjects([body], true);
      if (mid.z > ringZ + 1e-9) continue;        // a ring's far half, behind the neck, is never in front of the chest
      if (hits.length) expect(b.min.z).toBeLessThanOrEqual(hits[0].point.z - 0.005);
    }
  };
  // Tabby, and the fluffy cats (NECK_FLUFFY).
  const FOUND_NECK_IDS = ['daisychain', 'gardenglovescarf', 'shellnecklace', 'neckerchief', 'ticketgarland'];
  const CHEST_BREEDS = ['tabby', 'persian', 'mainecoon', 'd2'];
  it.each(gridCover(CHEST_BREEDS.flatMap((b) => ['bandana', 'necktie', 'bowtie', 'scarf', 'streamerscarf', 'bell', 'heart', 'prizerosette', ...FOUND_NECK_IDS, 'anchorcharm'].map((id) => [b, id])), { seed: 'catmodel-chest' }))('%s: %s lies on the chest, not inside it', (breed, id) => {
    const slot = CATALOG.accessories[id].slot, cat = posed({ [slot]: id }, breed);
    onChest(cat, itemMeshes(cat, COLOURS[id], id));
  });
  it.each(CHEST_BREEDS)('%s: the sparkle collar: its charm and front beads lie on the chest', (breed) => {
    const cat = posed({ [CATALOG.accessories.sparklecollar.slot]: 'sparklecollar' }, breed);
    onChest(cat, itemMeshes(cat, [0xf5c518]));     // beads behind the neck are skipped by onChest
  });
  // ...and stays under the chin, not across the face (fluffy cats, Task 10 fix):
  // every mesh the item adds to the head tops out below the mouth — taken as the
  // bottom of the nose, where a cat's mouth begins — and is behind the nose tip.
  // On a fluffy cat the items rest on the small bib, at a tabby's spot
  // (NECK_FLUFFY, body refinement Task 7); moving them out past the old torus
  // once put the scarf across the mouth.
  const sig = (m) => [m.geometry.type, m.material.color?.getHex(), ...m.position.toArray().map((v) => v.toFixed(5))].join();
  const addedToHead = (cat, bare) => {
    const have = new Set(); bare.userData.parts.head.traverse((o) => { if (o.isMesh) have.add(sig(o)); });
    const out = []; cat.userData.parts.head.traverse((o) => { if (o.isMesh && !have.has(sig(o))) out.push(o); });
    return out;
  };
  // The nose is tagged in model.js (userData.nose), so the lookup does not hang
  // on the head's child order.
  const noseBox = (cat) => {
    const noses = []; cat.userData.parts.head.traverse((o) => { if (o.isMesh && o.userData.nose) noses.push(o); });
    expect(noses).toHaveLength(1);
    // 2026-11-15, realism 3/A1: the nose mesh now carries the mouth line too
    // (face.js noseGeometry), which runs down the muzzle. "The nose" here is
    // still the leather: its vertices come first (geometry.userData.leather).
    const leather = noses[0].geometry.userData.leather;
    if (!leather) return new THREE.Box3().setFromObject(noses[0]); // a crowd cat's ball nose
    // Measured as the ball was (Box3.setFromObject: the part's own box, carried by its world matrix).
    noses[0].updateWorldMatrix(true, false);
    const box = new THREE.Box3(), v = new THREE.Vector3();
    for (let i = 0; i < leather.count; i++) box.expandByPoint(v.fromBufferAttribute(noses[0].geometry.attributes.position, i));
    box.applyMatrix4(noses[0].matrixWorld);
    return box;
  };
  const underChin = (bare, meshes) => {
    const nose = noseBox(bare);
    expect(meshes.length).toBeGreaterThan(0);
    for (const m of meshes) {
      const b = new THREE.Box3().setFromObject(m);
      expect(b.max.y).toBeLessThan(nose.min.y);       // below the mouth
      expect(b.min.z).toBeGreaterThan(nose.min.z);    // behind the nose tip (front is -z)
    }
  };
  it.each(gridCover(CHEST_BREEDS.flatMap((b) => ['bandana', 'necktie', 'bowtie', 'scarf', 'streamerscarf', 'bell', 'heart', 'sparklecollar', 'prizerosette', ...FOUND_NECK_IDS, 'anchorcharm'].map((id) => [b, id])), { seed: 'catmodel-chin' }))('%s: %s stays under the chin, below the mouth and behind the nose', (breed, id) => {
    const bare = posed({}, breed), cat = posed({ [CATALOG.accessories[id].slot]: id }, breed);
    underChin(bare, addedToHead(cat, bare));
  });
  // The hood is always down (accessories polish Task 3), hat or no hat, and
  // never across the face: on the posed cat every vertex of it is behind the
  // nose tip, and whatever of it comes forward of the head's centre (the
  // hoodie's drawstrings on the chest) is below the mouth.
  it.each(['tabby', 'digit', 'persian', 'mainecoon'].flatMap((b) => ['hoodie', 'raincoat'].flatMap((id) => [null, 'tophat'].map((hat) => [b, id, hat]))))('%s: the %s hood (hat %s) stays below the mouth and behind the nose', (breed, id, hat) => {
    const nose = noseBox(posed({}, breed)), cat = posed({ body: id, head: hat }, breed);
    const head = cat.userData.parts.head.getWorldPosition(new THREE.Vector3());
    const hoods = []; cat.traverse((o) => { if (o.isMesh && o.userData.hood) hoods.push(o); });
    expect(hoods).toHaveLength(1);
    const p = hoods[0].geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = hoods[0].getVertexPosition(i, new THREE.Vector3()).applyMatrix4(hoods[0].matrixWorld);
      expect(v.z).toBeGreaterThan(nose.min.z);
      if (v.z < head.z) expect(v.y).toBeLessThan(nose.min.y);
    }
  });

  // Accessories polish Task 4: the collar and the neck pieces ride the neck in
  // every pose (animator.js fitNeck), and the rings lie square to it (model.js
  // NECK_RING_TILT, NECK_RING_BACK). Walking, sitting for a pet, perched,
  // napping, grooming, cross, swiping, scared and rolling, on the cat posed as the game poses it (cat
  // frame, front is -z): every item's front-most point is behind the posed
  // nose's tip and below the posed mouth (the nose's bottom), and nothing
  // pokes forward the way a ring did when it rode the head ("a stick held in
  // the mouth": its front ran forward under the jaw, 8-14 cm out in front of
  // the chest). The ring itself stays within 6 cm of the posed chest's front
  // (the torso's front-most point), its front lower than its back. The
  // hanging pieces (bell, charms, studs, beads, bandana, tie, streamers,
  // tails) rest on the chest and are deeper than 6 cm themselves (the bell
  // alone is 7.6 cm across), so nothing of any item is more than 10 cm out.
  const NECK_STATES = [['follow', 0.4, 1.5], ['follow', 1.3, 1.5], ['follow', 2.2, 1.5], ['requestPet', 1.3, 0], ['perch', 1.3, 0], ['nap', 1.3, 0], ['groom', 1.3, 0], ['cross', 1.3, 0], ['swipe', 1.3, 0], ['scared', 1.3, 0], ['roll', 1.3, 0]];
  const NECK_IDS = ['bell', 'sparklecollar', 'studded', 'scarf', 'streamerscarf', 'bandana', 'necktie', 'bowtie', 'prizerosette'];
  const _v = new THREE.Vector3();
  const vertsOf = (meshes, fn) => { for (const m of meshes) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) fn(m.getVertexPosition(i, _v).applyMatrix4(m.matrixWorld), m); } };
  const neckReading = (breed, id, state, t, speed) => {
    const cat = buildCat(breed, { [CATALOG.accessories[id].slot]: id });
    animateCat(cat, state, t, speed, false); cat.updateMatrixWorld(true);
    const { head, body, underside } = cat.userData.parts, k = cat.scale.x;
    const items = [head.userData.collar, ...(head.userData.neckwear ?? [])].filter((o) => o?.parent === head);
    const meshes = []; for (const o of items) o.traverse((m) => { if (m.isMesh) meshes.push(m); });
    const rings = meshes.filter((m) => m.geometry.type === 'TorusGeometry');
    let chest = Infinity; vertsOf([body, underside], (v) => { chest = Math.min(chest, v.z); });
    let front = null, out = -Infinity;
    vertsOf(meshes, (v) => { if (!front || v.z < front.z) front = v.clone(); out = Math.max(out, (chest - v.z) / k); });
    const ring = rings.length ? { front: null, back: null, out: -Infinity } : null;
    vertsOf(rings, (v) => {
      if (!ring.front || v.z < ring.front.z) ring.front = v.clone();
      if (!ring.back || v.z > ring.back.z) ring.back = v.clone();
      ring.out = Math.max(ring.out, (chest - v.z) / k);
    });
    // How far the items' foremost point lies behind the nose's tip, measured along the way the
    // face points over the ground (the head's own forward, levelled). With the head straight
    // ahead that is the z measure exactly; the napping head is turned 72 degrees to the tail
    // (2026-11-17, torso.js NAP), where "in front of the nose" is no longer -z.
    const nose = noseBox(cat);
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize();
    let tip = -Infinity;
    for (const x of [nose.min.x, nose.max.x]) for (const z of [nose.min.z, nose.max.z]) tip = Math.max(tip, x * f.x + z * f.z);
    let behind = Infinity;
    vertsOf(meshes, (v) => { behind = Math.min(behind, tip - (v.x * f.x + v.z * f.z)); });
    return { nose, front, out, ring, k, behind };
  };
  it.each(gridCover(['tabby', 'digit', 'persian', 'mainecoon'].flatMap((b) => NECK_IDS.map((id) => [b, id])), { seed: 'catmodel-neck' }))('%s: the %s stays round the neck in every pose: behind the nose, below the mouth, nothing poking forward', (breed, id) => {
    for (const [state, t, speed] of NECK_STATES) {
      const at = `${state} t ${t} speed ${speed}`, r = neckReading(breed, id, state, t, speed);
      if (state === 'nap') expect(r.behind, `${at}: behind the nose`).toBeGreaterThan(0);
      else expect(r.front.z, `${at}: behind the nose`).toBeGreaterThan(r.nose.min.z);
      // 2026-11-15 (cat realism, the nap): the napping head now lies on the
      // forepaws, its mouth 2-4 cm over the ground, so nothing worn round the
      // neck can be both under the mouth and out of the ground. There the
      // pieces lie between the shoulders and the back of the head instead:
      // every one at least 10 cm behind the nose's tip (it was 0.4 cm), which
      // keeps what "below the mouth" was for (nothing held out in front like
      // a stick in the mouth); out of the ground is test/catrealposes.test.js.
      // 2026-11-17 (leftovers): measured along the way the turned face points (neckReading), still 10 cm.
      if (state === 'nap') expect(r.behind / r.k, `${at}: well behind the nose`).toBeGreaterThanOrEqual(0.10);
      else expect(r.front.y, `${at}: below the mouth`).toBeLessThan(r.nose.min.y);
      expect(r.out, `${at}: nothing more than 10 cm out in front of the chest`).toBeLessThanOrEqual(0.10);
      if (!r.ring) continue;
      expect(r.ring.out, `${at}: the ring within 6 cm of the chest's front`).toBeLessThanOrEqual(0.06);
      expect(r.ring.front.y, `${at}: the ring's front lower than its back`).toBeLessThan(r.ring.back.y);
    }
  }, 120_000);
  // Body refinement, Task 7: on a fluffy cat the neck items rest on the new
  // small bib (NECK_FLUFFY), not floating out where the torus used to be. For
  // each item mesh in front of the ring's centre (as onChest), a ray from the
  // front at its centre hits the fur at h: its front stands out of the fur
  // (min.z <= h - 0.005) and its rear comes within 2.5 cm of it, or (charms and
  // streamers hang free by design, so a tabby's own float 2-13 cm) no further
  // out than the same mesh on a tabby, whose fit was signed off (R5). Gaps are
  // compared in the cat's own units (divided by its scale).
  const fitOf = (cat, meshes) => {
    const { body } = cat.userData.parts, k = cat.scale.x;
    const zs = meshes.map((m) => new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()).z);
    const ringZ = zs.reduce((a, z) => a + z, 0) / zs.length;
    expect(meshes.length).toBeGreaterThan(0);
    const out = [];
    for (const m of meshes) {
      const b = new THREE.Box3().setFromObject(m), mid = b.getCenter(new THREE.Vector3());
      if (mid.z > ringZ + 1e-9) continue;        // a ring's far half, as onChest
      const hits = new THREE.Raycaster(new THREE.Vector3(mid.x, mid.y, -2), new THREE.Vector3(0, 0, 1)).intersectObjects([body], true);
      expect(hits.length).toBeGreaterThan(0);
      const h = hits[0].point.z;
      out.push({ rear: (h - b.max.z) / k, front: h - b.min.z });
    }
    expect(out.length).toBeGreaterThan(0);
    return out;
  };
  const NECK_ITEMS = ['bandana', 'necktie', 'bowtie', 'scarf', 'streamerscarf', 'bell', 'heart', 'sparklecollar', 'prizerosette'];
  const itemHexes = (id) => (id === 'sparklecollar' ? [0xf5c518] : COLOURS[id]);
  const dressed = (breed, id, o = {}) => { const c = buildCat(breed, { [CATALOG.accessories[id].slot]: id }, o); animateCat(c, 'follow', 0, 0, false); c.updateMatrixWorld(true); return c; };
  const FLUFFY_NECK = [['persian'], ['mainecoon'], ['d2'], ['custom fluffy', { look: { ...DEFAULT_LOOK, fur: 'fluffy' } }]];
  it.each(gridCover(FLUFFY_NECK.flatMap(([b, o]) => NECK_ITEMS.map((id) => [b, id, o])), { seed: 'catmodel-bib' }))('%s: %s rests on the bib, not floating in front of it', (label, id, o) => {
    const ref = dressed('tabby', id), tabby = fitOf(ref, itemMeshes(ref, itemHexes(id)));
    const cat = o ? dressed('tabby', id, o) : dressed(label, id), fit = fitOf(cat, itemMeshes(cat, itemHexes(id)));
    expect(fit).toHaveLength(tabby.length);
    fit.forEach(({ rear, front }, i) => {
      // With NECK_FLUFFY at {0, 0} the rear check proves little (the fluffy neck sits where the tabby's does);
      // the front >= 0.005 half is the real check.
      // (+1e-9: a streamer tail hangs clear of the bib, exactly as on a tabby)
      expect(rear, `mesh ${i}: rear floats off the fur`).toBeLessThanOrEqual(Math.max(0.025, tabby[i].rear) + 1e-9);
      expect(front, `mesh ${i}: front sunk in the fur`).toBeGreaterThanOrEqual(0.005);
    });
  });
  it("Digit's built-in tag collar: the tag lies on the chest", () => {
    const cat = buildCat('digit'); animateCat(cat, 'follow', 0, 0, false); cat.updateMatrixWorld(true);
    onChest(cat, itemMeshes(cat, [0xc8ccd4]));     // TAG_SILVER in model.js
  });
  it.each(Object.keys(ACCESSORY_DELTA))('%s adds no more meshes than before the reshape', (id) => {
    const slot = CATALOG.accessories[id].slot;
    expect(meshCount(buildCat('tabby', { [slot]: id })) - meshCount(buildCat('tabby'))).toBeLessThanOrEqual(ACCESSORY_DELTA[id]);
  });
  // kept elsewhere in this file: balloon bunch top < 1.1 and above the bare cat;
  // the head prizes are seated hats under the top hat; Digit wears exactly one collar.
});

// Body refinement, Task 6 (R9): the fluffy cat's ruff is a small bib tucked
// under the chin with a little jaw fluff and a five-point fringe, inside the
// merged underside geometry, not the old torus ("a life preserver").
describe('cat model: the ruff is a small bib (body refinement, Task 6)', () => {
  // [label, buildCat args, the style's base and belly]
  const FLUFFY_LOOK = { ...DEFAULT_LOOK, fur: 'fluffy' }, LONG_LOOK = { ...DEFAULT_LOOK, fur: 'long', coat: 'black' };
  const FLUFFY = [
    ['persian', ['persian'], { base: 0xcfcfd4, belly: 0xe8e8ec }],
    ['mainecoon', ['mainecoon'], { base: 0x7a5b3a, belly: 0xb99a72 }],
    ['d2', ['d2'], { base: 0x5a4a3a, belly: 0xf5f5f2 }],
    ['custom fluffy', ['tabby', undefined, { look: FLUFFY_LOOK }], lookToStyle(FLUFFY_LOOK)],
    ['custom long', ['tabby', undefined, { look: LONG_LOOK }], lookToStyle(LONG_LOOK)],
  ];
  const CASES = FLUFFY.flatMap(([label, args, s]) => [false, true].map((simple) => [`${label}${simple ? ' (simple)' : ''}`, args, s, simple]));
  const build = (args, simple) => buildCat(args[0], args[1], { ...(args[2] ?? {}), simple });
  // The ruff's vertices of a really-built cat, in the cat's frame (before g.scale).
  const ruffVerts = (cat) => {
    cat.updateMatrixWorld(true);
    const u = cat.userData.parts.underside, [a, z] = u.userData.ranges.ruff;
    const m = cat.matrixWorld.clone().invert().multiply(u.matrixWorld), p = u.geometry.attributes.position;
    return Array.from({ length: z - a }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, a + i).applyMatrix4(m));
  };
  const volume = (b) => { const s = b.getSize(new THREE.Vector3()); return s.x * s.y * s.z; };
  // Today's torus, turned and placed as undersideGeometry placed it (cat frame).
  const torusBox = new THREE.Box3().setFromBufferAttribute(new THREE.TorusGeometry(0.19, 0.075, 6, 12).rotateX(Math.PI / 2 - 0.35)
    .translate(0, 0.70 - 0.12, -0.40 + 0.10).attributes.position);

  it.each(CASES)('%s: a small bib, not a life preserver', (_, args, s, simple) => {
    const vs = ruffVerts(build(args, simple));
    expect(vs.length).toBeGreaterThan(0);
    const box = new THREE.Box3().setFromPoints(vs);
    expect(box.max.z).toBeLessThanOrEqual(-0.24);                    // nothing behind the neck
    expect(box.max.x - box.min.x).toBeLessThanOrEqual(0.30);
    expect(volume(box)).toBeLessThanOrEqual(0.4 * volume(torusBox));
    const g = ruffGeometry(s, simple);
    expect(g.index.count / 3).toBeLessThanOrEqual(simple ? 210 : 360);
    expect(g.attributes.uv).toBeUndefined();
  });
  // Connected pieces of a vertex range: triangles joined by shared indices or
  // by coincident positions (a cone's seam and tip are split vertices).
  const pieces = (g, [a, z]) => {
    const p = g.attributes.position, idx = g.index.array, parent = new Map();
    const find = (i) => { while (parent.get(i) !== i) i = parent.get(i); return i; };
    const join = (i, j) => { parent.set(find(i), find(j)); };
    const key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(5)).join();
    const byPos = new Map();
    for (let i = a; i < z; i++) {
      parent.set(i, i);
      const k = key(i);
      if (byPos.has(k)) join(i, byPos.get(k)); else byPos.set(k, i);
    }
    for (let t = 0; t < idx.length; t += 3) {
      if (idx[t] < a || idx[t] >= z) continue;
      join(idx[t], idx[t + 1]); join(idx[t], idx[t + 2]);
    }
    return new Set([...parent.keys()].map(find)).size;
  };
  // The jaw fluff blends the base coat into the bib (R9: lerp(base, belly,
  // JAW_MIX)), kept within JAW_CAP of the belly in linear RGB.
  const dist = (a, b) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
  it.each(CASES)('%s: the bib is the belly colour, the jaw fluff the coat blended into it, capped', (label, args, s, simple) => {
    const g = ruffGeometry(s, simple), { bib, jaw, fringe } = g.userData.parts;
    const col = g.attributes.color;
    const colour = (i) => new THREE.Color(col.getX(i), col.getY(i), col.getZ(i));
    const belly = new THREE.Color(s.belly), base = new THREE.Color(s.base);
    expect(RUFF.JAW_MIX).toBe(0.35);
    expect(RUFF.JAW_CAP).toBe(0.25);
    const half = (jaw[0] + jaw[1]) / 2;
    for (const [[a, z], want] of [[bib, belly], [fringe, belly], [[jaw[0], half], jawFluffColour(s)], [[half, jaw[1]], jawFluffColour(s)]]) {
      expect(z).toBeGreaterThan(a);
      for (let i = a; i < z; i++) expect(colourDistance(colour(i), want)).toBeLessThan(1e-6);
    }
    const j = jawFluffColour(s), raw = base.clone().lerp(belly, RUFF.JAW_MIX);
    expect(dist(j, belly), label).toBeLessThanOrEqual(RUFF.JAW_CAP + 1e-6);
    // inside the cap it is exactly the lerp; outside, it is on the cap toward it
    if (dist(raw, belly) <= RUFF.JAW_CAP) expect(colourDistance(j, raw)).toBeLessThan(1e-6);
    else expect(dist(j, belly)).toBeCloseTo(RUFF.JAW_CAP, 6);
    // it is not just the belly: the coat shows in it (unless the coat is the belly)
    if (dist(base, belly) > 1e-3) expect(dist(j, belly), label).toBeGreaterThan(0.01);
    // the reviewer's values
    const hex = (c) => `#${c.getHexString()}`;
    const want = { persian: '#d8d8dd', mainecoon: '#947653', d2: '#e4e3df' }[label.replace(' (simple)', '')];
    // (the mainecoon's lerp sits 0.25008 from its bib: the cap trims 8e-5, under a hex step)
    if (want === '#d8d8dd' || want === '#947653') expect(colourDistance(j, raw)).toBeLessThan(2e-4);
    if (want) expect(hex(j), label).toBe(want);
    // D2: white chest, dark coat; the fluff is near-white, not grey on white
    if (label.startsWith('d2')) expect(Math.min(j.r, j.g, j.b)).toBeGreaterThan(0.7);
    expect(pieces(g, fringe)).toBe(5);
    expect(pieces(g, jaw)).toBe(2);
    // and the built cat's ruff is exactly that geometry's colours
    const u = build(args, simple).userData.parts.underside, [ra, rz] = u.userData.ranges.ruff, uc = u.geometry.attributes.color;
    expect(rz - ra).toBe(col.count);
    for (let i = 0; i < col.count; i++) expect([uc.getX(ra + i), uc.getY(ra + i), uc.getZ(ra + i)]).toEqual([col.getX(i), col.getY(i), col.getZ(i)]);
  });
  // A head dropping to sniff or nap passes over the bib: no ruff vertex that is
  // outside the skull stands above the mouth line in front of the skull centre
  // (the chin always overlaps the bib, as it overlapped the torus).
  it.each(CASES.flatMap(([label, ...rest]) => ['sniff', 'nap'].map((st) => [label, st, ...rest])))('%s: a dropping head passes over it (%s)', (label, st, args, s, simple) => {
    for (const t of [0, 0.6, 1.3, 2.2, 3.7]) {
      const cat = build(args, simple); animateCat(cat, st, t, 0, false); cat.updateMatrixWorld(true);
      const { head, underside } = cat.userData.parts, skull = head.children[0];
      let nose; head.traverse((o) => { if (o.userData.nose) nose = o; });
      nose.geometry.computeBoundingBox();
      // 2026-11-15, realism 3/A1: the leather's lower edge, not the nose mesh's (which now includes the mouth line below it)
      const mouthY = nose.position.y + (nose.geometry.userData.leather?.minY ?? nose.geometry.boundingBox.min.y) * nose.scale.y;   // head-local
      const toSkull = skull.matrixWorld.clone().invert(), toHead = head.matrixWorld.clone().invert();
      const [a, z] = underside.userData.ranges.ruff, p = underside.geometry.attributes.position;
      for (let i = a; i < z; i++) {
        const w = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(underside.matrixWorld);
        if (w.clone().applyMatrix4(toSkull).length() <= SKULL_R) continue;
        const h = w.applyMatrix4(toHead);
        expect(h.z < 0 && h.y > mouthY, `${label} ${st} t ${t}: vertex ${i} at head-local ${h.toArray().map((v) => v.toFixed(3))}`).toBe(false);
      }
    }
  });
  // ...and it shows: per part, vertices outside both the chest's and the
  // skull's ellipsoids (a ruff hidden inside the chest reads as no ruff at all,
  // as R9's z -0.30 did), with the bib's front no more than 1.5 cm proud of the
  // chest (a modest bib, not a gigantic chest). The chest's ellipsoid is read
  // off the built chest's own vertices (its box: the ball's poles and equator
  // are vertices), in the underside's frame, where it is axis-aligned.
  // Measured: full 12, simple 10 (of 75). The floor leaves slack for
  // re-tessellation; 5 points must still show.
  const VISIBLE = { bib: 4, jaw: 4, fringe: 8 };
  it.each(CASES)('%s: it shows outside the chest and the skull', (label, args, s, simple) => {
    const cat = build(args, simple); animateCat(cat, 'follow', 0, 0, false); cat.updateMatrixWorld(true);
    const { underside, head } = cat.userData.parts, skull = head.children[0];
    const p = underside.geometry.attributes.position, [ra] = underside.userData.ranges.ruff, [ca, cz] = underside.userData.ranges.chest;
    const chestBox = new THREE.Box3();
    for (let i = ca; i < cz; i++) chestBox.expandByPoint(new THREE.Vector3().fromBufferAttribute(p, i));
    const c = chestBox.getCenter(new THREE.Vector3()), r = chestBox.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    const inChest = (v) => ((v.x - c.x) / r.x) ** 2 + ((v.y - c.y) / r.y) ** 2 + ((v.z - c.z) / r.z) ** 2 <= 1;
    const toSkull = skull.matrixWorld.clone().invert().multiply(underside.matrixWorld);
    const toCat = cat.matrixWorld.clone().invert().multiply(underside.matrixWorld);
    const { parts } = ruffGeometry(s, simple).userData;
    for (const [k, [a, z]] of Object.entries(parts)) {
      let shown = 0, proud = 0;
      for (let i = ra + a; i < ra + z; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(p, i);
        if (inChest(v) || v.clone().applyMatrix4(toSkull).length() <= SKULL_R) continue;
        shown++;
        const q = 1 - ((v.x - c.x) / r.x) ** 2 - ((v.y - c.y) / r.y) ** 2;
        if (k === 'bib' && q > 0 && v.z < c.z) {
          const front = new THREE.Vector3(v.x, v.y, c.z - r.z * Math.sqrt(q)).applyMatrix4(toCat);
          proud = Math.max(proud, front.distanceTo(v.clone().applyMatrix4(toCat)));
        }
      }
      expect(shown, `${label}: ${k} vertices outside the chest and skull`).toBeGreaterThanOrEqual(VISIBLE[k]);
      if (k === 'bib') expect(proud, `${label}: the bib stands out of the chest`).toBeLessThanOrEqual(0.015);
    }
  });
  // Task 10 fix: the fringe's five points are soft and blunt, their open bases
  // buried in the bib (or the chest or belly) and their tips below the bib's
  // edge. "Buried" is tested against the real merged underside mesh: a base
  // vertex must lie inside one of its faceted solids (belly, chest, bib) by a
  // ray cast against that solid's triangles (an odd number of crossings), not
  // inside an analytic ellipsoid, which the bib's flat facets sag inside.
  const RAY = new THREE.Vector3(0.5774, 0.5, 0.6446).normalize();
  const rayHits = (o, pos, idx, tris) => {
    let n = 0;
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), pv = new THREE.Vector3(), tv = new THREE.Vector3(), qv = new THREE.Vector3();
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (const t of tris) {
      A.fromBufferAttribute(pos, idx[t]); B.fromBufferAttribute(pos, idx[t + 1]); C.fromBufferAttribute(pos, idx[t + 2]);
      e1.subVectors(B, A); e2.subVectors(C, A);
      pv.crossVectors(RAY, e2);
      const det = e1.dot(pv);
      if (Math.abs(det) < 1e-14) continue;
      tv.subVectors(o, A);
      const u = tv.dot(pv) / det;
      if (u < 0 || u > 1) continue;
      qv.crossVectors(tv, e1);
      const v = RAY.dot(qv) / det;
      if (v < 0 || u + v > 1) continue;
      if (e2.dot(qv) / det > 0) n++;
    }
    return n;
  };
  it.each(CASES)('%s: five soft points along the bib\'s edge, their bases buried', (label, args, s, simple) => {
    const g = ruffGeometry(s, simple), p = g.attributes.position;
    const { BIB, AT, FRINGE } = RUFF;
    const bc = BIB.OFF.map((o, i) => AT[i] + o), br = BIB.SCALE.map((k) => k * BIB.R);
    expect(g.userData.fringeBases).toHaveLength(5);
    // the real merged underside: each solid's own triangles (a solid's triangles
    // only join its own vertex range)
    const u = build(args, simple).userData.parts.underside, up = u.geometry.attributes.position, idx = u.geometry.index.array;
    const { ranges } = u.userData, [ra] = ranges.ruff;
    const bibRange = [ra + g.userData.parts.bib[0], ra + g.userData.parts.bib[1]];
    const solids = [ranges.belly, ranges.chest, bibRange].map(([a, z]) => {
      const tris = [];
      for (let t = 0; t < idx.length; t += 3) if (idx[t] >= a && idx[t] < z) tris.push(t);
      return tris;
    });
    expect(solids.every((s2) => s2.length > 0)).toBe(true);
    const [fa, fz] = g.userData.parts.fringe, per = (fz - fa) / 5;
    const o = new THREE.Vector3();
    for (const [k, [from, n]] of g.userData.fringeBases.entries()) {
      for (let i = from; i < from + n; i++) {
        o.fromBufferAttribute(up, ra + i);
        const inside = solids.some((tris) => rayHits(o, up, idx, tris) % 2 === 1);
        expect(inside, `${label}: point ${k} base vertex ${i} is outside every solid`).toBe(true);
      }
      // the tip: 5 mm or more below the bib's lower edge at its x, and blunt:
      // the ring next to it is at least half the point's width
      let tip = null;
      for (let i = fa + k * per; i < fa + (k + 1) * per; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(p, i);
        if (!tip || v.y < tip.y) tip = v;
      }
      const dx = (tip.x - bc[0]) / br[0];
      expect(bc[1] - br[1] * Math.sqrt(Math.max(0, 1 - dx * dx)) - tip.y, `${label}: point ${k} shows below the bib`).toBeGreaterThanOrEqual(0.005);
    }
    expect(FRINGE.KNEE[1]).toBeGreaterThanOrEqual(0.5);
  });
  it('short-haired cats have none', () => {
    for (const cat of [buildCat('tabby'), buildCat('robbie'), buildCat('digit'), buildCat('tabby', undefined, { look: DEFAULT_LOOK })]) {
      expect(cat.userData.parts.underside.userData.ranges.ruff).toBeUndefined();
    }
  });
});

it('the camera looks inside the head: between its centre and its top (tabby, follow, world)', () => {
  const cat = buildCat('tabby');
  animateCat(cat, 'follow', 1.3, 0, false);
  cat.updateMatrixWorld(true);
  const head = new THREE.Box3().setFromObject(cat.userData.parts.head, true);
  const centre = (head.min.y + head.max.y) / 2;
  expect(CAT_LOOK_Y * cat.scale.y).toBeGreaterThanOrEqual(centre);
  expect(CAT_LOOK_Y * cat.scale.y).toBeLessThanOrEqual(head.max.y);
});

// Clan Life Part 1, Task 3: buildCat takes a whole STYLE row (opts.style), so a
// clan cat wears its clan's palette while its breed only picks the eyes.
describe('buildCat with opts.style (a clan coat)', () => {
  const meshesOf = (c) => { let n = 0; c.traverse((o) => { if (o.isMesh) n++; }); return n; };
  const torsoColours = (cat) => {
    const geo = cat.userData.parts.body.geometry, col = geo.attributes.color;
    const out = [];
    // 2026-11-15 (cat realism B7): the torso's own vertices; the fur tufts that
    // follow them (tufts.js) wear the coat where each lock lies, not where a
    // torso vertex is, and have their own colour tests (cattufts.test.js).
    const count = geo.userData.tufts?.start ?? col.count;
    for (let i = 0; i < count; i++) out.push(new THREE.Color(col.getX(i), col.getY(i), col.getZ(i)));
    return out;
  };

  // cat-beauty A4 (2026-11-11): the row's base under the baked fur shade
  // (coat.js furShade), vertex by vertex.
  it('paints the torso from the row (under the baked fur shade), not from the breed', async () => {
    const { CLAN_COATS } = await import('../src/clancast.js');
    const { furShade, furDetail } = await import('../src/cat/coat.js');
    const row = CLAN_COATS.river[0];
    const want = new THREE.Color(row.base), belly = new THREE.Color(row.belly);
    const built = buildCat('tabby', undefined, { simple: true, style: row });
    const unit = built.userData.parts.body.geometry.userData.unit;
    const clan = torsoColours(built);
    expect(clan.length).toBeGreaterThan(100);
    // 2026-11-15 (cat realism A5): the row's base fur with the coat detail every coat now has (the row's own belly underneath, a darker back line)
    clan.forEach((c, i) => { const u = [unit[i * 3], unit[i * 3 + 1], unit[i * 3 + 2]]; expect(colourDistance(c, furDetail(want.clone(), belly, u).multiplyScalar(furShade(...u)))).toBeLessThan(1e-6); });
    const tabby = torsoColours(buildCat('tabby', undefined, { simple: true }));
    expect(tabby.some((c) => colourDistance(c, want) > 0.01)).toBe(true);
  });

  it('never reads the breed\'s own row when a style is given', async () => {
    const { CLAN_COATS } = await import('../src/clancast.js');
    expect(() => buildCat('not-a-breed', undefined, { simple: true })).toThrow();
    const cat = buildCat('not-a-breed', undefined, { simple: true, style: CLAN_COATS.woods[0] });
    expect(cat.userData.parts.body).toBeTruthy();
  });

  it('every clan coat builds, simple and full, at no more meshes than a stray', async () => {
    const { CLAN_COATS } = await import('../src/clancast.js');
    for (const [clan, rows] of Object.entries(CLAN_COATS)) {
      for (const [i, row] of rows.entries()) {
        expect(() => buildCat(row.eyes, undefined, { style: row }), `${clan}[${i}] full`).not.toThrow();
        const simple = buildCat(row.eyes, undefined, { simple: true, style: row });
        // 25 is the calico's simple count (tabby, persian and black are 24).
        expect(meshesOf(simple), `${clan}[${i}] simple`).toBeLessThanOrEqual(25);
      }
    }
  });

  it('with no style the group carries exactly today\'s userData keys', () => {
    expect(Object.keys(buildCat('tabby', undefined, { simple: true }).userData).sort())
      .toEqual(['base', 'breed', 'noMerge', 'parts']);
    expect(Object.keys(buildCat('calico').userData).sort()).toEqual(['base', 'breed', 'noMerge', 'parts']);
  });
});

// Polish pass 1a, Task 5 (2026-11-02): the cat from behind. The walk camera
// sees the cat from behind ~90% of the time, and from there it read as a plain
// lump: whiskers bunched into a white bar poking past the head like a bone, a
// smooth ball of a head, a horn-like tail with a dark spike, and (from the side)
// the far eye's pupil and shine poking out of the head's outline.
describe('cat model: the cat reads from behind (polish 1a, Task 5)', () => {
  // The skull's silhouette from behind, head space: its half-width at height y.
  const skullHalfWidth = (y) => SKULL.R * SKULL.SCALE[0] * Math.sqrt(Math.max(0, 1 - (y / (SKULL.R * SKULL.SCALE[1])) ** 2));
  // 2026-11-15, realism 3/A6: the whiskers are ONE LineSegments (they were six
  // Lines): four curved whiskers a side from the pad and two short ones over
  // each eye, 4 segments each (face.js WHISKERS). Each whisker's root and tip
  // are its first and last points; the same checks as before on each.
  const whiskerEnds = (cat) => {
    const [w] = cat.userData.parts.whiskers, p = w.geometry.attributes.position, per = WHISKERS.seg * 2, out = [];
    for (let i = 0; i < p.count; i += per) {
      const inner = new THREE.Vector3().fromBufferAttribute(p, i), outer = new THREE.Vector3().fromBufferAttribute(p, i + per - 1);
      const all = Array.from({ length: per }, (_, k) => new THREE.Vector3().fromBufferAttribute(p, i + k));
      out.push({ inner, outer, all, w });
    }
    return out;
  };

  it('whiskers end near the head and sweep forward, faint; one draw call (tabby, digit)', () => {
    for (const breed of ['tabby', 'digit']) {
      const cat = buildCat(breed), ends = whiskerEnds(cat);
      expect(cat.userData.parts.whiskers).toHaveLength(1);
      expect(cat.userData.parts.whiskers[0].isLineSegments).toBe(true);
      expect(ends).toHaveLength(2 * (WHISKERS.pad.length + WHISKERS.brow.length));
      for (const { outer, inner, all, w } of ends) {
        // whiskers are head children at the head's origin: geometry is head space
        expect(w.parent).toBe(cat.userData.parts.head);
        expect(w.position.toArray()).toEqual([0, 0, 0]);
        // From behind they end within 4 cm of the skull's outline at their height (every point of the curve)...
        for (const q of all) expect(Math.abs(q.x), `${breed} whisker reach`).toBeLessThanOrEqual(skullHalfWidth(q.y) + 0.04);
        // ...and run forward from the root (front is -z), so the head hides most of them.
        expect(outer.z, `${breed} whisker sweep`).toBeLessThan(inner.z);
        expect(Math.abs(outer.x), `${breed} whisker runs outward`).toBeGreaterThan(Math.abs(inner.x));
        expect(w.material.opacity).toBeLessThanOrEqual(0.5);
      }
    }
    expect(buildCat('tabby', undefined, { simple: true }).userData.parts.whiskers).toHaveLength(0);
  });

  // Each link's radius at its start and end, read off the built geometry (the
  // links run along +z from their pivot; the root ball, joints and tip are
  // spheres merged in, so they are measured too).
  const tailRadii = (cat) => {
    const L = 0.14; // TAIL.LINK
    const rho = (m, at) => {
      const p = m.geometry.attributes.position; let r = 0;
      for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) - at) < 1e-6) r = Math.max(r, Math.hypot(p.getX(i), p.getY(i)));
      return r;
    };
    const links = cat.userData.parts.tailPivots.map((pv) => pv.children.find((o) => o.isMesh));
    return [rho(links[0], 0), ...links.map((m) => rho(m, L))];
  };

  // polish-tails (2026-11-03): the Persian was the third breed here; it now
  // has a plume, fullest at 40% of the tail (test/catmodel.test.js), so the
  // even taper is held on D2 instead (fluffy, but her tail is kept as signed
  // off) and the Persian's plume gets its own shape check below.
  it('the tail tapers evenly from root to a rounded tip: no bulb, no spike', () => {
    for (const breed of ['tabby', 'digit', 'd2']) for (const simple of [false, true]) {
      const r = tailRadii(buildCat(breed, undefined, { simple }));
      const drops = r.slice(1).map((v, i) => r[i] - v);
      for (const d of drops) expect(d, `${breed} ${simple}: radii ${r}`).toBeGreaterThan(0); // never wider than the link before
      expect(Math.max(...drops), `${breed}: an even taper, radii ${r}`).toBeLessThanOrEqual(1.5 * Math.min(...drops));
      expect(r[5], `${breed}: a rounded tip, not the old 6 mm spike`).toBeGreaterThanOrEqual(0.012);
    }
  });

  it('a plume swells to its fullest at 40% and then narrows all the way to a rounded tip', () => {
    for (const breed of ['persian', 'mainecoon']) for (const simple of [false, true]) {
      const r = tailRadii(buildCat(breed, undefined, { simple }));
      expect(r.indexOf(Math.max(...r)), `${breed} ${simple}: radii ${r}`).toBe(2);
      for (let i = 3; i < r.length; i++) expect(r[i], `${breed} ${simple}: radii ${r}`).toBeLessThan(r[i - 1]); // no bulb past the middle
      expect(r[5], `${breed}: a rounded tip, not a spike`).toBeGreaterThanOrEqual(0.012);
      expect(r[5], `${breed}: a tip, not a club`).toBeLessThanOrEqual(0.4 * r[2]);
    }
  });

  // A vertex's colour as drawn: the material colour, times the vertex colour on
  // a vertex-coloured material.
  const drawn = (m, i) => {
    const c = m.material.color.clone();
    const col = m.material.vertexColors ? m.geometry.attributes.color : null;
    if (col) c.multiply(new THREE.Color(col.getX(i), col.getY(i), col.getZ(i)));
    return c;
  };

  // cat-beauty (2026-11-11, owner's sign-off): the tabby's full build rings
  // links 1-2 (A3) and the Siamese's tail is the point colour all along (A2),
  // pinned in the two tests after this one; Digit (a family cat, drawn from
  // photos) and the tabby's simple build keep the plain tail with a dark last third.
  it("a dark-tipped tail is dark over its last third only (digit, digit and tabby simple)", () => {
    const L = 0.14;
    for (const [breed, base, tip, simple] of [['digit', 0x7a6248, 0x2a2018, false], ['digit', 0x7a6248, 0x2a2018, true], ['tabby', 0x9c7a4f, 0x6f5636, true]]) {
      const links = buildCat(breed, undefined, { simple }).userData.parts.tailPivots.map((pv) => pv.children.find((o) => o.isMesh));
      let nBase = 0, nTip = 0;
      links.forEach((m, k) => {
        const p = m.geometry.attributes.position;
        // 2026-11-16 (cat realism B11): a crowd cat's root link now wears the rump's painted colour
        // at its root and eases into the tail's (as a full build's has since 2026-11-15;
        // catrealposes.test.js holds it), so link 0 of a non-family cat is not checked here.
        // 2026-11-17 (leftovers): a family cat's root link wears it too, so link 0 is checked on no cat here.
        if (k === 0) return;
        for (let i = 0; i < p.count; i++) {
          const u = (k * L + Math.min(L, Math.max(0, p.getZ(i)))) / (5 * L);
          if (u <= 0.6 + 1e-9) { expect(colourDistance(drawn(m, i), new THREE.Color(base)), `${breed} link ${k} u ${u}`).toBeLessThan(1e-6); nBase++; }
          if (u >= 2 / 3 - 1e-9) { expect(colourDistance(drawn(m, i), new THREE.Color(tip)), `${breed} link ${k} u ${u}`).toBeLessThan(1e-6); nTip++; }
        }
      });
      expect(nBase).toBeGreaterThan(100);
      expect(nTip).toBeGreaterThan(50);
    }
  });

  it("a tabby's full-build tail is ringed: link 0 plain, one ring on each of links 1-2, then the dark last third", () => {
    const L = 0.14, base = new THREE.Color(0x9c7a4f), tip = new THREE.Color(0x6f5636);
    const ring = base.clone().lerp(tip, 0.8); // the ring's solid middle: 0.8 of the way to the stripe colour
    const links = buildCat('tabby').userData.parts.tailPivots.map((pv) => pv.children.find((o) => o.isMesh));
    let nRing = 0, nPlain = 0, nTip = 0;
    links.forEach((m, k) => {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const c = drawn(m, i), v = p.getZ(i) / L, u = (k * L + Math.min(L, Math.max(0, p.getZ(i)))) / (5 * L);
        // 2026-11-15 (cat realism, the tail's root): link 0 is no longer one
        // plain colour. Its root ball wears the rump's own painted colour (so
        // it does not show as a disc from behind) and it eases to the plain
        // coat by its far end, where it meets link 1.
        if (k === 0 && v >= 1 - 1e-6) expect(colourDistance(c, base), `link 0 v ${v}`).toBeLessThan(1e-6);
        if (k === 0 && v <= 1e-6) expect(colourDistance(c, base), `link 0 v ${v}: the rump's colour`).toBeGreaterThan(0.01);
        if (k === 1 || k === 2) {
          // every vertex lies on the base-to-ring line, ...
          const t = (c.r - base.r) / (tip.r - base.r);
          expect(t, `link ${k} v ${v}`).toBeGreaterThanOrEqual(-1e-6);
          expect(t, `link ${k} v ${v}`).toBeLessThanOrEqual(0.8 + 1e-6);
          expect(colourDistance(c, base.clone().lerp(tip, t)), `link ${k} v ${v}`).toBeLessThan(1e-6);
          // ... solid ring in the link's middle, plain coat at both its ends
          if (Math.abs(v - 0.5) <= 0.17) { expect(colourDistance(c, ring), `link ${k} v ${v}`).toBeLessThan(1e-6); nRing++; }
          if (Math.abs(v - 0.5) >= 0.37) { expect(colourDistance(c, base), `link ${k} v ${v}`).toBeLessThan(1e-6); nPlain++; }
        }
        if (u >= 2 / 3 - 1e-9) { expect(colourDistance(c, tip), `link ${k} u ${u}`).toBeLessThan(1e-6); nTip++; }
      }
    });
    expect(nRing).toBeGreaterThan(40);
    expect(nPlain).toBeGreaterThan(40);
    expect(nTip).toBeGreaterThan(50);
  });

  it('a pointed tail is the point colour all along (siamese, full and simple)', () => {
    const tip = new THREE.Color(0x4a3b32);
    for (const simple of [false, true]) {
      const links = buildCat('siamese', undefined, { simple }).userData.parts.tailPivots.map((pv) => pv.children.find((o) => o.isMesh));
      expect(links).toHaveLength(5);
      let n = 0;
      links.forEach((m, k) => {
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          // 2026-11-17 (leftovers): the root link comes out of the pale rump in the rump's own
          // painted colour (it showed as a dark disc from behind) and is the point colour from
          // 0.6 of its length on (model.js TAIL_ROOT_EASE; catrealposes.test.js holds the root).
          if (k === 0 && p.getZ(i) < 0.6 * 0.14 - 1e-9) continue;
          expect(colourDistance(drawn(m, i), tip), `siamese ${simple} link ${k}`).toBeLessThan(1e-6); n++;
        }
      });
      expect(n).toBeGreaterThan(150);
    }
  });

  it('the backs of the ears are darker than their fronts, so the ears read from behind', () => {
    const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    for (const breed of ['tabby', 'digit', 'black']) for (const simple of [false, true]) {
      const { earL, earR } = buildCat(breed, undefined, { simple }).userData.parts;
      for (const ear of [earL, earR]) {
        const n = ear.geometry.attributes.normal, back = [], front = [];
        for (let i = 0; i < n.count; i++) {
          if (n.getZ(i) > 0.5) back.push(lum(drawn(ear, i)));
          if (n.getZ(i) < -0.5) front.push(lum(drawn(ear, i)));
        }
        const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
        expect(back.length).toBeGreaterThan(0);
        expect(mean(back), `${breed} ${simple}`).toBeLessThanOrEqual(0.85 * mean(front));
      }
    }
  });

  it('head stripes run back over the crown to the back of the head (digit, d2, a striped custom cat), at no extra mesh', () => {
    const cases = [['digit', {}], ['d2', {}], ['custom', { look: { ...DEFAULT_LOOK, pattern: 'stripes' } }]];
    for (const [breed, o] of cases) for (const simple of [false, true]) {
      const cat = buildCat(breed === 'custom' ? 'tabby' : breed, undefined, { ...o, simple });
      const skull = cat.userData.parts.head.children[0];
      const marks = skull.children.filter((m) => m.isMesh);
      expect(marks.length, `${breed} ${simple}`).toBeGreaterThan(0);
      let back = -Infinity, top = -Infinity;
      for (const m of marks) {
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) { back = Math.max(back, p.getZ(i)); top = Math.max(top, p.getY(i)); }
      }
      const r = SKULL_R * PATCH_LIFT;
      expect(back / r, `${breed} ${simple}: the stripes reach the back`).toBeGreaterThanOrEqual(0.85);
      expect(top / r, `${breed} ${simple}: over the crown`).toBeGreaterThanOrEqual(0.95);
    }
  });

  // How far a mesh pokes out of the skull's outline when seen along `dir`
  // (world): the most any vertex's line of sight passes outside the skull
  // ellipsoid, in metres (<= 0: hidden behind or inside the outline).
  const poke = (skull, mesh, dir) => {
    const inv = skull.matrixWorld.clone().invert();
    const e = dir.clone().applyMatrix3(new THREE.Matrix3().setFromMatrix4(inv)).divideScalar(SKULL_R).normalize();
    const p = mesh.geometry.attributes.position; let worst = -Infinity;
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld).applyMatrix4(inv).divideScalar(SKULL_R);
      worst = Math.max(worst, v.addScaledVector(e, -v.dot(e)).length() - 1);
    }
    return worst * SKULL_R * skull.getWorldScale(new THREE.Vector3()).x;
  };
  // 2026-11-15, realism 3 (owner's picks: soft eyes, shell ears): the eye, pupil and shine are found by their tags (the eye is a lens, no longer the 0.036 ball)
  const eyeParts = (head, side) => ['eye', 'pupil', 'shine'].map((tag) => head.children.find((m) => m.isMesh && m.userData[tag] && Math.sign(m.position.x) === side));

  it('from the side, the far eye (eye, pupil, shine) stays inside the head outline, standing and stalking', () => {
    for (const breed of ['tabby', 'digit']) for (const state of ['follow', 'stalk']) {
      const cat = buildCat(breed); animateCat(cat, state, 1.3, 0, false); cat.updateMatrixWorld(true);
      const { head } = cat.userData.parts, skull = head.children[0];
      const far = eyeParts(head, -1); // seen from +x, the cat's left (-x) eye is the far one
      expect(far.every(Boolean)).toBe(true);
      for (const yaw of [0, 10, 20, 30]) for (const up of [0, 0.12]) {
        const a = (yaw * Math.PI) / 180, dir = new THREE.Vector3(Math.cos(a), up, Math.sin(a)); // from the side, round toward the rear
        for (const m of far) expect(poke(skull, m, dir), `${breed} ${state} yaw ${yaw} up ${up} ${m.userData.eye ? 'eye' : m.userData.pupil ? 'pupil' : 'shine'}`).toBeLessThanOrEqual(0.001);
      }
    }
  });

  // 2026-11-15, realism 3 (owner's picks: soft eyes, shell ears): the soft eye is a lens set INTO the face, so it no longer stands 5 mm
  // proud of the skull as the ball did (that was the audit's "eyes bulge like
  // lenses"). What must still hold: it is in front of the skull, not sunk under
  // it, the pupil is proud of the lens and the catchlight of the lens under it.
  // Measured out of the face along the eye's own facing, from the eye's centre.
  it('the eyes lie on the face: the lens just proud of the skull, the pupil and catchlight proud of the lens', () => {
    const head = buildCat('tabby').userData.parts.head;
    for (const side of [-1, 1]) {
      const [eye, pupil, shine] = eyeParts(head, side);
      const out = new THREE.Vector3(0, 0, -1).applyQuaternion(eye.quaternion);
      const front = (m) => { m.updateMatrix(); const p = m.geometry.attributes.position; let f = -Infinity; for (let i = 0; i < p.count; i++) f = Math.max(f, new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrix).sub(eye.position).dot(out)); return f; };
      // the eye's centre is on the skull ellipsoid
      const [ax, ay, az] = SKULL.SCALE.map((s) => s * SKULL_R);
      expect((eye.position.x / ax) ** 2 + (eye.position.y / ay) ** 2 + (eye.position.z / az) ** 2).toBeCloseTo(1, 6);
      expect(front(eye)).toBeGreaterThanOrEqual(0.003);
      expect(front(eye)).toBeLessThanOrEqual(0.006);
      expect(front(pupil)).toBeGreaterThanOrEqual(front(eye) + 0.001);
      expect(front(shine)).toBeGreaterThanOrEqual(front(eye) + 0.002);
    }
  });
});

// ---- Folded from test/catmodel.test.js (test diet step 5, docs/test-diet.md), whole. ----
{
// polish-tails (2026-11-03), Task 1: long-furred cats get a plume tail. The
// Persian's and Maine Coon's tails were thin smooth tapers (rat tails); a
// plume is thicker all along, widest around 40% of its length, and tapers to
// a soft rounded tip. Other fluffy cats get half of it; short coats and D2
// (signed off from photos) keep today's tail exactly.

// Every link mesh is built in its pivot's frame, running along +z from the
// pivot, so a vertex's radius about the link's own axis is hypot(x, y). The
// tail's scale (TAIL.SCALE, then the cat's scale) is uniform, so ratios
// between cats are the same in the cat frame divided by cat.scale.
const linkGeo = (cat, i) => cat.userData.parts.tailPivots[i].children[0].geometry;
const maxRadius = (geo, keep = () => true) => {
  const p = geo.attributes.position;
  let r = 0;
  // 2026-11-15 (cat realism B7): the link's own tube and balls; the fur locks
  // that follow them in the geometry (tufts.js) are not the tail's radius.
  const count = geo.userData.tufts?.start ?? p.count;
  for (let k = 0; k < count; k++) if (keep(p.getZ(k))) r = Math.max(r, Math.hypot(p.getX(k), p.getY(k)));
  return r;
};
// the tip link's radius at its far end (the end ring and the tip ball's equator)
const endRadius = (geo) => maxRadius(geo, (z) => Math.abs(z - TAIL.LINK) < 1e-6);
const tailVerts = (cat) => cat.userData.parts.tailPivots.map((p) => Array.from(p.children[0].geometry.attributes.position.array));

const BUILDS = [{ simple: false }, { simple: true }];

describe('plume tails (polish-tails Task 1)', () => {
  it('tailRadius: no plume is today\'s tailR; a full plume follows the PLUME knots', () => {
    for (let k = 0; k <= 20; k++) {
      const u = k / 20;
      expect(tailRadius(u)).toBe(tailR(u));
      expect(tailRadius(u, 0)).toBe(tailR(u));
    }
    PLUME.forEach((r, k) => expect(tailRadius(k / (PLUME.length - 1), 1)).toBeCloseTo(r, 12));
    // widest around 40% of the length, and a soft tip narrower than the middle
    const widest = PLUME.indexOf(Math.max(...PLUME)) / (PLUME.length - 1);
    expect(widest).toBeGreaterThanOrEqual(0.3);
    expect(widest).toBeLessThanOrEqual(0.5);
    expect(PLUME[PLUME.length - 1]).toBeLessThan(0.5 * Math.max(...PLUME));
  });

  it('the Persian and Maine Coon tails are plumes: full in the middle, tapering to the tip', () => {
    for (const opts of BUILDS) {
      const tabby2 = maxRadius(linkGeo(buildCat('tabby', undefined, opts), 2));
      for (const breed of ['persian', 'mainecoon']) {
        const cat = buildCat(breed, undefined, opts);
        const r2 = maxRadius(linkGeo(cat, 2));
        expect(r2, `${breed} simple ${opts.simple}: link 2 vs tabby`).toBeGreaterThanOrEqual(1.6 * tabby2);
        expect(endRadius(linkGeo(cat, 4)), `${breed} simple ${opts.simple}: tip end vs link 2`).toBeLessThanOrEqual(0.6 * r2);
      }
    }
  }, 120_000);

  it('the builder\'s long fur is plumed like the Persian; fluffy fur gets a plume in between', () => {
    const r2 = (cat) => maxRadius(linkGeo(cat, 2));
    const long = r2(buildCat('tabby', undefined, { style: lookToStyle({ ...DEFAULT_LOOK, fur: 'long' }) }));
    const fluffy = r2(buildCat('tabby', undefined, { style: lookToStyle({ ...DEFAULT_LOOK, fur: 'fluffy' }) }));
    const short = r2(buildCat('tabby', undefined, { style: lookToStyle({ ...DEFAULT_LOOK, fur: 'short' }) }));
    expect(long).toBeCloseTo(r2(buildCat('persian')), 6);
    expect(fluffy).toBeGreaterThan(short * 1.2);
    expect(fluffy).toBeLessThan(long * 0.9);
  }, 120_000);

  // For tabby, digit and siamese this pins the default (no plume) only; the
  // real guard on their old tail is catgolden.json, unchanged for them.
  it('short-haired cats and D2 keep today\'s tail, vertex for vertex', () => {
    expect(catStyle('d2').tailPlume).toBe(0);
    for (const opts of BUILDS) for (const breed of ['tabby', 'd2', 'digit', 'siamese']) {
      const plain = buildCat(breed, undefined, { ...opts, style: { ...catStyle(breed), tailPlume: 0 } });
      expect(tailVerts(buildCat(breed, undefined, opts)), `${breed} simple ${opts.simple}`).toEqual(tailVerts(plain));
    }
  }, 120_000);

  it('Hagrid ignores tailPlume (a hen has no plume)', () => {
    const verts = (cat) => {
      const out = [];
      cat.userData.parts.tail.traverse((o) => { if (o.isMesh) out.push(Array.from(o.geometry.attributes.position.array)); });
      return out;
    };
    expect(verts(buildCat('hagrid', undefined, { style: { tailPlume: 1 } }))).toEqual(verts(buildCat('hagrid')));
  });
});
}

// ---- Folded from test/catmodel.test.js (test diet step 5, docs/test-diet.md), whole. ----
{
// polish-catlooks (2026-11-02), Task 3: glasses that read. Thick frames, a
// faint tinted lens, a small white glint, fitted per head: forward on a cat,
// out of the skull over each of Hagrid's side-set eyes, a bridge that arcs
// over his beak's root.

const BARE = { collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null };
const PARTS = ['frames', 'lenses', 'glints'];

const headOf = (breed, face) => buildCat(breed, { ...BARE, face }).userData.parts.head;
const partsOf = (head) => Object.fromEntries(PARTS.map((k) => [k, head.children.find((o) => o.userData.glassesPart === k)]));

// A mesh's vertices in head space (glasses parts hang straight off the head).
function verts(mesh, range) {
  mesh.updateMatrix();
  const p = mesh.geometry.attributes.position, out = [];
  const [s, n] = range ?? [0, p.count];
  for (let i = s; i < s + n; i++) out.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(mesh.matrix));
  return out;
}
// Welded (deduplicated) points, so a torus's seam rows do not bias a mean.
function weld(pts) {
  const m = new Map();
  for (const v of pts) m.set(v.toArray().map((x) => x.toFixed(5)).join(','), v);
  return [...m.values()];
}
const mean = (pts) => pts.reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(1 / pts.length);
// The plane normal of a ring of points: the covariance's least eigenvector
// (power iteration on trace·I − C).
function ringAxis(pts) {
  const c = mean(pts), C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const v of pts) {
    const d = v.clone().sub(c).toArray();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += d[i] * d[j];
  }
  const tr = C[0][0] + C[1][1] + C[2][2];
  let a = new THREE.Vector3(0.3, 0.2, 0.9).normalize();
  for (let k = 0; k < 200; k++) {
    const x = a.toArray();
    const y = [0, 1, 2].map((i) => tr * x[i] - (C[i][0] * x[0] + C[i][1] * x[1] + C[i][2] * x[2]));
    a = new THREE.Vector3(...y).normalize();
  }
  return a;
}
// How far a point sits inside an origin-centred ellipsoid (0 when outside).
function depthIn(v, [ax, ay, az], c = [0, 0, 0]) {
  const d = v.clone().sub(new THREE.Vector3(...c));
  const f = Math.hypot(d.x / ax, d.y / ay, d.z / az);
  return f >= 1 ? 0 : d.length() * (1 / f - 1);
}
const henNormal = (side) => {
  const [ax, ay, az] = HEN_SKULL;
  return new THREE.Vector3(side * 0.09 / (ax * ax), 0.03 / (ay * ay), -0.1 / (az * az)).normalize();
};
// Inside a closed mesh: odd crossings along two directions.
function insideMesh(mesh, p) {
  const rc = new THREE.Raycaster();
  return [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.3, 0.2, -1).normalize()].every((dir) => {
    rc.set(p, dir);
    return rc.intersectObject(mesh, false).length % 2 === 1;
  });
}

describe('glasses that read (polish-catlooks Task 3)', () => {
  it('glasses are three meshes on a cat and on Hagrid', () => {
    for (const breed of ['tabby', 'hagrid']) {
      const bare = meshCount(buildCat(breed, BARE));
      for (const face of ['glasses', 'sunglasses']) {
        expect([breed, face, meshCount(buildCat(breed, { ...BARE, face })) - bare]).toEqual([breed, face, 3]);
        const parts = partsOf(headOf(breed, face));
        for (const k of PARTS) expect([breed, face, k, !!parts[k]?.isMesh]).toEqual([breed, face, k, true]);
      }
    }
    // the builder on its own: exactly three meshes for either kind
    for (const kind of ['glasses', 'sunglasses']) for (const spec of [GLASSES.cat, GLASSES.hen]) {
      expect(buildGlasses(kind, spec).length).toBe(3);
    }
  });

  it('the frames are thick enough to read', () => {
    for (const [breed, spec, minTube] of [['tabby', GLASSES.cat, 0.009], ['hagrid', GLASSES.hen, 0.007]]) {
      const { frames } = partsOf(headOf(breed, 'glasses'));
      const ud = frames.geometry.userData;
      expect(ud.tube).toBeGreaterThanOrEqual(minTube);
      expect(ud.ringR).toBe(spec.ringR);
      // measured: each rim's ring radius off its own vertices
      for (const range of ud.ranges.rims) {
        const pts = weld(verts(frames, range)), c = mean(pts), a = ringAxis(pts);
        const radial = pts.map((v) => { const d = v.clone().sub(c); return d.sub(a.clone().multiplyScalar(d.dot(a))).length(); });
        const lo = Math.min(...radial), hi = Math.max(...radial);
        expect((lo + hi) / 2).toBeCloseTo(spec.ringR, 3);
        expect((hi - lo) / 2).toBeGreaterThanOrEqual(minTube * 0.95); // the tube really is that thick
      }
    }
    // the brief said 0.034; measured, the cat's eye (0.036 wide, 0.041 tall)
    // showed past a 0.034 rim at the three-quarter view, so 0.038
    expect(GLASSES.cat.ringR).toBe(0.038);
    expect(GLASSES.hen.ringR).toBeCloseTo(0.022 + 0.012, 10);
  });

  it('the monocle rim is as thick as the glasses on a cat', () => {
    const head = headOf('tabby', 'monocle');
    const rim = head.children.find((o) => o.isMesh && o.geometry.type === 'TorusGeometry');
    expect(rim.geometry.parameters.tube).toBeGreaterThanOrEqual(GLASSES.cat.tube);
  });

  it('Hagrid\'s rims sit over his eyes, facing out of the skull', () => {
    const { frames, lenses, glints } = partsOf(headOf('hagrid', 'glasses'));
    const { ranges } = frames.geometry.userData;
    const lift = GLASSES.hen.lift;
    const got = ranges.rims.map((range) => {
      const pts = weld(verts(frames, range));
      return { c: mean(pts), a: ringAxis(pts) };
    });
    for (const side of [-1, 1]) {
      const n = henNormal(side);
      const want = new THREE.Vector3(side * 0.09, 0.03, -0.1).addScaledVector(n, lift);
      const rim = got.find((r) => Math.sign(r.c.x) === side);
      expect(rim.c.distanceTo(want)).toBeLessThanOrEqual(0.006);
      expect(Math.acos(Math.min(1, Math.abs(rim.a.dot(n))))).toBeLessThanOrEqual(0.15);
    }
    // nothing of the glasses (rims, bridge, lenses, glints) inside the skull
    for (const m of [frames, lenses, glints]) {
      const deepest = Math.max(...verts(m).map((v) => depthIn(v, HEN_SKULL)));
      expect(deepest).toBeLessThanOrEqual(0.001);
    }
    // the bridge arcs over the beak's root: none of it inside the beak, and
    // its lowest point (with its tube) clear of the beak's top there
    const beak = new THREE.Mesh(henBeakGeometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const bridge = verts(frames, ranges.bridge);
    expect(bridge.filter((v) => insideMesh(beak, v)).map((v) => v.toArray())).toEqual([]);
    const beakPts = verts(beak);
    const closest = Math.min(...bridge.map((v) => Math.min(...beakPts.map((b) => b.distanceTo(v)))));
    expect(closest).toBeGreaterThan(0.004);
  });

  it('a cat\'s frames clear the skull and the muzzle', () => {
    const { frames, lenses, glints } = partsOf(headOf('tabby', 'glasses'));
    const skull = SKULL.SCALE.map((s) => SKULL.R * s);
    for (const m of [frames, lenses, glints]) {
      const vs = verts(m);
      expect(Math.max(...vs.map((v) => depthIn(v, skull)))).toBeLessThanOrEqual(0.001);
      expect(Math.max(...vs.map((v) => depthIn(v, [0.09 * 1.25, 0.09 * 0.75, 0.09 * 0.9], [0, -0.06, -0.16])))).toBeLessThanOrEqual(0.001);
    }
  });

  it('the lens is a faint tint that never hides the eye', () => {
    for (const breed of ['tabby', 'hagrid']) {
      const head = headOf(breed, 'glasses');
      const { lenses, glints } = partsOf(head);
      const m = lenses.material;
      expect(m.transparent).toBe(true);
      expect(m.opacity).toBeGreaterThanOrEqual(0.25);
      expect(m.opacity).toBeLessThanOrEqual(0.35);
      expect(m.depthWrite).toBe(false);
      expect(m.color.getHex()).toBe(0xbfd8e8);
      // the glint: small, white, and in front of the lens
      expect(glints.material.color.getHex()).toBe(0xffffff);
      expect(glints.geometry.attributes.position.count).toBeLessThanOrEqual(2 * 7 * 5);
    }
    // cat: along each rim's facing (forward, turned out by its yaw), the lens
    // is beyond the eye's front, pupil and shine included
    {
      const head = headOf('tabby', 'glasses');
      const { lenses } = partsOf(head);
      const yaw = GLASSES.cat.yaw;
      for (const side of [-1, 1]) {
        const c = new THREE.Vector3(side * 0.083, 0.03, -0.17), n = new THREE.Vector3(side * Math.sin(yaw), 0, -Math.cos(yaw));
        // 2026-11-15, realism 3 (owner's picks: soft eyes, shell ears): the eye, pupil and shine by their tags (they were found by the ball eye's fixed positions)
        const eyeParts = head.children.filter((o) => o.isMesh && (o.userData.eye || o.userData.pupil || o.userData.shine) && Math.sign(o.position.x) === side);
        expect(eyeParts.length).toBe(3);
        const eyeFront = Math.max(...eyeParts.flatMap((o) => verts(o).map((v) => v.clone().sub(c).dot(n))));
        const lensBack = Math.min(...verts(lenses).filter((v) => Math.sign(v.x) === side).map((v) => v.clone().sub(c).dot(n)));
        expect(lensBack).toBeGreaterThan(eyeFront);
      }
    }
    // Hagrid: along each eye's skull normal, the lens is beyond the eye's front
    {
      const head = headOf('hagrid', 'glasses');
      const { lenses } = partsOf(head);
      for (const side of [-1, 1]) {
        const c = new THREE.Vector3(side * 0.09, 0.03, -0.1), n = henNormal(side);
        const eye = head.children.find((o) => o.isMesh && !o.userData.glassesPart && o.position.distanceTo(c) < 1e-9);
        const eyeFront = Math.max(...verts(eye).map((v) => v.clone().sub(c).dot(n)));
        const lens = verts(lenses).filter((v) => Math.sign(v.x) === side);
        const lensBack = Math.min(...lens.map((v) => v.clone().sub(c).dot(n)));
        expect(lensBack).toBeGreaterThan(eyeFront);
      }
    }
  });

  it('no part casts a shadow', () => {
    for (const breed of ['tabby', 'hagrid']) for (const face of ['glasses', 'sunglasses']) {
      for (const m of Object.values(partsOf(headOf(breed, face)))) {
        expect([breed, face, m.userData.glassesPart, m.castShadow, m.userData.noCast]).toEqual([breed, face, m.userData.glassesPart, false, true]);
      }
    }
  });
});

// Found outfits step 2, Task 4: the Heart-shaped Glasses (src/cat/foundface.js).
describe('the heart glasses', () => {
  const lensesOn = (cat) => {
    const head = cat.userData.parts.head;
    const mesh = head.children.find((o) => o.isMesh && o.userData.foundWear === 'heartglasses' && o.userData.heartPart === 'lenses');
    return { head, mesh };
  };
  const centreOf = (mesh, side) => {
    const pts = verts(mesh).filter((v) => Math.sign(v.x) === side);
    const b = new THREE.Box3().setFromPoints(pts);
    return b.getCenter(new THREE.Vector3());
  };

  it('sit at eye level on every preset, both lenses in front of the eyes', () => {
    for (const breed of PRESETS) {
      const cat = buildCat(breed, { ...BARE, face: 'heartglasses' });
      const { head, mesh } = lensesOn(cat);
      expect(mesh, breed).toBeTruthy();
      const found = head.children.filter((o) => o.isMesh && o.userData.foundWear === 'heartglasses');
      expect(found.length, breed).toBe(2);
      for (const side of [-1, 1]) {
        const eyes = head.children.filter((o) => o.isMesh && o.userData.eye && Math.sign(o.position.x) === side);
        expect(eyes.length, breed).toBe(1);
        const eye = eyes[0].position, lens = centreOf(mesh, side);
        expect(Math.abs(lens.y - eye.y), `${breed} ${side} y`).toBeLessThanOrEqual(0.02);
        expect(lens.z, `${breed} ${side} z`).toBeLessThan(eye.z);
      }
    }
  });

  it('on Hagrid they sit in front of his eyes too', () => {
    const { head, mesh } = lensesOn(buildCat('hagrid', { ...BARE, face: 'heartglasses' }));
    expect(mesh).toBeTruthy();
    expect(head.children.filter((o) => o.isMesh && o.userData.foundWear === 'heartglasses').length).toBe(2);
    for (const side of [-1, 1]) {
      const c = new THREE.Vector3(side * 0.09, 0.03, -0.1), n = henNormal(side);
      const lens = centreOf(mesh, side);
      expect(Math.abs(lens.y - c.y)).toBeLessThanOrEqual(0.02);
      expect(lens.clone().sub(c).dot(n)).toBeGreaterThan(0);
    }
  });
});
}
