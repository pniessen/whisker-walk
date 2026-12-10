// Pulls the appendix CSS out of docs/phone-hud-proposal.md into variants/proposal.css (the "proposal's CSS" the brief asks to measure).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const t = readFileSync(new URL('../../../docs/phone-hud-proposal.md', import.meta.url), 'utf8');
const css = t.split('```css\n')[1].split('\n```')[0];
mkdirSync(new URL('./variants/', import.meta.url), { recursive: true });
mkdirSync(new URL('./shots/', import.meta.url), { recursive: true });
writeFileSync(new URL('./variants/proposal.css', import.meta.url), css + '\n');
writeFileSync(new URL('./variants/now.css', import.meta.url), '/* nothing: the game as main draws it */\n');
console.log('proposal.css', css.length, 'chars');
