// A copy of the headless document in test/helpers/canvas.js without its vitest import, for render.mjs.
export function canvasDocument({ measureText, pointerLock } = {}) {
  const context = () => new Proxy({}, {
    get: (_target, key) => {
      if (key === 'getImageData') return (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
      if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => ({ addColorStop: () => {} });
      if (key === 'measureText' && measureText !== undefined) return () => ({ width: measureText });
      return () => {};
    },
    set: () => true,
  });
  const doc = { createElement: () => ({ width: 0, height: 0, getContext: context }) };
  if (pointerLock) {
    doc.addEventListener = () => {};
    doc.pointerLockElement = null;
    doc.exitPointerLock = () => {};
  }
  return doc;
}
