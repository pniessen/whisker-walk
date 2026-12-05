// THE DOOR OF LIGHT on a place's way home (the Reef, the Jungle Lodge, Snowville, the Crystal Cave): a flat sheet across the arch, merged into the place's own glow mesh.
// A cat who walked into it or on through was hidden behind it, so the sheet is not drawn while it would stand between the camera and her. No new mesh and no new draw:
// the glow material skips the pixels that lie on the sheet's own plane while one number is set. No random number, no clock, nothing saved.

export const NEAR = 0.9; // m in front of the sheet where her head and shoulders are already in it
const SIDE = 0.5; // m past the sheet's edge that still covers part of her
const THICK = 0.002; // m: the sheet is flat

export const archDoor = (/** @type {{ x: number, z: number, w: number }} */ A) => Object.freeze({ x: A.x, z: A.z + 0.02, half: (A.w - 1.2) / 2 });
export const ringDoor = (/** @type {{ x: number, z: number }} */ R) => Object.freeze({ x: R.x, z: R.z + 0.02, half: 1.1 });

/** @param {{ x: number, z: number, half: number }} door @param {{ x: number, z: number }} cat @param {{ x: number, z: number }} eye */
export function doorInTheWay(door, cat, eye) {
  if (!(eye.z > door.z) || cat.z >= door.z + NEAR) return false; // (the sheet is drawn from the front only)
  const k = cat.z < door.z ? (eye.z - door.z) / (eye.z - cat.z) : 1; // where the camera's line to her crosses the plane
  return Math.abs(eye.x + (cat.x - eye.x) * k - door.x) < door.half + SIDE;
}

/** @param {import('three').Material} material @param {{ x: number, z: number, half: number }} door */
export function createDoorLight(material, door) {
  const open = { value: 0 };
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer);
    shader.uniforms.uDoorOpen = open;
    shader.vertexShader = `varying vec3 vDoorW;\n${shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vDoorW = (modelMatrix * vec4(transformed, 1.0)).xyz;')}`;
    shader.fragmentShader = `uniform float uDoorOpen;\nvarying vec3 vDoorW;\n${shader.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n  if (uDoorOpen > 0.5 && abs(vDoorW.z - ${door.z.toFixed(3)}) < ${THICK} && abs(vDoorW.x - (${door.x.toFixed(3)})) < ${(door.half + 0.01).toFixed(3)}) discard;`)}`;
  };
  const key = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${key ? key() : ''}|doorlight:${door.x},${door.z},${door.half}`;
  return {
    /** @param {{ x: number, z: number } | null | undefined} cat @param {{ position: { x: number, z: number } } | null | undefined} camera */
    update(cat, camera) { if (cat && camera?.position) open.value = doorInTheWay(door, cat, camera.position) ? 1 : 0; },
    dispose() { open.value = 0; },
  };
}
