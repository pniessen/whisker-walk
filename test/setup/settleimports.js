// Parts of a place load in the background (the nature kits). A short test file can finish before they arrive, and Vitest then
// fails the whole run with "Cannot load ... after the environment was torn down". So every file waits for them before it goes.
import { afterAll, vi } from 'vitest';

afterAll(async () => { await vi.dynamicImportSettled(); });
