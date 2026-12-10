import React, {createContext, useContext, useEffect, useState} from 'react';
import {
  AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, interpolate, spring, Easing,
  delayRender, continueRender, random,
} from 'remotion';

/* ================= TIMELINE ================= */
export const FPS = 30;   // all timing below is in 30-fps units
export const K = 2;      // render at 60 fps for smooth motion
const useF = () => useCurrentFrame() / K;
export const TOTAL = 1931; // 64.36 s (length of the beat)

// Beat grid measured from the mp3 (seconds). 1 beat = ~0.365 s (164 BPM),
// 1 melody note of "Twinkle" = 2 beats, 1 sung line = 16 beats.
const BT = [0.116,0.488,0.859,1.231,1.602,1.974,2.345,2.717,3.088,3.460,3.831,4.203,4.574,4.946,5.317,5.666,6.037,6.409,6.780,7.152,7.500,7.872,8.220,8.591,8.963,9.334,9.706,10.077,10.449,10.797,11.169,11.540,11.912,12.283,12.655,13.003,13.375,13.746,14.095,14.466,14.838,15.209,15.581,15.952,16.324,16.672,17.043,17.415,17.786,18.135,18.506,18.878,19.249,19.598,19.969,20.341,20.712,21.060,21.432,21.804,22.175,22.523,22.895,23.266,23.638,23.986,24.358,24.729,25.101,25.449,25.821,26.192,26.564,26.912,27.283,27.632,28.003,28.375,28.746,29.095,29.466,29.838,30.209,30.557,30.929,31.300,31.649,32.020,32.392,32.740,33.112,33.483,33.855,34.226,34.598,34.946,35.318,35.666,36.037,36.409,36.780,37.129,37.500,37.872,38.243,38.592,38.963,39.335,39.706,40.054,40.426,40.797,41.169,41.517,41.889,42.237,42.609,42.980,43.352,43.700,44.071,44.420,44.791,45.163,45.534,45.883,46.254,46.626,46.997,47.345,47.717,48.089,48.437,48.808,49.180,49.528,49.900,50.271,50.643,50.991,51.363,51.711,52.082,52.454,52.802,53.174,53.545,53.917,54.265,54.613,54.985,55.356,55.728,56.076,56.448,56.819,57.191,57.539,57.911,58.282,58.630,58.979,59.350,59.722,60.093,60.442,60.813,61.161,61.533,61.904,62.253,62.624,62.996,63.344,63.692,64.017];
const SPB = 0.3652;
const bs = (i: number) => {
  if (i <= 0) return BT[0] + i * SPB;
  if (i >= BT.length - 1) return BT[BT.length - 1] + (i - (BT.length - 1)) * SPB;
  const a = Math.floor(i);
  return BT[a] + (BT[a + 1] - BT[a]) * (i - a);
};
export const bf = (i: number) => bs(i) * FPS; // beat index -> frame (30 fps units)
const LINE0 = 6;              // first sung line starts on beat 6
const lineBeat = (k: number) => LINE0 + 16 * k;
const END_BEAT = lineBeat(10); // 166 -> end card

/* ================= FONTS ================= */
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const VIET = 'U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB';
const FONT_FILES: [string, string, string, string][] = [
  ['Baloo2', 'baloo-2-latin-800-normal.woff2', '800', LATIN],
  ['Baloo2', 'baloo-2-vietnamese-800-normal.woff2', '800', VIET],
  ['BVP', 'be-vietnam-pro-latin-600-normal.woff2', '600', LATIN],
  ['BVP', 'be-vietnam-pro-vietnamese-600-normal.woff2', '600', VIET],
  ['BVP', 'be-vietnam-pro-latin-800-normal.woff2', '800', LATIN],
  ['BVP', 'be-vietnam-pro-vietnamese-800-normal.woff2', '800', VIET],
];
const useFonts = () => {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => {
    Promise.all(FONT_FILES.map(([fam, file, w, range]) => {
      const ff = new FontFace(fam, `url(${staticFile('fonts/' + file)})`, {weight: w, unicodeRange: range});
      return ff.load().then((x) => (document as any).fonts.add(x));
    })).then(() => continueRender(h)).catch(() => continueRender(h));
  }, [h]);
};
const HEAD = "Baloo2, 'Noto Color Emoji', sans-serif";
const BODY = "BVP, 'Noto Color Emoji', sans-serif";
const NAVY = '#1b2463';

/* ================= LANGUAGE ================= */
// 'envi' = English + Vietnamese, 'en' = English only (no Vietnamese text anywhere)
export type Lang = 'en' | 'envi';
const LangCtx = createContext<Lang>('envi');
const useVi = () => useContext(LangCtx) === 'envi';

/* ================= HELPERS ================= */
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const lerp = (f: number, a: number[], b: number[], ease = Easing.inOut(Easing.cubic)) =>
  interpolate(f, a, b, {...clamp, easing: ease});
const pop = (f: number, start: number, damping = 10, stiffness = 170) =>
  spring({frame: f - start, fps: FPS, config: {damping, stiffness, mass: 0.7}});
const outline = (w: number, color: string): React.CSSProperties => ({
  WebkitTextStroke: `${w}px ${color}`, paintOrder: 'stroke fill',
});
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
};
// decaying pulse on every beat (stronger on even beats = the melody notes)
const beatPulse = (f: number) => {
  let i = 0;
  while (i < BT.length - 1 && bf(i + 1) <= f) i++;
  const d = f - bf(i);
  if (d < 0) return 0;
  return Math.exp(-d / 3.2) * (i % 2 === 0 ? 1 : 0.5);
};

/* ================= SECTIONS ================= */
type SecKey = 'circle' | 'triangle' | 'square' | 'para' | 'all';
const SECS: Record<SecKey, {name: string; vi: string; color: string; key: string; bg: [string, string, string]}> = {
  circle: {name: 'CIRCLE', vi: 'hình tròn', color: '#ff2f86', key: '#ff7ab6', bg: ['#ffe07a', '#ffa6cf', '#c7a6ff']},
  triangle: {name: 'TRIANGLE', vi: 'hình tam giác', color: '#ff6a00', key: '#ffad3d', bg: ['#fff08a', '#ffbf8a', '#ff94b8']},
  square: {name: 'SQUARE', vi: 'hình vuông', color: '#1d63ff', key: '#6fc0ff', bg: ['#93ecff', '#8fb6ff', '#bda8ff']},
  para: {name: 'PARALLELOGRAM', vi: 'hình bình hành', color: '#7b32ff', key: '#c59bff', bg: ['#bdf7a6', '#8ee8dc', '#bfa8ff']},
  all: {name: 'SHAPES', vi: 'các hình học', color: '#ff2f86', key: '#ff7ab6', bg: ['#ffe07a', '#9ee6ff', '#ffa6cf']},
};
const SEC_STARTS: [number, SecKey][] = [[6, 'circle'], [22, 'triangle'], [38, 'circle'], [54, 'triangle'], [70, 'square'], [102, 'para'], [150, 'all']];
const secAt = (f: number) => {
  let idx = 0;
  SEC_STARTS.forEach(([b], i) => { if (f >= bf(b) - 4) idx = i; });
  return idx;
};

/* ================= SHAPE ICON ================= */
const ShapeIcon: React.FC<{kind: SecKey | 'star'; size: number; fill: string; stroke?: string; sw?: number; style?: React.CSSProperties}> =
  ({kind, size, fill, stroke = 'none', sw = 0, style}) => {
    const p = {fill, stroke, strokeWidth: sw, strokeLinejoin: 'round' as const};
    return (
      <svg viewBox="0 0 100 100" width={size} height={size} style={{overflow: 'visible', ...style}}>
        {kind === 'circle' && <circle cx={50} cy={50} r={44} {...p} />}
        {kind === 'triangle' && <path d="M50 8 L94 88 L6 88 Z" {...p} />}
        {kind === 'square' && <rect x={10} y={10} width={80} height={80} rx={8} {...p} />}
        {kind === 'para' && <path d="M28 18 L98 18 L72 82 L2 82 Z" {...p} />}
        {kind === 'all' && <path d="M50 4 L61 38 L97 38 L68 60 L79 95 L50 74 L21 95 L32 60 L3 38 L39 38 Z" {...p} />}
        {kind === 'star' && <path d="M50 4 L61 38 L97 38 L68 60 L79 95 L50 74 L21 95 L32 60 L3 38 L39 38 Z" {...p} />}
      </svg>
    );
  };

/* ================= BACKGROUND ================= */
const Bg: React.FC = () => {
  const f = useF();
  // smooth colour blend between sections
  let cols = SECS.circle.bg as string[];
  SEC_STARTS.forEach(([b, k], i) => {
    if (i === 0) return;
    const prev = SECS[SEC_STARTS[i - 1][1]].bg;
    const t = interpolate(f, [bf(b) - 6, bf(b) + 12], [0, 1], clamp);
    if (t > 0) cols = prev.map((c, j) => mix(c, SECS[k].bg[j], t));
  });
  const toHex = (c: string) => c; // mix already returns rgb()
  const ang = 165 + Math.sin(f / 80) * 10;
  const floaters: {x: number; y: number; s: number; k: SecKey; sp: number}[] = [
    {x: 60, y: 90, s: 80, k: 'circle', sp: 0.8},
    {x: 1870, y: 120, s: 70, k: 'triangle', sp: 1.1},
    {x: 40, y: 960, s: 80, k: 'square', sp: 0.9},
    {x: 1880, y: 990, s: 90, k: 'para', sp: 0.7},
    {x: 200, y: 1030, s: 60, k: 'triangle', sp: 0.6},
    {x: 1730, y: 1040, s: 60, k: 'circle', sp: 1.0},
  ];
  return (
    <AbsoluteFill style={{background: `linear-gradient(${ang}deg, ${toHex(cols[0])} 0%, ${toHex(cols[1])} 52%, ${toHex(cols[2])} 100%)`}}>
      <AbsoluteFill style={{
        backgroundImage: 'radial-gradient(#ffffff55 3px, transparent 3.6px)',
        backgroundSize: '48px 48px', backgroundPosition: `${f * 0.5}px ${f * 0.9}px`,
      }} />
      {floaters.map((s, i) => {
        const dy = Math.sin(f / 35 * s.sp + i * 1.7) * 20;
        const rot = f * s.sp * (i % 2 ? 0.7 : -0.7);
        return (
          <div key={i} style={{position: 'absolute', left: s.x - s.s / 2, top: s.y - s.s / 2 + dy, transform: `rotate(${rot}deg)`, opacity: 0.55}}>
            <ShapeIcon kind={s.k} size={s.s} fill="#ffffff22" stroke="#ffffff" sw={6} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ================= IMAGE SHOTS ================= */
const IMG_W = 1671, IMG_H = 941;
const CARD = {x: 228, y: 22, w: 1464, b: 12};
const INNER_W = CARD.w - CARD.b * 2;                 // 1440
const KS = INNER_W / IMG_W;                           // image px -> card px
const INNER_H = Math.round(IMG_H * KS);               // 552
const CARD_H = INNER_H + CARD.b * 2;                  // 572

type Ov =
  | {type: 'ring'; t: number; x: number; y: number; r: number}
  | {type: 'trace'; t0: number; t1: number; pts: [number, number][]; color: string}
  | {type: 'burst'; t: number; x: number; y: number}
  | {type: 'spin'; t: number; x: number; y: number; r: number}
  | {type: 'box'; t: number; x0: number; y0: number; x1: number; y1: number};
type Trans = 'circle' | 'tri' | 'square' | 'para' | 'star' | 'swipe';
type Shot = {img: number; sec: SecKey; sb: number; eb: number; inT: Trans; cam: [number, number, number, number][]; ov: Ov[]};

// one picture per sung line (line k starts on beat 6 + 16k)
const SHOTS: Shot[] = [
  // 1. A circle is round, round, round!
  {img: 2, sec: 'circle', sb: 6, eb: 22, inT: 'circle',
    cam: [[0, 836, 470, 1.0], [16, 836, 470, 1.05]],
    ov: [
      {type: 'spin', t: 2, x: 836, y: 466, r: 268},
      {type: 'burst', t: 8, x: 836, y: 466},
      {type: 'burst', t: 10, x: 836, y: 466},
      {type: 'burst', t: 12, x: 836, y: 466},
    ]},
  // 2. A triangle has three sides!
  {img: 7, sec: 'triangle', sb: 22, eb: 38, inT: 'tri',
    cam: [[0, 836, 470, 1.0], [16, 836, 470, 1.05]],
    ov: [
      {type: 'ring', t: 10, x: 605, y: 330, r: 66},
      {type: 'ring', t: 11, x: 1080, y: 346, r: 66},
      {type: 'ring', t: 12, x: 835, y: 815, r: 66},
    ]},
  // 3. A circle is round, round, round!  (ball, clock, donut are round too)
  {img: 2, sec: 'circle', sb: 38, eb: 54, inT: 'circle',
    cam: [[0, 836, 470, 1.0], [6, 836, 470, 1.04], [8, 1000, 330, 1.2], [16, 1000, 330, 1.24]],
    ov: [
      {type: 'ring', t: 8, x: 515, y: 150, r: 108},
      {type: 'ring', t: 10, x: 1138, y: 137, r: 118},
      {type: 'ring', t: 12, x: 1450, y: 262, r: 132},
    ]},
  // 4. A triangle has three sides!
  {img: 7, sec: 'triangle', sb: 54, eb: 70, inT: 'tri',
    cam: [[0, 836, 470, 1.0], [16, 836, 470, 1.05]],
    ov: [
      {type: 'trace', t0: 2, t1: 8, pts: [[828, 250], [1114, 700], [541, 700], [828, 250]], color: '#ffffff'},
      {type: 'ring', t: 10, x: 605, y: 330, r: 66},
      {type: 'ring', t: 11, x: 1080, y: 346, r: 66},
      {type: 'ring', t: 12, x: 835, y: 815, r: 66},
      {type: 'burst', t: 13, x: 828, y: 250},
    ]},
  // 5. A square has four equal sides,
  {img: 5, sec: 'square', sb: 70, eb: 86, inT: 'square',
    cam: [[0, 836, 470, 1.0], [16, 836, 470, 1.05]],
    ov: [
      {type: 'ring', t: 8, x: 840, y: 105, r: 60},
      {type: 'ring', t: 9, x: 1165, y: 425, r: 60},
      {type: 'ring', t: 10, x: 840, y: 812, r: 60},
      {type: 'ring', t: 11, x: 530, y: 425, r: 60},
      {type: 'trace', t0: 12, t1: 15, pts: [[611, 245], [1070, 245], [1070, 688], [611, 688], [611, 245]], color: '#ffffff'},
    ]},
  // 6. It has four right angles, too.
  {img: 3, sec: 'square', sb: 86, eb: 102, inT: 'swipe',
    cam: [[0, 836, 470, 1.0], [7, 840, 480, 1.04], [9, 850, 490, 1.3], [16, 850, 490, 1.34]],
    ov: [
      {type: 'ring', t: 4, x: 655, y: 297, r: 52},
      {type: 'ring', t: 5, x: 1040, y: 297, r: 52},
      {type: 'ring', t: 6, x: 1040, y: 680, r: 52},
      {type: 'ring', t: 7, x: 655, y: 680, r: 52},
      {type: 'ring', t: 9, x: 850, y: 490, r: 125},
      {type: 'burst', t: 12, x: 850, y: 490},
    ]},
  // 7. Parallelograms have four sides,
  {img: 6, sec: 'para', sb: 102, eb: 118, inT: 'para',
    cam: [[0, 836, 470, 1.0], [16, 836, 470, 1.05]],
    ov: [
      {type: 'trace', t0: 1, t1: 7, pts: [[650, 330], [1205, 330], [1052, 667], [497, 667], [650, 330]], color: '#ffffff'},
      {type: 'ring', t: 10, x: 897, y: 262, r: 64},
      {type: 'ring', t: 10.7, x: 1172, y: 512, r: 64},
      {type: 'ring', t: 11.4, x: 800, y: 718, r: 64},
      {type: 'ring', t: 12.1, x: 540, y: 440, r: 64},
    ]},
  // 8. Opposite sides match in length.
  {img: 4, sec: 'para', sb: 118, eb: 134, inT: 'swipe',
    cam: [[0, 836, 470, 1.0], [16, 836, 470, 1.04]],
    ov: [
      {type: 'ring', t: 6, x: 903, y: 244, r: 92},
      {type: 'ring', t: 6.5, x: 818, y: 583, r: 92},
      {type: 'ring', t: 8, x: 563, y: 380, r: 92},
      {type: 'ring', t: 8.5, x: 1170, y: 407, r: 92},
      {type: 'box', t: 12, x0: 430, y0: 650, x1: 1245, y1: 745},
    ]},
  // 9. Each pair is parallel, too,
  {img: 1, sec: 'para', sb: 134, eb: 150, inT: 'swipe',
    cam: [[0, 836, 470, 1.0], [16, 836, 470, 1.04]],
    ov: [
      {type: 'trace', t0: 2, t1: 5, pts: [[676, 303], [1168, 303]], color: '#ffffff'},
      {type: 'trace', t0: 2, t1: 5, pts: [[527, 572], [1022, 572]], color: '#ffffff'},
      {type: 'trace', t0: 6, t1: 9, pts: [[527, 572], [676, 303]], color: '#ffffff'},
      {type: 'trace', t0: 6, t1: 9, pts: [[1022, 572], [1168, 303]], color: '#ffffff'},
      {type: 'box', t: 12, x0: 428, y0: 630, x1: 1250, y1: 765},
    ]},
  // 10. Now you know these shapes so well!
  {img: 8, sec: 'all', sb: 150, eb: 166, inT: 'star',
    cam: [[0, 836, 470, 1.0], [16, 836, 470, 1.05]],
    ov: [
      {type: 'ring', t: 8, x: 535, y: 738, r: 92},
      {type: 'ring', t: 9, x: 714, y: 728, r: 92},
      {type: 'ring', t: 10, x: 905, y: 735, r: 92},
      {type: 'ring', t: 11, x: 1125, y: 735, r: 100},
      {type: 'burst', t: 12, x: 836, y: 250},
    ]},
];

const camAt = (shot: Shot, f: number) => {
  const ks = shot.cam;
  const tb = ks.map((k) => bf(shot.sb + k[0]));
  const g = (j: number) => (tb.length > 1 ? lerp(f, tb, ks.map((k) => k[j])) : ks[0][j]);
  return {cx: g(1), cy: g(2), s: g(3)};
};

const Overlay: React.FC<{shot: Shot; f: number; s: number}> = ({shot, f, s}) => {
  const sw = 1 / s; // keep stroke widths constant on screen
  const col = SECS[shot.sec].color;
  return (
    <svg viewBox={`0 0 ${IMG_W} ${IMG_H}`} width={INNER_W} height={INNER_H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      {shot.ov.map((o, i) => {
        if (o.type === 'ring') {
          const t = bf(shot.sb + o.t);
          if (f < t - 1) return null;
          const p = pop(f, t, 8, 200);
          const fade = interpolate(f, [t + 22, t + 40], [1, 0.0], clamp);
          const wave = interpolate(f, [t, t + 14], [0, 1], clamp);
          return (
            <g key={i} filter="url(#glow)">
              <circle cx={o.x} cy={o.y} r={o.r * (0.6 + 0.4 * p)} fill="none" stroke="#fff" strokeWidth={14 * sw / KS} opacity={fade} />
              <circle cx={o.x} cy={o.y} r={o.r * (0.6 + 0.4 * p)} fill="none" stroke={col} strokeWidth={7 * sw / KS} opacity={fade} />
              <circle cx={o.x} cy={o.y} r={o.r * (1 + 0.8 * wave)} fill="none" stroke="#fff" strokeWidth={6 * sw / KS} opacity={(1 - wave) * 0.9} />
            </g>
          );
        }
        if (o.type === 'box') {
          const t = bf(shot.sb + o.t);
          if (f < t - 1) return null;
          const p = pop(f, t, 9, 180);
          const pad = 14 * (1 - p);
          const glow = 0.6 + 0.4 * Math.cos((f - t) / 5);
          return (
            <g key={i} filter="url(#glow)" opacity={Math.min(1, p * 1.5)}>
              <rect x={o.x0 - pad} y={o.y0 - pad} width={o.x1 - o.x0 + pad * 2} height={o.y1 - o.y0 + pad * 2} rx={(o.y1 - o.y0) / 2}
                fill="none" stroke={col} strokeWidth={16 * sw / KS} opacity={glow} />
              <rect x={o.x0 - pad} y={o.y0 - pad} width={o.x1 - o.x0 + pad * 2} height={o.y1 - o.y0 + pad * 2} rx={(o.y1 - o.y0) / 2}
                fill="none" stroke="#fff" strokeWidth={6 * sw / KS} />
            </g>
          );
        }
        if (o.type === 'spin') {
          const t = bf(shot.sb + o.t);
          if (f < t) return null;
          const a = interpolate(f, [t, t + 40], [0, 1], clamp);
          const rot = (f - t) * 6;
          const C = 2 * Math.PI * o.r;
          return (
            <g key={i} filter="url(#glow)" transform={`rotate(${rot} ${o.x} ${o.y})`} opacity={interpolate(f, [bf(shot.sb + 15), bf(shot.sb + 16)], [1, 0], clamp)}>
              <circle cx={o.x} cy={o.y} r={o.r} fill="none" stroke="#fff" strokeWidth={10 * sw / KS} strokeLinecap="round"
                strokeDasharray={`${C * 0.28 * a} ${C}`} />
              <circle cx={o.x} cy={o.y} r={o.r} fill="none" stroke="#fff" strokeWidth={10 * sw / KS} strokeLinecap="round"
                strokeDasharray={`${C * 0.28 * a} ${C}`} strokeDashoffset={-C / 2} />
            </g>
          );
        }
        if (o.type === 'trace') {
          const t0 = bf(shot.sb + o.t0), t1 = bf(shot.sb + o.t1);
          if (f < t0) return null;
          let len = 0;
          for (let j = 1; j < o.pts.length; j++) len += Math.hypot(o.pts[j][0] - o.pts[j - 1][0], o.pts[j][1] - o.pts[j - 1][1]);
          const p = lerp(f, [t0, t1], [0, 1], Easing.inOut(Easing.quad));
          const d = 'M' + o.pts.map((q) => q.join(' ')).join(' L');
          const head = (() => { // position of the drawing head
            let target = p * len, acc = 0;
            for (let j = 1; j < o.pts.length; j++) {
              const seg = Math.hypot(o.pts[j][0] - o.pts[j - 1][0], o.pts[j][1] - o.pts[j - 1][1]);
              if (acc + seg >= target) { const u = (target - acc) / seg; return [o.pts[j - 1][0] + (o.pts[j][0] - o.pts[j - 1][0]) * u, o.pts[j - 1][1] + (o.pts[j][1] - o.pts[j - 1][1]) * u]; }
              acc += seg;
            }
            return o.pts[o.pts.length - 1];
          })();
          const glowPulse = f > t1 ? 0.55 + 0.45 * Math.cos((f - t1) / 5) : 1;
          return (
            <g key={i} filter="url(#glow)">
              <path d={d} fill="none" stroke={col} strokeWidth={20 * sw / KS} strokeLinecap="round" strokeLinejoin="round"
                strokeDasharray={`${len * p} ${len}`} opacity={0.85 * glowPulse} />
              <path d={d} fill="none" stroke={o.color} strokeWidth={9 * sw / KS} strokeLinecap="round" strokeLinejoin="round"
                strokeDasharray={`${len * p} ${len}`} />
              {p < 1 && <circle cx={head[0]} cy={head[1]} r={16 * sw / KS} fill="#fff" />}
            </g>
          );
        }
        // burst
        const t = bf(shot.sb + o.t);
        if (f < t || f > t + 30) return null;
        const q = interpolate(f, [t, t + 26], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
        return (
          <g key={i} opacity={1 - q}>
            {Array.from({length: 12}).map((_, j) => {
              const a = (j / 12) * Math.PI * 2 + 0.2;
              const r1 = 60 + 260 * q, r2 = r1 + 50 * (1 - q) + 10;
              const c = ['#fff', '#ffe14d', col][j % 3];
              return <line key={j} x1={o.x + Math.cos(a) * r1} y1={o.y + Math.sin(a) * r1} x2={o.x + Math.cos(a) * r2} y2={o.y + Math.sin(a) * r2}
                stroke={c} strokeWidth={14 * sw / KS} strokeLinecap="round" />;
            })}
          </g>
        );
      })}
    </svg>
  );
};

// polygon (card px) for the shape-shaped "iris" reveal
const IRIS_PTS: Record<Exclude<Trans, 'swipe' | 'circle'>, [number, number][]> = {
  tri: [[0, -1], [0.866, 0.5], [-0.866, 0.5]],
  square: [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]],
  para: [[-0.45, -0.6], [1.0, -0.6], [0.45, 0.6], [-1.0, 0.6]],
  star: Array.from({length: 10}).map((_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.48 : 1;
    return [Math.cos(a) * r, Math.sin(a) * r] as [number, number];
  }),
};
const IRIS_MAX: Record<Exclude<Trans, 'swipe'>, number> = {circle: 880, tri: 1800, square: 1250, para: 1550, star: 2000};
const irisPoly = (t: Trans, R: number, rot: number) => {
  const cx = CARD.w / 2, cy = CARD_H / 2;
  const c = Math.cos(rot), s = Math.sin(rot);
  return (IRIS_PTS as any)[t].map(([x, y]: [number, number]) => [cx + (x * c - y * s) * R, cy + (x * s + y * c) * R]) as [number, number][];
};

const ShotCard: React.FC<{shot: Shot; next?: Shot}> = ({shot, next}) => {
  const f = useF();
  const start = bf(shot.sb);
  const endShow = next ? bf(next.sb) + 16 : TOTAL + 10;
  if (f < start - 8 || f > endShow) return null;
  const {cx, cy, s} = camAt(shot, f);
  // clamp camera so the image always covers the card
  const tx = Math.min(0, Math.max(INNER_W - INNER_W * s, INNER_W / 2 - cx * KS * s));
  const ty = Math.min(0, Math.max(INNER_H - INNER_H * s, INNER_H / 2 - cy * KS * s));

  // entrance
  let clip: string | undefined;
  let edge: React.ReactNode = null;
  let x = 0, rot = 0, sc = 1;
  const T0 = start - 3, T1 = start + 11;
  if (shot.inT === 'swipe') {
    const p = pop(f, start - 4, 14, 140);
    x = (1 - p) * 1950; rot = (1 - p) * 9;
  } else if (f < T1 + 1) {
    const p = lerp(f, [T0, T1], [0, 1], Easing.in(Easing.quad));
    const R = p * IRIS_MAX[shot.inT];
    const turn = shot.inT === 'tri' || shot.inT === 'star' ? (1 - p) * -0.8 : 0;
    if (shot.inT === 'circle') {
      clip = `circle(${R}px at 50% 50%)`;
      edge = <circle cx={CARD.w / 2} cy={CARD_H / 2} r={R} fill="none" stroke="#fff" strokeWidth={16} opacity={1 - p * 0.6} />;
    } else {
      const pts = irisPoly(shot.inT, R, turn);
      clip = `polygon(${pts.map(([a, b]) => `${a.toFixed(1)}px ${b.toFixed(1)}px`).join(',')})`;
      edge = <polygon points={pts.map((q) => q.join(',')).join(' ')} fill="none" stroke="#fff" strokeWidth={16} strokeLinejoin="round" opacity={1 - p * 0.6} />;
    }
    sc = 1.06 - 0.06 * p;
  }
  // exit (only when the next shot swipes in, otherwise next one covers this)
  if (next && next.inT === 'swipe') {
    const p = pop(f, bf(next.sb) - 4, 14, 140);
    x += -p * 1950; rot += -p * 9;
  }
  const pulse = beatPulse(f);
  sc *= 1 + 0.012 * pulse;
  return (
    <div style={{position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD_H,
      transform: `translateX(${x}px) rotate(${rot}deg) scale(${sc})`, transformOrigin: '50% 50%'}}>
      <div style={{position: 'absolute', inset: 0, clipPath: clip}}>
        <div style={{position: 'absolute', inset: 0, borderRadius: 44, background: '#fff', padding: CARD.b,
          boxShadow: '0 26px 60px rgba(27,36,99,0.35), 0 0 0 6px rgba(255,255,255,0.35)'}}>
          <div style={{position: 'relative', width: INNER_W, height: INNER_H, borderRadius: 34, overflow: 'hidden'}}>
            <div style={{position: 'absolute', left: 0, top: 0, width: INNER_W, height: INNER_H,
              transform: `translate(${tx}px, ${ty}px) scale(${s})`, transformOrigin: '0 0'}}>
              <Img src={staticFile(`img/${shot.img}.jpg`)} style={{width: INNER_W, height: INNER_H, display: 'block'}} />
              <Overlay shot={shot} f={f} s={s} />
            </div>
          </div>
        </div>
      </div>
      {edge && <svg width={CARD.w} height={CARD_H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>{edge}</svg>}
    </div>
  );
};

/* ================= HEADER (side columns + chip) ================= */
const Header: React.FC = () => {
  const f = useF();
  const vi = useVi();
  const appear = pop(f, bf(5), 13, 150);
  if (f < bf(4.5) || f > bf(END_BEAT) + 6) return null;
  const out = interpolate(f, [bf(END_BEAT) - 4, bf(END_BEAT) + 4], [1, 0], clamp);
  const si = secAt(f);
  const [sb, key] = SEC_STARTS[si];
  const sec = SECS[key];
  const flip = pop(f, bf(sb) - 3, 11, 180);
  const order: SecKey[] = ['circle', 'triangle', 'square', 'para'];
  const pulse = beatPulse(f);
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, opacity: out}}>
      {/* left column: the 4 shapes, current one big */}
      <div style={{position: 'absolute', left: 0, top: 120, width: 228, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26,
        transform: `translateX(${(1 - appear) * -260}px)`}}>
        {order.map((k) => {
          const idx = SEC_STARTS.findIndex((x) => x[1] === k);
          const done = idx <= si;
          const cur = SEC_STARTS[si][1] === k || key === 'all';
          const big = SEC_STARTS[si][1] === k;
          return (
            <div key={k} style={{display: 'flex', flexDirection: 'column', alignItems: 'center',
              transform: `scale(${big ? 1.12 + 0.12 * pulse : key === 'all' ? 1 + 0.08 * pulse : 0.85})`, opacity: done || cur ? 1 : 0.75}}>
              <ShapeIcon kind={k} size={96} fill={done ? SECS[k].color : 'rgba(255,255,255,0.4)'} stroke={done ? NAVY : '#fff'} sw={5} />
              <div style={{fontFamily: HEAD, fontSize: k === 'para' ? 19 : 26, color: NAVY, opacity: done ? 1 : 0.55, lineHeight: 1.1, marginTop: 4}}>{SECS[k].name.toLowerCase()}</div>
            </div>
          );
        })}
      </div>
      {/* right column: logo + beat equalizer */}
      <div style={{position: 'absolute', left: 1692, top: 150, width: 228, display: 'flex', flexDirection: 'column', alignItems: 'center',
        transform: `translateX(${(1 - appear) * 260}px)`}}>
        <div style={{fontSize: 86, transform: `rotate(${-12 + pulse * 8}deg) scale(${1 + pulse * 0.08})`}}>🎤</div>
        <div style={{fontFamily: HEAD, fontSize: 52, color: '#fff', lineHeight: 0.95, textAlign: 'center', ...outline(10, NAVY), marginTop: 6}}>
          SHAPES<br /><span style={{color: '#ffe14d', fontSize: 70}}>RAP</span>
        </div>
        <div style={{display: 'flex', alignItems: 'flex-end', gap: 9, height: 130, marginTop: 30}}>
          {[0, 1, 2, 3, 4].map((i) => {
            const h = 26 + 100 * Math.abs(Math.sin(f / (4 + i * 0.7) + i * 1.3)) * (0.45 + 0.55 * pulse);
            return <div key={i} style={{width: 22, height: h, borderRadius: 11, background: [sec.color, '#ffe14d', '#fff', '#ffe14d', sec.color][i],
              border: `4px solid ${NAVY}`}} />;
          })}
        </div>
      </div>
      {/* section chip hanging on the top-left corner of the picture */}
      <div style={{position: 'absolute', left: 196, top: 18, perspective: 900}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '8px 26px 8px 14px', borderRadius: 30, background: '#fff',
          boxShadow: `0 8px 0 ${sec.color}, 0 16px 30px rgba(27,36,99,0.30)`, transformOrigin: '0% 50%',
          transform: `rotate(-2deg) rotateX(${(1 - flip) * 90}deg) scale(${(0.7 + 0.3 * appear) * (1 + 0.02 * pulse)})`, opacity: Math.min(1, flip * 1.4)}}>
          <ShapeIcon kind={key} size={62} fill={sec.color} stroke={NAVY} sw={5} style={{transform: `rotate(${Math.sin(f / 12) * 8}deg)`}} />
          <div style={{display: 'flex', flexDirection: 'column'}}>
            <div style={{fontFamily: HEAD, fontSize: 54, color: sec.color, lineHeight: 0.95, ...outline(3, NAVY)}}>{sec.name}</div>
            {vi && <div style={{fontFamily: BODY, fontWeight: 600, fontSize: 24, color: NAVY, lineHeight: 1.2}}>{sec.vi}</div>}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ================= LYRICS (karaoke) ================= */
type Word = [number, string, number?];
// the teacher's lyrics: 1 line = 1 "Twinkle" melody line (7 notes, 2 beats each)
const CIRCLE_LINE: Word[] = [[0, 'A'], [2, 'circle', 1], [6, 'is'], [8, 'round,', 1], [10, 'round,', 1], [12, 'round!', 1]];
const TRI_LINE: Word[] = [[0, 'A'], [2, 'triangle', 1], [8, 'has'], [10, 'three', 1], [12, 'sides!', 1]];
const LINES: {words: Word[]; vi: string; sec: SecKey}[] = [
  {sec: 'circle', words: CIRCLE_LINE, vi: 'Hình tròn thì tròn, tròn, tròn!'},
  {sec: 'triangle', words: TRI_LINE, vi: 'Hình tam giác có ba cạnh!'},
  {sec: 'circle', words: CIRCLE_LINE, vi: 'Hình tròn thì tròn, tròn, tròn!'},
  {sec: 'triangle', words: TRI_LINE, vi: 'Hình tam giác có ba cạnh!'},
  {sec: 'square', words: [[0, 'A'], [2, 'square', 1], [4, 'has'], [6, 'four', 1], [8, 'equal', 1], [12, 'sides,', 1]], vi: 'Hình vuông có bốn cạnh bằng nhau,'},
  {sec: 'square', words: [[0, 'It'], [2, 'has'], [4, 'four', 1], [6, 'right', 1], [8, 'angles,', 1], [12, 'too.']], vi: 'Nó còn có bốn góc vuông nữa.'},
  {sec: 'para', words: [[0, 'Parallelograms', 1], [8, 'have'], [10, 'four', 1], [12, 'sides,', 1]], vi: 'Hình bình hành có bốn cạnh,'},
  {sec: 'para', words: [[0, 'Opposite', 1], [6, 'sides', 1], [8, 'match', 1], [10, 'in'], [12, 'length.', 1]], vi: 'Các cạnh đối dài bằng nhau.'},
  {sec: 'para', words: [[0, 'Each'], [2, 'pair', 1], [4, 'is'], [6, 'parallel,', 1], [12, 'too,']], vi: 'Mỗi cặp cạnh đối còn song song,'},
  {sec: 'all', words: [[0, 'Now'], [2, 'you'], [4, 'know'], [6, 'these'], [8, 'shapes', 1], [10, 'so'], [12, 'well!', 1]], vi: 'Giờ em đã hiểu rõ các hình này rồi!'},
];

const Lyrics: React.FC = () => {
  const f = useF();
  const vi = useVi();
  const k = LINES.findIndex((_, i) => f >= bf(lineBeat(i)) - (i === 0 ? 1 : 7) && f < bf(lineBeat(i + 1)) - 4);
  if (k < 0) return null;
  const L = LINES[k];
  const s0 = k === 0 ? bf(lineBeat(0)) - 1 : bf(lineBeat(k)) - 7, s1 = bf(lineBeat(k + 1)) - 4;
  const inP = pop(f, s0, 13, 160);
  const outP = interpolate(f, [s1 - 5, s1], [0, 1], clamp);
  const col = SECS[L.sec];
  const times = L.words.map((w) => bf(lineBeat(k) + w[0]));
  const chars = L.words.map((w) => w[1]).join(' ').length;
  return (
    <>
      <div style={{position: 'absolute', left: 60, top: vi ? 862 : 905, width: 1800, height: 112, display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        transform: `translateY(${(1 - inP) * 60 - outP * 40}px)`, opacity: Math.min(1, inP * 1.5) * (1 - outP)}}>
        <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline', columnGap: 30, rowGap: 0, maxWidth: 1800, flexWrap: 'nowrap'}}>
          {L.words.map(([_, w, key], i) => {
            const t = times[i];
            const lit = f >= t - 0.5;
            const cur = lit && (i === L.words.length - 1 || f < times[i + 1] - 0.5);
            const p = lit ? pop(f, t - 0.5, 8, 220) : 0;
            const bounce = lit ? (1 - p) : 0;
            const fill = cur ? '#ffe14d' : lit ? (key ? col.key : '#ffffff') : 'rgba(255,255,255,0.55)';
            return (
              <span key={i} style={{display: 'inline-block', fontFamily: HEAD, fontSize: chars > 34 ? 82 : 90, lineHeight: 1.08,
                color: fill, ...outline(13, NAVY),
                textShadow: cur ? '0 0 30px rgba(255,225,77,0.9), 0 8px 0 rgba(27,36,99,0.45)' : '0 8px 0 rgba(27,36,99,0.35)',
                transform: `translateY(${-bounce * 26}px) scale(${1 + bounce * 0.28 + (cur ? 0.06 : 0)}) rotate(${bounce * -4}deg)`,
                opacity: lit ? 1 : 0.9}}>{w}</span>
            );
          })}
        </div>
      </div>
      {vi && <div style={{position: 'absolute', left: 60, top: 986, width: 1800, display: 'flex', justifyContent: 'center',
        opacity: interpolate(f, [s0 + 4, s0 + 12], [0, 1], clamp) * (1 - outP),
        transform: `translateY(${(1 - inP) * 30}px)`}}>
        <div style={{fontFamily: BODY, fontWeight: 600, fontSize: 36, color: '#fff', background: 'rgba(27,36,99,0.82)',
          padding: '8px 30px', borderRadius: 40, lineHeight: 1.25, textAlign: 'center'}}>{L.vi}</div>
      </div>}
    </>
  );
};

/* ================= INTRO ================= */
const Intro: React.FC = () => {
  const f = useF();
  const vi = useVi();
  const end = bf(6);
  if (f > end + 8) return null;
  const out = lerp(f, [end - 9, end], [0, 1], Easing.in(Easing.cubic));
  const letters = 'SHAPES'.split('');
  const shapes: {k: SecKey; x: number; y: number; b: number}[] = [
    {k: 'circle', x: 330, y: 250, b: 0}, {k: 'triangle', x: 1590, y: 250, b: 1},
    {k: 'square', x: 330, y: 830, b: 2}, {k: 'para', x: 1590, y: 830, b: 3},
  ];
  return (
    <AbsoluteFill style={{opacity: 1 - out, transform: `scale(${1 + out * 0.4})`}}>
      {shapes.map((s, i) => {
        const p = pop(f, bf(s.b), 8, 200);
        return (
          <div key={i} style={{position: 'absolute', left: s.x - 120, top: s.y - 120,
            transform: `scale(${p}) rotate(${(1 - p) * 120 + Math.sin(f / 8 + i) * 6}deg)`}}>
            <ShapeIcon kind={s.k} size={240} fill={SECS[s.k].color} stroke="#fff" sw={7} />
          </div>
        );
      })}
      <div style={{position: 'absolute', top: 210, width: 1920, display: 'flex', justifyContent: 'center', gap: 6}}>
        {letters.map((c, i) => {
          const p = pop(f, bf(i * 0.5) - 2, 9, 220);
          return (
            <span key={i} style={{display: 'inline-block', fontFamily: HEAD, fontSize: 250, lineHeight: 1, color: '#fff',
              ...outline(22, NAVY), textShadow: '0 16px 0 rgba(27,36,99,0.5)',
              transform: `translateY(${(1 - p) * -600}px) rotate(${(i % 2 ? 1 : -1) * (1 - p) * 30}deg)`}}>{c}</span>
          );
        })}
      </div>
      {(() => {
        const p = pop(f, bf(3), 8, 200);
        return (
          <div style={{position: 'absolute', top: 470, width: 1920, display: 'flex', justifyContent: 'center'}}>
            <span style={{display: 'inline-block', fontFamily: HEAD, fontSize: 250, lineHeight: 1, color: '#ffe14d',
              ...outline(22, NAVY), textShadow: '0 16px 0 rgba(27,36,99,0.5)', transform: `scale(${p}) rotate(${(1 - p) * -20 - 4}deg)`}}>RAP! 🎤</span>
          </div>
        );
      })()}
      {(() => {
        const p = pop(f, bf(4), 12, 160);
        return (
          <div style={{position: 'absolute', top: 790, width: 1920, display: 'flex', justifyContent: 'center', opacity: p}}>
            <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 52, color: '#fff', background: NAVY, padding: '14px 40px',
              borderRadius: 60, transform: `translateY(${(1 - p) * 40}px)`}}>{vi ? 'Học hình học bằng tiếng Anh ✨' : 'Let\'s learn shapes! ✨'}</div>
          </div>
        );
      })()}
    </AbsoluteFill>
  );
};

/* ================= CONFETTI ================= */
const Confetti: React.FC<{from: number; seed: string}> = ({from, seed}) => {
  const f = useF();
  if (f < from) return null;
  const cols = ['#ff2f86', '#ffe14d', '#1d63ff', '#7b32ff', '#2ecc71', '#ff6a00'];
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {Array.from({length: 46}).map((_, i) => {
        const r = (n: number) => random(`${seed}-${i}-${n}`);
        const t = f - from - r(1) * 20;
        if (t < 0) return null;
        const x = r(2) * 1920 + Math.sin(t / 10 + r(3) * 6) * 40;
        const y = -60 + t * (6 + r(4) * 5);
        const kinds: (SecKey | 'star')[] = ['circle', 'triangle', 'square', 'para', 'star'];
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, transform: `rotate(${t * (r(5) * 16 - 8)}deg)`}}>
            <ShapeIcon kind={kinds[i % 5]} size={26 + r(6) * 26} fill={cols[i % cols.length]} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ================= END CARD ================= */
const EndCard: React.FC = () => {
  const f = useF();
  const vi = useVi();
  const t0 = bf(END_BEAT) - 4;
  if (f < t0) return null;
  const p = pop(f, t0, 13, 140);
  const items: SecKey[] = ['circle', 'triangle', 'square', 'para'];
  const fadeOut = interpolate(f, [TOTAL - 14, TOTAL], [1, 0], clamp);
  return (
    <AbsoluteFill style={{opacity: fadeOut}}>
      <AbsoluteFill style={{background: 'rgba(27,36,99,0.35)', opacity: p}} />
      <div style={{position: 'absolute', left: 260, top: 110, width: 1400, borderRadius: 56, background: '#fff',
        boxShadow: '0 30px 70px rgba(27,36,99,0.45)', padding: '44px 50px 50px',
        transform: `translateY(${(1 - p) * 1200}px) rotate(${(1 - p) * 8}deg)`}}>
        <div style={{display: 'flex', justifyContent: 'center', gap: 34}}>
          {['Maths', 'is', 'fun! 🎉'].map((w, i) => {
            const q = pop(f, bf(END_BEAT + i * 1.2), 8, 220);
            return <span key={i} style={{display: 'inline-block', fontFamily: HEAD, fontSize: 120, lineHeight: 1, color: ['#ff2f86', '#1d63ff', '#ff6a00'][i],
              ...outline(6, NAVY), transform: `scale(${q}) rotate(${(1 - q) * -25}deg)`}}>{w}</span>;
          })}
        </div>
        {vi && <div style={{fontFamily: BODY, fontWeight: 600, fontSize: 30, color: NAVY, textAlign: 'center', opacity: 0.7}}>Toán thật vui!</div>}
        <div style={{fontFamily: BODY, fontWeight: 600, fontSize: 38, color: NAVY, textAlign: 'center', marginTop: 8}}>{vi ? 'Ôn lại 4 hình nhé:' : 'Let\'s review the 4 shapes:'}</div>
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 22, marginTop: 30}}>
          {items.map((k, i) => {
            const q = pop(f, t0 + 8 + i * 5, 9, 200);
            return (
              <div key={k} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '22px 10px', borderRadius: 30,
                background: SECS[k].bg[0], border: `6px solid ${SECS[k].color}`, transform: `scale(${q})`}}>
                <ShapeIcon kind={k} size={110} fill={SECS[k].color} stroke={NAVY} sw={4} />
                <div style={{fontFamily: HEAD, fontSize: k === 'para' ? 36 : 50, color: NAVY, lineHeight: 1}}>{SECS[k].name.toLowerCase()}</div>
                {vi && <div style={{fontFamily: BODY, fontWeight: 600, fontSize: 30, color: NAVY, opacity: 0.85}}>{SECS[k].vi}</div>}
              </div>
            );
          })}
        </div>
        <div style={{marginTop: 36, textAlign: 'center', fontFamily: BODY, fontWeight: 800, fontSize: 46, color: '#fff',
          background: 'linear-gradient(90deg,#ff2f86,#7b32ff)', borderRadius: 34, padding: '18px 20px', lineHeight: 1.25}}>
          Cô giáo tiếng Anh thích A.I <span style={{fontWeight: 600, fontSize: 38, opacity: 0.95}}>{vi ? ' • Follow để học thêm nhé! 💖' : ' • Follow for more! 💖'}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ================= MAIN ================= */
export const Main: React.FC = () => {
  useFonts();
  const f = useF();
  // white flash on each section change, synced to the beat
  const flash = SEC_STARTS.reduce((m, [b]) => Math.max(m, interpolate(f, [bf(b) - 1, bf(b) + 1, bf(b) + 8], [0, 0.35, 0], clamp)), 0);
  return (
    <AbsoluteFill style={{background: '#fff'}}>
      <Bg />
      {SHOTS.map((s, i) => <ShotCard key={i} shot={s} next={SHOTS[i + 1]} />)}
      <Header />
      <Lyrics />
      <Intro />
      <Confetti from={bf(158)} seed="a" />
      <EndCard />
      <AbsoluteFill style={{background: '#fff', opacity: flash, pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};

/* ================= THUMBNAIL ================= */
export const Thumb: React.FC<{lang?: Lang}> = ({lang = 'envi'}) => {
  useFonts();
  const kinds: SecKey[] = ['circle', 'triangle', 'square', 'para'];
  return (
    <AbsoluteFill style={{background: 'linear-gradient(165deg, #ffe07a 0%, #ffa6cf 50%, #a8b8ff 100%)'}}>
      <AbsoluteFill style={{backgroundImage: 'radial-gradient(#ffffff66 3px, transparent 3.6px)', backgroundSize: '48px 48px'}} />
      <div style={{position: 'absolute', left: 900, top: 150, width: 960, borderRadius: 44, background: '#fff', padding: 12,
        boxShadow: '0 26px 60px rgba(27,36,99,0.35)', transform: 'rotate(3deg)'}}>
        <Img src={staticFile('img/8.jpg')} style={{width: 936, borderRadius: 34, display: 'block'}} />
      </div>
      <div style={{position: 'absolute', left: 70, top: 110, fontFamily: HEAD, fontSize: 230, lineHeight: 0.9,
        color: '#fff', ...outline(22, NAVY), textShadow: '0 16px 0 rgba(27,36,99,0.5)'}}>SHAPES</div>
      <div style={{position: 'absolute', left: 110, top: 320, fontFamily: HEAD, fontSize: 240, lineHeight: 0.9,
        color: '#ffe14d', ...outline(22, NAVY), textShadow: '0 16px 0 rgba(27,36,99,0.5)', transform: 'rotate(-4deg)'}}>RAP! 🎤</div>
      <div style={{position: 'absolute', left: 80, top: 620, display: 'flex', gap: 30}}>
        {kinds.map((k, i) => (
          <div key={k} style={{transform: `rotate(${[-10, 6, -6, 10][i]}deg)`}}>
            <ShapeIcon kind={k} size={150} fill={SECS[k].color} stroke="#fff" sw={7} />
          </div>
        ))}
      </div>
      <div style={{position: 'absolute', left: 70, top: 860}}>
        <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 60, color: '#fff', background: NAVY, padding: '16px 44px', borderRadius: 60}}>
          {lang === 'envi' ? 'Học hình học bằng tiếng Anh ✨' : 'Learn shapes in English ✨'}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ================= COVER (thumbnail as the opening frame) ================= */
export const COVER = 30; // 1 s in 30-fps units
export const WithCover: React.FC<{lang: Lang}> = ({lang}) => {
  const f = useCurrentFrame() / K;
  const out = interpolate(f, [COVER - 8, COVER + 6], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
  const flash = interpolate(f, [COVER - 2, COVER, COVER + 8], [0, 0.6, 0], clamp);
  return (
    <LangCtx.Provider value={lang}>
    <AbsoluteFill>
      <Sequence from={COVER * K}><Main /></Sequence>
      {f < COVER + 7 && (
        <AbsoluteFill style={{opacity: 1 - out, transform: `scale(${1 + f * 0.0012 + out * 0.25}) rotate(${out * 4}deg)`}}>
          <Thumb lang={lang} />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{background: '#fff', opacity: flash, pointerEvents: 'none'}} />
    </AbsoluteFill>
    </LangCtx.Provider>
  );
};
