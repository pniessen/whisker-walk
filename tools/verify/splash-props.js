// See splash-props.html.
import * as THREE from 'three';
import '../../src/splash/flat.css';
import '../../src/style.css';
import { createSplash3d } from '../../src/splash/splash3d.js';
import { measureLogo } from '../../src/splash/render3d.js';
import { showStage } from '../../src/splash/flat.js';
import { ENDINGS } from '../../src/splash/splash3dposes.js';

const q = new URLSearchParams(location.search);
const v = q.get('v') ?? '3d';
const e = Number(q.get('e') ?? 4);
const times = (q.get('t') ?? '0').split(',').map(Number);
const W = Number(q.get('w') ?? 960), H = Number(q.get('h') ?? 540);
const box = Number(q.get('box') ?? W);
const tile = Number(q.get('tile') ?? 400);
const aspect = Number(q.get('aspect') ?? 4 / 3);
const rm = q.get('rm') === '1';
const grid = document.getElementById('grid');

async function markup() {
  const html = (await import('../../index.html?raw')).default;
  return new DOMParser().parseFromString(html, 'text/html').getElementById('splash');
}

function figure(el, label) {
  const f = document.createElement('figure');
  const c = document.createElement('figcaption');
  c.textContent = label;
  f.append(el, c);
  grid.append(f);
}

if (v === 'model') { // the 3-D butterfly alone and large
  const { createButterfly, flapButterfly } = await import('../../src/splash/splashbutterfly.js');
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(2); r.setSize(tile, tile); r.setClearColor(0x222d41);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(2, 4, 3); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(20, 1, 0.1, 10); cam.position.set(0, 0, 1.3);
  const fly = createButterfly(); scene.add(fly);
  for (const [label, flap, rx, ry] of [['open, from above', 0.1, 0, 0], ['half folded, turned', 0.65, -0.3, 0.5], ['folded', 1.25, -0.2, 0.45]]) {
    flapButterfly(fly, flap, flap * 0.9); fly.rotation.set(rx, ry, 0); r.render(scene, cam);
    const c = document.createElement('canvas'); c.width = c.height = tile * 2; c.style.width = `${tile}px`;
    c.getContext('2d').drawImage(r.domElement, 0, 0);
    figure(c, label);
  }
} else if (v === 'drawn1') { // one drawn frame, filling the frame: the stage's own viewBox is the crop
  const splash = await markup();
  document.body.replaceChildren(splash);
  Object.assign(splash.style, { position: 'fixed', inset: '0' });
  const stage = showStage(splash);
  for (const [k, val] of [['--base', '#e8923c'], ['--belly', '#f8e8cf'], ['--stripe', '#b35a18'], ['--eye', '#4e9440'], ['--pat', '1']]) stage.style.setProperty(k, val);
  stage.setAttribute('data-pat', 'stripes');
  if (rm) { stage.classList.add('rm'); if (e === 3) stage.classList.add('rm-nap'); if (e === 5) stage.classList.add('rm-mouse'); } else stage.setAttribute('data-e', String(e));
  const t = times[0];
  for (const a of document.getAnimations()) { a.pause(); a.currentTime = t * 1000; }
  let [x, y, w, h] = (q.get('vb') ?? '150,0,500,450').split(',').map(Number);
  if (q.get('follow') === 'butterfly') {
    const bf = stage.querySelector('#bf');
    const m = stage.getScreenCTM().inverse().multiply(bf.getScreenCTM());
    w = box; h = box / aspect; x = m.e - w / 2; y = m.f - h / 2;
  }
  Object.assign(stage.style, { width: '100vw', height: '100vh', maxWidth: 'none', top: '0', position: 'static', aspectRatio: 'auto' });
  stage.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
} else if (v === 'drawn') {
  for (const t of times) {
    const f = document.createElement('iframe');
    f.width = String(tile); f.height = String(Math.round(tile / aspect));
    const u = new URLSearchParams(q); u.set('v', 'drawn1'); u.set('t', String(t)); u.set('aspect', String(aspect));
    f.src = `splash-props.html?${u}`;
    figure(f, `t=${t}s`);
  }
} else {
  const splash = await markup();
  const wrap = document.createElement('div');
  Object.assign(wrap.style, { position: 'fixed', left: '-5000px', top: '0', width: `${W}px`, height: `${H}px` });
  wrap.append(splash); document.body.append(wrap);
  Object.assign(splash.style, { position: 'absolute', inset: '0' });
  const stage = showStage(splash);
  stage.style.width = `${Math.min(W, 1.11 * H, 760)}px`; // flat.css sizes it from the window; here the host is the window
  stage.style.flex = 'none';
  // the flat logo as a picture behind the 3-D canvas: the stage without its drawn cat, butterfly and bed
  const clone = stage.cloneNode(true);
  clone.querySelectorAll('#walker, #kwalker, #bf, #puff, #mouse, .bed').forEach((n) => n.remove());
  clone.removeAttribute('style'); clone.setAttribute('width', String(stage.getBoundingClientRect().width)); clone.setAttribute('height', String(stage.getBoundingClientRect().height));
  const sr = stage.getBoundingClientRect(), hr = splash.getBoundingClientRect();
  const img = new Image();
  const notes = document.createTreeWalker(clone, NodeFilter.SHOW_COMMENT), comments = []; // a comment with two hyphens is not XML
  while (notes.nextNode()) comments.push(notes.currentNode);
  comments.forEach((n) => n.remove());
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
  await img.decode();
  const s = createSplash3d();
  s.start(splash, { ending: e, reducedMotion: rm, coat: { base: '#e8923c', belly: '#f8e8cf', stripe: '#b35a18', pattern: 'stripes', eye: '#4e9440' }, clock: { now: () => 0, raf: () => 1, caf() {} }, ...measureLogo(splash, document) });
  const { renderer, camera, scene, canvas } = s.debug;
  const pr = renderer.getPixelRatio();
  const ground = measureLogo(splash, document).ground * H;
  const follow = q.get('follow');
  const at = q.get('at')?.split(',').map(Number); // a fixed crop centre, host px
  for (const t of times) {
    if (e === 5 && !rm) { // the sit-down is drawn from frame to frame: step up to the moment without painting
      const paint = renderer.render; renderer.render = () => {};
      for (let f = Math.max(0, Math.round(t * 60) - 40); f < Math.round(t * 60); f++) s.drawAt(f / 60);
      renderer.render = paint;
    }
    s.drawAt(t);
    let cx = W / 2, cy = H / 2, cw = box, ch = box / aspect;
    if (follow) {
      const o = scene.getObjectByName(follow);
      const p = o.getWorldPosition(new THREE.Vector3()).project(camera);
      cx = (p.x + 1) / 2 * W; cy = (1 - p.y) / 2 * H;
      if (follow === 'bed') cy -= ch * 0.18;
    }
    if (at) [cx, cy] = at;
    if (!follow && !at && box === W) { ch = H; }
    const out = document.createElement('canvas');
    out.width = tile * 2; out.height = Math.round(tile * 2 * ch / cw);
    out.style.width = `${tile}px`;
    const g = out.getContext('2d');
    const k = out.width / cw;
    g.setTransform(k, 0, 0, k, -(cx - cw / 2) * k, -(cy - ch / 2) * k);
    g.fillStyle = '#222d41'; g.fillRect(-W, -H, 3 * W, 3 * H);
    g.fillStyle = '#9fbf9c'; g.fillRect(-W, ground, 3 * W, 2 * H);
    g.drawImage(img, sr.left - hr.left, sr.top - hr.top, sr.width, sr.height);
    g.drawImage(canvas, 0, 0, W * pr, H * pr, 0, 0, W, H);
    figure(out, `${ENDINGS[e - 1]} t=${t}s`);
  }
}
document.title = 'ready';
