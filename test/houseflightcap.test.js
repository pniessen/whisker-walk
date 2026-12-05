import { describe, it, expect } from 'vitest';
import { stackSpan, FLIGHT_CLEAR } from '../src/world/houseplanextras.js';

// A stacked plan's wall rows hold her from the floors under their tops. A flight that rises over a lower room's wall (the wall
// under its top step) must not stop her on its last metre: there her floor is still under the wall's own cap, a body's width short
// of the top. So a row under a flight holds her only FLIGHT_CLEAR under the flight's surface at that spot.
const levels = { low: 0, mid: 0.85, high: 2.8 };
const levelY = (id) => levels[id];
const plan = { rooms: [], stairs: [{ id: 'up', from: 'mid', to: 'high', x0: 0, z0: 0, x1: 3, z1: 0, width: 2 }] };
const span = stackSpan(plan, levelY);

describe('a stacked plan\'s wall rows under a flight', () => {
  it('cap a lower wall under the flight\'s top step well under its surface, so she climbs over it', () => {
    const top = span(3, 0, 0, 2.78); // the lower room's wall, its top just under the upper floor, under the top step
    expect(top.y1).toBeCloseTo(2.8 - FLIGHT_CLEAR, 9);
    // a body's reach (0.54 m) short of the top, on a 1 in 1.54 flight, her floor is over the cap: the row is not hers
    const her = 2.8 - 0.54 * (1.95 / 3);
    expect(her).toBeGreaterThanOrEqual(top.y1);
    expect(span(3, 0.9, 0, 2.78).y1).toBeCloseTo(2.8 - FLIGHT_CLEAR, 9); // across the flight's width too
  });

  it('leaves every other row as it was', () => {
    expect(span(3, 2.5, 0, 2.78).y1).toBeCloseTo(2.48, 9); // beside the flight, past its width
    expect(span(5, 0, 0, 2.78).y1).toBeCloseTo(2.48, 9); // past its top
    expect(span(3, 0, 2.8, 5.4).y1).toBeCloseTo(5.1, 9); // the upper room's own wall, over the flight's surface
    expect(span(0, 0, 0, 2.78).y1).toBeCloseTo(2.48, 9); // at the foot the wall stands over the flight: it holds as before
    expect(stackSpan({ rooms: [] }, levelY)(3, 0, 0, 2.78).y1).toBeCloseTo(2.48, 9); // a plan with no flights
    expect(FLIGHT_CLEAR).toBeGreaterThan(0.54 * 0.7); // a body's reach on the steepest plan grade
  });
});
