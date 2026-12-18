import { BISCUIT_AT } from '../../../../src/placestory/lighthouse/spots.js';
import { focus, skills } from './_focus-a.js';
export default focus({ place: 'lighthouse', title: 'Gull Rock', goal: BISCUIT_AT, from: { x: -26, z: -26 }, save: (p) => { p.state.journal.lhjobkitten = 2; skills(p); } });
