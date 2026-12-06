import { describe, it, expect } from 'vitest';
import { decidePath, onNativeTouch } from '../src/board/touchpath.js';

describe('the Board touch path: never both native and replayed', () => {
  it('picks native when the browser sent its own event in time, replay when it did not', () => {
    expect(decidePath('deciding', 1000, 1010)).toBe('native');
    expect(decidePath('deciding', 1000, 960)).toBe('native'); // the browser's event may come just before the feed's
    expect(decidePath('deciding', 1000, -Infinity)).toBe('replay');
    expect(decidePath('native', 1000, -Infinity)).toBe('native'); // decided once
  });

  // Owner report (Gorge): a slow start-up picked replay while the browser did send touches, so each finger came twice,
  // the joystick and its copy read as a pinch, the zoom swung and the joystick dropped.
  it('a late browser touch during replay switches to native for good and ends the replayed touches', () => {
    expect(onNativeTouch('replay')).toEqual({ mode: 'native', endReplay: true });
    expect(onNativeTouch('native')).toEqual({ mode: 'native', endReplay: false });
    expect(onNativeTouch('deciding')).toEqual({ mode: 'deciding', endReplay: false });
    expect(decidePath(onNativeTouch('replay').mode, 0, -Infinity)).toBe('native');
  });
});
