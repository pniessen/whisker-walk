// Shapes the Snowville sound bed uses (src/world/snowvillesound.js).
/** The game's audio as the sound bed reads it: a context (none when muted), a master bus and the mute switch. */
export interface SoundAudio { getContext?: () => AudioContext | null | undefined; getMaster?: () => AudioNode | null | undefined; isMuted?: () => boolean }
