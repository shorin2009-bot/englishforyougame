import React, {createContext, useContext, useEffect, useState} from 'react';
import {
  AbsoluteFill, Img, Sequence, staticFile, useCurrentFrame, interpolate, spring, Easing,
  delayRender, continueRender, random,
} from 'remotion';
import SPR_JSON from './sprites.json';
import SHOTS_JSON from './fullShots.json';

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

/* ================= FULL-SCREEN SHOTS (separated layers) ================= */
// Each picture was split into a clean background ("plate") + transparent sprites
// (public/layers/<img>_<name>.png). Box per sprite in SPR: [x, y, w, h, holeX, holeY, holeW, holeH] (source px).
const IMG_W = 1671, IMG_H = 941;
const S0 = 1920 / IMG_W;           // source px -> screen px at zoom 1
const BAND_TOP = 958;              // subtitle band (bottom of the screen)
const COVER_Y = 990;               // picture must always reach at least this far down
const SPR = SPR_JSON as unknown as Record<string, Record<string, number[]>>;

type Anim = 'pop' | 'rise' | 'drop' | 'wipe' | 'sweep' | 'fade';
type El = {n: string; t: number; a?: Anim; d?: number; hi?: number[]};
type Ov =
  | {type: 'ring'; t: number; x: number; y: number; r: number}
  | {type: 'trace'; t0: number; t1: number; pts: [number, number][]; color: string}
  | {type: 'burst'; t: number; x: number; y: number}
  | {type: 'spin'; t: number; x: number; y: number; r: number};
type Trans = 'circle' | 'tri' | 'square' | 'para' | 'star' | 'swipe';
type Shot = {line: string; img: number; sec: SecKey; sb: number; inT: Trans; cam: number[][];
  mys?: {t: number; kind: 'circle' | 'tri' | 'square' | 'para'; el: string}; els: El[]; ov: Ov[]};
const SHOTS = SHOTS_JSON as unknown as Shot[];

const camAt = (shot: Shot, f: number) => {
  const ks = shot.cam;
  const tb = ks.map((k) => bf(shot.sb + k[0]));
  const g = (j: number) => (tb.length > 1 ? lerp(f, tb, ks.map((k) => k[j])) : ks[0][j]);
  const sc = S0 * g(1);
  let tx = 960 - g(2) * sc, ty = 479 - g(3) * sc;
  tx = Math.min(0, Math.max(1920 - IMG_W * sc, tx));
  ty = Math.min(0, Math.max(COVER_Y - IMG_H * sc, ty));
  return {sc, tx, ty};
};

// little star particles when something appears
const Sparkles: React.FC<{x: number; y: number; t: number; f: number; col: string; size: number; seed: string}> = ({x, y, t, f, col, size, seed}) => {
  const k = f - t;
  if (k < 0 || k > 24) return null;
  const q = Easing.out(Easing.cubic)(k / 24);
  return (
    <g opacity={1 - q}>
      {Array.from({length: 10}).map((_, j) => {
        const a = (j / 10) * Math.PI * 2 + random(seed + j) * 0.6;
        const r = size * (0.45 + 0.75 * q) * (0.8 + random(seed + 'r' + j) * 0.4);
        const s = 16 * (1 - q * 0.6);
        const c = ['#fff', '#ffe14d', col][j % 3];
        const cx = x + Math.cos(a) * r, cy = y + Math.sin(a) * r;
        return <path key={j} transform={`translate(${cx} ${cy}) rotate(${k * 12 + j * 30}) scale(${s / 10})`}
          d="M0 -10 L2.6 -2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6 -2.6 Z" fill={c} stroke="#1b2463" strokeWidth={1.2} />;
      })}
    </g>
  );
};

const SpriteEl: React.FC<{shot: Shot; el: El; f: number}> = ({shot, el, f}) => {
  const v = SPR[String(shot.img)][el.n];
  if (!v) return null;
  const [x, y, w, h] = v;
  const t = bf(shot.sb + el.t);
  const a = el.a || 'pop';
  let style: React.CSSProperties = {};
  let tf = '';
  let origin = '50% 50%';
  let op = 1;
  if (el.t > -50) {
    if (a === 'pop') {
      if (f < t - 1) return null;
      const p = pop(f, t - 1, 9, 210);
      tf = `scale(${p}) rotate(${(1 - p) * -14}deg)`;
      op = Math.min(1, p * 3);
    } else if (a === 'rise') {
      if (f < t - 1) return null;
      const p = pop(f, t - 1, 9, 170);
      origin = '50% 100%';
      tf = `scale(${0.7 + 0.3 * p}, ${p})`;
      op = Math.min(1, p * 3);
    } else if (a === 'drop') {
      const t0 = t - 9;
      if (f < t0) return null;
      const fall = interpolate(f, [t0, t], [1, 0], {...clamp, easing: Easing.in(Easing.quad)});
      const k = Math.max(0, f - t);
      const squash = f >= t ? 0.22 * Math.exp(-k / 3.5) * Math.cos(k / 2.2) : 0;
      origin = '50% 100%';
      tf = `translateY(${-fall * 320}px) scale(${1 + squash * 0.6}, ${1 - squash}) rotate(${fall * -10}deg)`;
      op = interpolate(f, [t0, t0 + 4], [0, 1], clamp);
    } else if (a === 'wipe') {
      if (f < t - 1) return null;
      const d = bf(shot.sb + el.t + (el.d || 1.5)) - t;
      const p = lerp(f, [t - 1, t + d], [0, 1], Easing.inOut(Easing.quad));
      style.clipPath = `inset(-20px ${(1 - p) * 100}% -20px -20px)`;
      const b = pop(f, t - 1, 10, 200);
      tf = `scale(${0.9 + 0.1 * b})`;
      origin = '0% 50%';
    } else if (a === 'sweep') {
      if (f < t) return null;
      const d = bf(shot.sb + el.t + (el.d || 2)) - t;
      const p = lerp(f, [t, t + d], [0, 1], Easing.inOut(Easing.quad));
      const deg = p * 360;
      const m = `conic-gradient(from -90deg at 50% 50%, #000 0deg, #000 ${deg}deg, transparent ${deg + 0.5}deg)`;
      style.WebkitMaskImage = m; (style as any).maskImage = m;
    } else if (a === 'fade') {
      if (f < t - 2) return null;
      op = interpolate(f, [t - 2, t + 8], [0, 1], clamp);
    }
  }
  // highlight bounces
  let hb = 0;
  (el.hi || []).forEach((hbeat) => {
    const k = f - bf(shot.sb + hbeat);
    if (k >= -2 && k < 22) hb = Math.max(hb, Math.sin(Math.PI * Math.min(1, (k + 2) / 22)) * Math.exp(-(k + 2) / 14));
  });
  if (hb > 0) {
    tf += ` scale(${1 + hb * 0.16}) rotate(${Math.sin((f) / 2) * hb * 4}deg)`;
    style.filter = `drop-shadow(0 0 ${18 * hb}px rgba(255,255,255,0.95)) drop-shadow(0 0 ${10 * hb}px #ffe14d)`;
  }
  return (
    <Img src={staticFile(`layers/${shot.img}_${el.n}.png`)}
      style={{position: 'absolute', left: x, top: y, width: w, height: h, transform: tf, transformOrigin: origin, opacity: op, ...style}} />
  );
};

// frosted "?" mystery panel sitting where a big shape will appear
const Mystery: React.FC<{shot: Shot; f: number}> = ({shot, f}) => {
  if (!shot.mys) return null;
  const m = shot.mys;
  const v = SPR[String(shot.img)][m.el];
  const t = bf(shot.sb + m.t);
  if (f > t + 8) return null;
  const col = SECS[shot.sec].color;
  let [hx, hy, hw, hh] = v.slice(4, 8);
  const pad = 14;
  hx -= pad; hy -= pad; hw += pad * 2; hh += pad * 2;
  if (m.kind === 'circle') { const d = Math.max(hw, hh); hx -= (d - hw) / 2; hy -= (d - hh) / 2; hw = hh = d; }
  const clipPoly: Record<string, string | undefined> = {
    circle: 'circle(50% at 50% 50%)',
    square: 'inset(0 round 60px)',
    tri: 'polygon(50% -4%, 104% 104%, -4% 104%)',
    para: 'polygon(22% 0%, 102% 0%, 78% 100%, -2% 100%)',
  };
  const out = interpolate(f, [t - 3, t + 6], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const inP = pop(f, bf(shot.sb) - 2, 12, 160);
  const bob = Math.sin(f / 7) * 10;
  const qs = Math.min(hw, hh) * 0.5;
  return (
    <div style={{position: 'absolute', left: hx, top: hy, width: hw, height: hh, opacity: 1 - out,
      transform: `scale(${(0.85 + 0.15 * inP) * (1 + out * 0.25)})`}}>
      <div style={{position: 'absolute', inset: 0, clipPath: clipPoly[m.kind], background: 'rgba(255,255,255,0.42)',
        backdropFilter: 'blur(22px) saturate(1.25)', WebkitBackdropFilter: 'blur(22px)'}} />
      <svg width={hw} height={hh} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        {m.kind === 'circle' && <circle cx={hw / 2} cy={hh / 2} r={hw / 2 - 6} fill="none" stroke="#fff" strokeWidth={10} strokeDasharray="34 22"
          transform={`rotate(${f * 1.5} ${hw / 2} ${hh / 2})`} />}
        {m.kind === 'square' && <rect x={6} y={6} width={hw - 12} height={hh - 12} rx={56} fill="none" stroke="#fff" strokeWidth={10} strokeDasharray="34 22" strokeDashoffset={-f * 2} />}
        {m.kind === 'tri' && <polygon points={`${hw / 2},${-hh * 0.04 + 14} ${hw * 1.04 - 14},${hh * 1.04 - 8} ${-hw * 0.04 + 14},${hh * 1.04 - 8}`} fill="none" stroke="#fff" strokeWidth={10} strokeDasharray="34 22" strokeDashoffset={-f * 2} strokeLinejoin="round" />}
        {m.kind === 'para' && <polygon points={`${hw * 0.22 + 8},8 ${hw * 1.02 - 10},8 ${hw * 0.78 - 8},${hh - 8} ${-hw * 0.02 + 10},${hh - 8}`} fill="none" stroke="#fff" strokeWidth={10} strokeDasharray="34 22" strokeDashoffset={-f * 2} strokeLinejoin="round" />}
      </svg>
      <div style={{position: 'absolute', left: 0, top: m.kind === 'tri' ? hh * 0.18 : 0, width: hw, height: hh, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <span style={{fontFamily: HEAD, fontSize: qs, lineHeight: 1, color: col, ...outline(qs * 0.07, '#fff'),
          textShadow: '0 10px 30px rgba(27,36,99,0.35)', transform: `translateY(${bob}px) rotate(${Math.sin(f / 11) * 8}deg)`}}>?</span>
      </div>
    </div>
  );
};

const OverlayF: React.FC<{shot: Shot; f: number}> = ({shot, f}) => {
  const col = SECS[shot.sec].color;
  return (
    <svg viewBox={`0 0 ${IMG_W} ${IMG_H}`} width={IMG_W} height={IMG_H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      <defs>
        <filter id={`glow${shot.sb}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      {shot.ov.map((o, i) => {
        if (o.type === 'ring') {
          const t = bf(shot.sb + o.t);
          if (f < t - 1 || f > t + 42) return null;
          const p = pop(f, t, 8, 200);
          const fade = interpolate(f, [t + 22, t + 40], [1, 0], clamp);
          const wave = interpolate(f, [t, t + 14], [0, 1], clamp);
          return (
            <g key={i} filter={`url(#glow${shot.sb})`}>
              <circle cx={o.x} cy={o.y} r={o.r * (0.6 + 0.4 * p)} fill="none" stroke="#fff" strokeWidth={13} opacity={fade} />
              <circle cx={o.x} cy={o.y} r={o.r * (0.6 + 0.4 * p)} fill="none" stroke={col} strokeWidth={6} opacity={fade} />
              <circle cx={o.x} cy={o.y} r={o.r * (1 + 0.8 * wave)} fill="none" stroke="#fff" strokeWidth={6} opacity={(1 - wave) * 0.9} />
            </g>
          );
        }
        if (o.type === 'spin') {
          const t = bf(shot.sb + o.t);
          if (f < t) return null;
          const a = interpolate(f, [t, t + 30], [0, 1], clamp);
          const fadeOut = interpolate(f, [t + 60, t + 80], [1, 0], clamp);
          const C = 2 * Math.PI * o.r;
          return (
            <g key={i} filter={`url(#glow${shot.sb})`} transform={`rotate(${(f - t) * 6} ${o.x} ${o.y})`} opacity={fadeOut}>
              {[0, 0.5].map((off) => <circle key={off} cx={o.x} cy={o.y} r={o.r} fill="none" stroke="#fff" strokeWidth={10} strokeLinecap="round"
                strokeDasharray={`${C * 0.25 * a} ${C}`} strokeDashoffset={-C * off} />)}
            </g>
          );
        }
        if (o.type === 'trace') {
          const t0 = bf(shot.sb + o.t0), t1 = bf(shot.sb + o.t1);
          if (f < t0 || f > t1 + 40) return null;
          let len = 0;
          for (let j = 1; j < o.pts.length; j++) len += Math.hypot(o.pts[j][0] - o.pts[j - 1][0], o.pts[j][1] - o.pts[j - 1][1]);
          const p = lerp(f, [t0, t1], [0, 1], Easing.inOut(Easing.quad));
          const d = 'M' + o.pts.map((q) => q.join(' ')).join(' L');
          let head = o.pts[o.pts.length - 1];
          {
            let target = p * len, acc = 0;
            for (let j = 1; j < o.pts.length; j++) {
              const seg = Math.hypot(o.pts[j][0] - o.pts[j - 1][0], o.pts[j][1] - o.pts[j - 1][1]);
              if (acc + seg >= target) { const u = (target - acc) / seg; head = [o.pts[j - 1][0] + (o.pts[j][0] - o.pts[j - 1][0]) * u, o.pts[j - 1][1] + (o.pts[j][1] - o.pts[j - 1][1]) * u]; break; }
              acc += seg;
            }
          }
          const fade = interpolate(f, [t1 + 20, t1 + 40], [1, 0], clamp);
          const glowPulse = f > t1 ? 0.55 + 0.45 * Math.cos((f - t1) / 4) : 1;
          return (
            <g key={i} filter={`url(#glow${shot.sb})`} opacity={fade}>
              <path d={d} fill="none" stroke={col} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round"
                strokeDasharray={`${len * p} ${len}`} opacity={0.85 * glowPulse} />
              <path d={d} fill="none" stroke={o.color} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round"
                strokeDasharray={`${len * p} ${len}`} />
              {p < 1 && <circle cx={head[0]} cy={head[1]} r={15} fill="#fff" />}
            </g>
          );
        }
        // burst
        const t = bf(shot.sb + o.t);
        if (f < t || f > t + 30) return null;
        const q = interpolate(f, [t, t + 26], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
        return (
          <g key={i} opacity={1 - q}>
            {Array.from({length: 14}).map((_, j) => {
              const a = (j / 14) * Math.PI * 2 + 0.2;
              const r1 = 80 + 300 * q, r2 = r1 + 60 * (1 - q) + 12;
              const c = ['#fff', '#ffe14d', col][j % 3];
              return <line key={j} x1={o.x + Math.cos(a) * r1} y1={o.y + Math.sin(a) * r1} x2={o.x + Math.cos(a) * r2} y2={o.y + Math.sin(a) * r2}
                stroke={c} strokeWidth={13} strokeLinecap="round" />;
            })}
          </g>
        );
      })}
      {/* sparkles for every element that pops in */}
      {shot.els.filter((e) => e.t > -50 && e.a !== 'fade' && e.a !== 'sweep').map((e, i) => {
        const v = SPR[String(shot.img)][e.n];
        if (!v) return null;
        return <Sparkles key={'s' + i} x={v[0] + v[2] / 2} y={v[1] + v[3] / 2} t={bf(shot.sb + e.t)} f={f} col={col}
          size={Math.max(70, Math.min(260, Math.max(v[2], v[3]) * 0.6))} seed={`${shot.sb}-${e.n}`} />;
      })}
    </svg>
  );
};

// polygon (screen px) for the shape-shaped "iris" reveal
const IRIS_PTS: Record<'tri' | 'square' | 'para' | 'star', [number, number][]> = {
  tri: [[0, -1], [0.866, 0.5], [-0.866, 0.5]],
  square: [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]],
  para: [[-0.45, -0.6], [1.0, -0.6], [0.45, 0.6], [-1.0, 0.6]],
  star: Array.from({length: 10}).map((_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.48 : 1;
    return [Math.cos(a) * r, Math.sin(a) * r] as [number, number];
  }),
};
const IRIS_MAX: Record<Exclude<Trans, 'swipe'>, number> = {circle: 1150, tri: 2300, square: 1600, para: 1900, star: 2500};
const irisPoly = (t: Trans, R: number, rot: number) => {
  const cx = 960, cy = 480;
  const c = Math.cos(rot), s = Math.sin(rot);
  return (IRIS_PTS as any)[t].map(([x, y]: [number, number]) => [cx + (x * c - y * s) * R, cy + (x * s + y * c) * R]) as [number, number][];
};

const ShotFull: React.FC<{shot: Shot; next?: Shot}> = ({shot, next}) => {
  const f = useF();
  const start = bf(shot.sb);
  const endShow = next ? bf(next.sb) + 16 : TOTAL + 10;
  if (f < start - 8 || f > endShow) return null;
  const {sc, tx, ty} = camAt(shot, f);
  let clip: string | undefined;
  let edge: React.ReactNode = null;
  let x = 0, rot = 0, zoomIn = 1;
  const T0 = start - 3, T1 = start + 12;
  if (shot.inT === 'swipe') {
    const p = pop(f, start - 4, 14, 140);
    x = (1 - p) * 1980; rot = (1 - p) * 6;
  } else if (f < T1 + 1) {
    const p = lerp(f, [T0, T1], [0, 1], Easing.in(Easing.quad));
    const R = p * IRIS_MAX[shot.inT];
    const turn = shot.inT === 'tri' || shot.inT === 'star' ? (1 - p) * -0.8 : 0;
    if (shot.inT === 'circle') {
      clip = `circle(${R}px at 960px 480px)`;
      edge = <circle cx={960} cy={480} r={R} fill="none" stroke="#fff" strokeWidth={18} opacity={1 - p * 0.6} />;
    } else {
      const pts = irisPoly(shot.inT, R, turn);
      clip = `polygon(${pts.map(([a, b]) => `${a.toFixed(1)}px ${b.toFixed(1)}px`).join(',')})`;
      edge = <polygon points={pts.map((q) => q.join(',')).join(' ')} fill="none" stroke="#fff" strokeWidth={18} strokeLinejoin="round" opacity={1 - p * 0.6} />;
    }
    zoomIn = 1.08 - 0.08 * p;
  }
  if (next && next.inT === 'swipe') {
    const p = pop(f, bf(next.sb) - 4, 14, 140);
    x += -p * 1980; rot += -p * 6;
  }
  return (
    <AbsoluteFill style={{transform: `translateX(${x}px) rotate(${rot}deg)`, transformOrigin: '50% 100%'}}>
      <AbsoluteFill style={{clipPath: clip, overflow: 'hidden', background: '#fff'}}>
        <div style={{position: 'absolute', left: 0, top: 0, width: IMG_W, height: IMG_H, transformOrigin: '0 0',
          transform: `translate(${960 - (960 - tx) * zoomIn}px, ${480 - (480 - ty) * zoomIn}px) scale(${sc * zoomIn})`}}>
          <Img src={staticFile(`layers/plate${shot.img}.jpg`)} style={{width: IMG_W, height: IMG_H, display: 'block'}} />
          <Mystery shot={shot} f={f} />
          {shot.els.map((e, i) => <SpriteEl key={i} shot={shot} el={e} f={f} />)}
          <OverlayF shot={shot} f={f} />
        </div>
      </AbsoluteFill>
      {edge && <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>{edge}</svg>}
    </AbsoluteFill>
  );
};

/* ================= LYRICS BAND (bottom of the screen, EN + VI) ================= */
type Word = [number, string, number?];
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
  {sec: 'para', words: [[0, 'Opposite', 1], [6, 'sides', 1], [8, 'match', 1], [10, 'in'], [12, 'length.', 1]], vi: 'Các cạnh đối diện dài bằng nhau.'},
  {sec: 'para', words: [[0, 'Each'], [2, 'pair', 1], [4, 'is'], [6, 'parallel,', 1], [12, 'too,']], vi: 'Mỗi cặp cạnh đối diện còn song song,'},
  {sec: 'all', words: [[0, 'Now'], [2, 'you'], [4, 'know'], [6, 'these'], [8, 'shapes', 1], [10, 'so'], [12, 'well!', 1]], vi: 'Giờ em đã biết rõ các hình này rồi!'},
];

const Band: React.FC = () => {
  const f = useF();
  const vi = useVi();
  const tIn = bf(5), tOut = bf(END_BEAT) - 2;
  if (f < tIn - 2 || f > tOut + 14) return null;
  const inP = pop(f, tIn, 14, 150);
  const outP = interpolate(f, [tOut, tOut + 12], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
  const si = secAt(f);
  const [sb, key] = SEC_STARTS[si];
  const sec = SECS[key];
  const flip = pop(f, bf(sb) - 3, 11, 180);
  const pulse = beatPulse(f);
  const H = 1080 - BAND_TOP;
  // current line
  const k = LINES.findIndex((_, i) => f >= bf(lineBeat(i)) - (i === 0 ? 3 : 7) && f < bf(lineBeat(i + 1)) - 7);
  return (
    <div style={{position: 'absolute', left: 0, top: BAND_TOP, width: 1920, height: H,
      transform: `translateY(${(1 - inP) * (H + 30) + outP * (H + 30)}px)`}}>
      {/* bar */}
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #ffffff 0%, #f3f0ff 100%)',
        boxShadow: '0 -10px 30px rgba(27,36,99,0.28)'}} />
      <div style={{position: 'absolute', left: 0, top: -8, width: 1920, height: 10, background: sec.color}} />
      {/* progress of the song */}
      <div style={{position: 'absolute', left: 0, top: -8, height: 10, width: 1920 * interpolate(f, [bf(6), bf(END_BEAT)], [0, 1], clamp),
        background: '#ffe14d'}} />
      {/* section chip (left) */}
      <div style={{position: 'absolute', left: 24, top: 0, height: H, width: 300, display: 'flex', alignItems: 'center', gap: 14,
        transformOrigin: '0% 50%', transform: `perspective(600px) rotateX(${(1 - flip) * 90}deg)`}}>
        <ShapeIcon kind={key} size={78} fill={sec.color} stroke={NAVY} sw={5}
          style={{transform: `rotate(${Math.sin(f / 12) * 8}deg) scale(${1 + 0.08 * pulse})`}} />
        <div style={{display: 'flex', flexDirection: 'column'}}>
          <div style={{fontFamily: HEAD, fontSize: key === 'para' ? 31 : 44, color: sec.color, lineHeight: 1, ...outline(2.5, NAVY)}}>{sec.name}</div>
          {vi && <div style={{fontFamily: BODY, fontWeight: 700, fontSize: 24, color: NAVY, lineHeight: 1.3}}>{sec.vi}</div>}
        </div>
      </div>
      <div style={{position: 'absolute', left: 330, top: 18, width: 3, height: H - 36, background: 'rgba(27,36,99,0.12)'}} />
      {/* mic + beat bars (right) */}
      <div style={{position: 'absolute', right: 26, top: 0, height: H, display: 'flex', alignItems: 'center', gap: 10}}>
        <div style={{fontSize: 54, transform: `rotate(${-12 + pulse * 10}deg) scale(${1 + pulse * 0.1})`}}>🎤</div>
        <div style={{display: 'flex', alignItems: 'flex-end', gap: 6, height: 70}}>
          {[0, 1, 2, 3].map((i) => {
            const h = 14 + 54 * Math.abs(Math.sin(f / (4 + i * 0.7) + i * 1.3)) * (0.45 + 0.55 * pulse);
            return <div key={i} style={{width: 14, height: h, borderRadius: 7, background: [sec.color, '#ffe14d', '#1d63ff', '#2ecc71'][i], border: `3px solid ${NAVY}`}} />;
          })}
        </div>
      </div>
      <div style={{position: 'absolute', right: 180, top: 18, width: 3, height: H - 36, background: 'rgba(27,36,99,0.12)'}} />
      {k >= 0 && <LyricLine k={k} f={f} vi={vi} H={H} />}
    </div>
  );
};

const LyricLine: React.FC<{k: number; f: number; vi: boolean; H: number}> = ({k, f, vi, H}) => {
  const L = LINES[k];
  const s0 = k === 0 ? bf(lineBeat(0)) - 3 : bf(lineBeat(k)) - 7, s1 = bf(lineBeat(k + 1)) - 7;
  const outP = interpolate(f, [s1 - 5, s1], [0, 1], clamp);
  const col = SECS[L.sec];
  const times = L.words.map((w) => bf(lineBeat(k) + w[0]));
  const ends = times.map((t, i) => (i < times.length - 1 ? times[i + 1] : t + bf(lineBeat(k) + 2) - bf(lineBeat(k))));
  const chars = L.words.map((w) => w[1]).join(' ').length;
  const fs = chars > 30 ? 60 : 66;
  const viIn = interpolate(f, [s0 + 3, s0 + 12], [0, 1], clamp);
  return (
    <div style={{position: 'absolute', left: 345, width: 1375, top: 0, height: H, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', opacity: 1 - outP, transform: `translateY(${outP * -20}px)`}}>
      <div style={{display: 'flex', columnGap: 22, alignItems: 'baseline', whiteSpace: 'nowrap', height: vi ? 70 : 100, marginTop: vi ? 0 : 4}}>
        {L.words.map(([_, w, key], i) => {
          // words run in from the right, one after another
          const a = pop(f, s0 + i * 1.6, 13, 190);
          const t = times[i];
          const fillP = interpolate(f, [t - 1, t + Math.min(12, (ends[i] - t) * 0.8)], [0, 1], clamp);
          const cur = f >= t - 1 && f < ends[i] - 1;
          const b = f >= t - 1 ? pop(f, t - 1, 8, 240) : 0;
          const bounce = f >= t - 1 ? 1 - b : 0;
          const lit = key ? col.color : NAVY;
          return (
            <span key={i} style={{position: 'relative', display: 'inline-block', fontFamily: HEAD, fontSize: vi ? fs : fs + 12, lineHeight: 1.05,
              transform: `translateX(${(1 - a) * 260}px) translateY(${-bounce * 16}px) scale(${1 + bounce * 0.22 + (cur ? 0.06 : 0)})`,
              opacity: Math.min(1, a * 1.4)}}>
              <span style={{color: 'rgba(27,36,99,0.25)'}}>{w}</span>
              <span style={{position: 'absolute', left: 0, top: 0, color: lit, whiteSpace: 'nowrap', overflow: 'visible',
                clipPath: `inset(-20px ${(1 - fillP) * 100}% -20px -20px)`,
                textShadow: cur ? `0 0 18px ${col.key}` : 'none'}}>{w}</span>
            </span>
          );
        })}
      </div>
      {vi && <div style={{fontFamily: BODY, fontWeight: 600, fontSize: 32, color: NAVY, opacity: 0.88 * viIn, lineHeight: 1.2, marginTop: 2,
        transform: `translateY(${(1 - viIn) * 14}px)`}}>{L.vi}</div>}
    </div>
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
      <div style={{position: 'absolute', left: 260, top: 290, width: 1400, borderRadius: 56, background: '#fff',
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
      </div>
    </AbsoluteFill>
  );
};

/* ================= MAIN ================= */
export const Main: React.FC = () => {
  useFonts();
  const f = useF();
  const flash = SEC_STARTS.reduce((m, [b]) => Math.max(m, interpolate(f, [bf(b) - 1, bf(b) + 1, bf(b) + 8], [0, 0.35, 0], clamp)), 0);
  return (
    <AbsoluteFill style={{background: '#fff'}}>
      <Bg />
      {SHOTS.map((s, i) => <ShotFull key={i} shot={s} next={SHOTS[i + 1]} />)}
      <Band />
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
