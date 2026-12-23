// Every place's story by cat two alone (test/helpers/couchstories.js), half the places here.
import { vi, describe } from 'vitest';

vi.mock('../src/coop/table.js', async (real) => ({ ...(await real()), coopReady: () => true })); // (a place whose couch row is still off is held to it too)
const { storySuite, PLACES } = await import('./helpers/couchstories.js');

describe('every place story, by cat two alone', () => { storySuite(PLACES.filter((_, i) => i % 2 === 1)); });
