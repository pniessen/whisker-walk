// =============================================================================
// MANGROVE BOARDWALK: the grey heron's shape (the life, mangroveboardwalklife.js, poses it). One joined body (a slim body, the long folded grey
// wings with dark tips past the tail, an S-shaped neck, two thin legs with toes) and, on its own pivot at the top of the neck, the head with a
// yellow dagger bill, two eyes and a dark crest. Built with the nature kit's mesher; faces +z, feet at y 0. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import { createMesher, rgb } from './natureplantgeo.js';
import { litMaterial } from '../render/materials.js';

/** The heron's colours. */
export const HERON_LOOK = Object.freeze({ back: 0x8f9aa3, belly: 0xd4d9dc, wing: 0x6c7781, tip: 0x2f343a, neck: 0xe2e6e8, bill: 0xe0b24a, billTip: 0xb07a24, leg: 0xc9b46a, eye: 0x1c1410 });
/** Where the head's pivot sits on the body (the top of the S of the neck). */
export const HERON_HEAD_AT = Object.freeze([0, 1.36, 0.3]);

/** @param {ReturnType<typeof createMesher>} m */
function body(m) {
  const C = HERON_LOOK, back = rgb(C.back), belly = rgb(C.belly), wing = rgb(C.wing), tip = rgb(C.tip), neck = rgb(C.neck), leg = rgb(C.leg);
  m.blob([0, 0.82, -0.05], [0.16, 0.19, 0.36], 11, back, belly, 0, { detail: 1, jitter: 0.06, lowest: 0.85 }); // the slim body
  m.blob([0, 0.76, -0.42], [0.07, 0.045, 0.15], 12, back, belly, 0, { detail: 0, jitter: 0.05, lowest: 0.8 }); // the tail
  for (const sx of [-1, 1]) {
    m.blob([sx * 0.11, 0.87, -0.12], [0.065, 0.16, 0.42], 13 + sx, wing, back, 0, { detail: 1, jitter: 0.05, lowest: 0.9 }); // a long folded wing along the flank
    m.ribbon([[sx * 0.1, 0.84, -0.32], [sx * 0.08, 0.8, -0.5], [sx * 0.05, 0.75, -0.66]], (u) => 0.1 * (1 - u) + 0.01, [1, 0], wing, tip, 0); // its dark flight feathers, past the tail
    m.tube([[sx * 0.06, 0, 0.02], [sx * 0.06, 0.38, 0.0], [sx * 0.06, 0.72, -0.02]], () => 0.017, 4, leg, leg, 0); // a thin leg
    for (const a of [-0.5, 0, 0.5]) m.tube([[sx * 0.06, 0.01, 0.02], [sx * 0.06 + Math.sin(a) * 0.12, 0.005, 0.02 + Math.cos(a) * 0.12]], () => 0.008, 3, leg, leg, 0); // three toes forward
  }
  // the S-shaped neck: out and forward from the breast, back, then forward again under the head
  const H = HERON_HEAD_AT;
  m.tube([[0, 0.9, 0.2], [0, 1.04, 0.34], [0, 1.16, 0.24], [0, 1.27, 0.24], [H[0], H[1], H[2]]], (u) => 0.055 - 0.025 * u, 6, belly, neck, 0);
}

/** @param {ReturnType<typeof createMesher>} m */
function headShape(m) {
  const C = HERON_LOOK, neck = rgb(C.neck), belly = rgb(C.belly), eye = rgb(C.eye), tip = rgb(C.tip);
  m.blob([0, 0.02, 0.02], [0.05, 0.055, 0.085], 21, neck, belly, 0, { detail: 1, jitter: 0.04, lowest: 0.9 });
  m.tube([[0, 0.01, 0.07], [0, 0.0, 0.2], [0, -0.012, 0.33]], (u) => 0.022 * (1 - u) + 0.002, 4, rgb(C.bill), rgb(C.billTip), 0); // the yellow dagger bill
  for (const sx of [-1, 1]) m.blob([sx * 0.042, 0.03, 0.06], [0.012, 0.012, 0.012], 22 + sx, eye, eye, 0, { detail: 0, jitter: 0 });
  m.tube([[0, 0.055, -0.02], [0, 0.05, -0.1], [0, 0.03, -0.17]], (u) => 0.012 * (1 - u) + 0.002, 3, tip, tip, 0); // the dark crest
}

/** The heron: `root` holds the joined body, `head` (a pivot at HERON_HEAD_AT) the head and bill. The caller disposes `geos` and `material`. */
export function heronFigure() {
  const material = litMaterial(0xffffff, { vertexColors: true, roughness: 0.85 });
  const b = createMesher(), h = createMesher();
  body(b);
  headShape(h);
  const geos = [b.build(), h.build()];
  const root = new THREE.Group(), head = new THREE.Group(), bodyMesh = new THREE.Mesh(geos[0], material), headMesh = new THREE.Mesh(geos[1], material);
  bodyMesh.name = 'mangroveboardwalk:heron-body';
  headMesh.name = 'mangroveboardwalk:heron-head';
  head.position.set(HERON_HEAD_AT[0], HERON_HEAD_AT[1], HERON_HEAD_AT[2]);
  head.add(headMesh);
  root.add(bodyMesh, head);
  return { root, head, geos, material, meshes: [bodyMesh, headMesh] };
}
