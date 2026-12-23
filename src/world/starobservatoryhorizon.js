// THE STAR OBSERVATORY'S HORIZON (look pass 2, lazy stage b): the sky's own dome (deep blue-black overhead, graded down to rose at the hills, with the Milky Way
// painted in as a soft, long, uneven band with a dark rift), three layered ridges of hills fading into the haze (the nearest with a line of trees), and a few
// tiny village lights far off at the foot of the hills. Two meshes in all; unlit, no fog (their haze is baked in), seeded, still: nothing here moves.
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { skyDir } from './moonstars.js';
import { bandPole, points, softDot } from './starobservatorynight.js';

export const SKY_STOPS = Object.freeze([[0, 0xc98aa8], [3, 0x9a7aa6], [8, 0x4a4686], [18, 0x1c2352], [34, 0x0e1434], [60, 0x070a1e]]); // [elevation in degrees, colour]: rose at the hills to blue-black overhead
const DOME_R = 200; // metres: inside the far plane (300) from anywhere she can stand

const VERT = /* glsl */ `varying vec3 vDir;
void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vDir = wp.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * wp; }`;
const FRAG = /* glsl */ `varying vec3 vDir;
uniform vec3 uCol[6]; uniform float uE[6]; uniform vec3 uPole; uniform vec3 uBand; uniform vec3 uBand2;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n3(p); p *= 2.07; a *= 0.5; } return s; }
void main() {
  vec3 d = normalize(vDir);
  float e = degrees(asin(clamp(d.y, -1.0, 1.0)));
  vec3 col = uCol[0];
  for (int i = 1; i < 6; i++) { float t = clamp((e - uE[i - 1]) / (uE[i] - uE[i - 1]), 0.0, 1.0); col = mix(col, uCol[i], smoothstep(0.0, 1.0, t)); }
  float s = dot(d, uPole), n = fbm(d * 5.0), m = fbm(d * 13.0 + 7.0);
  float wob = s + (n - 0.5) * 0.09; // the band wanders a little either side of its great circle
  float core = exp(-pow(wob / 0.085, 2.0)), glow = exp(-pow(wob / 0.24, 2.0));
  float rift = exp(-pow((wob - 0.012 - (m - 0.5) * 0.04) / 0.022, 2.0)) * smoothstep(0.35, 0.7, n);
  float lumps = 0.35 + 1.1 * n * n + 0.5 * m;
  float mw = (core * lumps * (1.0 - 0.75 * rift) * 0.15 + glow * 0.045 * (0.6 + n)) * smoothstep(2.0, 16.0, e);
  col += mix(uBand, uBand2, smoothstep(0.4, 0.75, m)) * mw;
  col += (h3(vec3(gl_FragCoord.xy, 3.0)) - 0.5) / 255.0; // a dither, so the long grade never bands
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

/** The sky's dome: one sphere round the hill, drawn first and behind everything (no depth), its grade and the Milky Way worked out per pixel from where the camera looks. */
export function skyDome() {
  const lin = (/** @type {number} */ hex) => new THREE.Color(hex);
  const pole = bandPole(), p = skyDir(pole.b, pole.e);
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    uniforms: { uCol: { value: SKY_STOPS.map(([, c]) => lin(c)) }, uE: { value: SKY_STOPS.map(([e]) => e) }, uPole: { value: new THREE.Vector3(p.x, p.y, p.z) }, uBand: { value: lin(0x8f9cd8) }, uBand2: { value: lin(0xe0cce8) } },
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(DOME_R, 32, 8, 0, Math.PI * 2, 0, Math.PI / 2 - Math.asin(0.7 / DOME_R)), mat); // the upper half only, its rim 0.7 m up (over the cat: test/solidprops.test.js); below it the ground and the far ridge fill the view
  m.name = 'starobservatory-sky:dome';
  m.renderOrder = -3;
  m.frustumCulled = false;
  Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true, sky: true });
  return m;
}

/** The three ridges: [radius m, base height m, rise m, top colour, haze colour, trees]. Nearest first; farther ones paler, into the rose haze. */
const RIDGES = Object.freeze([[70, 2, 7, 0x1d2c3c, 0x48506e, 1], [100, 7, 11, 0x33415f, 0x6a6488, 0.5], [138, 13, 15, 0x5b5784, 0x9a7aa6, 0]]);
const SEGS = 160;
const PH = (() => { const r = mulberry32(0x41d6e); return RIDGES.map(() => [r() * 6.3, r() * 6.3, r() * 6.3, r() * 6.3]); })(); // each ridge's seeded swells

/** The ridges' height at an angle: a few seeded swells, and low saddles where the village lights show. */
function ridgeHeight(/** @type {number} */ a, /** @type {number[]} */ ph, /** @type {number} */ base, /** @type {number} */ rise) {
  const s = 0.5 + 0.28 * Math.sin(a * 2 + ph[0]) + 0.16 * Math.sin(a * 5 + ph[1]) + 0.08 * Math.sin(a * 11 + ph[2]) + 0.04 * Math.sin(a * 23 + ph[3]);
  return base + rise * Math.max(0, s);
}

/** The hills: three rings of ridge round the hill, one mesh, each paler toward its foot (the haze in the valleys), the nearest topped with a line of small pointed trees. */
export function ridges() {
  const rand = mulberry32(0x7ee5), pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), top = new THREE.Color(), haze = new THREE.Color(), c = new THREE.Color();
  const tri = (/** @type {number[]} */ v, /** @type {THREE.Color[]} */ cs) => { pos.push(...v); for (const k of cs) col.push(k.r, k.g, k.b); };
  RIDGES.forEach(([r, base, rise, t, h, trees], ri) => {
    top.setHex(t); haze.setHex(h);
    const ph = PH[ri], foot = top.clone().lerp(haze, 0.75), y0 = 0.6; // the foot just over the cat's height (test/solidprops.test.js: a ring round the hill is no prop); the ground runs on under it to 150 m
    for (let i = 0; i < SEGS; i++) {
      const a0 = (i / SEGS) * Math.PI * 2, a1 = ((i + 1) / SEGS) * Math.PI * 2, h0 = ridgeHeight(a0, ph, base, rise), h1 = ridgeHeight(a1, ph, base, rise);
      const x0 = Math.cos(a0) * r, z0 = Math.sin(a0) * r, x1 = Math.cos(a1) * r, z1 = Math.sin(a1) * r;
      tri([x0, y0, z0, x1, y0, z1, x1, h1, z1], [foot, foot, top]);
      tri([x0, y0, z0, x1, h1, z1, x0, h0, z0], [foot, top, top]);
      if (rand() < trees) { // a small dark fir standing on the ridge (one or two per step)
        for (let k = 0, n = 1 + Math.floor(rand() * 2); k < n; k++) {
          const a = a0 + (a1 - a0) * rand(), hh = ridgeHeight(a, ph, base, rise) - 0.3, th = (1.4 + rand() * 1.8) * r / 70, tw = th * 0.32, x = Math.cos(a) * r, z = Math.sin(a) * r, tx = -Math.sin(a) * tw, tz = Math.cos(a) * tw;
          c.copy(top).multiplyScalar(0.8);
          tri([x - tx, hh, z - tz, x + tx, hh, z + tz, x, hh + th, z], [c, c, c]);
        }
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
  m.name = 'starobservatory:ridges';
  Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
  return m;
}

/** A few tiny warm village lights far off, in small clusters on the second ridge's face, only where the first ridge dips low enough to show them (a saddle). */
export function villageLights() {
  const rand = mulberry32(0x7111a9e), pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), [near, mid] = RIDGES, eye = 2.5, r = mid[0] - 2;
  for (let s = 0; s < 48; s++) {
    const a0 = (s / 48) * Math.PI * 2, show = (ridgeHeight(a0, PH[0], near[1], near[2]) - eye) * (r / near[0]) + eye + 0.8, cap = ridgeHeight(a0, PH[1], mid[1], mid[2]) * 0.7;
    if (show > cap || rand() < 0.4) continue; // hidden behind the near ridge, or just no village here
    for (let i = 0, n = 3 + Math.floor(rand() * 6); i < n; i++) {
      const a = a0 + (rand() - 0.5) * 0.06, k = 0.55 + rand() * 0.45;
      pos.push(Math.cos(a) * r, show + rand() * Math.min(2.5, cap - show), Math.sin(a) * r);
      col.push(k, k * 0.74, k * 0.42);
    }
  }
  const p = points(pos, col, softDot(32, 0.3), 2.6, false, 'starobservatory-sky:village');
  p.renderOrder = 0; // in front of the far ridge, behind the near one (depth decides)
  return p;
}
