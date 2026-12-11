// Which machine may run the overnight soak. The allow-list is scripts/soak/boxes.json (hostname -> lanes).
// The soak refuses to start on any other host, on the owner's own Macs by name (NEVER_HOSTS), and on any
// Apple-silicon CPU unless that box's entry opts in with "appleSilicon": true and names this exact "cpu"
// (the M2 Pro Mac mini), so it can never run on the owner's M2 Max where the kids play, even renamed.
// Pure apart from loadBoxes; test/soakqueue.test.js pins it.
import { readFileSync } from 'node:fs';
import { arch, cpus, hostname, platform } from 'node:os';
import { fileURLToPath } from 'node:url';

export const BOXES_FILE = fileURLToPath(new URL('./boxes.json', import.meta.url));

export function loadBoxes(file = BOXES_FILE) {
  const cfg = JSON.parse(readFileSync(file, 'utf8'));
  return cfg.boxes ?? {};
}

const label = (h) => String(h ?? '').split('.')[0].toLowerCase();

export const isAppleSilicon = ({ cpuModel = '', arch: a = '', platform: p = '' } = {}) => /apple/i.test(cpuModel) || (p === 'darwin' && /arm/i.test(a));

// { ok, name, box, reason }
// The owner's own Macs (hostname first labels, lower case): refused whatever boxes.json says.
export const NEVER_HOSTS = ['macbook-m2-max', 'peters-macbook-pro'];

export function checkHost({ hostname: host, cpuModel = '', arch: a = '', platform: p = '', boxes }) {
  const want = label(host);
  if (NEVER_HOSTS.includes(want)) return { ok: false, reason: `refusing: "${host}" is the owner's own Mac; the soak never runs there` };
  const name = Object.keys(boxes ?? {}).find((n) => label(n) === want);
  const optIn = name ? boxes[name] : null;
  if (isAppleSilicon({ cpuModel, arch: a, platform: p }) && !(optIn?.appleSilicon === true && optIn.cpu && optIn.cpu === cpuModel)) {
    return { ok: false, reason: `refusing: Apple-silicon CPU (${cpuModel || a}); only a box listed with "appleSilicon": true and this exact "cpu" may soak, never the owner's Mac` };
  }
  if (!name) return { ok: false, reason: `refusing: host "${host}" is not on the allow-list (${Object.keys(boxes ?? {}).join(', ')})` };
  const box = { name, ...boxes[name] };
  if (box.placeholder) return { ok: false, reason: `refusing: the box entry "${name}" in boxes.json is still a placeholder` };
  if (p && box.platform && box.platform !== p) return { ok: false, reason: `refusing: ${name} is a ${box.platform} box, this is ${p}` };
  return { ok: true, name, box };
}

export function checkThisHost(boxes = loadBoxes()) {
  return checkHost({ hostname: hostname(), cpuModel: cpus()[0]?.model ?? '', arch: arch(), platform: platform(), boxes });
}

// Per-box limits from boxes.json ("limits": {maxThrottle, evalTimeoutS, bootEvalTimeoutS, areaLoadWaitS}); a missing field is null (no limit).
// A weak box (a 2-core i5 that already runs ~50 ms frames) must not also get a 4x CPU throttle, and its page answers get more time.
const posNum = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null);
export function boxLimits(box) {
  const l = box?.limits ?? {};
  return { maxThrottle: posNum(l.maxThrottle), evalTimeoutS: posNum(l.evalTimeoutS), bootEvalTimeoutS: posNum(l.bootEvalTimeoutS), areaLoadWaitS: posNum(l.areaLoadWaitS) };
}
// A job's CPU throttle, held to the box's ceiling.
export const clampThrottle = (throttle, limits) => (limits?.maxThrottle ? Math.min(throttle, limits.maxThrottle) : throttle);

// Lanes after the machine's state is known (gpu rev 2, "Ops changes"):
//   no Wayland session -> lane C only; a locked or blank screen (displayAsleep) -> lane C only, with a RED note; a missing render node -> its jobs go to the other hardware lane;
//   no Safari -> lane W folds into R.   Returns { lanes: [{...lane, share}], notes: [text], lost: [{lane, why}] }
//   `lost` names the hardware lanes a fault took away (not the Safari fold): the report still asks for those.
export function adaptLanes(box, { wayland = true, renderD128 = true, renderD129 = true, safari = false, displayAsleep = false } = {}) {
  let lanes = box.lanes.map((l) => ({ ...l }));
  const notes = [];
  const lost = [];
  const drop = (gone, why) => lost.push(...gone.map((l) => ({ lane: l.lane, why })));
  const give = (from, to) => { const t = lanes.find((l) => l.lane === to); if (t) t.share += from.share; };
  if (box.kind === 'dell') {
    const hw = (l) => l.gpu === 'intel' || l.gpu === 'amd';
    if (displayAsleep) {
      // a locked or blanked session stops a headed Chrome's frames: no hardware lane can play tonight (we never unlock it)
      const c = lanes.find((l) => l.lane === 'C');
      drop(lanes.filter(hw), 'the display was asleep');
      lanes = c ? [{ ...c, share: 100 }] : [];
      notes.push('RED: the display is asleep (locked or blank screen): headed Chrome cannot draw, so the night ran the software lane (C) only. Unlock the desktop by hand and turn off the lock and screen blanking for soak nights. If the cause is no monitor, plug in a monitor or an HDMI dummy plug: a headed Chrome never starts without an output.');
    } else if (!wayland || (!renderD128 && !renderD129)) {
      const c = lanes.find((l) => l.lane === 'C');
      drop(lanes.filter(hw), !wayland ? 'no Wayland session' : 'no render node was readable');
      lanes = c ? [{ ...c, share: 100 }] : [];
      notes.push(!wayland ? 'No Wayland session: the night ran the software lane (C) only.' : 'Neither render node is readable: the night ran the software lane (C) only.');
    } else {
      if (!renderD128) { const gone = lanes.filter((l) => l.gpu === 'intel'); gone.forEach((l) => give(l, 'A')); drop(gone, 'renderD128 was missing'); lanes = lanes.filter((l) => !gone.includes(l)); notes.push('renderD128 (Intel) is missing: lane I jobs moved to lane A.'); }
      if (!renderD129) { const gone = lanes.filter((l) => l.gpu === 'amd'); const target = lanes.find((l) => l.gpu === 'intel'); gone.forEach((l) => { if (target) target.share += l.share; }); drop(gone, 'renderD129 was missing'); lanes = lanes.filter((l) => !gone.includes(l)); notes.push('renderD129 (AMD) is missing: lanes A and V moved to lane I.'); }
    }
  } else if (box.kind === 'mac' && !safari) {
    const w = lanes.find((l) => l.browser === 'safari');
    if (w) { give(w, 'R'); lanes = lanes.filter((l) => l !== w); notes.push('Safari is not available: all minutes went to Chrome (lane R).'); }
  }
  return { lanes, notes, lost };
}
