#!/usr/bin/env node
// Prints the key of the night we are in (YYYY-MM-DD of the date 12 h ago), for the shell scripts.
import { nightKey } from '../hygiene.mjs';
console.log(nightKey());
