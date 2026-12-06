// The Pines camp's den must not cover the low camera at the kittens' rock (Long Dry, playthrough 7): the den stands on the camera's
// line behind the rock, so it carries the walk camera's fade tag, and the real treefade fades it when the camera is over it.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { addCamp } from '../src/world/camp.js';
import { campLayout } from '../src/world/camplayout.js';
import { ROCK } from '../src/placestory/longdry/pinesground.js';
import { createTreeFade, findFadeOccluders } from '../src/treefade.js';

function pinesScene() {
  const scene = new THREE.Scene();
  addCamp(scene, { colliders: [] }, 'pines');
  return scene;
}

describe('the Pines camp den and the camera', () => {
  it('is tagged for the camera fade, placed at the den, with its mesh still drawn at the den', () => {
    const scene = pinesScene();
    const L = campLayout('pines');
    const entries = findFadeOccluders(scene);
    const e = entries.find((q) => q.obj.name === 'campDen');
    expect(e).toBeTruthy();
    expect(Math.hypot(e.x - L.den.x, e.z - L.den.z)).toBeLessThan(1e-6);
    const box = new THREE.Box3().setFromObject(e.obj);
    expect(Math.abs((box.min.x + box.max.x) / 2 - L.den.x)).toBeLessThan(0.3);
    expect(Math.abs((box.min.z + box.max.z) / 2 - L.den.z)).toBeLessThan(0.3);
    expect(e.top).toBeGreaterThan(L.den.r * 0.8);
  });

  it('lies on the camera line behind the kittens\' rock, and fades there', () => {
    const scene = pinesScene();
    const L = campLayout('pines');
    // the den is within a cat-length of the rock's south side line (x), 2 m behind the rock
    expect(Math.abs(L.den.x - ROCK.x)).toBeLessThan(0.5);
    expect(L.den.z - ROCK.z).toBeGreaterThan(1.5);
    const fade = createTreeFade(findFadeOccluders(scene));
    const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
    cam.position.set(ROCK.x, 0.9, L.den.z + 1.4); // low, south of the den, looking north at the rock
    fade.update(1, cam, { x: ROCK.x, y: 0.35, z: ROCK.z });
    const den = scene.getObjectByName('campDen');
    expect(fade.faded().has(den)).toBe(true);
  });
});
