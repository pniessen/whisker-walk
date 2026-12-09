// Runs INSIDE the game's frame (loaded by cue-language.html as a module script, so it shares the game's three and modules).
// Sets window.__cue = { clear, fair(before|after), lineup(before|after), mapPin(mode) }. Nothing here touches src/; the game is only drawn into.
import * as THREE from 'three';
import { createSparkle } from '/src/jobs/sparkle.js';
import { buildShaft, buildRings } from '/src/jobs/fx.js';
import { buildTwinkle } from '/src/foundwear/display.js';
const spike = await import('./cue-spike.js' + (window.__spikeV ? '?v=' + window.__spikeV : '')); // (?v= lets a picture session pick up an edited spike without reloading the game)

const PIN1 = { x: -2.3, z: 30.5 }, JUGGLER = { x: 0, z: 38.5 };
const scene = () => window.__ww.session.scene;
const mine = [];
const own = (o) => { o.userData.mine = true; o.traverse((c) => { c.userData.mine = true; }); return o; };
const add = (obj, update) => { scene().add(own(obj)); mine.push({ obj, update }); return obj; };
const adopt = (n0) => { for (const c of scene().children.slice(n0)) { own(c); mine.push({ obj: c, update: null }); } };
const addB = (b) => { add(b.obj, b.update); return b; };

function ground(x, z) { try { return window.__ww.session.ground.y(x, z); } catch { return 0; } }
function hideGame(on) { // the game's own job marks (sparkle, rings): hidden so a shot shows only what we put there
  scene().traverse((o) => {
    if (o.userData.mine) return;
    const real = (o.isPoints && o.name === 'job-sparkle') || (o.isMesh && o.material?.color?.getHex?.() === 0xffe08a && o.name !== 'job-shaft' && !o.parent?.name?.startsWith('job-shaft'));
    if (real) { o.userData.hid = on ? true : o.userData.hid; o.visible = !on; }
  });
}

// the fair's own sparkles as a child sees them: sun glints on the midway (fairwx.js:103), soft round points, warm white, sized 0.6 * 0.55 m
const deco = (round, o) => {
  const spots = o ? [[-0.8, 1.1, 0.4], [0.6, 0.7, -0.3], [0.1, 1.7, 0.1], [-0.4, 0.5, -0.5], [0.8, 1.4, 0.5]].map(([a, b, c]) => [o.x + a, o.y + b, o.z + c]) : [[-3.4, 1.3, 36], [2.8, 0.9, 34.5], [-1.2, 2.1, 41], [3.9, 1.6, 29], [-4, 0.6, 27], [1.1, 0.5, 31.5], [-2.5, 1.8, 24], [3, 1.2, 38.5], [0.3, 2.3, 33], [-3.8, 1.1, 32]];
  const pos = new Float32Array(spots.length * 3); spots.forEach((s, i) => pos.set(s, i * 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16); grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ size: round ? 0.4 : 0.5, map: new THREE.CanvasTexture(c), color: round ? 0xffffff : 0xffe9a8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const p = new THREE.Points(geo, m); p.frustumCulled = false; p.name = 'cue:deco';
  return p;
};

const clear = () => { while (mine.length) { const { obj } = mine.pop(); obj.parent?.remove(obj); obj.traverse((c) => { c.geometry?.dispose?.(); c.material?.dispose?.(); }); } hideGame(false); };

function fair(which) {
  clear();
  const y = (p) => ground(p.x, p.z);
  if (which === 'before') {
    add(deco(false));
  } else {
    hideGame(true);
    add(deco(true));
    addB(spike.twinkle({ x: PIN1.x, y: y(PIN1), z: PIN1.z }, { size: 1.9 }));
    addB(spike.rings({ x: JUGGLER.x, y: y(JUGGLER), z: JUGGLER.z }));
  }
}

// ---- the lineup row ----
function before(at, i) { // returns the mark for slot i of the BEFORE row
  const gy = at.y;
  switch (i) {
    case 0: { const n0 = scene().children.length; const s = createSparkle(scene()); s.show('x', { x: at.x, y: gy, z: at.z }); for (let k = 0; k < 8; k++) s.update(0.17); adopt(n0); return 'Job sparkle|"pick this up"'; }
    case 1: { const s = buildShaft({ x: at.x, y: gy, z: at.z }, { height: 7, scale: 0.35 }); s.update(1, null); add(s.group); return 'Job shaft|"go here"'; }
    case 2: { const n0 = scene().children.length; const r = buildRings(scene(), () => ({ x: at.x, y: gy, z: at.z }), { every: 1e9 }); r.emit(); r.update(0.45); adopt(n0); return 'Job rings|"someone calls"'; }
    case 3: { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,244,200,.7)'); gr.addColorStop(1, 'rgba(255,244,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: 0xfff2c0, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(1.3); sp.position.set(at.x, gy + 0.6, at.z); add(sp); return 'Reef glint|"a find"'; }
    case 4: { const t = buildTwinkle(); t.scale.setScalar(2.6); t.position.set(at.x, gy + 0.9, at.z); t.userData.face = true; add(t, (cam) => t.quaternion.copy(cam.quaternion)); return 'Outfit twinkle|"a find"'; }
    case 5: { const r = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.12, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd45a, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); r.position.set(at.x, gy + 0.08, at.z); add(r); return 'Moon goal ring|"go here"'; }
    case 6: case 7: case 8: { const col = [0xf2e04e, 0xa64dff, 0x18e0e8][i - 6]; const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.14, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 - k * 0.1 })); d.position.set(at.x + (k % 2 ? 0.15 : -0.15), gy + 0.06, at.z + 0.2 - k * 0.7); g.add(d); } add(g); return ['Sniff trail (yellow)', 'Quest trail (violet)', 'Errand trail (turquoise)'][i - 6] + '|"follow"'; }
    default: { add(deco(false, at)); return 'Fair sparkle|"just pretty"'; }
  }
}
function after(at, i) {
  const gy = at.y, p = { x: at.x, y: gy, z: at.z };
  switch (i) {
    case 0: addB(spike.twinkle(p, { size: 1.2 })); return 'Twinkle|"take or use this"';
    case 1: addB(spike.pillar(p, { height: 7, radius: 0.35 })); return 'Pillar|"go here"';
    case 2: addB(spike.rings(p, {})); return 'Call rings|"someone calls"';
    case 3: addB(spike.trail({ x: at.x, y: gy, z: at.z + 0.5 }, { x: at.x, z: at.z - 3.2 }, { steps: 5, size: 1.0 })); return 'Paw trail|"follow this"';
    case 4: addB(spike.mapPin(p)); return 'Map pin|"your goal is here"';
    case 5: addB(spike.celebration(p)); return 'Celebration|"you did it"';
    default: { add(deco(true, at)); return 'Fair sparkle|"just pretty": round, white'; }
  }
}

function lineup(which, rowX, rowZ, step) {
  clear();
  hideGame(true);
  const make = which === 'before' ? before : after;
  const n = which === 'before' ? 10 : 7;
  for (let i = 0; i < n; i++) {
    const x = rowX + (i - (n - 1) / 2) * step, z = rowZ, y = ground(x, z);
    // before() 9 is the deco slot; its Points sit at world offsets, so shift to the slot
    const text = make({ x, y, z }, which === 'before' && i === 9 ? 9 : i);
    const [t1, t2] = text.split('|');
    const lab = spike.label({ x, y: y + 2.0 + (i % 2) * 0.85, z }, `${t1}\n${t2}`, { width: 2.15, tint: which === 'before' ? '#ffd9a0' : '#bff0c8' });
    add(lab.obj);
  }
}
// ---- the proposed Map pin, drawn over the real minimap canvas (DOM overlay: the pin is a page-UI mark, not a world mark) ----
// mode 'near' = goal inside the disc (upright teardrop, its tip on the goal); 'rim' = goal beyond the edge (the pin sits on the rim, tip pointing at it); null = remove.
// The OTHER markers are dimmed by a dark veil over the whole disc (the real change would dim only the markers).
function mapPin(mode, goalDx = 0, goalDz = 0) { // goal offset from the cat in metres (x east, z south; north is up on the minimap)
  const d = document, old = d.getElementById('cue-mappin'); old?.remove();
  if (!mode) return;
  const map = d.querySelector('.hud-map-disc'); if (!map) return;
  const r = map.getBoundingClientRect(), R = r.width / 2, cx = r.left + R, cy = r.top + R;
  const wrap = d.createElement('div'); wrap.id = 'cue-mappin';
  wrap.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:9999';
  const veil = d.createElement('div');
  veil.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:50%;background:rgba(14,24,18,.5)`;
  wrap.appendChild(veil);
  const metresPerPx = 0.5; // the minimap's own scale is about 2 px a metre; a goal beyond R px is off the disc
  let px = goalDx / metresPerPx, py = goalDz / metresPerPx, ang = 0;
  const len = Math.hypot(px, py);
  const inside = len < R * 0.8;
  if (mode === 'rim' || !inside) { const k = (R - 4) / (len || 1); px *= k; py *= k; ang = Math.atan2(-px, py); }
  const NS = 'http://www.w3.org/2000/svg', svg = d.createElementNS(NS, 'svg');
  const S = r.width > 120 ? 1 : 0.9; // a pin about twice the size of any other minimap marker (those are about 10 px)
  svg.setAttribute('width', String(34 * S)); svg.setAttribute('height', String(44 * S)); svg.setAttribute('viewBox', '-17 -40 34 44');
  svg.style.cssText = `position:absolute;left:${cx + px - 17 * S}px;top:${cy + py - 40 * S}px;overflow:visible;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6));transform-origin:${17 * S}px ${40 * S}px;transform:rotate(${ang}rad)`;
  const path = d.createElementNS(NS, 'path');
  path.setAttribute('d', 'M0,0 C-8,-10 -14,-18 -14,-26 A14,14 0 1,1 14,-26 C14,-18 8,-10 0,0 Z');
  path.setAttribute('fill', '#ffc83c'); path.setAttribute('stroke', '#2a1c08'); path.setAttribute('stroke-width', '2.6'); path.setAttribute('stroke-linejoin', 'round');
  const dot = d.createElementNS(NS, 'circle'); dot.setAttribute('cx', '0'); dot.setAttribute('cy', '-26'); dot.setAttribute('r', '5'); dot.setAttribute('fill', '#2a1c08');
  svg.appendChild(path); svg.appendChild(dot); wrap.appendChild(svg);
  d.body.appendChild(wrap);
}
window.__cue = { mapPin,  clear, fair, lineup, hideGame, tick: (cam) => mine.forEach((m) => m.update?.(cam)) };
window.__cueReady = true;
