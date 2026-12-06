// A measuring rig for the Gorge chapter's camera: the real gorge, the real walk camera and the climb view, with a BVH raycast
// over the drawn rock. Used by test/longdryguide5.test.js.
import * as THREE from 'three';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';

export async function gorgeRig() {
  const gorge = await import('../../src/world/gorge.js');
  const { createPlayer } = await import('../../src/player.js');
  const { CAT_LOOK_Y } = await import('../../src/cat/model.js');
  const { createClimbView } = await import('../../src/placestory/longdry/climbview.js');
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0, 1, 2);
  const area = gorge.build(scene);
  scene.updateMatrixWorld(true);
  const rock = [];
  scene.getObjectByName('gorgeRock').traverse((o) => { if (o.isMesh) rock.push(o); });
  for (const m of rock) {
    for (const x of [m.material].flat()) x.side = THREE.DoubleSide;
    m.geometry.boundsTree = new MeshBVH(m.geometry, { indirect: true });
    m.raycast = acceleratedRaycast;
  }
  const camera = new THREE.PerspectiveCamera(70, 390 / 844, 0.1, 300);
  const player = createPlayer(camera, { addEventListener() {} }, { headless: true });
  const cat = new THREE.Group();
  const view = createClimbView({ ground: area.ground, camera, player });
  const ray = new THREE.Raycaster();
  const look = new THREE.Vector3(), to = new THREE.Vector3(), o = new THREE.Vector3(), dir = new THREE.Vector3();
  const start = (x, y, z, yaw, zoom = 1) => {
    cat.position.set(x, y, z);
    player.setAvatar(cat, 3.5);
    player.setGround(area.ground);
    player.setViewYaw(yaw);
    player.setCameraZoom(zoom, { instant: true });
    player.enable();
  };
  const frame = (dt = 1 / 60, smooth = true) => {
    player.update(dt, area.colliders, area.bounds, area.waters);
    view.update(cat.position, smooth ? dt : 0);
  };
  // distance to her, whether rock stands between, and the share of a 7 x 11 grid of view rays that hit a wall (rock facing sideways
  // or down) within 8 m
  const measure = () => {
    camera.updateMatrixWorld(true);
    look.copy(cat.position).y += CAT_LOOK_Y;
    to.copy(look).sub(camera.position);
    const d = to.length();
    ray.set(camera.position, to.normalize());
    ray.far = d - 0.05;
    const blocked = ray.intersectObjects(rock, false).length > 0;
    let wall = 0, n = 0;
    for (let i = 0; i < 7; i++) for (let j = 0; j < 11; j++) {
      o.set((i / 6) * 2 - 1, (j / 10) * 2 - 1, 0.5).unproject(camera);
      dir.copy(o).sub(camera.position).normalize();
      ray.set(camera.position, dir);
      ray.far = 8;
      const hit = ray.intersectObjects(rock, false)[0];
      n++;
      if (hit && hit.face) {
        const ny = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y;
        if (Math.abs(ny) < 0.6) wall++;
      }
    }
    return { d, blocked, wall: wall / n };
  };
  return { area, camera, player, cat, view, start, frame, measure, rock };
}
