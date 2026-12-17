// Shapes the Snowville coherence pass reads (src/world/snowvillecoherence.js): only the fields it touches, all optional.
import type * as THREE from 'three';

/** An additive layer whose opacity the glow budget sets (a THREE.Points, or anything with a material). */
export interface FadeLayer { material?: THREE.Material | THREE.Material[] }

/** The layers of a Snowville walk the coherence pass eases (snowvillelight.js hands them over). */
export interface CoherenceParts {
  weather: { state: { kind?: string | null }; points?: readonly FadeLayer[]; w?: { glow?: number } };
  vista?: { state?: { gold?: number; w?: number }; points?: readonly { material: { opacity: number } }[] } | null;
  rx?: { pulse?: (t: number) => number } | null;
  festival?: { active?: boolean; points?: FadeLayer | null } | null;
  wonder?: { state?: { kind?: string | null }; points?: FadeLayer | null } | null;
  night?: { glow?: number; points?: FadeLayer | null } | null;
  halos?: readonly FadeLayer[];
}
