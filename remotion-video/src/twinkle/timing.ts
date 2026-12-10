// Timing found by matching the Twinkle melody (D major) against a pitch track of the mp3.
// START = first sung note of line 1, Q = one note (2 beats at ~165 BPM).
export const FPS = 30;
export const SONG_LEN = 64.36; // seconds
export const START = 2.72;
export const Q = 0.727;
export const LINE = 8 * Q; // each line = 8 notes (last syllable held 2 notes)

export type Kind = 'T' | 'H' | 'U' | 'L';
export const LYRICS: Record<Kind, string[]> = {
  T: ['Twin', 'kle, ', 'twin', 'kle, ', 'lit', 'tle ', 'star!'],
  H: ['How ', 'I ', 'won', 'der ', 'what ', 'you ', 'are!'],
  U: ['Up ', 'a', 'bove ', 'the ', 'world ', 'so ', 'high,'],
  L: ['Like ', 'a ', 'dia', 'mond ', 'in ', 'the ', 'sky.'],
};
export const ORDER: Kind[] = ['T', 'H', 'U', 'L', 'T', 'H', 'U', 'L', 'T', 'H'];
export const lineStart = (k: number) => START + k * LINE;
export const SONG_END = lineStart(ORDER.length); // ~61.0s
export const TOTAL_FRAMES = Math.ceil(SONG_LEN * FPS);
