// Bot module: the GL ledger. Wraps WebGL(2)RenderingContext.prototype texImage2D/3D, texStorage2D/3D,
// compressedTexImage2D, generateMipmap, bufferData, renderbufferStorage(Multisample) and the matching
// deletes, and keeps an estimate of the live bytes (textures, buffers, renderbuffers) and live object
// counts. It is an estimate (driver padding, compression and shared memory are not seen) but it moves with
// the real thing, which is all a slope needs, and it works in Safari. window.__soakM.gl.summary() reads it.
(window.__soakM = window.__soakM || {});
(window.__soakMods = window.__soakMods || []).push(function () {
  const M = window.__soakM;
  const TEX_TARGET = (t) => (t >= 0x8515 && t <= 0x851a ? 0x8513 : t); // cube faces -> TEXTURE_CUBE_MAP
  const BPP = {
    0x1908: 4, 0x1907: 3, 0x190a: 2, 0x1909: 1, 0x1906: 1, 0x8229: 1, 0x822b: 2, 0x8051: 3, 0x8058: 4, 0x8c41: 3, 0x8c43: 4,
    0x8d62: 2, 0x8056: 2, 0x8057: 2, 0x8059: 4, 0x822d: 2, 0x822f: 4, 0x881b: 6, 0x881a: 8, 0x822e: 4, 0x8230: 8, 0x8815: 12, 0x8814: 16,
    0x8c3a: 4, 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x8cad: 8, 0x1902: 4, 0x84f9: 4, 0x8d48: 1,
  };
  const COMPS = { 0x1908: 4, 0x1907: 3, 0x190a: 2, 0x1909: 1, 0x1906: 1 };
  const bpp = (fmt, type) => {
    if (COMPS[fmt] && type === 0x1406) return COMPS[fmt] * 4; // unsized + FLOAT
    if (COMPS[fmt] && (type === 0x140b || type === 0x8d61)) return COMPS[fmt] * 2; // unsized + HALF_FLOAT
    return BPP[fmt] || 4;
  };
  const dim = (s) => ({ w: s.videoWidth || s.naturalWidth || s.displayWidth || s.width || 0, h: s.videoHeight || s.naturalHeight || s.displayHeight || s.height || 0 });
  const bytesOf = (d) => (d && d.byteLength !== undefined ? d.byteLength : 0);

  const total = { tex: 0, buf: 0, rb: 0, texN: 0, bufN: 0, rbN: 0, peak: 0, ctxs: 0, lost: 0 };
  const info = new WeakMap(); // GL object -> { bytes, levels, mips } or { bytes }
  const states = new WeakMap(); // context or canvas -> { units, unit, bufs, rb, vao, mine }

  const live = () => total.tex + total.buf + total.rb;
  const touch = () => { const l = live(); if (l > total.peak) total.peak = l; };
  function st(gl) {
    let s = states.get(gl);
    if (!s) {
      s = { unit: 0, tex: {}, buf: {}, rb: null, vao: null, mine: { tex: 0, buf: 0, rb: 0, texN: 0, bufN: 0, rbN: 0 }, objs: new Set() };
      states.set(gl, s);
      total.ctxs += 1;
      try { if (gl.canvas) states.set(gl.canvas, s); } catch (e) { /* ok */ }
    }
    return s;
  }
  function add(s, kind, delta, dn) {
    total[kind] += delta; s.mine[kind] += delta;
    const nk = `${kind}N`;
    if (dn) { total[nk] += dn; s.mine[nk] += dn; }
    touch();
  }
  const big = []; // leak hunting: the large texture allocations since the last read (size and where from), see M.gl.takeBig
  function setTexLevel(gl, tex, key, bytes) {
    if (!tex) return;
    if (bytes >= 3145728 && big.length < 400) big.push({ key, bytes, stack: String(new Error().stack || '').split('\n').slice(3, 14).map((l) => l.replace(/^\s*at\s+/, '').replace(/\(?https?:\/\/[^/]+/, '(').replace(/bot\.js\?cfg=[^:)]*/, 'bot.js')).join(' | ') });
    const s = st(gl);
    let r = info.get(tex);
    if (!r) { r = { levels: {}, mips: false, bytes: 0 }; info.set(tex, r); add(s, 'tex', 0, 1); }
    r.levels[key] = bytes;
    reprice(s, r);
  }
  function reprice(s, r) {
    let sum = 0;
    for (const k in r.levels) sum += r.levels[k];
    const b = Math.round(sum * (r.mips ? 4 / 3 : 1));
    add(s, 'tex', b - r.bytes, 0);
    r.bytes = b;
  }
  // the element-array binding belongs to the bound VAO; every other target is global
  const vaoIds = new WeakMap();
  let vaoSeq = 0;
  function bufKey(s, target) {
    if (target !== 0x8893) return target;
    if (!s.vao) return 'el:d';
    if (!vaoIds.has(s.vao)) vaoIds.set(s.vao, ++vaoSeq);
    return `el:v${vaoIds.get(s.vao)}`;
  }
  function boundTex(gl, target) { return st(gl).tex[`${st(gl).unit}:${TEX_TARGET(target)}`]; }

  function wrap(proto, name, fn) {
    const real = proto[name];
    if (typeof real !== 'function') return;
    proto[name] = function () {
      try { fn(this, arguments); } catch (e) { /* the ledger must never break a draw */ }
      return real.apply(this, arguments);
    };
  }
  // deletes run the ledger first, so the object is still known
  function install(proto) {
    wrap(proto, 'activeTexture', (gl, a) => { st(gl).unit = a[0] - 0x84c0; });
    wrap(proto, 'bindTexture', (gl, a) => { st(gl).tex[`${st(gl).unit}:${TEX_TARGET(a[0])}`] = a[1]; });
    wrap(proto, 'bindVertexArray', (gl, a) => { st(gl).vao = a[0]; });
    wrap(proto, 'bindBuffer', (gl, a) => { const s = st(gl); s.buf[bufKey(s, a[0])] = a[1]; });
    wrap(proto, 'bindRenderbuffer', (gl, a) => { st(gl).rb = a[1]; });

    wrap(proto, 'texImage2D', (gl, a) => {
      const level = a[1]; const fmt = a[2];
      let w; let h; let type;
      if (a.length >= 8 && typeof a[3] === 'number' && typeof a[4] === 'number') { w = a[3]; h = a[4]; type = a[7]; }
      else { const d = dim(a[5] || {}); w = d.w; h = d.h; type = a[4]; }
      setTexLevel(gl, boundTex(gl, a[0]), `${a[0]}:${level}`, w * h * bpp(fmt, type));
    });
    wrap(proto, 'texImage3D', (gl, a) => { setTexLevel(gl, boundTex(gl, a[0]), `${a[0]}:${a[1]}`, a[3] * a[4] * a[5] * bpp(a[2], a[8])); });
    wrap(proto, 'compressedTexImage2D', (gl, a) => { setTexLevel(gl, boundTex(gl, a[0]), `${a[0]}:${a[1]}`, bytesOf(a[6]) || (a[3] * a[4] / 2)); });
    const storage = (gl, a, depth) => {
      const t = boundTex(gl, a[0]); if (!t) return;
      let w = a[3]; let h = a[4]; let d = depth ? a[5] : 1; const per = bpp(a[2], 0);
      const levels = a[1];
      for (let l = 0; l < levels; l++) {
        setTexLevel(gl, t, `${a[0]}:${l}`, w * h * d * per * (TEX_TARGET(a[0]) === 0x8513 ? 6 : 1));
        w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); if (a[0] === 0x806f) d = Math.max(1, d >> 1);
      }
    };
    wrap(proto, 'texStorage2D', (gl, a) => storage(gl, a, false));
    wrap(proto, 'texStorage3D', (gl, a) => storage(gl, a, true));
    wrap(proto, 'generateMipmap', (gl, a) => {
      const t = boundTex(gl, a[0]); const r = t && info.get(t);
      if (r && !r.mips) { r.mips = true; reprice(st(gl), r); }
    });
    wrap(proto, 'deleteTexture', (gl, a) => {
      const r = a[0] && info.get(a[0]);
      if (r && r.levels) { const s = st(gl); add(s, 'tex', -r.bytes, -1); r.bytes = 0; r.levels = {}; info.delete(a[0]); }
    });

    wrap(proto, 'bufferData', (gl, a) => {
      const s = st(gl);
      const b = s.buf[bufKey(s, a[0])];
      if (!b) return;
      let bytes = 0;
      const src = a[1];
      if (typeof src === 'number') bytes = src;
      else if (src && src.byteLength !== undefined) {
        const per = src.BYTES_PER_ELEMENT || 1;
        const off = a[3] || 0;
        bytes = a[4] ? a[4] * per : Math.max(0, src.byteLength - off * per);
      }
      let r = info.get(b);
      if (!r) { r = { bytes: 0 }; info.set(b, r); add(s, 'buf', 0, 1); }
      add(s, 'buf', bytes - r.bytes, 0);
      r.bytes = bytes;
    });
    wrap(proto, 'deleteBuffer', (gl, a) => {
      const r = a[0] && info.get(a[0]);
      if (r && r.bytes !== undefined && !r.levels) { add(st(gl), 'buf', -r.bytes, -1); info.delete(a[0]); }
    });

    const rbStore = (gl, target, samples, fmt, w, h) => {
      const s = st(gl); const o = s.rb; if (!o) return;
      let r = info.get(o);
      if (!r) { r = { bytes: 0 }; info.set(o, r); add(s, 'rb', 0, 1); }
      const b = w * h * (BPP[fmt] || 4) * Math.max(1, samples | 0);
      add(s, 'rb', b - r.bytes, 0);
      r.bytes = b;
    };
    wrap(proto, 'renderbufferStorage', (gl, a) => rbStore(gl, a[0], 1, a[1], a[2], a[3]));
    wrap(proto, 'renderbufferStorageMultisample', (gl, a) => rbStore(gl, a[0], a[1], a[2], a[3], a[4]));
    wrap(proto, 'deleteRenderbuffer', (gl, a) => {
      const r = a[0] && info.get(a[0]);
      if (r && r.bytes !== undefined) { add(st(gl), 'rb', -r.bytes, -1); info.delete(a[0]); }
    });
  }
  if (typeof WebGL2RenderingContext !== 'undefined') install(WebGL2RenderingContext.prototype);
  if (typeof WebGLRenderingContext !== 'undefined') install(WebGLRenderingContext.prototype);

  // a lost context frees its objects: take its share out of the totals
  window.addEventListener('webglcontextlost', (e) => {
    try {
      const s = states.get(e.target);
      if (!s) return;
      for (const k of ['tex', 'buf', 'rb']) { total[k] -= s.mine[k]; total[`${k}N`] -= s.mine[`${k}N`]; s.mine[k] = 0; s.mine[`${k}N`] = 0; }
      total.lost += 1;
    } catch (err) { /* ok */ }
  }, true);

  M.gl = {
    total,
    takeBig() { const b = big.slice(); big.length = 0; return b; },
    summary() {
      return { liveBytes: live(), textureBytes: total.tex, bufferBytes: total.buf, renderbufferBytes: total.rb, textures: total.texN, buffers: total.bufN, renderbuffers: total.rbN, peakBytes: total.peak, contexts: total.ctxs, lost: total.lost };
    },
  };
});
