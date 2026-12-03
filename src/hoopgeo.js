// The race ring's look, shared with the skill trials' hoops (src/trials/hoops.js): the radius, the thick candy-striped hoop
// and the thin faint one. Moved out of src/race.js unchanged, so a trial hoop and a race ring are one design; this file
// imports only three.js, so a lazy chunk that wants the look does not pull in the race.
import * as THREE from 'three';

export const RING_RADIUS = 1.1;

// The next ring is a thick candy-striped hoop; every other ring is a thin faint
// one, a little fainter once passed. Ring materials stay transparent for good
// (opacity 1 when solid), so nothing toggles `transparent` while running.
const THICK_TUBE = 0.09;
const THIN_TUBE = 0.04;
const STRIPES = 12;
const CANDY_RED = 0xff5a5f;
const CANDY_CREAM = 0xfff4dc;
export const RING_LOOK = {
  current: { color: 0xffffff, emissive: 0x6a2a10, opacity: 1 },
  upcoming: { color: 0xbfe3ff, emissive: 0x16303f, opacity: 0.55 },
  passed: { color: 0xb8e0a8, emissive: 0x16301a, opacity: 0.3 },
};

// The thick hoop, non-indexed so each triangle carries its own colour: 12
// stripes around the hoop, by the triangle centroid's angle about the centre.
export function candyHoopGeometry() {
  const geo = new THREE.TorusGeometry(RING_RADIUS, THICK_TUBE, 10, 36).toNonIndexed();
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const red = new THREE.Color(CANDY_RED);
  const cream = new THREE.Color(CANDY_CREAM);
  for (let t = 0; t < pos.count; t += 3) {
    const cx = (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3;
    const cy = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3;
    const a = Math.atan2(cy, cx) + Math.PI; // 0..2π
    const stripe = Math.min(STRIPES - 1, Math.floor((a / (Math.PI * 2)) * STRIPES));
    const c = stripe % 2 === 0 ? red : cream;
    for (let v = t; v < t + 3; v++) {
      colors[v * 3] = c.r;
      colors[v * 3 + 1] = c.g;
      colors[v * 3 + 2] = c.b;
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.userData.tube = THICK_TUBE;
  return geo;
}

export function thinHoopGeometry() {
  const geo = new THREE.TorusGeometry(RING_RADIUS, THIN_TUBE, 6, 32);
  const n = geo.getAttribute('position').count;
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  return geo;
}
