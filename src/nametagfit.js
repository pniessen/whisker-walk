import * as THREE from 'three';

// Canvas geometry - moved from nametag.js
const TAG_W = 256;
const TAG_H = 64;

// Two-line tag geometry
const SUB_TAG_H = 96;
const TAG_SCALE_X = 1.4;
const TAG_SCALE_Y = 0.35;
const SUB_TAG_SCALE_Y = TAG_SCALE_Y * (SUB_TAG_H / TAG_H);
const SUB_LIFT = (SUB_TAG_SCALE_Y - TAG_SCALE_Y) / 2;
const SUB_TAG_W = 384;
const SUB_TAG_SCALE_X = TAG_SCALE_X * (SUB_TAG_W / TAG_W);
const SUB_PX_AT_CAP = 13;

// --- Camp tag budget -------------------------------------------
export const CAMP_TAG_MAX = 2;
export const TAG_FADE_M = 1;
const picked = [];
const before = (e, i, f, j) => (e.keep !== f.keep ? !!e.keep : e.d !== f.d ? e.d < f.d : i < j);
export function tagBudget(entries, max = CAMP_TAG_MAX, out = new Map()) {
  out.clear();
  if (!entries || !(max > 0)) return out;
  picked.length = 0;
  let nearest = /** @type {{ d: number } | null} */ (null);
  for (let k = 0; k < max; k++) {
    let bi = -1;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (!e || !(e.d < e.range) || picked.includes(i)) continue;
      if (bi < 0 || before(e, i, entries[bi], bi)) bi = i;
    }
    if (bi < 0) break;
    picked.push(bi);
    const e = entries[bi];
    if (!nearest || e.d < nearest.d) nearest = e;
  }
  for (const i of picked) {
    const e = entries[i];
    const f = (e.range - e.d) / TAG_FADE_M;
    out.set(e, e === nearest ? 1 : Math.min(1, Math.max(0, f)));
  }
  picked.length = 0;
  return out;
}

// --- Tag height -------------------------------------------------------
export const TAG_Y = 1.18;
export const CROSS_TAG_Y = 1.38;

// --- On-screen size and the screen's edges ----------------------------
export const TAG_PX_MIN = 18;
export const TAG_PX_MAX = 34;
export const TAG_EDGE_PX = 6;
export const PARTNER_TAG_PX_MIN = 30;
export const PARTNER_TAG_PHONE_PX = 600;

const _pos = new THREE.Vector3();
const _size = new THREE.Vector2();

export function fitTagToView(tag, camera, viewW, viewH, minBottomY = -Infinity, rectOut = /** @type {{ l: number, r: number, t: number, b: number, depth: number, k: number } | null} */ (null)) {
  if (!camera || !camera.isPerspectiveCamera || !(viewH > 0) || !(viewW > 0)) return;
  const mw = tag.matrixWorld;
  if (tag.parent) mw.multiplyMatrices(tag.parent.matrixWorld, tag.matrix);
  else mw.copy(tag.matrix);
  const e = mw.elements;
  const sx = Math.hypot(e[0], e[1], e[2]);
  const sy = Math.hypot(e[4], e[5], e[6]);
  if (!(sy > 0)) return;
  _pos.set(e[12], e[13], e[14]).applyMatrix4(camera.matrixWorldInverse);
  const depth = -_pos.z;
  if (!(depth > camera.near)) return;
  const tanHalf = Math.tan((camera.fov * Math.PI) / 360) / (camera.zoom || 1);
  const halfH = depth * tanHalf;
  const halfW = halfH * (camera.aspect > 0 ? camera.aspect : viewW / viewH);
  const k = viewH / (2 * halfH);
  const lines = tag.userData?.fitLines ?? (tag.userData?.sub ? SUB_TAG_SCALE_Y / TAG_SCALE_Y : 1);
  const lineH = (sy / lines) * k;
  const subPx = tag.userData?.sub ? tag.userData.subPx : 0;
  const max = subPx > 0 ? Math.max(TAG_PX_MAX, (SUB_PX_AT_CAP * TAG_H) / subPx) : TAG_PX_MAX;
  const pxMin = tag.userData?.partner && Math.min(viewW, viewH) < PARTNER_TAG_PHONE_PX ? PARTNER_TAG_PX_MIN : TAG_PX_MIN;
  const target = lineH < pxMin ? pxMin : lineH > max ? max : lineH;
  const f = target / lineH;
  const nsx = sx * f;
  const nsy = sy * f;
  if (Math.abs(_pos.x) > halfW || _pos.y - sy / 2 > halfH) {
    mw.makeScale(0, 0, 0);
    return;
  }
  let moved = f !== 1;
  _pos.y += (nsy - sy) / 2;
  const m = TAG_EDGE_PX / k;
  const maxX = halfW - nsx / 2 - m;
  const x = maxX <= 0 ? 0 : _pos.x > maxX ? maxX : _pos.x < -maxX ? -maxX : _pos.x;
  if (x !== _pos.x) { _pos.x = x; moved = true; }
  const maxY = halfH - nsy / 2 - m;
  if (_pos.y > maxY) { _pos.y = maxY; moved = true; }
  if (rectOut) {
    const kx = viewW / (2 * halfW);
    const cx = viewW / 2 + _pos.x * kx;
    const cy = viewH / 2 - _pos.y * k;
    rectOut.l = cx - (nsx / 2) * kx;
    rectOut.r = cx + (nsx / 2) * kx;
    rectOut.t = cy - (nsy / 2) * k;
    rectOut.b = cy + (nsy / 2) * k;
    rectOut.depth = depth;
    rectOut.k = k;
  }
  if (!moved && !(e[13] - sy / 2 < minBottomY)) return;
  _pos.applyMatrix4(camera.matrixWorld);
  if (_pos.y - nsy / 2 < minBottomY) _pos.y = minBottomY + nsy / 2;
  mw.makeScale(nsx, nsy, 1);
  mw.setPosition(_pos);
}

// --- Tags step aside ---------------------------------------------------
export const TAG_GAP_PX = 4;
export const SUB_DROP_KEEP = 2 / 3;
export const LIFT_MAX_TAGS = 1.5;

const _order = [];
const _reuse = [];
const _placed = [];
let _placedN = 0;
const _work = { l: 0, t: 0, r: 0, b: 0 };

const meetsGrown = (a, p) => a.l < p.r + TAG_GAP_PX && a.r > p.l - TAG_GAP_PX
  && a.t < p.b + TAG_GAP_PX && a.b > p.t - TAG_GAP_PX;
function meetsPlaced(a) {
  for (let i = 0; i < _placedN; i++) if (meetsGrown(a, _placed[i])) return true;
  return false;
}

const placedAfter = (a, b) => (!a.top !== !b.top ? !!a.top : a.depth > b.depth);

function liftInto(e, d, w, drop) {
  d.hide = false; d.dropSub = false; d.lift = 0;
  w.l = e.rect.l; w.t = e.rect.t; w.r = e.rect.r; w.b = e.rect.b;
  if (drop && e.sub && meetsPlaced(w)) {
    d.dropSub = true;
    w.t = w.b - (w.b - w.t) * SUB_DROP_KEEP;
  }
  if (meetsPlaced(w)) {
    let lift = 0;
    for (let p = 0; p < _placedN; p++) {
      const q = _placed[p];
      if (meetsGrown(w, q) && w.b - q.t + TAG_GAP_PX > lift) lift = w.b - q.t + TAG_GAP_PX;
    }
    d.lift = lift;
    w.t -= lift; w.b -= lift;
    if (lift > LIFT_MAX_TAGS * (w.b - w.t) || meetsPlaced(w) || w.t < 0) d.hide = true;
  }
  return !d.hide;
}

export function declutterTags(entries, hud = [], out = new Map()) {
  const n = entries ? entries.length : 0;
  _reuse.length = 0;
  for (let i = 0; i < n; i++) _reuse.push(out.get(entries[i]) || null);
  out.clear();
  _order.length = 0;
  for (let i = 0; i < n; i++) {
    let j = _order.length;
    _order.push(i);
    while (j > 0 && placedAfter(entries[_order[j - 1]], entries[i])) { _order[j] = _order[j - 1]; j--; }
    _order[j] = i;
  }
  _placedN = 0;
  for (let o = 0; o < n; o++) {
    const i = _order[o];
    const e = entries[i];
    const d = _reuse[i] || { hide: false, dropSub: false, lift: 0 };
    d.hide = false; d.dropSub = false; d.lift = 0;
    const w = _work;
    if (!(e.top && e.sub && liftInto(e, d, w, false))) liftInto(e, d, w, true);
    if (!d.hide && hud) {
      for (let h = 0; h < hud.length; h++) {
        const q = hud[h];
        if (w.l < q.r && w.r > q.l && w.t < q.b && w.b > q.t) { d.hide = true; break; }
      }
    }
    if (!d.hide) {
      const p = _placed[_placedN] || (_placed[_placedN] = { l: 0, t: 0, r: 0, b: 0 });
      p.l = w.l; p.t = w.t; p.r = w.r; p.b = w.b;
      _placedN++;
    }
    out.set(e, d);
  }
  _reuse.length = 0;
  return out;
}

const HUD_SELECTOR = '#hud-prompt:not(.hidden), .hud-fight-ask, #hud-toasts .toast, #hud-controls, '
  + '.hud-fight, .tui-actions, .tui-zoom, .tui-pause';
const HUD_EVERY_MS = 250;
function hudRects(st, renderer) {
  const now = typeof performance !== 'undefined' && performance.now ? performance.now() : 0;
  if (now - st.hudAt < HUD_EVERY_MS) return st.hud;
  st.hudAt = now;
  st.hud.length = 0;
  if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return st.hud;
  let ox = 0, oy = 0;
  const canvas = renderer.domElement;
  if (canvas && typeof canvas.getBoundingClientRect === 'function') {
    const c = canvas.getBoundingClientRect();
    ox = c.left; oy = c.top;
  }
  const els = document.querySelectorAll(HUD_SELECTOR);
  for (let i = 0; i < els.length; i++) {
    const el = els[i];
    if (typeof el.getBoundingClientRect !== 'function') continue;
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) continue;
    if (typeof getComputedStyle === 'function') {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    }
    const n = st.hud.length;
    const q = st.hudPool[n] || (st.hudPool[n] = { l: 0, t: 0, r: 0, b: 0 });
    q.l = r.left - ox; q.t = r.top - oy; q.r = r.right - ox; q.b = r.bottom - oy;
    st.hud.push(q);
  }
  return st.hud;
}

const _glue = new WeakMap();
function glueFor(renderer) {
  let st = _glue.get(renderer);
  if (!st) {
    st = {
      frame: undefined,
      cur: [], last: [], curPool: [], lastPool: [], curDec: new Map(), lastDec: new Map(),
      byTag: new WeakMap(), hud: [], hudPool: [], hudAt: -Infinity,
    };
    _glue.set(renderer, st);
  }
  return st;
}

function newFrame(st, renderer, frame) {
  st.frame = frame;
  const arr = st.last; st.last = st.cur; st.cur = arr;
  for (let i = 0; i < arr.length; i++) arr[i].tag = null;
  arr.length = 0;
  const pool = st.lastPool; st.lastPool = st.curPool; st.curPool = pool;
  const dec = st.lastDec; st.lastDec = st.curDec; st.curDec = dec;
  declutterTags(st.last, hudRects(st, renderer), st.lastDec);
  for (let i = 0; i < st.last.length; i++) {
    const e = st.last[i];
    const d = st.lastDec.get(e);
    d.frame = frame; d.tag = e.tag;
    st.byTag.set(e.tag, d);
  }
}

let paintTag; // Will be set by nametag.js to avoid circular import
let paintShort; // Will be set by nametag.js

const DROP_FX = TAG_SCALE_X / SUB_TAG_SCALE_X;
const DROP_FY = TAG_SCALE_Y / SUB_TAG_SCALE_Y;

function applyDecision(tag, d, k, camera) {
  const ud = tag.userData;
  const mat = tag.material;
  let drop = !!(d && d.dropSub && !d.hide && ud.sub && mat);
  if (drop) {
    if (!ud.shortMap || ud.shortCross !== (ud.cross === true)) paintShort(tag);
    if (!ud.shortMap) drop = false;
    else if (mat.map !== ud.shortMap) {
      if (!ud.fullMap) ud.fullMap = mat.map;
      mat.map = ud.shortMap;
    }
  }
  if (!drop && ud.fullMap && mat && mat.map !== ud.fullMap) mat.map = ud.fullMap;
  if (!d) return;
  const mw = tag.matrixWorld;
  if (d.hide) { mw.makeScale(0, 0, 0); return; }
  if (!drop && !(d.lift > 0)) return;
  const me = mw.elements;
  let up = d.lift > 0 && k > 0 ? d.lift / k : 0;
  if (drop) {
    const sy = Math.hypot(me[4], me[5], me[6]);
    for (let i = 0; i < 3; i++) { me[i] *= DROP_FX; me[4 + i] *= DROP_FY; }
    up -= (sy * (1 - DROP_FY)) / 2;
  }
  const ce = camera.matrixWorld.elements;
  const len = Math.hypot(ce[4], ce[5], ce[6]) || 1;
  const s = up / len;
  me[12] += ce[4] * s; me[13] += ce[5] * s; me[14] += ce[6] * s;
}

export const TAG_PULL_M = 2.5;
export const TAG_PULL_SHARE = 0.45;
const PULL_MIN_DEPTH = 1;

function pullTag(tag, depth, camera, frame) {
  const ud = tag.userData;
  if (!(depth >= PULL_MIN_DEPTH)) return;
  const me = tag.matrixWorld.elements;
  const ce = camera.matrixWorld.elements;
  const dx = me[12] - ce[12], dy = me[13] - ce[13], dz = me[14] - ce[14];
  const dist = Math.hypot(dx, dy, dz);
  if (!(dist > 0)) return;
  const sy = Math.hypot(me[4], me[5], me[6]);
  if (!(sy > 0)) return;
  const p = Math.min(TAG_PULL_M, TAG_PULL_SHARE * depth);
  ud.fitTop = me[13] + sy / 2;
  ud.fitTopFrame = frame;
  const f = (dist - p) / dist;
  for (let i = 0; i < 3; i++) { me[i] *= f; me[4 + i] *= f; }
  me[12] = ce[12] + dx * f; me[13] = ce[13] + dy * f; me[14] = ce[14] + dz * f;
}

/** @this {import('three').Object3D} */ export function fitOnRender(renderer, _scene, camera) {
  if (!renderer || typeof renderer.getSize !== 'function') return;
  renderer.getSize(_size);
  const frame = renderer.info && renderer.info.render ? renderer.info.render.frame : undefined;
  if (typeof frame !== 'number') {
    this.userData.fitTop = NaN;
    fitTagToView(this, camera, _size.x, _size.y);
    return;
  }
  const st = glueFor(renderer);
  if (frame !== st.frame) newFrame(st, renderer, frame);
  const n = st.cur.length;
  const e = st.curPool[n] || (st.curPool[n] = { rect: { l: 0, t: 0, r: 0, b: 0, depth: 0, k: 0 }, depth: 0, sub: false, top: false, tag: null });
  e.rect.depth = NaN;
  this.userData.fitTop = NaN;
  fitTagToView(this, camera, _size.x, _size.y, -Infinity, e.rect);
  let d = st.byTag.get(this);
  if (d && (d.frame !== frame || d.tag !== this)) d = undefined;
  if (!(e.rect.depth > 0)) { applyDecision(this, undefined, 0, camera); return; }
  if (!(this.material && this.material.opacity <= 0)) {
    e.depth = e.rect.depth;
    e.sub = !!this.userData.sub;
    e.top = this.userData.top === true;
    e.tag = this;
    st.cur.push(e);
  }
  applyDecision(this, d, e.rect.k, camera);
  if (!(d && d.hide)) pullTag(this, e.rect.depth, camera, frame);
}

const BUBBLE_GAP = 0.03;
/** @this {import('three').Object3D} */ export function fitBubbleOnRender(renderer, _scene, camera) {
  if (!renderer || typeof renderer.getSize !== 'function') return;
  renderer.getSize(_size);
  const frame = renderer.info && renderer.info.render ? renderer.info.render.frame : undefined;
  let minBottom = -Infinity;
  const kids = this.parent ? this.parent.children : null;
  if (kids) {
    for (let i = 0; i < kids.length; i++) {
      const c = kids[i];
      if (c === this || !c.visible || !c.userData || !c.userData.tagCtx) continue;
      const te = c.matrixWorld.elements;
      const ft = typeof frame === 'number' && c.userData.fitTopFrame === frame ? c.userData.fitTop : NaN;
      const top = Number.isFinite(ft) ? ft : te[13] + Math.hypot(te[4], te[5], te[6]) / 2;
      if (top + BUBBLE_GAP > minBottom) minBottom = top + BUBBLE_GAP;
    }
  }
  fitTagToView(this, camera, _size.x, _size.y, minBottom);
}

// Set callback functions - these are called by nametag.js after loading to avoid circular imports
export function setPaintTagRef(fn) {
  paintTag = fn;
}

export function setPaintShortRef(fn) {
  paintShort = fn;
}

// Export the layout constants for nametag.js to use
export { TAG_SCALE_X, TAG_SCALE_Y, SUB_TAG_SCALE_X, SUB_TAG_SCALE_Y, SUB_TAG_W, SUB_TAG_H, TAG_W, TAG_H, SUB_LIFT, SUB_PX_AT_CAP };
