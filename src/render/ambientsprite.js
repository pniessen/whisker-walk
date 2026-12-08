import * as THREE from 'three';

// The sprite canvases and the patched PointsMaterial for ambient.js (split out
// of it; see docs/file-splitting.md).

// ---------------------------------------------------------------------------
// Sprites. 64px canvases, white so the per-particle colour tints them, drawn
// inside the inscribed circle so the shader can rotate them without clipping
// a corner.
// ---------------------------------------------------------------------------
export function makeSprite(/** @type {string} */ kind) {
  const n = 64;
  const canvas = document.createElement('canvas');
  canvas.width = n;
  canvas.height = n;
  const g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  const c = n / 2;
  if (kind === 'leaf') {
    // A pointed oval with a slightly darker midrib.
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(c, 6);
    g.quadraticCurveTo(c + 30, c - 4, c, n - 8);
    g.quadraticCurveTo(c - 30, c - 4, c, 6);
    g.fill();
    g.strokeStyle = 'rgba(190,190,170,1)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(c, 10);
    g.lineTo(c, n - 4);
    g.stroke();
  } else if (kind === 'moth') {
    // A faint halo (it is catching the lamplight), then two pairs of wings.
    const halo = g.createRadialGradient(c, c, 0, c, c, 30);
    halo.addColorStop(0, 'rgba(255,255,255,0.35)');
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, n, n);
    g.fillStyle = '#ffffff';
    for (const side of [-1, 1]) {
      g.beginPath();
      g.ellipse(c + side * 9, c - 4, 9, 7, side * 0.5, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.ellipse(c + side * 7, c + 7, 6, 5, -side * 0.4, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = 'rgba(150,140,120,1)';
    g.fillRect(c - 1.5, c - 9, 3, 18);
  } else if (kind === 'fluff') {
    // A dandelion seed: a soft core and a ring of fine filaments.
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 1.5;
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      g.beginPath();
      g.moveTo(c, c);
      g.lineTo(c + Math.cos(a) * 24, c + Math.sin(a) * 24);
      g.stroke();
    }
    const core = g.createRadialGradient(c, c, 0, c, c, 12);
    core.addColorStop(0, 'rgba(255,255,255,1)');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = core;
    g.fillRect(0, 0, n, n);
  } else {
    // 'soft': a round puff that fades to nothing at its rim.
    const grad = g.createRadialGradient(c, c, 0, c, c, c - 1);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, n, n);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// The material: three's PointsMaterial (so fog, tone mapping and colour
// management all match the rest of the scene), patched for a per-point size
// multiplier and a per-point (rotation, squash) pair. Squashing the sprite
// along one axis is what makes a leaf read as tumbling and a moth as beating
// its wings, with no extra geometry.
export function makeMaterial(/** @type {{ size: number, additive?: boolean }} */ k, /** @type {import('three').Texture} */ map) {
  const material = new THREE.PointsMaterial({
    map,
    size: k.size,
    sizeAttenuation: true,
    vertexColors: true, // RGBA: the alpha channel fades each point
    transparent: true,
    depthWrite: false, // soft sprites must not punch holes in each other
    blending: k.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('uniform float size;', `uniform float size;
attribute float aSize;
attribute vec2 aSpin;
varying vec2 vSpin;`)
      .replace('gl_PointSize = size;', `gl_PointSize = size * aSize;
	vSpin = aSpin;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('uniform vec3 diffuse;', `uniform vec3 diffuse;
varying vec2 vSpin;`)
      .replace('#include <map_particle_fragment>', `#ifdef USE_MAP
	{
		// Rotate the sprite by vSpin.x and narrow it to vSpin.y of its width.
		vec2 q = gl_PointCoord - 0.5;
		float cs = cos( vSpin.x );
		float sn = sin( vSpin.x );
		q = vec2( cs * q.x - sn * q.y, sn * q.x + cs * q.y );
		q.x /= max( vSpin.y, 0.08 );
		if ( abs( q.x ) > 0.5 || abs( q.y ) > 0.5 ) discard;
		diffuseColor *= texture2D( map, vec2( q.x, - q.y ) + 0.5 );
	}
#endif`);
  };
  material.customProgramCacheKey = () => 'whisker-ambient';
  return material;
}
