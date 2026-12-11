import { LIES } from '../../../../src/placestory/park/spots.js';
import { focus, record } from './_focus-a.js';
export default focus({ place: 'park', title: 'the Blackbirds’ Tree, the nest day', goal: LIES.wool, from: { x: 0, z: 42 }, url: '/?nestday=1', save: (p) => record(p, 'park', { step: 1 }) });
