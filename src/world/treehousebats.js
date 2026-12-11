// THE TREEHOUSE VILLAGE: A BAT THAT READS AS A BAT (owner, 2026-12-10: "pairs of black dots float in the trees, like eyes with no animal"). The dusk bats were two round near-black dots each. Each bat is
// now ONE point of the creatures Points (treehouseliving.js) drawn as a bat's outline, ears, body and scalloped wings that flap: no new mesh, no triangle, no texture. A point whose `aBat` attribute is
// above 0 is a bat (its value is the wings' lift, 0..1 around 0.5); 0 leaves the ordinary soft dot.
import * as THREE from 'three';

export const BAT_SCALE = 2.4; // a bat's point is this many times a creature dot's size (a wing span of about 1.2 m, seen from 12 m and more)

/** add the `aBat` attribute to a Points and teach its material to draw those points as bats; answers the attribute */
export function batPoints(/** @type {THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>} */ points) {
  const attr = new THREE.BufferAttribute(new Float32Array(points.geometry.attributes.position.count), 1);
  points.geometry.setAttribute('aBat', attr);
  points.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aBat;\nvarying float vBat;')
      .replace('#include <logdepthbuf_vertex>', `vBat = aBat;\nif ( aBat > 0.0 ) gl_PointSize *= ${BAT_SCALE.toFixed(1)};\n#include <logdepthbuf_vertex>`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vBat;')
      .replace('#include <map_particle_fragment>', `if ( vBat > 0.0 ) {
  vec2 p = gl_PointCoord * 2.0 - 1.0; float x = abs( p.x ); float y = -p.y - ( vBat - 0.5 ) * 0.9 * x * x; // the wing tips rise and fall
  bool wing = x < 0.98 && y < 0.2 - 0.14 * x + 0.1 * sin( x * 3.1416 ) && y > -0.22 + 0.16 * x + 0.16 * abs( sin( x * 7.9 ) );
  bool body = length( vec2( x / 0.13, ( -p.y + 0.02 ) / 0.26 ) ) < 1.0;
  bool ear = -p.y > 0.2 && -p.y < 0.42 && abs( x - 0.08 ) < ( 0.42 + p.y ) * 0.3;
  if ( ! ( wing || body || ear ) ) discard;
} else {
#include <map_particle_fragment>
}`);
  };
  points.material.customProgramCacheKey = () => 'treehouse-bats';
  return attr;
}
