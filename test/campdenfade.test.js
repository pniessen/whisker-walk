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

describe('the den and the real follow camera at the kittens\' rock (390 x 844)', () => {
  it('is faded, from every heading and zoom, while it would fill the lower screen', async () => {
    const { createPlayer } = await import('../src/player.js');
    const scene = pinesScene();
    const den = scene.getObjectByName('campDen');
    const fade = createTreeFade(findFadeOccluders(scene));
    const camera = new THREE.PerspectiveCamera(70, 390 / 844, 0.1, 300);
    const player = createPlayer(camera, { addEventListener() {} }, { headless: true });
    const cat = new THREE.Group();
    cat.position.set(ROCK.x, 0.155, ROCK.z);
    player.setAvatar(cat, 3.5);
    const pos = den.geometry.attributes.position;
    const v = new THREE.Vector3();
    for (const zoom of [0.5, 1, 1.5]) for (const yaw of [0, 0.5, -0.5, 1.5, 3.14]) {
      player.setViewYaw(yaw);
      player.setCameraZoom(zoom, { instant: true });
      player.enable();
      for (let i = 0; i < 5; i++) player.update(1 / 60, [], { minX: -999, maxX: 999, minZ: -999, maxZ: 999 }, []);
      camera.updateMatrixWorld(true);
      let low = 0;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(den.matrixWorld).project(camera);
        if (v.z > -1 && v.z < 1 && Math.abs(v.x) < 1 && v.y < -0.2) low++;
      }
      for (let i = 0; i < 20; i++) fade.update(0.1, camera, { x: ROCK.x, y: 0.35, z: ROCK.z });
      // either it does not reach the bottom 40% of the screen, or it is faded
      expect(low === 0 || fade.faded().has(den), `zoom ${zoom} yaw ${yaw}`).toBe(true);
    }
  });

  it('comes back when she leaves', () => {
    const scene = pinesScene();
    const den = scene.getObjectByName('campDen');
    const fade = createTreeFade(findFadeOccluders(scene));
    const cam = new THREE.PerspectiveCamera(70, 390 / 844, 0.1, 300);
    cam.position.set(ROCK.x, 3, ROCK.z + 4.4);
    fade.update(1, cam, { x: ROCK.x, y: 0.35, z: ROCK.z });
    expect(fade.faded().has(den)).toBe(true);
    cam.position.set(ROCK.x, 3, ROCK.z - 20);
    for (let i = 0; i < 10; i++) fade.update(0.1, cam, { x: ROCK.x, y: 0.35, z: ROCK.z - 15 });
    expect(fade.faded().has(den)).toBe(false);
  });
});
