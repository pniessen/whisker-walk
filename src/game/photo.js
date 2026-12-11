// Photo mode (the C-key camera), lifted out of main.js's init() closure.
//
// Both functions already took the live session `s` as their first argument,
// so this is a straight lift; the factory only makes the renderer/camera/
// album/audio dependencies explicit. renderFrame is injected rather than
// imported because snapPhoto needs the SAME composer-aware frame the render
// loop draws — the thumbnail is grabbed straight off renderer.domElement
// right after it, so a plain renderer.render() here would read back an
// un-bloomed frame on the high tier.

import * as THREE from 'three';
import { labelFor, critterLabel, critterKey } from './labels.js';
/** @typedef {import('../types/gameplay.js').PlaySession} PlaySession */

// How far the cat may be from a subject for a photo, and how near the view's middle it must be (the dot of the two directions).
export const PHOTO_RANGE = 12;
export const PHOTO_CENTRE_DOT = 0.75;
// The subject in the middle of the view: its direction is read from the camera (what the child sees), but its distance from the
// CAT. The camera rides 4.5 to 11 m behind the cat, so measured from it a subject 8 m ahead of the cat read as 12 m or more away: "Just scenery".
/** @template {{ pos: THREE.Vector3 }} C @param {C[]} candidates @param {THREE.Vector3} camPos @param {{ x: number, z: number }} catPos @param {THREE.Vector3} forward @returns {C | null} */
export function pickPhotoSubject(candidates, camPos, catPos, forward) {
  /** @type {C | null} */ let best = null;
  let bestDot = PHOTO_CENTRE_DOT;
  for (const c of candidates) {
    if (Math.hypot(c.pos.x - catPos.x, c.pos.z - catPos.z) > PHOTO_RANGE) continue;
    const to = c.pos.clone().sub(camPos).setY(0);
    const dot = to.normalize().dot(forward);
    if (dot > bestDot) { bestDot = dot; best = c; }
  }
  return best;
}

/** @typedef {{ renderer: THREE.WebGLRenderer, camera: THREE.Camera, player: import('../types/gameplay.js').Player, album: ReturnType<typeof import('../album.js').createAlbum>, hud: import('../types/gameplay.js').Hud, log: import('../types/gameplay.js').Log, audio: import('../types/gameplay.js').Audio, renderFrame: () => void, noteGoal: (type: string) => void }} PhotoDeps */
/** @param {PhotoDeps} deps @returns {Pick<import('../types/gameplay.js').PlayCalls, 'snapPhoto' | 'findPhotoSubject'>} */
export function createPhotoMode({ renderer, camera, player, album, hud, log, audio, renderFrame, noteGoal }) {
  function findPhotoSubject(/** @type {PlaySession} */ s) {
    const candidates = /** @type {{ key: string, label: string, pos: THREE.Vector3 }[]} */ ([]);
    for (const c of s.critters.list) {
      if (c.spottable && !c.fleeing) candidates.push({ key: `critter-${critterKey(c)}`, label: critterLabel(c), pos: c.group.position });
    }
    for (const a of [...(s.farm?.spottable ?? []), ...(s.areaLife?.spottable ?? [])]) candidates.push({ key: `critter-${a.type}`, label: a.label ?? labelFor(a.type), pos: a.pos }); // (an area's own animals carry their label: the Reef's sea life)
    // v21 3b Task 16: the yard dog is the photo subject the critter dog was.
    const dogAt = s.dog?.spotPos;
    if (dogAt) candidates.push({ key: 'critter-dog', label: labelFor('dog'), pos: new THREE.Vector3(dogAt.x, 0, dogAt.z) });
    for (const st of s.strayCats.strays) candidates.push({ key: 'stray', label: 'a stray cat', pos: st.group.position });
    for (const r of s.remotes.list) {
      // a co-walker not drawn yet (no state: remotecats.js) is no subject
      if (r.group.visible !== false) candidates.push({ key: 'friend-pet', label: r.petName, pos: r.group.position });
    }
    for (const g of s.ghosts.list) candidates.push({ key: 'friend-pet', label: g.petName, pos: g.group.position });
    for (const sec of s.secrets?.list ?? []) {
      if (sec.group.visible) candidates.push({ key: sec.key, label: sec.label, pos: sec.group.position });
    }
    if (s.activeMoment) {
      candidates.push({ key: `moment-${s.activeMoment.m.id}`, label: s.activeMoment.m.label, pos: new THREE.Vector3(s.activeMoment.m.x, 0, s.activeMoment.m.z) });
    }
    for (const sc of s.areaData.scenics) candidates.push({ key: `scenic-${sc.id}`, label: sc.label, pos: new THREE.Vector3(sc.x, 0, sc.z) });
    return pickPhotoSubject(candidates, camera.position, player.position, player.forward());
  }

  function snapPhoto(/** @type {PlaySession} */ s) {
    audio.shutter();
    const subject = findPhotoSubject(s);
    if (!subject) {
      hud.toast('Just scenery… get closer to something!');
      return;
    }
    renderFrame();
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 160;
    thumbCanvas.height = 120;
    /** @type {CanvasRenderingContext2D} */ (thumbCanvas.getContext('2d')).drawImage(renderer.domElement, 0, 0, 160, 120);
    const first = album.add({
      key: subject.key, label: subject.label, area: s.areaData.name,
      thumb: thumbCanvas.toDataURL('image/jpeg', 0.6),
      date: new Date().toISOString().slice(0, 10),
    });
    hud.toast(`📸 ${subject.label}`);
    if (first) log.awardOnce('photo', `photo-${subject.key}`, `your first photo of ${subject.label}`);
    else noteGoal('photo');
  }

  return { findPhotoSubject, snapPhoto };
}
