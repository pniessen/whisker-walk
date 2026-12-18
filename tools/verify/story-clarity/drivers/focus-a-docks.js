// The Docks, the sit with the old cat (chapter 2): the old cat calls.
import { SIT } from '../../../../src/placestory/docks/layout.js';
import { focus, record } from './_focus-a.js';
export default focus({ place: 'docks', title: 'Where Does the Supper Go?, sit by the old cat', goal: SIT, from: { x: 14, z: 6 }, save: (p) => record(p, 'docks', { step: 1 }) });
