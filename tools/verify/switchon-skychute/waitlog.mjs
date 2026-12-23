// Wait (at most argv[4] s, default 540) until the log argv[2] holds the text argv[3] (a regular expression), then print its PASS/FAIL/ERR lines.
import { readFileSync, existsSync } from 'node:fs';
const [file, pat, secs = '540'] = process.argv.slice(2);
const re = new RegExp(pat);
const end = Date.now() + Number(secs) * 1000;
const read = () => (existsSync(file) ? readFileSync(file, 'utf8') : '');
while (Date.now() < end && !re.test(read())) await new Promise((r) => setTimeout(r, 5000));
console.log(read().split('\n').filter((l) => /^(PASS|FAIL|ERR|fps|\d+\/\d+ passed|errors|\{)/.test(l)).map((l) => l.slice(0, 260)).join('\n'));
