// The Odd Sock Mystery in the world: the washing line and the woman, the marks in the dirt, the three patches, the porch and what
// is under it, the mouse, and the things she can carry. index.js says what the state is; this shows it. Nothing here saves.
import * as THREE from 'three';
import { withLocalUuids } from '../../world/localuuids.js';
import { buildHat } from '../../cat/hats.js';
import { cuesOn } from '../../cues.js';
import * as P from './props.js';
import { FLAG, HOOK_OF, STUB_OF, SOCK_FLAGS, SOCKS_HOME, LABELS, MOUTH } from './rules.js';
import {
  POSTS, LINE_Y, WOMAN, BOARD, PEG, DRAG_FROM, TRAIL_END, WRONG_TRAILS, SUSPECTS, PATCHES, PORCH, NEST, ROOF_PERCHES, CRACK, HOLLOW, SOFT, SHELLS, OAK_SHELLS,
} from './layout.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('./rules.js').SockState} SockState */
/** @typedef {{ x: number, z: number }} Pt */

const GLINTS = 4;
export const GLINT_R = 14; // a clue glints from this far
const SHRUG_S = 2.2;
export const CHEER_S = 3.5;
const PRIZE_SCALE = 1.35; // the cap she wins, as it comes down over her: a little bigger than worn, so it reads on a phone
const LINE_SOCKS = [0.12, 0.54, 0.74]; // along the line: the odd ones still pegged
const BACK_SOCKS = [0.3, 0.38, 0.95]; // where the three come home to

/** Where a thing she can carry lies when it is not in her mouth. @returns {Pt} */
export function homeOf(/** @type {string} */ id) {
  if (id.startsWith('stub-')) return PATCHES[/** @type {keyof typeof PATCHES} */ (id.slice(5))];
  if (id.startsWith('sock')) { const i = Number(id.slice(4)) - 1; return { x: NEST.x - 0.55 + i * 0.28, z: NEST.z + 0.22 }; }
  if (id === 'button') return CRACK;
  return SOFT[/** @type {keyof typeof SOFT} */ (id)];
}

/** @param {StoryHost} host */
export function createSockScene(host) {
  /** @template T @param {string} key @param {() => T} fn @returns {T} */
  const local = (key, fn) => /** @type {T} */ (withLocalUuids(`sock-story:${key}`, fn));
  const items = () => host.session.carry?.items;
  const root = local('group', () => host.add(new THREE.Group()));
  root.name = 'sockStory';
  const y = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const put = (/** @type {string} */ key, /** @type {() => THREE.Mesh} */ make) => { const m = local(key, make); root.add(m); return m; };

  // ---- the line, the woman, her board -------------------------------------
  put('line', () => P.lineMesh(POSTS, LINE_Y));
  const along = (/** @type {number} */ u) => ({ x: POSTS[0].x + (POSTS[1].x - POSTS[0].x) * u, z: POSTS[0].z });
  const hung = LINE_SOCKS.map((u, i) => put(`hung${i}`, () => P.hungSock(i, along(u), LINE_Y)));
  const home = BACK_SOCKS.map((u, i) => put(`home${i}`, () => {
    const m = P.sockMesh(i);
    m.position.set(along(u).x, LINE_Y - 0.14, POSTS[0].z);
    m.rotation.y = Math.PI / 2;
    return m;
  }));
  for (const p of POSTS) host.addCollider({ x: p.x, z: p.z, r: 0.12 });
  const people = /** @type {typeof import('../../people/index.js').createPeopleKit | undefined} */ (host.walk.people);
  const kit = people ? local('woman', () => people()) : null;
  const woman = new THREE.Group();
  woman.name = 'sockStory:woman';
  let figure = /** @type {NonNullable<typeof kit>['people'][number] | null} */ (null);
  if (kit) {
    local('woman-figure', () => {
      const spot = kit.buildSpot({ x: WOMAN.x, z: WOMAN.z, kind: 'adult', sex: 'f', hat: null, hairColor: 'brown', top: { kind: 'tshirt', color: 0x8a5ac0 }, bottom: { kind: 'skirt', color: 0x3e5a7a }, shoes: 0x7a3a30 });
      figure = spot.people[0];
      figure.setDetail('far');
      figure.figure.rotation.y = Math.PI;
      woman.add(figure.figure);
    });
    woman.position.set(WOMAN.x, y(WOMAN), WOMAN.z);
    woman.rotation.y = WOMAN.yaw;
    woman.traverse((m) => { m.castShadow = false; m.userData.noCast = true; });
    root.add(woman);
  }
  // the two odd socks she is left holding
  const held = put('held', () => { const m = P.sockMesh(2); m.position.set(WOMAN.x - 0.34, y(WOMAN) + 0.82, WOMAN.z + 0.12); return m; });
  host.addCollider({ x: WOMAN.x, z: WOMAN.z, r: 0.3 });
  let posed = '';
  function pose(/** @type {string} */ mode, /** @type {number} */ t) {
    if (!kit || !figure || (mode === posed && mode === 'stand')) return;
    posed = mode;
    kit.pose(figure, { mode, t, reducedMotion: host.reducedMotion });
    kit.applyPose(figure, 0, 0);
  }
  let shrug = 0;
  let cheer = 0;
  let cap = /** @type {THREE.Mesh | null} */ (null);
  let t = 0;

  // ---- the marks -----------------------------------------------------------
  const thread = put('thread', () => P.pegThread(PEG, LINE_Y));
  put('drag', () => P.dragMesh('drag', DRAG_FROM, TRAIL_END));
  const wrong = WRONG_TRAILS.map((w, i) => put(`wrong${i}`, () => P.dragMesh(`wrong${i}`, w.from, w.to)));
  for (const who of SUSPECTS) put(`prints:${who}`, () => P.printsMesh(who, { x: 24.1 + SUSPECTS.indexOf(who) * 0.25, z: -5.4 }, PATCHES[who]));
  const board = put('board', () => P.boardMesh(BOARD));
  const proof = put('proof', () => { const m = P.stubMesh('stub-mouse'); m.position.set(BOARD.x + 0.02, y(BOARD) + 0.09, BOARD.z + 0.14); return m; });

  // ---- the patches ----------------------------------------------------------
  const stakes = /** @type {Record<string, THREE.Mesh>} */ ({});
  const strands = /** @type {Record<string, THREE.Mesh>} */ ({});
  const wools = /** @type {Record<string, THREE.Mesh>} */ ({});
  for (const who of SUSPECTS) {
    put(`patch:${who}`, () => P.patchMesh(who, PATCHES[who]));
    stakes[who] = put(`stake:${who}`, () => P.stakeMesh(who, PATCHES[who]));
    strands[who] = put(`strand:${who}`, () => P.strandMesh(who, PATCHES[who]));
    wools[who] = put(`woolPatch:${who}`, () => P.woolPatchMesh(who, PATCHES[who]));
  }

  // ---- the porch ------------------------------------------------------------
  put('porch', P.porchFrame);
  const floor = put('porchFloor', P.porchFloor);
  const roof = put('porchRoof', P.porchRoof);
  const gap = put('shade', P.shadeMesh);
  for (const m of [floor, roof, gap]) /** @type {THREE.Material} */ (m.material).transparent = true;
  /** @type {THREE.Material} */ (gap.material).opacity = 0.75;
  for (const sx of [-1, 1]) host.addCollider({ x: PORCH.x + sx * (PORCH.w / 2 - 0.08), z: PORCH.z + PORCH.d / 2 - 0.08, r: 0.09 });
  for (let i = 0; i <= 4; i++) host.addCollider({ x: PORCH.x - PORCH.w / 2 + (PORCH.w * i) / 4, z: PORCH.z - PORCH.d / 2 - 0.1, r: 0.2 });
  for (const p of ROOF_PERCHES) host.addPerch({ ...p, storyRoof: true });
  const crack = put('crack', () => P.crackMesh(CRACK, PORCH.roof + 0.04));
  const nest = put('nest', () => P.nestMesh(NEST));
  const babies = [0, 1, 2].map((i) => put(`baby${i}`, () => { const m = P.babyMesh(i); m.position.set(NEST.x - 0.12 + i * 0.12, y(NEST) + 0.1, NEST.z - 0.04 + (i % 2) * 0.08); m.rotation.y = i - 1; return m; }));
  const warm = put('warm', () => { const m = P.pompomMesh(); m.position.set(NEST.x, y(NEST) + 0.11, NEST.z - 0.18); return m; });
  const lead = put('leadThread', P.leadThread);
  const mouse = put('mouse', P.mouseMesh);
  const shells = put('shells', () => P.shellsMesh('shells', SHELLS));
  const oakShells = put('oakShells', () => P.shellsMesh('oakShells', OAK_SHELLS));
  const dangle = put('dangle', P.danglingThread);
  const hollow = put('hollow', () => P.hollowMesh(HOLLOW));

  // ---- what she can carry ------------------------------------------------------
  for (const id of MOUTH.slice(1)) {
    local(`item:${id}`, () => {
      const mesh = id.startsWith('stub-') ? P.stubMesh(/** @type {'stub-dog'} */ (id))
        : id.startsWith('sock') ? P.sockMesh(Number(id.slice(4)) - 1)
          : id === 'button' ? P.buttonMesh() : id === 'pompom' ? P.pompomMesh() : id === 'flannel' ? P.flannelMesh() : P.towelMesh();
      host.addItem({ id, kind: 'ribbon', label: LABELS[/** @type {keyof typeof LABELS} */ (id)], mesh, ...homeOf(id) });
      host.removeItem(id);
    });
  }

  // Which things lie out in this state (not counting the one in her mouth). `out`: the mouse has brought the button out.
  /** @param {SockState} st @param {boolean} out @returns {string[]} */
  function lying(st, out) {
    const f = st.flags, ids = /** @type {string[]} */ ([]);
    if (!(f & FLAG.NAMED)) for (const who of SUSPECTS) if (f & STUB_OF[who]) ids.push(`stub-${who}`);
    if (f & FLAG.NEST && !(f & FLAG.WARM)) ids.push('pompom', 'flannel', 'towel');
    if (f & FLAG.NAMED) SOCK_FLAGS.forEach((bit, i) => { if (!(f & bit)) ids.push(`sock${i + 1}`); });
    if (st.open && out) ids.push('button');
    return ids.filter((id) => id !== st.mouth);
  }
  let out = /** @type {string[]} */ ([]);

  /** @param {SockState} st @param {boolean} fetched */
  function sync(st, fetched) {
    const f = st.flags, named = (f & FLAG.NAMED) !== 0, solved = (f & FLAG.BUTTON) !== 0;
    for (let i = 0; i < hung.length; i++) hung[i].visible = !(i === 2 && f & FLAG.WRONG);
    home.forEach((m, i) => { m.visible = (f & SOCK_FLAGS[i]) !== 0; });
    held.visible = (f & SOCKS_HOME) !== SOCKS_HOME;
    thread.visible = !named;
    wrong.forEach((m, i) => { m.visible = st.trail === i + 1; });
    board.visible = (f & (FLAG.THREAD | FLAG.DRAG)) !== 0;
    proof.visible = named;
    for (const who of SUSPECTS) {
      const hooked = (f & HOOK_OF[who]) !== 0 && !named;
      stakes[who].visible = hooked;
      strands[who].visible = hooked && !(f & STUB_OF[who]);
      wools[who].visible = cuesOn() && hooked && !(f & STUB_OF[who]); // (?cues=1: the wool she set down shows as a patch)
    }
    nest.visible = named;
    for (const m of babies) m.visible = named;
    warm.visible = (f & FLAG.WARM) !== 0;
    lead.visible = named && (f & SOCKS_HOME) !== SOCKS_HOME;
    const caseOn = st.open === 1;
    shells.visible = caseOn;
    oakShells.visible = caseOn;
    dangle.visible = caseOn && !solved && !fetched;
    hollow.visible = caseOn;
    crack.visible = caseOn && !fetched;

    const next = lying(st, fetched);
    for (const id of MOUTH.slice(1)) {
      if (id === st.mouth) { if (host.holding() !== id) { host.removeItem(id); host.hold(id); } } else if (!next.includes(id)) host.removeItem(id);
    }
    for (const id of next) {
      if (host.holding() === id) host.removeItem(id);
      const at = homeOf(id);
      items()?.showAt(`story-neighborhood-${id}`, at.x, at.z);
      if (id === 'button') {
        const it = /** @type {{ mesh?: THREE.Object3D } | undefined} */ (items()?.list.find((i) => i.id === 'story-neighborhood-button'));
        if (it?.mesh) it.mesh.position.y = PORCH.roof + 0.1;
      }
    }
    out = next;
  }

  // ---- glints ------------------------------------------------------------
  const glints = Array.from({ length: GLINTS }, (_, i) => put(`glint${i}`, P.glintMesh));
  /** @param {{ x: number, z: number, h?: number }[]} targets @param {Pt} cat */
  function glint(targets, cat) {
    const near = targets.filter((p) => Math.hypot(p.x - cat.x, p.z - cat.z) < GLINT_R);
    glints.forEach((g, i) => {
      const p = near[i];
      g.visible = !!p;
      if (!p) return;
      g.position.set(p.x, y(p) + (p.h ?? 0.55) + (host.reducedMotion ? 0 : Math.sin(t * 3 + i) * 0.05), p.z);
      g.rotation.y = host.reducedMotion ? 0 : t * 2;
    });
  }

  return {
    sync, glint,
    get lying() { return out; },
    /** the dark gap and the porch over it: seen through while she is under it */
    seeThrough(/** @type {boolean} */ under, /** @type {number} */ dt) {
      for (const m of [floor, roof]) {
        const mat = /** @type {THREE.MeshStandardMaterial} */ (m.material);
        const want = under ? 0.22 : 1;
        mat.opacity += (want - mat.opacity) * Math.min(1, dt * 8);
        mat.depthWrite = mat.opacity > 0.9;
      }
    },
    /** @param {number} x @param {number} h @param {number} z @param {number} yaw */
    placeMouse(x, h, z, yaw, /** @type {boolean} */ seen) {
      mouse.visible = seen;
      mouse.position.set(x, h, z);
      mouse.rotation.y = yaw;
    },
    mouse,
    /** the babies shiver (a sock was tugged) */
    shiver(/** @type {number} */ k) {
      babies.forEach((m, i) => { m.position.x = NEST.x - 0.12 + i * 0.12 + (k > 0 && !host.reducedMotion ? Math.sin(k * 60 + i * 2) * 0.018 : 0); });
    },
    shrug() { shrug = SHRUG_S; },
    get shrugging() { return shrug > 0; },
    /** the case is closed: she waves, and the cap comes down over the cat */
    cheer() {
      cheer = CHEER_S;
      if (cap) return;
      cap = local('prize', () => buildHat('detectivecap', { simple: true }));
      if (!cap) return;
      cap.name = 'sockStory:prize';
      cap.scale.setScalar(PRIZE_SCALE);
      cap.userData.noCast = true;
      cap.visible = false;
      root.add(cap);
    },
    update(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number }} */ catPos) {
      t += dt;
      shrug = Math.max(0, shrug - dt);
      cheer = Math.max(0, cheer - dt);
      if (shrug > 0) pose('dismay', t);
      else if (cheer > 0) pose('wave', t);
      else pose('stand', 0);
      if (!cap) return;
      cap.visible = cheer > 0;
      const down = host.reducedMotion ? 1 : Math.min(1, (CHEER_S - cheer) / 1.4);
      cap.position.set(catPos.x, catPos.y + 1.45 - 0.55 * down, catPos.z);
      cap.rotation.set(0.35, host.reducedMotion ? 2.4 : (CHEER_S - cheer) * 3.2, 0, 'YXZ'); // tipped, so its peak and checks show as it turns
    },
    dispose() {
      for (const id of MOUTH.slice(1)) host.removeItem(id);
      kit?.dispose();
    },
  };
}
