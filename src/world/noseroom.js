// NOSE ROOM AT A FACE: raised ground stops her MIDDLE at its edge, so her head goes into whatever is drawn there (the Rooftops' garage doors). This holds her `room` metres
// short of one face that looks toward +z, from the low side only: on the roof above, and the drops off it, nothing changes. Wraps a ground's slide; no THREE, no DOM.
export const NOSE_ROOM = 0.45; // m: her head reaches about this far ahead of her middle

/**
 * @template {{ slide: (px: number, pz: number, pos: { x: number, z: number }) => boolean }} G
 * @param {G} ground @param {{ x0: number, x1: number, z: number }} face @returns {G}
 */
export function noseRoom(ground, face, room = NOSE_ROOM) {
  return Object.freeze({
    ...ground,
    slide(px, pz, pos) {
      const hit = ground.slide(px, pz, pos);
      if (pz < face.z || pos.x <= face.x0 || pos.x >= face.x1 || pos.z < face.z || pos.z >= face.z + room) return hit;
      pos.z = face.z + room;
      return true;
    },
  });
}
