import timing from './timing.json';

export const FPS = 30;
export const W = 1920;
export const H = 1080;
export const DURATION_SEC = 40.28;
export const TOTAL_FRAMES = Math.ceil(DURATION_SEC * FPS);
export const BEAT = 0.64; // ~94 BPM

export const scenes: any[] = (timing as any).scenes;

export const NAVY = '#1d2b6e';
export const KIND_COLOR: Record<string, string> = {
  n: '#ffffff',
  v1: '#8be9ff',
  ved: '#ffe14d',
  tm: '#ffa24a',
  em: '#ff6fae',
};
// colours on the white cloud
export const CLOUD_COLOR: Record<string, string> = {
  n: '#1d2b6e',
  v1: '#1e88e5',
  ved: '#ff3d81',
  tm: '#ff7a00',
  em: '#ff3d81',
};

export const beatPulse = (t: number) => {
  const p = ((t % BEAT) + BEAT) % BEAT;
  return Math.exp(-p * 7);
};
