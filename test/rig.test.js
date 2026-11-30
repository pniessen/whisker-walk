import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { readSource } from './helpers/readsrc.js';
import {
  SUN_COLOR, SUN_POSITION, SUN_INTENSITY, SUN_BIAS,
  HEMI_SKY, HEMI_INTENSITY, DEFAULT_GROUND_BOUNCE,
  CAST_FLAT_HEIGHT, CAST_TALL_HEIGHT, CAST_WIDE_SPAN,
  createSun, createFill, isTransparentMat, castsFromBox, assignShadowCasters, assignShadowCastersFor,
} from '../src/render/rig.js';

// render/rig.js is the one lighting rig the game (game/walk.js), the budget
// test and the verify harnesses all build from. Like shadowfit.js it touches no
// DOM and no WebGL, so this file needs no canvas stub.

describe('the rig constants', () => {
  it('constants match the values walk.js shipped', () => {
    expect(SUN_COLOR).toBe(0xfff2d8);
    expect(SUN_POSITION).toEqual([-36, 15, -24]);
    expect(SUN_INTENSITY).toBe(3.0);
    expect(SUN_BIAS).toBe(-0.00015);
    expect(HEMI_SKY).toBe(0xbfd8ff);
    expect(HEMI_INTENSITY).toBe(0.45);
    expect(DEFAULT_GROUND_BOUNCE).toBe(0x9a9086);
    expect(CAST_FLAT_HEIGHT).toBe(0.12);
    expect(CAST_TALL_HEIGHT).toBe(1.3);
    expect(CAST_WIDE_SPAN).toBe(1.0);
  });
});

describe('the lights', () => {
  it('createSun builds the key light at its calibrated position, intensity and colour', () => {
    const sun = createSun();
    expect(sun).toBeInstanceOf(THREE.DirectionalLight);
    expect(sun.position.toArray()).toEqual(SUN_POSITION);
    expect(sun.intensity).toBe(SUN_INTENSITY);
    expect(sun.color.getHex()).toBe(SUN_COLOR);
  });

  it('createFill takes the area bounce, and falls back to DEFAULT_GROUND_BOUNCE', () => {
    const fill = createFill(undefined);
    expect(fill).toBeInstanceOf(THREE.HemisphereLight);
    expect(fill.color.getHex()).toBe(HEMI_SKY);
    expect(fill.groundColor.getHex()).toBe(DEFAULT_GROUND_BOUNCE);
    expect(fill.intensity).toBe(HEMI_INTENSITY);
    expect(createFill(0x557733).groundColor.getHex()).toBe(0x557733);
  });
});

const boxOf = (w, h, d) => new THREE.Box3(
  new THREE.Vector3(-w / 2, 0, -d / 2),
  new THREE.Vector3(w / 2, h, d / 2),
);

describe('castsFromBox — the caster eligibility rule', () => {
  it('a 0.10 m tall wide box is flat and does not cast', () => {
    expect(castsFromBox(boxOf(5, 0.10, 5))).toBe(false);
  });
  it('a 1.4 m tall thin box is tall and casts', () => {
    expect(castsFromBox(boxOf(0.2, 1.4, 0.2))).toBe(true);
  });
  it('a 0.5 m tall 1.2 m wide box is wide and casts', () => {
    expect(castsFromBox(boxOf(1.2, 0.5, 0.3))).toBe(true);
  });
  it('a 0.5 m tall 0.5 m wide box is neither and does not cast', () => {
    expect(castsFromBox(boxOf(0.5, 0.5, 0.5))).toBe(false);
  });
  it('an empty box does not cast', () => {
    expect(castsFromBox(new THREE.Box3())).toBe(false);
  });
});

describe('isTransparentMat', () => {
  it('is array-aware', () => {
    const opaque = new THREE.MeshStandardMaterial();
    const clear = new THREE.MeshStandardMaterial({ transparent: true });
    expect(isTransparentMat(opaque)).toBe(false);
    expect(isTransparentMat(clear)).toBe(true);
    expect(isTransparentMat([opaque, clear])).toBe(true);
    expect(isTransparentMat([opaque, opaque])).toBe(false);
    expect(isTransparentMat(undefined)).toBe(false);
  });
});

describe('assignShadowCasters', () => {
  it('casts from the tall opaque box only, receives everywhere, and leaves the decal alone', () => {
    const scene = new THREE.Scene();
    const mesh = (w, h, d, material = new THREE.MeshStandardMaterial()) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      m.position.y = h / 2;
      scene.add(m);
      return m;
    };
    const tall = mesh(0.3, 2, 0.3);
    const flat = mesh(4, 0.05, 4);
    const glass = mesh(0.3, 2, 0.3, new THREE.MeshStandardMaterial({ transparent: true }));
    const decal = mesh(3, 2, 3);
    decal.userData.contactDecal = true;
    decal.castShadow = false;
    decal.receiveShadow = false;
    scene.add(new THREE.DirectionalLight());

    const result = assignShadowCasters(scene);

    expect(result.casters).toBe(1);
    expect(result.meshes).toBe(3);
    expect(tall.castShadow).toBe(true);
    expect(flat.castShadow).toBe(false);
    expect(glass.castShadow).toBe(false);
    for (const m of [tall, flat, glass]) expect(m.receiveShadow).toBe(true);
    expect(decal.castShadow).toBe(false);
    expect(decal.receiveShadow).toBe(false);
  });
});

describe('assignShadowCasters honours noCast', () => {
  it('leaves a wide, low noCast mesh casting nothing (reed bed, stepping stones)', () => {
    const scene = new THREE.Scene();
    const wide = (w) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, 0.5), new THREE.MeshStandardMaterial());
      m.position.y = 0.55;
      m.userData.noCast = true;
      m.castShadow = false;
      scene.add(m);
      return m;
    };
    const reeds = wide(3);
    const stones = wide(6);
    assignShadowCasters(scene);
    expect(reeds.castShadow).toBe(false);
    expect(stones.castShadow).toBe(false);
  });
});

describe('assignShadowCasters and the Moor pieces', () => {
  it('leaves the heather, the gorse and the burrows casting nothing, and the tor casting', async () => {
    const b = await import('../src/world/builder.js');
    const scene = new THREE.Scene();
    const beds = [
      b.heatherBed([{ x: 0, z: 0 }, { x: 3, z: 0 }], 1),
      b.gorseBed([{ x: 0, z: 4 }, { x: 3, z: 4 }], 1),
      b.burrows([{ x: 0, z: 8 }, { x: 3, z: 8 }], 1),
    ];
    const tor = b.tor(10, 0, { r: 1.4, h: 1.5 });
    scene.add(...beds, tor);
    assignShadowCasters(scene);
    for (const bed of beds) {
      bed.traverse((o) => { if (o.isMesh) expect(o.castShadow).toBe(false); });
    }
    expect(tor.castShadow).toBe(true);
  });
});

describe('assignShadowCastersFor (one prop added after the sweep)', () => {
  it('gives one top-level child exactly what the whole-scene sweep would', () => {
    const make = () => {
      const g = new THREE.Group();
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.6, 0.3), new THREE.MeshStandardMaterial());
      post.position.y = 0.8;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshStandardMaterial({ transparent: true }));
      g.add(post, glass);
      g.position.set(3, 0, -2);
      return g;
    };
    const a = make();
    const sceneA = new THREE.Scene();
    sceneA.add(a);
    assignShadowCasters(sceneA);
    const b = make();
    const res = assignShadowCastersFor(b);
    expect(res).toEqual({ meshes: 2, casters: 1 });
    expect(b.children.map((m) => [m.castShadow, m.receiveShadow]))
      .toEqual(a.children.map((m) => [m.castShadow, m.receiveShadow]));
  });

  it('a flat rug casts nothing and receives', () => {
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.04, 20), new THREE.MeshStandardMaterial());
    assignShadowCastersFor(rug);
    expect(rug.castShadow).toBe(false);
    expect(rug.receiveShadow).toBe(true);
    expect(assignShadowCastersFor(null)).toEqual({ meshes: 0, casters: 0 });
  });
});

describe('walk.js builds from the rig', () => {
  const walkSrc = readSource('src/game/walk.js');

  it("walk.js source no longer defines SUN_INTENSITY / CAST_FLAT_HEIGHT and imports from '../render/rig.js'", () => {
    expect(walkSrc).not.toMatch(/const SUN_INTENSITY\s*=/);
    expect(walkSrc).not.toMatch(/const CAST_FLAT_HEIGHT\s*=/);
    expect(walkSrc).toMatch(/^import \{[^}]*\} from '\.\.\/render\/rig\.js';$/m);
  });
});

describe('assignShadowCasters and the pine stand', () => {
  it('casts the pine stand and leaves the toadstools out', async () => {
    const b = await import('../src/world/builder.js');
    const scene = new THREE.Scene();
    const stand = b.pineStand([{ x: 0, z: 0, scale: 1 }, { x: 6, z: 2, scale: 1.4 }], 2);
    const caps = b.toadstools([{ x: 0, z: 10 }, { x: 3, z: 10 }], 2);
    scene.add(stand, caps);
    assignShadowCasters(scene);
    const names = {};
    scene.traverse((o) => { if (o.isMesh) names[o.name] = o.castShadow; });
    expect(names.standTrunks).toBe(true);
    expect(names.standFoliage).toBe(true);
    expect(names.toadstoolStems).toBe(false);
    expect(names.toadstoolCaps).toBe(false);
  });
});

describe('assignShadowCasters and the Gorge rock', () => {
  it('assignShadowCasters casts the rock and ledges and leaves lips and scree out', async () => {
    const b = await import('../src/world/builder.js');
    const s = await import('../src/world/gorgeshape.js');
    const scene = new THREE.Scene();
    // the walks gorge.js draws the rock from (every floor, the camp den's too)
    const { ROCK_WALKS } = await import('../src/world/gorge.js');
    const rock = b.rockTerrain({ walks: ROCK_WALKS, masses: s.MASSES, ceilings: s.CEILINGS, seed: 1 });
    const stones = b.scree([{ x: 0, z: 0 }, { x: 4, z: 1 }], 1);
    scene.add(rock, stones);
    assignShadowCasters(scene);
    const names = {};
    scene.traverse((o) => { if (o.isMesh) names[o.name] = o.castShadow; });
    expect(names.rockFaces).toBe(true);
    expect(names.ledgeTops).toBe(true);
    expect(names.lips).toBe(false);
    expect(names.scree).toBe(false);
  });
});
