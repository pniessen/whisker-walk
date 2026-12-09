// THROWAWAY spike of the PROPOSED cue look (docs/superpowers/specs/2026-12-08-cue-language-design.md). Not wired into the game.
// Palette plus the builders: twinkle, pillar, rings, trail, mapPin, celebration, label. Every builder returns { obj, update(t), dispose() }.
import * as THREE from 'three';

export const CUE = Object.freeze({
  take: 0xffc83c, // Twinkle: one warm gold, used for nothing else but "take or use this" (and the Pillar's "go here", same family)
  go: 0xffd466, // Pillar
  call: 0xe8f4ff, // Call rings: pale cool white, clearly not gold
  trail: 0x35d3e6, // Paw trail: ONE colour for every trail (open question 2 in the draft)
  pin: 0xff5a4a, // Map pin (on the map, not in the world)
});

const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
const free = (o) => { o.parent?.remove(o); o.traverse?.((c) => { c.geometry?.dispose?.(); c.material?.map?.dispose?.(); c.material?.dispose?.(); }); };
const mk = (obj, update = () => {}) => ({ obj, update, dispose: () => free(obj) });
const flag = (o) => { o.userData.noMerge = true; o.userData.noCast = true; o.castShadow = false; o.receiveShadow = false; return o; };

// Twinkle: ONE four-point star, warm gold with a pale core, upright to the camera (a Sprite), slow twinkle (a gentle swell, about 3 s).
export function twinkle(at, { size = 0.9, color = CUE.take } = {}) {
  const tex = canvasTex(128, 128, (g) => {
    const halo = g.createRadialGradient(64, 64, 0, 64, 64, 60);
    halo.addColorStop(0, 'rgba(255,214,110,.55)'); halo.addColorStop(1, 'rgba(255,200,60,0)');
    g.fillStyle = halo; g.fillRect(0, 0, 128, 128);
    g.fillStyle = hex(color); g.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, r = i % 2 ? 9 : 62; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
    g.closePath(); g.fill();
    g.fillStyle = '#fff6d6'; g.beginPath(); g.arc(64, 64, 9, 0, 7); g.fill();
  });
  const s = flag(new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })));
  s.name = 'cue:twinkle'; s.position.set(at.x, (at.y ?? 0) + 0.7, at.z); s.scale.setScalar(size);
  return mk(s, (t) => { const k = 1 + 0.18 * Math.sin((t * 2 * Math.PI) / 3); s.scale.setScalar(size * k); s.material.opacity = 0.85 + 0.15 * Math.sin((t * 2 * Math.PI) / 3); });
}

// Pillar: a soft column of the same warm gold, brightest at the foot, fading up; fades as the cat gets close. At most one in view.
export function pillar(at, { height = 16, radius = 0.55, color = CUE.go } = {}) {
  const g = new THREE.Group(); g.name = 'cue:pillar'; g.position.set(at.x, at.y ?? 0, at.z);
  const bands = 8, mats = [];
  for (let i = 0; i < bands; i++) {
    const u0 = i / bands, u1 = (i + 1) / bands, r0 = radius * (1 - 0.35 * u0), r1 = radius * (1 - 0.35 * u1);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, height / bands, 14, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4 * (1 - u0) ** 1.5, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.position.y = (u0 + 0.5 / bands) * height; mats.push(m.material); g.add(m);
  }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.25, radius * 0.4, height, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  core.position.y = height / 2; g.add(core);
  const base = new THREE.Mesh(new THREE.RingGeometry(0, radius * 2.2, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
  base.position.y = 0.05; g.add(base);
  g.traverse(flag);
  return mk(g, (t, cat) => {
    const d = cat ? Math.hypot(cat.x - g.position.x, cat.z - g.position.z) : 99, f = Math.min(1, Math.max(0.25, (d - 4) / 14));
    g.children.forEach((c) => { c.visible = true; });
    mats.forEach((m, i) => { m.opacity = 0.4 * (1 - i / bands) ** 1.5 * f; });
    core.material.opacity = 0.28 * f;
  });
}

// Call rings: pale cool rings spreading on the ground from the caller (frozen mid-spread for a still; update(t) animates).
export function rings(at, { lift = 0.08, max = 3.4 } = {}) {
  const g = new THREE.Group(); g.name = 'cue:rings'; g.position.set(at.x, (at.y ?? 0) + lift, at.z);
  const ms = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: CUE.call, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false })); g.add(m); return m; });
  const upd = (t) => ms.forEach((m, i) => { const u = (((t / 2.4) - i / 3) % 1 + 1) % 1; m.scale.setScalar(0.4 + max * u); m.material.opacity = 0.75 * (1 - u) ** 1.2; });
  upd(0.9);
  g.traverse(flag);
  return mk(g, upd);
}

// Paw trail: paw prints (pad plus four toes) in ONE colour, running from `from` to `to`, alternating left and right.
export function trail(from, to, { steps = 6, color = CUE.trail, size = 0.5 } = {}) {
  const tex = canvasTex(64, 64, (g) => {
    g.fillStyle = '#fff';
    g.beginPath(); g.ellipse(32, 41, 15, 12, 0, 0, 7); g.fill();
    [[13, 22, 6, 8, -0.4], [26, 13, 6, 8.5, -0.1], [38, 13, 6, 8.5, 0.1], [51, 22, 6, 8, 0.4]].forEach(([x, y, rx, ry, a]) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); });
  });
  const g = new THREE.Group(); g.name = 'cue:trail';
  const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1, ang = Math.atan2(dx, dz);
  for (let i = 0; i < steps; i++) {
    const u = (i + 0.5) / steps, side = i % 2 ? 1 : -1;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity: 0.95 - 0.35 * u, depthWrite: false, fog: false }));
    m.position.set(from.x + dx * u - (dz / d) * 0.22 * side, (from.y ?? 0) + 0.06, from.z + dz * u + (dx / d) * 0.22 * side);
    m.rotation.y = ang + Math.PI; g.add(m);
  }
  g.traverse(flag);
  return mk(g);
}

// Map pin: a small minimap card with ONE pin (drawn as a sprite so it can stand in the lineup; in the game it is on the minimap).
export function mapPin(at, { size = 1.7 } = {}) {
  const tex = canvasTex(160, 160, (g) => {
    g.fillStyle = 'rgba(30,50,40,.88)'; g.beginPath(); g.roundRect(6, 6, 148, 148, 22); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.stroke();
    g.strokeStyle = 'rgba(200,230,200,.35)'; g.lineWidth = 8; g.beginPath(); g.moveTo(20, 120); g.quadraticCurveTo(70, 90, 80, 60); g.lineTo(140, 40); g.stroke();
    g.fillStyle = '#' + CUE.pin.toString(16); g.beginPath(); g.arc(94, 62, 20, Math.PI * 0.85, Math.PI * 0.15 + Math.PI * 2); g.lineTo(94, 100); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(94, 62, 8, 0, 7); g.fill();
  });
  const s = flag(new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false })));
  s.name = 'cue:mappin'; s.position.set(at.x, (at.y ?? 0) + 1.3, at.z); s.scale.setScalar(size); s.renderOrder = 20;
  return mk(s);
}

// Celebration: a short burst of ROUND white and many-coloured confetti, frozen mid-air for a still. Never gold four-point stars.
export function celebration(at, { n = 46, radius = 1.4 } = {}) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), pal = [0xffffff, 0xff6fa8, 0x5bc8ff, 0x8de07a, 0xb48cff, 0xffffff, 0xff9a4a].map((c) => new THREE.Color(c));
  for (let i = 0; i < n; i++) {
    const a = i * 2.399, r = radius * Math.sqrt((i + 1) / n), h = 0.4 + ((i * 37) % 100) / 100 * 1.9;
    pos[i * 3] = at.x + Math.cos(a) * r; pos[i * 3 + 1] = (at.y ?? 0) + h; pos[i * 3 + 2] = at.z + Math.sin(a) * r;
    const c = pal[i % pal.length]; col.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const tex = canvasTex(32, 32, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 14, 0, 7); g.fill(); });
  const p = flag(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.2, map: tex, vertexColors: true, transparent: true, alphaTest: 0.3, depthWrite: false, sizeAttenuation: true })));
  p.name = 'cue:celebration'; p.frustumCulled = false;
  return mk(p);
}

// A small floating text label (a Sprite): title in white, a second line in a smaller grey-gold. Lines wrap by '\n'.
export function label(at, text, { width = 2.4, tint = '#ffffff' } = {}) {
  const lines = text.split('\n'), W = 360, H = 40 + lines.length * 34;
  const tex = canvasTex(W, H, (g) => {
    g.fillStyle = 'rgba(12,16,22,.78)'; g.beginPath(); g.roundRect(2, 2, W - 4, H - 4, 14); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => { g.font = i ? '24px system-ui, sans-serif' : 'bold 28px system-ui, sans-serif'; g.fillStyle = i ? '#d8d8d0' : tint; g.fillText(l, W / 2, 28 + i * 33); });
  });
  const s = flag(new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false })));
  s.name = 'cue:label'; s.position.set(at.x, at.y ?? 2, at.z); s.scale.set(width, width * (H / W), 1); s.renderOrder = 30;
  return mk(s);
}
