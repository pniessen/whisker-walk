// THE WAY HOME'S DOOR OF LIGHT (seen on screen, 2026-12-05): the Reef, the Jungle Lodge, Snowville and the Crystal Cave draw a flat sheet of light across their return arch.
// A cat who walked into it, or on through, was hidden by it (the camera stands behind her). The sheet steps aside while she is in the doorway or beyond it.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { createDoorLight, doorInTheWay, archDoor, ringDoor } from '../src/world/doorlight.js';
import * as reefParts from '../src/world/reefparts.js';
import * as crystalParts from '../src/world/crystalparts.js';
import * as snowParts from '../src/world/snowvilleparts.js';
import * as jungleParts from '../src/world/jungleparts.js';
import * as reefPlan from '../src/world/reefplan.js';
import * as crystalPlan from '../src/world/crystalplan.js';
import * as snowPlan from '../src/world/snowvilleplan.js';
import * as junglePlan from '../src/world/jungleplan.js';

const PLACES = [
  ['reef', reefParts, archDoor(reefPlan.ARCH)],
  ['crystal', crystalParts, archDoor(crystalPlan.ARCH)],
  ['snowville', snowParts, archDoor(snowPlan.ARCH)],
  ['jungle', jungleParts, ringDoor(junglePlan.RING)],
];
const door = { x: 0, z: 31, half: 1.6 };
const at = (x, z) => ({ x, y: 0, z });
const cam = (z, x = 0) => ({ position: { x, y: 2, z } });

describe('the door of light and the cat', () => {
  it('stays while she is well in front of it', () => {
    expect(doorInTheWay(door, at(0, 34.6), cam(39).position)).toBe(false);
  });
  it('is in the way once she is in the doorway or beyond it, with the camera still behind', () => {
    for (const z of [31.6, 31, 30, 28]) expect(doorInTheWay(door, at(0, z), cam(z + 4.4).position)).toBe(true);
  });
  it('is not in the way when she passes beside the arch', () => {
    expect(doorInTheWay(door, at(6, 29), cam(33.4, 6).position)).toBe(false);
  });
  it('is not touched once the camera is past it too (it is only drawn from the front)', () => {
    expect(doorInTheWay(door, at(0, 24), cam(28.4).position)).toBe(false);
  });
});

describe('the door of light on a material', () => {
  const compile = (m) => {
    const shader = { uniforms: {}, vertexShader: '#include <project_vertex>', fragmentShader: '#include <clipping_planes_fragment>' };
    m.onBeforeCompile(shader);
    return shader;
  };
  it('discards only the sheet, only while in the way, and is put back after the walk', () => {
    const m = new THREE.MeshBasicMaterial({ vertexColors: true });
    const d = createDoorLight(m, door);
    const sh = compile(m);
    expect(sh.fragmentShader).toContain('discard');
    expect(sh.fragmentShader).toContain('31.000');
    const open = Object.values(sh.uniforms)[0];
    expect(open.value).toBe(0);
    d.update(at(0, 30), cam(34.4));
    expect(open.value).toBe(1);
    d.update(at(0, 35), cam(39.4));
    expect(open.value).toBe(0);
    d.update(at(0, 30), cam(34.4));
    d.dispose();
    expect(open.value).toBe(0);
    expect(() => d.update(undefined, undefined)).not.toThrow();
  });
});

describe('the four places with a door of light', () => {
  for (const [name, parts, d] of PLACES) {
    it(`${name}: the door is where its sheet is drawn, and the walk tells it where the cat is`, () => {
      const flat = [];
      const mats = { paint: {}, glow: {}, hue: { rose: {}, blue: {}, gold: {} } };
      parts.drawSpawn({ put(key, mat, geo) { if (key !== 'glow') return; geo.computeBoundingBox(); const b = geo.boundingBox; if (b.max.z - b.min.z < 1e-4) flat.push(b); } }, mats);
      const sheet = flat.filter((b) => Math.abs(b.min.z - d.z) < 1e-4);
      expect(sheet.length).toBe(1);
      expect(sheet[0].min.x).toBeCloseTo(d.x - d.half, 3);
      expect(sheet[0].max.x).toBeCloseTo(d.x + d.half, 3);
      const src = readFileSync(new URL(`../src/world/${name}.js`, import.meta.url), 'utf8');
      expect(src).toContain('createDoorLight(M.glow, ');
      expect(src).toMatch(/door\.update\(/);
      expect(src).toContain('door.dispose()');
    });
  }
});
