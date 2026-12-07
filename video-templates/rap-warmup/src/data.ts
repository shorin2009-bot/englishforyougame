export const FPS = 30;
export const AUDIO_END = 54.38;
export const TOTAL_SEC = 57.2;

// Beat grid detected from the track (~117.5 BPM)
const B0 = 0.09;
const BEAT = 0.5106;
export const BEATS: number[] = [];
for (let t = B0; t < AUDIO_END; t += BEAT) BEATS.push(t);

export type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type Word = { text: string; t: number[]; size: Size; key?: boolean };
export type Palette = { top: string; bottom: string; glow: string };

export type LyricScene = {
  kind: 'lyric';
  start: number;
  end: number;
  img: number;
  rows: Word[][];
  vi?: string;
  pal: Palette;
  round2?: boolean;
};
export type SpecialScene = {
  kind: 'intro' | 'count' | 'onemore' | 'finale';
  start: number;
  end: number;
  img: number;
  round2?: boolean;
};
export type Scene = LyricScene | SpecialScene;

export const PAL = {
  orange: { top: '#FFE15A', bottom: '#FF7A1A', glow: '#FFB020' },
  pink: { top: '#FF9AD5', bottom: '#FF2E7E', glow: '#FF5FA2' },
  blue: { top: '#7FE7FF', bottom: '#2A6BFF', glow: '#3FA9FF' },
  red: { top: '#FF9A8B', bottom: '#F0204F', glow: '#FF4F6E' },
  green: { top: '#B8F56A', bottom: '#14B86A', glow: '#3ED28A' },
  yellow: { top: '#FFF27A', bottom: '#FFAA00', glow: '#FFCC33' },
  purple: { top: '#D7A8FF', bottom: '#7B3DFF', glow: '#A26BFF' },
  teal: { top: '#8CFFE6', bottom: '#00A8B5', glow: '#2CD3C9' },
};

const w = (text: string, t: number[], size: Size = 'sm', key = false): Word => ({ text, t, size, key });

export const SCENES: Scene[] = [
  { kind: 'intro', start: 0, end: 3.5, img: 1 },
  { kind: 'count', start: 3.5, end: 5.3, img: 2 },
  {
    kind: 'lyric', start: 5.3, end: 7.55, img: 3, vi: 'mạnh mẽ', pal: PAL.orange,
    rows: [[w("I'm", [5.36, 6.68])], [w('STRONG!', [6.02, 7.06], 'xl', true)]],
  },
  {
    kind: 'lyric', start: 7.55, end: 9.42, img: 4, vi: 'dũng cảm', pal: PAL.pink,
    rows: [[w("I'm", [7.64, 8.68])], [w('BRAVE!', [8.0, 9.06], 'xl', true)]],
  },
  {
    kind: 'lyric', start: 9.42, end: 11.43, img: 5, vi: 'không đánh nhau', pal: PAL.blue,
    rows: [[w('I', [9.46, 10.46]), w('NEVER', [9.58, 10.58], 'md', true)], [w('FIGHT!', [9.96, 10.92], 'xl', true)]],
  },
  {
    kind: 'lyric', start: 11.43, end: 15.4, img: 6, vi: 'tấm lòng nhân hậu', pal: PAL.red,
    rows: [
      [w("I've", [11.46, 13.38]), w('got', [11.68, 13.68]), w('a', [11.9, 13.9])],
      [w('BEAUTIFUL', [12.12, 14.12], 'md', true)],
      [w('HEART!', [12.48, 14.52], 'lg', true)],
    ],
  },
  {
    kind: 'lyric', start: 15.4, end: 19.4, img: 7, vi: 'cùng học, cùng chơi', pal: PAL.green,
    rows: [
      [w('Now', [15.56, 17.54]), w('we', [15.86, 17.86])],
      [w('LEARN', [16.08, 18.08], 'md', true), w('and', [16.4, 18.4]), w('PLAY!', [16.72, 18.74], 'md', true)],
    ],
  },
  {
    kind: 'lyric', start: 19.4, end: 21.52, img: 10, vi: 'tốt bụng', pal: PAL.yellow,
    rows: [[w("Let's", [19.58, 20.62]), w('be', [19.96, 20.94])], [w('KIND!', [20.1, 21.12], 'xl', true)]],
  },
  {
    kind: 'lyric', start: 21.52, end: 23.75, img: 11, vi: 'công bằng', pal: PAL.purple,
    rows: [[w("Let's", [21.62, 22.64]), w('be', [21.96, 22.98])], [w('FAIR!', [22.08, 23.1], 'xl', true)]],
  },
  {
    kind: 'lyric', start: 23.75, end: 27.75, img: 9, vi: 'biết tôn trọng', pal: PAL.pink,
    rows: [[w("Let's", [24.0, 26.04]), w('be', [24.64, 26.66])], [w('RESPECTFUL!', [24.88, 26.86], 'lg', true)]],
  },
  {
    kind: 'lyric', start: 27.75, end: 29.75, img: 8, vi: 'không ích kỷ', pal: PAL.orange,
    rows: [[w("I'm", [28.12]), w('NEVER', [28.74], 'md', true)], [w('SELFISH!', [29.0], 'xl', true)]],
  },
  {
    kind: 'lyric', start: 29.75, end: 35.42, img: 12, vi: 'thân thiện', pal: PAL.teal,
    rows: [
      [w("I'm", [29.84, 32.04, 33.78]), w('ready', [30.22, 32.2, 34.2]), w('to', [30.52, 32.5, 34.52]), w('be', [30.9, 32.86, 34.88])],
      [w('FRIENDLY!', [31.1, 33.08, 35.1], 'xl', true)],
    ],
  },
  { kind: 'onemore', start: 35.42, end: 37.75, img: 13 },
  // ROUND 2 – faster cuts
  {
    kind: 'lyric', round2: true, start: 37.75, end: 38.98, img: 3, vi: 'mạnh mẽ', pal: PAL.orange,
    rows: [[w("I'm", [37.9])], [w('STRONG!', [38.12], 'xl', true)]],
  },
  {
    kind: 'lyric', round2: true, start: 38.98, end: 39.86, img: 4, vi: 'dũng cảm', pal: PAL.pink,
    rows: [[w("I'm", [39.04])], [w('BRAVE!', [39.18], 'xl', true)]],
  },
  {
    kind: 'lyric', round2: true, start: 39.86, end: 41.36, img: 5, vi: 'không đánh nhau', pal: PAL.blue,
    rows: [[w('I', [39.92]), w('NEVER', [40.08], 'md', true)], [w('FIGHT!', [40.52], 'xl', true)]],
  },
  {
    kind: 'lyric', round2: true, start: 41.36, end: 43.56, img: 6, vi: 'tấm lòng nhân hậu', pal: PAL.red,
    rows: [
      [w("I've", [41.44]), w('got', [41.68]), w('a', [41.9])],
      [w('BEAUTIFUL', [42.12], 'md', true)],
      [w('HEART!', [42.5], 'lg', true)],
    ],
  },
  {
    kind: 'lyric', round2: true, start: 43.56, end: 45.48, img: 7, vi: 'cùng học, cùng chơi', pal: PAL.green,
    rows: [
      [w('Now', [43.62]), w('we', [43.88])],
      [w('LEARN', [44.08], 'md', true), w('and', [44.4]), w('PLAY!', [44.72], 'md', true)],
    ],
  },
  {
    kind: 'lyric', round2: true, start: 45.48, end: 46.56, img: 10, vi: 'tốt bụng', pal: PAL.yellow,
    rows: [[w("Let's", [45.56]), w('be', [45.96])], [w('KIND!', [46.08], 'xl', true)]],
  },
  {
    kind: 'lyric', round2: true, start: 46.56, end: 47.86, img: 11, vi: 'công bằng', pal: PAL.purple,
    rows: [[w("Let's", [46.64]), w('be', [46.92])], [w('FAIR!', [47.08], 'xl', true)]],
  },
  {
    kind: 'lyric', round2: true, start: 47.86, end: 49.96, img: 9, vi: 'biết tôn trọng', pal: PAL.pink,
    rows: [[w("Let's", [47.94]), w('be', [48.56])], [w('RESPECTFUL!', [48.84], 'lg', true)]],
  },
  {
    kind: 'lyric', round2: true, start: 49.96, end: 51.76, img: 8, vi: 'không ích kỷ', pal: PAL.orange,
    rows: [[w("I'm", [50.04]), w('NEVER', [50.66], 'md', true)], [w('SELFISH!', [50.9], 'xl', true)]],
  },
  {
    kind: 'lyric', round2: true, start: 51.76, end: 53.6, img: 12, vi: 'thân thiện', pal: PAL.teal,
    rows: [
      [w("I'm", [51.84]), w('ready', [52.14]), w('to', [52.44]), w('be', [52.8])],
      [w('FRIENDLY!', [53.02], 'xl', true)],
    ],
  },
  { kind: 'finale', start: 53.6, end: TOTAL_SEC, img: 14 },
];

// Bubble centre per image in 1920x1080 space (x, y) and usable width
export const BUBBLE: Record<number, { x: number; y: number; w: number }> = {
  1: { x: 1275, y: 505, w: 960 },
  2: { x: 1275, y: 505, w: 960 },
  3: { x: 1265, y: 520, w: 980 },
  4: { x: 1265, y: 520, w: 980 },
  5: { x: 1290, y: 505, w: 940 },
  6: { x: 1275, y: 520, w: 960 },
  7: { x: 1290, y: 500, w: 930 },
  8: { x: 1300, y: 505, w: 930 },
  9: { x: 1270, y: 520, w: 960 },
  10: { x: 1290, y: 520, w: 940 },
  11: { x: 1490, y: 470, w: 690 },
  12: { x: 1525, y: 470, w: 640 },
  13: { x: 1290, y: 500, w: 930 },
  14: { x: 1320, y: 505, w: 880 },
};

export const RECAP = [
  { t: 'STRONG', p: PAL.orange },
  { t: 'BRAVE', p: PAL.pink },
  { t: 'KIND', p: PAL.yellow },
  { t: 'FAIR', p: PAL.purple },
  { t: 'RESPECTFUL', p: PAL.blue },
  { t: 'FRIENDLY', p: PAL.teal },
];
