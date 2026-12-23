// LIVELY WORLDS: THE PLAYTHINGS' DATA. Each kind's words, touch, solid spots (colliders) and seats (perches), and where a plaything's own
// points land in the world. It is part of the kit's lazy chunk with the meshes (playkinds.js), the answers (playact.js), the sound (playsound.js)
// and the runtime (play.js); a world's stage carries only playlazy.js, the door that fetches them when the walk starts. No three.js here.

/** @typedef {'hop' | 'step' | 'walk' | 'bump' | 'perch' | null} Touch */
/** @typedef {{ prompts: string[], touch: Touch, solid: [number, number, number][], seats: [number, number, number][], c: number }} Shape */
/** @typedef {{ id: string, kind: string, x: number, z: number, yaw?: number, s?: number, c?: number, y?: number, prompt?: string[], steps?: [number, number][], looks?: string[], roam?: number }} Plaything */

/** @type {Record<string, Shape>} */
export const SHAPES = {
  bell: { prompts: ['Ring the bell', 'Ring it again', 'Ring it hard'], touch: 'hop', solid: [[-0.5, 0, 0.12], [0.5, 0, 0.12]], seats: [], c: 0xc9a23a },
  bells: { prompts: ['Play the bells', 'Play the next tune', 'Play them all'], touch: 'hop', solid: [[-1.1, 0, 0.12], [1.1, 0, 0.12]], seats: [], c: 0xd0a640 },
  chimes: { prompts: ['Bat the chimes', 'Bat them again', 'Give them a swipe'], touch: 'hop', solid: [[0, -0.35, 0.1]], seats: [], c: 0xb8c4cc },
  drum: { prompts: ['Thump the drum', 'Thump it twice', 'Drum a roll'], touch: 'perch', solid: [[0, 0, 0.42]], seats: [[0, 0, 0.62]], c: 0xa0522d },
  pump: { prompts: ['Work the pump', 'Pump it harder', 'Make it splash'], touch: null, solid: [[0, 0, 0.2]], seats: [], c: 0x3f6f73 },
  windmill: { prompts: ['Spin the windmill', 'Spin it faster', 'Spin it the other way'], touch: null, solid: [[0, 0, 0.16]], seats: [], c: 0xd8d0c0 },
  swing: { prompts: ['Push the swing', 'Push it higher', 'Let it slow'], touch: 'perch', solid: [[-0.75, 0, 0.12], [0.75, 0, 0.12]], seats: [[0, 0, 0.5]], c: 0x8a6440 },
  seesaw: { prompts: ['Tip the plank', 'Tip it back', 'Bounce the plank'], touch: 'perch', solid: [[0, 0, 0.2]], seats: [[-1.15, 0, 0.42], [1.15, 0, 0.42]], c: 0x9a7a4a },
  awning: { prompts: ['Shake the awning', 'Shake it again', 'Give it a bounce'], touch: 'perch', solid: [[-0.8, -0.5, 0.08], [0.8, -0.5, 0.08], [-0.8, 0.5, 0.08], [0.8, 0.5, 0.08]], seats: [[0, 0, 0.95]], c: 0xc24a3a },
  branch: { prompts: ['Shake the branch', 'Shake it again', 'Give it a bounce'], touch: 'perch', solid: [[-0.9, 0, 0.35]], seats: [[0.5, 0, 0.75]], c: 0x6f8a3a },
  pulley: { prompts: ['Pull the rope', 'Let it down', 'Haul it up'], touch: null, solid: [[0, 0, 0.14]], seats: [], c: 0xb08850 },
  ball: { prompts: ['Bat the ball', 'Bat it again', 'Give it a big bat'], touch: 'bump', solid: [], seats: [], c: 0xd04a4a },
  pile: { prompts: ['Jump in the pile', 'Jump in again', 'Scatter it'], touch: 'walk', solid: [], seats: [], c: 0xc89a3a },
  stones: { prompts: ['Hop the stones', 'Play the stones', 'Play them back'], touch: 'step', solid: [], seats: [], c: 0x8c8c86 },
  lid: { prompts: ['Lift the lid', 'Look again', 'Peek once more'], touch: null, solid: [[0, 0, 0.38]], seats: [], c: 0xc08a4a },
  lamp: { prompts: ['Light the lamp', 'Change its glow', 'Put it out'], touch: null, solid: [[0, 0, 0.14]], seats: [], c: 0x3a3a3a },
  kite: { prompts: ['Tug the kite', 'Tug it again', 'Make it loop'], touch: null, solid: [[0, 0, 0.14]], seats: [], c: 0xe0503a },
  telescope: { prompts: ['Look through it', 'Look somewhere else', 'Look again'], touch: null, solid: [[0, 0, 0.32]], seats: [], c: 0xb08a3a },
};

/** The singing stones' own spots, left to right along +z (a plan's `steps` replaces them). */
export const STONE_STEPS = Object.freeze(/** @type {[number, number][]} */ ([[0, 0], [0.3, 0.9], [0.2, 1.8], [-0.2, 2.7], [-0.3, 3.6]]));
/** Every kind a plan can name. */
export const PLAY_KINDS = Object.freeze(Object.keys(SHAPES));

/** How near she must be for a plaything to offer its press (the standard: at least 2.2 m). */
export const PLAY_REACH = 2.4;

/** A plaything's own point (lx, lz) turned and sized into the world. */
export function playPoint(/** @type {Plaything} */ p, /** @type {number} */ lx, /** @type {number} */ lz) {
  const cy = Math.cos(p.yaw ?? 0), sy = Math.sin(p.yaw ?? 0), s = p.s ?? 1;
  return { x: p.x + (lx * cy + lz * sy) * s, z: p.z + (-lx * sy + lz * cy) * s };
}

/** The colliders a plan's playthings add (their posts and bodies: the ball, the pile and the stones have none, she plays through them). */
export function playColliders(/** @type {Plaything[]} */ list) {
  return list.flatMap((p) => (SHAPES[p.kind]?.solid ?? []).map(([lx, lz, r]) => ({ ...playPoint(p, lx, lz), r: r * (p.s ?? 1) })));
}

/** The perches a plan's playthings add (a swing's seat, a seesaw's ends, a drum's top): plain furniture perches, so she sits and leaves as on any other. */
export function playPerches(/** @type {Plaything[]} */ list) {
  return list.flatMap((p) => (SHAPES[p.kind]?.seats ?? []).map(([lx, lz, y]) => ({ ...playPoint(p, lx, lz), y: y * (p.s ?? 1) + (p.y ?? 0), kind: 'furniture', label: `the ${p.kind}`, play: p.id })));
}

/** The words her press shows by a plaything: its own (the plan's `prompt`), else its kind's, by how many times she has pressed it. */
export const playPrompt = (/** @type {Plaything} */ p, /** @type {number} */ n) => p.prompt?.[n % 3] ?? SHAPES[p.kind].prompts[n % 3];
