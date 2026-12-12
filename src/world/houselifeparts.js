// Parts of the old house's life (houselife.js createHouseLife), lifted out whole: the partners' name tags,
// the furniture's fade hold, the yarn ball kept out of the walls, and the writing of the sunk walls and panes.
import { SINK } from '../housewalls.js';
import { CAT_LOOK_Y } from '../cat/model.js';
import { HOLD_PAD } from './housefinds.js';
import { segmentHitsBox } from '../treefadebox.js';
import { toyStop } from './housethings.js';

/** @typedef {import("three").Object3D} Obj */
/** @typedef {{ active?: boolean, held?: boolean, mesh: Obj, setPosition: (p: { x: number, y?: number, z: number }) => void }} Toy */
/** @typedef {{ sections: { id: string, base: number }[], sectionMeshes: Map<string, Obj>, panes: Map<string, Obj[]>, sink: { fraction: (id: string) => number }, drawing: { full: ReadonlySet<string> | null }, lid: { shown: boolean } | null, lidMeshes: Obj[], none: readonly Obj[] }} SectionParts */
/** @typedef {readonly { local?: boolean, group: { position: { x: number, z: number } }, tag?: { material: { depthTest: boolean }, renderOrder: number } | null }[]} Partners */

// A partner's name tag: drawn after everything see-through in the house (panes and faded
// furniture 0, dust 2, slash 5), over its walls, but before chat bubbles (order 10):
// fitBubbleOnRender (nametag.js) reads the tag's matrixWorld, so the tag must draw first.
export const HOUSE_TAG_ORDER = 9;
export const HOLD_SHY = 0.3; // m: the line stops this short of her middle (her body), toward the camera
const TELEPORT = 25; // m/s: no ball rolls this fast
// which of the two secret doors stand open (the library's bookcase, the kids' wardrobe), as toyStop reads them
const DOORS = [false, true].map((a) => [false, true].map((b) => Object.freeze({ secretOpen: a, wardrobeOpen: b })));

// Whether the segment a-b, seen from above, meets the rectangle grown by pad (slab clipping).
export function segmentNearRect(/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz, /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ pad) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  const clip = (/** @type {number} */ p, /** @type {number} */ q) => {
    if (Math.abs(p) < 1e-12) return q >= 0;
    const k = q / p;
    if (p < 0) { if (k > t1) return false; if (k > t0) t0 = k; } else { if (k < t0) return false; if (k < t1) t1 = k; }
    return true;
  };
  return clip(-dx, ax - (r.minX - pad)) && clip(dx, r.maxX + pad - ax)
    && clip(-dz, az - (r.minZ - pad)) && clip(dz, r.maxZ + pad - az) && t0 <= t1;
}

// The partners' name tags, over the walls; what each had first, for dispose.
export function createNameTags(/** @type {Partners} */ none) {
  const tagRest = new Map();
  let tagList = none;
  return {
    update(/** @type {Partners} */ list) {
      if (list !== tagList) {
        tagList = list;
        for (const e of list) if (e.tag && !tagRest.has(e.tag)) tagRest.set(e.tag, [e.tag.material.depthTest, e.tag.renderOrder]);
      }
      for (let i = 0; i < list.length; i++) {
        const g = list[i].tag;
        if (g) { g.material.depthTest = false; g.renderOrder = HOUSE_TAG_ORDER; }
      }
    },
    dispose() { tagRest.forEach((r, g) => { g.material.depthTest = r[0]; g.renderOrder = r[1]; }); },
  };
}

// Each fading piece held solid unless it stands in the camera's line to her (see the top of houselife.js).
export function createFadeHold(/** @type {readonly { obj: Obj, minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number }[]} */ fading) {
  const look = { x: 0, y: 0, z: 0 };
  return {
    update(/** @type {{ x: number, y: number, z: number }} */ catPos, /** @type {{ x: number, y: number, z: number }} */ cam) {
      look.x = catPos.x;
      look.y = catPos.y + CAT_LOOK_Y;
      look.z = catPos.z;
      const d = Math.hypot(cam.x - catPos.x, cam.z - catPos.z);
      const k = d > HOLD_SHY ? HOLD_SHY / d : 0;
      const ex = catPos.x + (cam.x - catPos.x) * k;
      const ez = catPos.z + (cam.z - catPos.z) * k;
      for (let i = 0; i < fading.length; i++) {
        const p = fading[i];
        p.obj.userData.fadeHold = !(segmentHitsBox(cam, look, p) || segmentNearRect(cam.x, cam.z, ex, ez, p, HOLD_PAD));
      }
    },
    dispose() { for (const p of fading) p.obj.userData.fadeHold = false; },
  };
}

// The yarn ball, after toy.update (main.js): stopped at a wall it rolled into since last frame.
// `open()` says which secret doors stand open: [library bookcase, kids' wardrobe].
export function createBallKeeper(/** @type {Toy | null} */ toy, /** @type {() => [boolean, boolean]} */ open, /** @type {(p: { x: number, z: number }) => number} */ floorY) {
  let ballX = 0, ballZ = 0, ballSeen = false;
  return function keepBall(/** @type {number} */ dt) {
    if (!toy?.active || toy.held) { ballSeen = false; return; }
    const p = toy.mesh.position;
    if (ballSeen && Math.hypot(p.x - ballX, p.z - ballZ) <= TELEPORT * Math.max(dt, 1 / 60)) {
      const [a, b] = open();
      const stop = /** @type {{ x: number, y?: number, z: number } | null} */ (toyStop(ballX, ballZ, p.x, p.z, DOORS[+a][+b]));
      // set down on the floor under the stop (toy.setPosition lifts it onto any ledge): the
      // cellar and its stair are below the lawn, so a height of 0 had it fall from up there
      if (stop) { stop.y = floorY(stop); toy.setPosition(stop); }
    }
    ballSeen = true;
    ballX = p.x;
    ballZ = p.z;
  };
}

// The section meshes and the panes, as the sink stands now (and put back at dispose).
export function createSectionWriter(/** @type {SectionParts} */ o) {
  const { sections, sectionMeshes, panes, sink, drawing, lid, lidMeshes, none } = o;
  const ids = sections.map((/** @type {{ id: string }} */ s) => s.id);
  const meshes = ids.map((/** @type {string} */ id) => sectionMeshes.get(id) ?? null);
  const paneLists = ids.map((/** @type {string} */ id) => panes.get(id) ?? none);
  const bases = sections.map((/** @type {{ base: number }} */ s) => s.base);
  const paneRest = paneLists.map((/** @type {readonly Obj[]} */ list) => list.map((/** @type {Obj} */ p) => p.position.y)); // each pane's standing height
  const paneZone = paneLists.map((/** @type {readonly Obj[]} */ list) => list.map((/** @type {Obj} */ p) => p.userData.paneZone ?? null)); // a wing pane is shown with its zone
  return {
    write() {
      for (let i = 0; i < ids.length; i++) {
        const f = sink.fraction(ids[i]);
        const m = meshes[i];
        if (m) {
          m.scale.y = f;
          m.visible = f > 0;
          if (m.userData.decoMat) m.userData.decoMat.visible = f > 0.95; // pictures and curtains would squash to strips
        }
        const list = paneLists[i];
        for (let k = 0; k < list.length; k++) {
          const p = list[k];
          p.visible = f >= SINK.paneHide && (paneZone[i][k] === null || /** @type {ReadonlySet<string>} */ (drawing.full).has(paneZone[i][k]));
          p.scale.y = f;
          p.position.y = bases[i] + (paneRest[i][k] - bases[i]) * f;
        }
      }
      for (let i = 0; i < lidMeshes.length; i++) lidMeshes[i].visible = /** @type {{ shown: boolean }} */ (lid).shown;
    },
    restore() {
      lidMeshes.forEach((m) => { m.visible = true; });
      for (const m of meshes) {
        if (!m) continue;
        m.scale.y = 1;
        m.visible = true;
      }
      paneLists.forEach((/** @type {readonly Obj[]} */ list, /** @type {number} */ i) => list.forEach((/** @type {Obj} */ p, /** @type {number} */ k) => {
        p.visible = true;
        p.scale.y = 1;
        p.position.y = paneRest[i][k];
      }));
    },
  };
}
