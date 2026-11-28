import { describe, it, expect } from 'vitest';
import { chromeArgs, launchEnv, RENDER_NODES } from '../scripts/soak/chrome.mjs';
import { parseSoakArgs, replayCommand } from '../scripts/soak/args.mjs';

const base = { profile: '/tmp/p' };
const has = (a, f) => a.includes(f);

describe('chromeArgs per GPU lane', () => {
  it('software on linux: today\'s SwiftShader flags, headless', () => {
    const a = chromeArgs({ ...base, gpu: 'software', platform: 'linux' });
    for (const f of ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--headless=new', '--no-sandbox', '--mute-audio']) expect(has(a, f)).toBe(true);
    expect(a.some((f) => f.startsWith('--ozone-platform'))).toBe(false);
  });
  it('software --headed on linux drops headless', () => {
    expect(has(chromeArgs({ ...base, gpu: 'software', platform: 'linux', headed: true }), '--headless=new')).toBe(false);
  });
  it('intel: headed, wayland, pinned node renderD128, no SwiftShader', () => {
    const a = chromeArgs({ ...base, gpu: 'intel', platform: 'linux' });
    expect(has(a, '--headless=new')).toBe(false);
    expect(has(a, '--ozone-platform=wayland')).toBe(true);
    expect(has(a, '--ignore-gpu-blocklist')).toBe(true);
    expect(has(a, '--render-node-override=/dev/dri/renderD128')).toBe(true);
    expect(a.some((f) => /swiftshader/i.test(f))).toBe(false);
  });
  it('amd: headed even if --headed is not given, renderD129', () => {
    const a = chromeArgs({ ...base, gpu: 'amd', platform: 'linux', headed: false });
    expect(has(a, '--headless=new')).toBe(false);
    expect(has(a, '--render-node-override=/dev/dri/renderD129')).toBe(true);
    expect(a.some((f) => f.startsWith('--use-angle'))).toBe(false);
  });
  it('amd + vulkan adds the ANGLE Vulkan flags', () => {
    const a = chromeArgs({ ...base, gpu: 'amd', angle: 'vulkan', platform: 'linux' });
    for (const f of ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--render-node-override=/dev/dri/renderD129']) expect(has(a, f)).toBe(true);
  });
  it('mac on darwin adds no GL flags', () => {
    const a = chromeArgs({ ...base, gpu: 'mac', platform: 'darwin' });
    expect(a.some((f) => /use-gl|use-angle|ozone|render-node|no-sandbox/.test(f))).toBe(false);
    expect(has(a, '--headless=new')).toBe(true);
  });
  it('defaults: mac on darwin, software on linux', () => {
    expect(chromeArgs({ ...base, platform: 'darwin' }).some((f) => /swiftshader/.test(f))).toBe(false);
    expect(has(chromeArgs({ ...base, platform: 'linux' }), '--use-angle=swiftshader')).toBe(true);
  });
  it('audio on drops the autoplay-policy flag but keeps --mute-audio', () => {
    const on = chromeArgs({ ...base, platform: 'linux', audio: 'on' });
    const off = chromeArgs({ ...base, platform: 'linux', audio: 'off' });
    expect(on.some((f) => f.startsWith('--autoplay-policy'))).toBe(false);
    expect(has(on, '--mute-audio')).toBe(true);
    expect(has(off, '--autoplay-policy=no-user-gesture-required')).toBe(true);
  });
  it('the fallback plant leaves SwiftShader in an amd lane; wronggpu points amd at the Intel node', () => {
    expect(has(chromeArgs({ ...base, gpu: 'amd', platform: 'linux', plant: 'fallback' }), '--use-angle=swiftshader')).toBe(true);
    const w = chromeArgs({ ...base, gpu: 'amd', platform: 'linux', plant: 'wronggpu' });
    expect(has(w, `--render-node-override=${RENDER_NODES.intel}`)).toBe(true);
    expect(has(w, '--render-node-override=/dev/dri/renderD129')).toBe(false);
  });
  it('refuses a lane on the wrong platform', () => {
    expect(() => chromeArgs({ ...base, gpu: 'intel', platform: 'darwin' })).toThrow(/Linux/);
    expect(() => chromeArgs({ ...base, gpu: 'mac', platform: 'linux' })).toThrow(/macOS/);
    expect(() => chromeArgs({ ...base, gpu: 'intel', angle: 'vulkan', platform: 'linux' })).toThrow(/amd/);
  });
});

describe('launchEnv', () => {
  it('sets the Wayland session for intel and amd only', () => {
    for (const gpu of ['intel', 'amd']) expect(launchEnv({ gpu })).toEqual({ XDG_RUNTIME_DIR: '/run/user/1000', WAYLAND_DISPLAY: 'wayland-0' });
    for (const gpu of ['software', 'mac', undefined]) expect(launchEnv({ gpu })).toEqual({});
  });
});

describe('--gpu arguments', () => {
  it('defaults by platform', () => {
    expect(parseSoakArgs([], 'darwin').gpu).toBe('mac');
    expect(parseSoakArgs([], 'linux').gpu).toBe('software');
  });
  it('intel and amd force headed, and only on linux', () => {
    expect(parseSoakArgs(['--gpu', 'amd'], 'linux').headed).toBe(true);
    expect(() => parseSoakArgs(['--gpu', 'amd'], 'darwin')).toThrow(/Linux/);
    expect(() => parseSoakArgs(['--gpu', 'mac'], 'linux')).toThrow(/macOS/);
    expect(() => parseSoakArgs(['--gpu', 'nvidia'], 'linux')).toThrow();
  });
  it('--angle vulkan goes with amd only', () => {
    expect(parseSoakArgs(['--gpu', 'amd', '--angle', 'vulkan'], 'linux').angle).toBe('vulkan');
    expect(() => parseSoakArgs(['--gpu', 'intel', '--angle', 'vulkan'], 'linux')).toThrow();
    expect(() => parseSoakArgs(['--angle', 'metal'], 'linux')).toThrow();
  });
  it('plants are checked against the lane', () => {
    expect(() => parseSoakArgs(['--plant', 'wronggpu'], 'linux')).toThrow(/amd/);
    expect(() => parseSoakArgs(['--plant', 'fallback'], 'linux')).toThrow(/intel or amd/);
    expect(parseSoakArgs(['--gpu', 'amd', '--plant', 'fallback'], 'linux').plant).toBe('fallback');
    expect(() => parseSoakArgs(['--plant', 'nope'], 'linux')).toThrow();
  });
  it('the replay command carries gpu, angle, profile, rung, seed and plant, and parses back', () => {
    const o = parseSoakArgs(['--seed', '42', '--gpu', 'amd', '--angle', 'vulkan', '--profile', 'ipad7', '--rung', '7', '--audio', 'off', '--plant', 'fallback'], 'linux');
    const text = replayCommand(o);
    for (const bit of ['--seed 42', '--gpu amd', '--angle vulkan', '--profile ipad7', '--rung 7', '--audio off', '--plant fallback']) expect(text).toContain(bit);
    expect(parseSoakArgs(text.split(' ').slice(2), 'linux')).toEqual(o);
  });
  it('profile defaults: throttle and TV come from the profile unless said', () => {
    expect(parseSoakArgs(['--profile', 'ipad7'], 'linux').throttle).toBe(6);
    expect(parseSoakArgs(['--profile', 'ipad7', '--throttle', '2'], 'linux').throttle).toBe(2);
    expect(parseSoakArgs(['--profile', 'tv'], 'linux').tv).toBe(1);
    expect(parseSoakArgs([], 'linux')).toMatchObject({ profile: 'desk', rung: null, audio: 'on', throttle: 1, tv: 0 });
    expect(() => parseSoakArgs(['--rung', '8'])).toThrow();
  });
});
