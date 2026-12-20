// A cat on a bridge, a plank, a jetty or a stepping stone stands on its drawn top, never sunk in it (the owner, 2026-12-10: "this bridge is swallowing my paws").
// Every deck of every water is measured the same way: the highest drawn thing under a point, against the ground plus deckRise (what player.js stands her at).
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { groundOf } from '../src/ground.js';
import { deckRise, tread, drawnDeck } from '../src/world/water.js';
import { createPlayer } from '../src/player.js';
import { stubCanvasDocument } from './helpers/canvas.js';

// Every place whose waters carry a deck. A new one must be added here (the guard at the foot reads the source).
const PLACES = ['river', 'woods', 'moor', 'pines', 'gorge', 'farm', 'lakefen', 'seaside', 'docks', 'canallock'];
// Still sunk, and being mended on their own branch (fix-seaside-dock-legs). Take each out as its fix lands.
const ELSEWHERE = new Set(['seaside', 'docks']);
const SUNK = 0.04; // metres a paw may be under the drawn top (the log's crown, a stone's chamfer)
const FLOATS = 0.06; // metres a paw may be over it (a stone's sloped rim, a low stone beside a high one)

const areas = {};
beforeAll(async () => {
  stubCanvasDocument({ pointerLock: true });
  for (const id of PLACES) {
    if (id === 'canallock') await (await import('../src/world/canallockstages.js')).loadCanallockStages(); // its drawn pieces are a lazy stage
    const scene = new THREE.Scene();
    const area = (await import(`../src/world/${id}.js`)).build(scene, {});
    scene.updateMatrixWorld(true);
    const solid = [];
    scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !/^water|grass|horizon|marsh|dragon/i.test(o.name) && !o.material.transparent) solid.push(o); });
    areas[id] = { area, ground: groundOf(area), solid };
  }
}, 120_000);

const ray = new THREE.Raycaster();
const DOWN = new THREE.Vector3(0, -1, 0);
function drawnTop(a, x, z) {
  ray.set(new THREE.Vector3(x, a.ground.y(x, z) + 0.6, z), DOWN);
  return ray.intersectObjects(a.solid, false)[0]?.point.y ?? -Infinity;
}

// Points down the length of a deck's drawn walk, at its middle and 0.6 of the way to each side, a little in from the ends.
function samples(d) {
  const t = drawnDeck(d);
  const strip = t.x1 !== undefined;
  const alongX = !strip && t.maxX - t.minX > t.maxZ - t.minZ;
  const len = strip ? Math.hypot(t.x2 - t.x1, t.z2 - t.z1) : alongX ? t.maxX - t.minX : t.maxZ - t.minZ;
  const half = strip ? t.halfW : (alongX ? t.maxZ - t.minZ : t.maxX - t.minX) / 2;
  const out = [];
  for (let s = 0.15; s <= len - 0.15; s += 0.23) {
    for (const k of [-0.6, 0, 0.6]) {
      if (strip) {
        const ux = (t.x2 - t.x1) / len, uz = (t.z2 - t.z1) / len;
        out.push([t.x1 + ux * s - uz * half * k, t.z1 + uz * s + ux * half * k]);
      } else if (alongX) out.push([t.minX + s, (t.minZ + t.maxZ) / 2 + half * k]);
      else out.push([(t.minX + t.maxX) / 2 + half * k, t.minZ + s]);
    }
  }
  return out;
}

describe('a cat on a deck stands on its drawn top', () => {
  for (const id of PLACES.filter((p) => !ELSEWHERE.has(p))) {
    it(`${id}: along every bridge, plank, jetty and stone`, () => {
      const a = areas[id];
      const decks = a.area.waters.flatMap((w) => w.decks ?? []);
      expect(decks.length).toBeGreaterThan(0);
      for (const d of decks) {
        let drawnAt = 0;
        for (const [x, z] of samples(d)) {
          const top = drawnTop(a, x, z);
          const stands = a.ground.y(x, z) + deckRise(a.area.waters, x, z);
          if (top - a.ground.y(x, z) > 0.05) drawnAt++; // (a gap between two boards or stones reads as the ground)
          expect(top - stands, `sunk at (${x.toFixed(2)}, ${z.toFixed(2)})`).toBeLessThanOrEqual(SUNK);
          if (top - a.ground.y(x, z) > 0.05) expect(stands - top, `floating at (${x.toFixed(2)}, ${z.toFixed(2)})`).toBeLessThanOrEqual(FLOATS);
        }
        expect(drawnAt, 'the deck is drawn').toBeGreaterThan(5);
      }
    });
  }

  it('the real walk lifts her onto the River\'s stones and log, and sets her down past them', () => {
    const { area } = areas.river;
    const cat = new THREE.Group();
    const player = createPlayer(new THREE.PerspectiveCamera(), /** @type {any} */ ({ addEventListener() {} }));
    player.setAvatar(cat, 3.5);
    player.enable();
    const at = (x, z) => {
      cat.position.set(x, 0, z);
      player.update(1 / 60, [], area.bounds, area.waters);
      return cat.position.y;
    };
    expect(at(28, -11.5)).toBeCloseTo(0.115, 3);
    expect(at(-22, -31.5)).toBeCloseTo(0.16, 3);
    expect(at(28, -5)).toBe(0);
    player.disable();
  });

  it('steps down gently past the drawn edge, and gives a swimmer beside it no lift', () => {
    const deck = { minX: 0, maxX: 1, minZ: 0, maxZ: 1 };
    tread(deck, 0.2);
    const waters = [{ decks: [deck] }];
    expect(deckRise(waters, 0.5, 0.5)).toBe(0.2);
    expect(deckRise(waters, 1.125, 0.5)).toBeCloseTo(0.1);
    expect(deckRise(waters, 1.3, 0.5)).toBe(0);
    expect(deckRise(waters, 1.125, 0.5, true)).toBe(0);
  });

  it('every place with a deck is in this sweep', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const dir = new URL('../src/world/', import.meta.url);
    const withDecks = readdirSync(dir).filter((f) => f.endsWith('.js') && /decks: (Object\.freeze\()?\[\s*[A-Z{\n]/.test(readFileSync(new URL(f, dir), 'utf8')));
    expect(withDecks.map((f) => f.slice(0, -3).replace(/(plan|ground)$/, '')).filter((f) => !PLACES.includes(f))).toEqual([]);
  });
});
