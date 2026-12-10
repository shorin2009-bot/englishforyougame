import React from 'react';
import {AbsoluteFill, Audio, interpolate, random, spring, staticFile, useCurrentFrame, Easing} from 'remotion';
import {loadFonts, TITLE} from '../fonts';
import {FPS, Q, LINE, LYRICS, ORDER, lineStart, SONG_END, START, TOTAL_FRAMES, Kind} from './timing';

loadFonts();
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const BEAT = Q / 2;
const W = 1920;

const outline = (c: string, w: number) => ({
  WebkitTextStroke: `${w}px ${c}`,
  paintOrder: 'stroke fill' as const,
  textShadow: `0 ${w * 0.8}px 0 ${c}`,
});

// how much a scene kind is "on" at time t (smooth 0..1)
const presence = (t: number, kind: Kind) => {
  let v = 0;
  ORDER.forEach((k, i) => {
    if (k !== kind) return;
    const a = lineStart(i) - 0.35;
    const b = lineStart(i + 1) - 0.35;
    v = Math.max(v, interpolate(t, [a - 0.2, a + 0.25, b - 0.2, b + 0.25], [0, 1, 1, 0], clamp));
  });
  return v;
};
const beatPulse = (t: number) => {
  if (t < START - 0.1 || t > SONG_END) return 0;
  const ph = (((t - START) % BEAT) + BEAT) % BEAT;
  return Math.exp(-ph * 9);
};

// ---------- Sky ----------
const Sky: React.FC<{t: number}> = ({t}) => (
  <AbsoluteFill style={{background: 'linear-gradient(180deg, #0B1446 0%, #23206E 45%, #4A2C8F 80%, #6B3FA0 100%)'}}>
    <svg width={W} height={1080} style={{position: 'absolute'}}>
      {new Array(140).fill(0).map((_, i) => {
        const x = random('sx' + i) * W;
        const y = random('sy' + i) * 760;
        const r = 1.5 + random('sr' + i) * 3.5;
        const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * (1 + random('sp' + i) * 2.5) + i));
        return <circle key={i} cx={x} cy={y} r={r} fill={i % 7 === 0 ? '#FFE8A3' : '#FFFFFF'} opacity={tw} />;
      })}
    </svg>
  </AbsoluteFill>
);

const Moon: React.FC<{t: number}> = ({t}) => (
  <svg width={260} height={260} style={{position: 'absolute', left: 1580, top: 40 + Math.sin(t * 0.8) * 8}} viewBox="0 0 260 260">
    <circle cx={130} cy={130} r={120} fill="#FFF3B0" opacity={0.18} />
    <circle cx={130} cy={130} r={92} fill="#FFF1A8" />
    <circle cx={95} cy={100} r={14} fill="#F2DC7A" />
    <circle cx={165} cy={170} r={18} fill="#F2DC7A" />
    <path d="M100 135 q12 10 24 0" stroke="#7A5A1A" strokeWidth={6} fill="none" strokeLinecap="round" />
    <path d="M140 135 q12 10 24 0" stroke="#7A5A1A" strokeWidth={6} fill="none" strokeLinecap="round" />
    <path d="M118 160 q14 12 28 0" stroke="#7A5A1A" strokeWidth={6} fill="none" strokeLinecap="round" />
    <circle cx={98} cy={158} r={10} fill="#FFB3B3" opacity={0.7} />
    <circle cx={168} cy={158} r={10} fill="#FFB3B3" opacity={0.7} />
  </svg>
);

const ShootingStar: React.FC<{t: number; at: number; y: number}> = ({t, at, y}) => {
  const p = (t - at) / 1.1;
  if (p < 0 || p > 1) return null;
  const x = interpolate(p, [0, 1], [-200, 2100]);
  const yy = y + p * 260;
  return (
    <div style={{position: 'absolute', left: x, top: yy, width: 220, height: 6, borderRadius: 3,
      background: 'linear-gradient(90deg, rgba(255,255,255,0), #FFF7C2)', transform: 'rotate(7deg)', opacity: Math.sin(p * Math.PI)}} />
  );
};

// ---------- Star character ----------
const STAR_PATH = (() => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? 100 : 46;
    pts.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`);
  }
  return 'M' + pts.join(' L') + ' Z';
})();

const StarChar: React.FC<{t: number; x: number; y: number; size: number; rot: number; mouth?: 'smile' | 'o'}> = ({t, x, y, size, rot, mouth = 'smile'}) => {
  const blink = (t % 3.1) > 2.95 ? 0.15 : 1;
  return (
    <svg width={size * 2.2} height={size * 2.2} viewBox="-110 -110 220 220"
      style={{position: 'absolute', left: x - size * 1.1, top: y - size * 1.1, transform: `rotate(${rot}deg)`, overflow: 'visible'}}>
      <defs>
        <radialGradient id="sg" cx="45%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#FFF6B0" />
          <stop offset="60%" stopColor="#FFD43B" />
          <stop offset="100%" stopColor="#FFA81E" />
        </radialGradient>
        <radialGradient id="glow">
          <stop offset="0%" stopColor="#FFF3A0" stopOpacity={0.75} />
          <stop offset="100%" stopColor="#FFF3A0" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle r={120 + Math.sin(t * 5) * 8} fill="url(#glow)" />
      <path d={STAR_PATH} fill="url(#sg)" stroke="#F08C00" strokeWidth={6} strokeLinejoin="round" />
      <ellipse cx={-17} cy={-6} rx={7} ry={11 * blink} fill="#3B2A1A" />
      <ellipse cx={17} cy={-6} rx={7} ry={11 * blink} fill="#3B2A1A" />
      <circle cx={-15} cy={-10} r={2.6} fill="#fff" opacity={blink} />
      <circle cx={19} cy={-10} r={2.6} fill="#fff" opacity={blink} />
      <circle cx={-30} cy={10} r={7} fill="#FF8FA3" opacity={0.8} />
      <circle cx={30} cy={10} r={7} fill="#FF8FA3" opacity={0.8} />
      {mouth === 'smile'
        ? <path d="M-12 12 Q0 26 12 12" stroke="#3B2A1A" strokeWidth={5} fill="#E8505B" strokeLinecap="round" />
        : <ellipse cx={0} cy={17} rx={7} ry={9} fill="#3B2A1A" />}
    </svg>
  );
};

const Sparkle: React.FC<{x: number; y: number; s: number; c?: string; o?: number}> = ({x, y, s, c = '#FFFFFF', o = 1}) => (
  <svg width={s} height={s} viewBox="-50 -50 100 100" style={{position: 'absolute', left: x - s / 2, top: y - s / 2, opacity: o}}>
    <path d="M0 -50 Q6 -6 50 0 Q6 6 0 50 Q-6 6 -50 0 Q-6 -6 0 -50 Z" fill={c} />
  </svg>
);

// ---------- Ground, house, kid ----------
const Ground: React.FC<{t: number; dy: number; kidPoint: number}> = ({t, dy, kidPoint}) => {
  const arm = interpolate(kidPoint, [0, 1], [20, -55]);
  return (
    <svg width={W} height={1080} style={{position: 'absolute', top: dy}} viewBox="0 0 1920 1080">
      <path d="M0 760 Q300 640 640 720 Q980 800 1300 700 Q1620 610 1920 700 L1920 1080 L0 1080 Z" fill="#2E6B5E" />
      <path d="M0 830 Q420 740 900 800 Q1400 860 1920 780 L1920 1080 L0 1080 Z" fill="#1F4D45" />
      {/* house */}
      <g transform="translate(1380 600)">
        <rect x={0} y={40} width={170} height={120} fill="#F4A261" rx={6} />
        <path d="M-20 50 L85 -30 L190 50 Z" fill="#C44536" />
        <rect x={30} y={70} width={50} height={46} fill={`rgba(255,220,90,${0.8 + 0.2 * Math.sin(t * 3)})`} rx={4} />
        <rect x={105} y={90} width={40} height={70} fill="#7A3E1D" rx={4} />
      </g>
      {/* tree */}
      <g transform="translate(1700 640)">
        <rect x={-10} y={30} width={20} height={70} fill="#6B4226" />
        <circle cx={0} cy={10} r={55} fill="#3E8E5E" />
        <circle cx={-30} cy={30} r={35} fill="#4DA36E" />
      </g>
      {/* kid sitting on hill */}
      <g transform="translate(420 640)">
        <ellipse cx={0} cy={86} rx={56} ry={12} fill="#173D36" opacity={0.6} />
        <path d="M-34 40 Q-36 82 -10 84 L34 84 Q44 60 30 40 Z" fill="#E63946" />
        <rect x={-14} y={78} width={60} height={16} rx={8} fill="#1D3557" />
        <g transform={`rotate(${arm} 22 48)`}>
          <rect x={18} y={44} width={58} height={16} rx={8} fill="#E63946" />
          <circle cx={78} cy={52} r={10} fill="#F6C59F" />
        </g>
        <circle cx={0} cy={10} r={36} fill="#F6C59F" />
        <path d="M-36 4 Q-30 -34 6 -30 Q36 -28 36 2 Q20 -14 -4 -12 Q-24 -10 -36 4 Z" fill="#3B2416" />
        <circle cx={12} cy={6} r={4.5} fill="#222" />
        <circle cx={-8} cy={6} r={4.5} fill="#222" />
        <path d="M-4 22 Q4 28 12 22" stroke="#222" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
};

const Globe: React.FC<{p: number; t: number}> = ({p, t}) => {
  if (p <= 0.001) return null;
  const y = interpolate(p, [0, 1], [1200, 690]);
  return (
    <svg width={900} height={900} viewBox="-450 -450 900 900" style={{position: 'absolute', left: 510, top: y - 120, overflow: 'visible'}}>
      <circle r={430} fill="#7EC8FF" opacity={0.25} />
      <circle r={400} fill="#2F80ED" />
      <g transform={`translate(${((t * 25) % 300) - 150} 0)`}>
        <path d="M-260 -180 Q-160 -260 -60 -190 Q-20 -120 -120 -90 Q-200 -60 -260 -120 Z" fill="#4CAF50" />
        <path d="M40 -240 Q160 -280 230 -170 Q260 -80 150 -60 Q60 -80 40 -160 Z" fill="#4CAF50" />
        <path d="M-120 20 Q-20 -20 40 60 Q60 160 -60 170 Q-150 120 -120 20 Z" fill="#66BB6A" />
        <path d="M200 40 Q300 30 320 120 Q280 200 200 160 Z" fill="#66BB6A" />
      </g>
      <circle r={400} fill="none" stroke="#BFE3FF" strokeWidth={10} />
    </svg>
  );
};

const Cloud: React.FC<{x: number; y: number; s: number; o: number}> = ({x, y, s, o}) => (
  <svg width={260 * s} height={120 * s} viewBox="0 0 260 120" style={{position: 'absolute', left: x, top: y, opacity: o}}>
    <path d="M30 100 Q0 100 10 70 Q20 40 60 50 Q70 10 120 20 Q160 0 180 40 Q240 30 240 80 Q250 100 220 100 Z" fill="#FFFFFF" />
  </svg>
);

const Diamond: React.FC<{p: number; t: number; x: number; y: number}> = ({p, t, x, y}) => {
  if (p <= 0.001) return null;
  const s = 260 * p;
  const shine = ((t * 0.9) % 1.6) / 1.6;
  return (
    <div style={{position: 'absolute', left: x - s, top: y - s, width: s * 2, height: s * 2, opacity: p}}>
      <svg width="100%" height="100%" viewBox="-130 -130 260 260" style={{overflow: 'visible', transform: `rotate(${Math.sin(t * 2) * 6}deg)`}}>
        <defs>
          <linearGradient id="dg" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#E0FBFF" />
            <stop offset="50%" stopColor="#7FDBFF" />
            <stop offset="100%" stopColor="#B388FF" />
          </linearGradient>
          <clipPath id="dclip"><path d="M-90 -40 L-50 -85 L50 -85 L90 -40 L0 95 Z" /></clipPath>
        </defs>
        <circle r={125} fill="#BFF4FF" opacity={0.18 + 0.1 * Math.sin(t * 4)} />
        <path d="M-90 -40 L-50 -85 L50 -85 L90 -40 L0 95 Z" fill="url(#dg)" stroke="#FFFFFF" strokeWidth={6} strokeLinejoin="round" />
        <path d="M-90 -40 L90 -40 M-50 -85 L-25 -40 L0 -85 L25 -40 L50 -85 M-25 -40 L0 95 L25 -40" stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.8} />
        <g clipPath="url(#dclip)">
          <rect x={-200 + shine * 400} y={-120} width={40} height={260} fill="#FFFFFF" opacity={0.55} transform="rotate(20)" />
        </g>
      </svg>
    </div>
  );
};

// ---------- Lyrics panel ----------
const LyricLine: React.FC<{k: number; t: number}> = ({k, t}) => {
  const s = lineStart(k);
  const a = s - 0.4;
  const b = lineStart(k + 1) - 0.4;
  if (t < a - 0.05 || t > b + 0.3) return null;
  const inP = spring({frame: (t - a) * FPS, fps: FPS, config: {damping: 13}});
  const outP = interpolate(t, [b - 0.05, b + 0.25], [0, 1], clamp);
  const toks = LYRICS[ORDER[k]];
  const idx = Math.floor((t - s) / Q);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
      opacity: 1 - outP, transform: `translateY(${(1 - inP) * 60 - outP * 40}px) scale(${0.85 + 0.15 * inP})`}}>
      <div style={{fontFamily: TITLE, fontSize: 104, fontWeight: 800, whiteSpace: 'nowrap', letterSpacing: 1}}>
        {toks.map((tok, i) => {
          const ts = s + i * Q;
          const sung = t >= ts;
          const cur = i === idx || (i === toks.length - 1 && idx >= toks.length - 1 && t < s + 8 * Q);
          const pop = sung ? spring({frame: (t - ts) * FPS, fps: FPS, config: {damping: 8, stiffness: 220}}) : 0;
          const bounce = cur ? Math.sin(Math.min(1, (t - ts) / Q) * Math.PI) : 0;
          return (
            <span key={i} style={{position: 'relative', display: 'inline-block', whiteSpace: 'pre',
              color: sung ? '#FF3D8B' : '#3A2C7A',
              transform: `translateY(${-14 * bounce}px) scale(${1 + 0.12 * pop * (cur ? 1 : 0.0)})`}}>
              {tok}
              {cur ? <span style={{position: 'absolute', left: '50%', top: -56 - 26 * bounce, transform: 'translateX(-60%)'}}>
                <svg width={46} height={46} viewBox="-110 -110 220 220"><path d={STAR_PATH} fill="#FFD43B" stroke="#F08C00" strokeWidth={14} /></svg>
              </span> : null}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const LyricsPanel: React.FC<{t: number}> = ({t}) => {
  const show = interpolate(t, [START - 0.9, START - 0.4, SONG_END - 0.2, SONG_END + 0.3], [0, 1, 1, 0], clamp);
  if (show <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 80, right: 80, top: 860, height: 180, borderRadius: 48,
      background: 'rgba(255,255,255,0.94)', border: '8px solid #FFD43B', boxShadow: '0 14px 0 rgba(20,10,60,0.45)',
      opacity: show, transform: `translateY(${(1 - show) * 80}px)`, overflow: 'visible'}}>
      {ORDER.map((_, k) => <LyricLine key={k} k={k} t={t} />)}
    </div>
  );
};

// ---------- Title & ending ----------
const RAINBOW = ['#FF4D8D', '#FF9F1C', '#FFD43B', '#4ADE80', '#4CC9F0', '#A78BFA'];
const BigWords: React.FC<{text: string; t: number; t0: number; size: number; top: number}> = ({text, t, t0, size, top}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', fontFamily: TITLE, fontSize: size, fontWeight: 800, whiteSpace: 'nowrap'}}>
    {text.split('').map((ch, i) => {
      const p = spring({frame: (t - t0) * FPS - i * 1.2, fps: FPS, config: {damping: 10, stiffness: 160}});
      return (
        <span key={i} style={{display: 'inline-block', whiteSpace: 'pre', color: RAINBOW[i % RAINBOW.length], ...outline('#2A1B6B', 12),
          transform: `translateY(${(1 - p) * -120 + Math.sin(t * 5 + i * 0.6) * 6}px) scale(${p})`}}>{ch}</span>
      );
    })}
  </div>
);

const Title: React.FC<{t: number}> = ({t}) => {
  const out = interpolate(t, [START - 0.6, START - 0.2], [1, 0], clamp);
  if (out <= 0) return null;
  return (
    <div style={{opacity: out}}>
      <BigWords text="Twinkle, Twinkle," t={t} t0={0.1} size={120} top={700} />
      <BigWords text="Little Star" t={t} t0={0.6} size={120} top={850} />
    </div>
  );
};

const Ending: React.FC<{t: number}> = ({t}) => {
  const t0 = SONG_END + 0.2;
  if (t < t0) return null;
  return (
    <>
      <BigWords text="Great singing!" t={t} t0={t0} size={150} top={760} />
    </>
  );
};

// ---------- Main ----------
export const TwinkleVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const pT = presence(t, 'T');
  const pH = presence(t, 'H');
  const pU = presence(t, 'U');
  const pL = presence(t, 'L');
  const pulse = beatPulse(t);

  // star position / size
  const drop = spring({frame: frame - 4, fps: FPS, config: {damping: 11, stiffness: 90}});
  const endP = interpolate(t, [SONG_END, SONG_END + 0.8], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const sx = 960 - 300 * pL;
  const sy = interpolate(drop, [0, 1], [-250, 330]) - 70 * pU + 10 * pL + Math.sin(t * 2.2) * 14 - 40 * endP;
  const size = (150 + 25 * pT) * (1 + 0.05 * pulse) * (1 - 0.15 * pL);
  const rot = Math.sin(t * 2.2) * 6 + pH * Math.sin(t * 3.4) * 12;

  // twinkle bursts on each note of T lines
  const bursts: React.ReactNode[] = [];
  ORDER.forEach((k, i) => {
    if (k !== 'T') return;
    for (let n = 0; n < 7; n++) {
      const nt = lineStart(i) + n * Q;
      const d = t - nt;
      if (d < 0 || d > 0.6) continue;
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * Math.PI * 2 + n;
        const r = 170 + d * 320;
        bursts.push(<Sparkle key={`${i}-${n}-${j}`} x={sx + Math.cos(a) * r} y={sy + Math.sin(a) * r} s={46 * (1 - d / 0.6) + 10} c={RAINBOW[(j + n) % 6]} />);
      }
    }
  });

  // question marks for H
  const qs = pH > 0.01 ? new Array(6).fill(0).map((_, i) => {
    const ph = ((t * 0.45 + i / 6) % 1);
    const x = 250 + i * 120 + Math.sin(t * 2 + i) * 20;
    const y = 620 - ph * 420;
    return <div key={i} style={{position: 'absolute', left: x, top: y, fontFamily: TITLE, fontSize: 80 + (i % 2) * 30, fontWeight: 800,
      color: RAINBOW[i], opacity: pH * Math.sin(ph * Math.PI), ...outline('#1B1450', 6)}}>?</div>;
  }) : null;

  // floating clouds for U
  const clouds = pU > 0.01 ? [0, 1, 2, 3].map((i) => {
    const x = ((t * (60 + i * 25) + i * 520) % 2400) - 300;
    return <Cloud key={i} x={x} y={120 + i * 150} s={0.8 + (i % 2) * 0.5} o={0.85 * pU} />;
  }) : null;

  // ending confetti stars
  const confetti = t > SONG_END ? new Array(40).fill(0).map((_, i) => {
    const d = t - SONG_END - random('cd' + i) * 0.8;
    if (d < 0) return null;
    const x = random('cx' + i) * W;
    const y = -60 + d * (260 + random('cv' + i) * 260);
    return <Sparkle key={i} x={x} y={y} s={30 + random('cs' + i) * 40} c={RAINBOW[i % 6]} />;
  }) : null;

  const fadeOut = interpolate(frame, [TOTAL_FRAMES - 18, TOTAL_FRAMES - 1], [1, 0], clamp);

  return (
    <AbsoluteFill style={{background: '#0B1446'}}>
      <Audio src={staticFile('twinkle/song.mp3')} />
      <AbsoluteFill style={{opacity: fadeOut}}>
        <Sky t={t} />
        <Moon t={t} />
        <ShootingStar t={t} at={1.2} y={90} />
        <ShootingStar t={t} at={17.0} y={60} />
        <ShootingStar t={t} at={33.5} y={140} />
        <ShootingStar t={t} at={50.0} y={80} />
        {clouds}
        <Globe p={pU} t={t} />
        <Ground t={t} dy={pU * 560} kidPoint={Math.max(pH, pT * 0.6, endP)} />
        {qs}
        <Diamond p={pL} t={t} x={1260} y={330} />
        {bursts}
        <StarChar t={t} x={sx} y={sy} size={size} rot={rot} mouth={pH > 0.5 ? 'o' : 'smile'} />
        {[0, 1, 2, 3].map((i) => (
          <Sparkle key={'s' + i} x={sx + Math.cos(t * 1.5 + i * 1.57) * (size + 60)} y={sy + Math.sin(t * 1.5 + i * 1.57) * (size + 60)}
            s={34 + 14 * Math.sin(t * 6 + i)} c="#FFF7C2" />
        ))}
        <Title t={t} />
        <LyricsPanel t={t} />
        {confetti}
        <Ending t={t} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
