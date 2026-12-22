// A TUMBLEWEED'S SHAPE: crossed twiggy rings in two straw colours, seeded so it is not a neat ball. Its own small module so the story (src/placestory/tumbleford/) can draw
// one without fetching the herd's cattle (world/tumblefordcritters.js). Faces nowhere, one colour a vertex; no clock, no random number.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

export function weedShape(/** @type {number} */ r) {
  const parts = [0, 1, 2, 3, 4, 5].map((i) => {
    const g = new THREE.TorusGeometry(r * (0.72 + hash01(i, 1, 930) * 0.3), r * 0.075, 3, 9, Math.PI * (1.5 + hash01(i, 2, 931) * 0.5));
    return K.paint(K.place(g, 0, 0, 0, { yaw: (i / 6) * Math.PI, pitch: hash01(i, 3, 932) * 3, roll: hash01(i, 4, 933) * 6 }), i % 2 ? 0x8a6a38 : 0xa8854a, 0);
  });
  const g = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  return g;
}
