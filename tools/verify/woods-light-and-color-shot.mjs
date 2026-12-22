// Takes the Woods light-and-colour pictures with a long start-up wait (software drawing is slow).
//   node tools/verify/woods-light-and-color-shot.mjs before|after [WxH]
import { spawnSync } from 'node:child_process';
const which = process.argv[2] || 'after';
const size = process.argv[3] || '1280x800';
const r = spawnSync(process.execPath, [
  'scripts/record-page.mjs',
  '--url', 'http://localhost:5433/tools/verify/woods-light-and-color.html',
  '--size', size,
  '--out', `tools/verify/woods-light-and-color-pics/${which}${size === '1280x800' ? '' : '-' + size}`,
  '--shots', 'p1,p2,p3,close,cat',
], { stdio: 'inherit', env: { ...process.env, RECORD_READY_MS: '420000' } });
process.exit(r.status ?? 1);
