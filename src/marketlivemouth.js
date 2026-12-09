// The Market Square's life: a treat's mesh in a cat's mouth (hers, or a partner's).
// Split out of marketlive.js's createMarketLive (engineering review F); the behaviour is the same.
import * as THREE from 'three';
import { MARKET } from './marketrules.js';
import { withLocalUuids } from './world/localuuids.js';
import { buildTreatMesh } from './world/marketparts.js';
import { placeInMouth, leaveMouth } from './carrylook.js';

export function meshFor(rec, kind) {
    let m = rec.meshes[kind];
    if (!m) {
      m = withLocalUuids(`market-mouth:${rec.who}:${kind}`, () => buildTreatMesh(kind));
      m.name = `marketMouth:${rec.who}:${kind}`;
      m.userData.noCast = true;
      m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.userData.noCast = true; } });
      rec.meshes[kind] = m;
    }
    return m;
  }
export function freeMeshes(rec) {
    for (const kind of Object.keys(rec.meshes)) {
      const m = rec.meshes[kind];
      m.removeFromParent();
      m.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
      delete rec.meshes[kind];
    }
  }
export function showInMouth(mesh, holder, t) {
    if (!mesh) return;
    const left = t <= MARKET.HOLD_S ? 1 : Math.max(0.001, 1 - (t - MARKET.HOLD_S) / MARKET.MUNCH_S);
    leaveMouth(mesh);
    mesh.scale.setScalar(1);
    if (holder) placeInMouth(mesh, holder);
    mesh.scale.multiplyScalar(left); // (eaten: it shrinks away)
  }

export function stepRemoteMunch(rec, dt) {
  const m = rec.munch;
  if (!m.active) return;
  m.t += dt;
  if (m.t >= MARKET.HOLD_S + MARKET.MUNCH_S) { endRemoteMunch(rec); return; }
  showInMouth(m.mesh, rec.entry?.group, m.t);
}
export function endRemoteMunch(rec) {
  const m = rec.munch;
  m.active = false;
  if (m.mesh) { m.mesh.removeFromParent(); m.mesh = null; }
}
