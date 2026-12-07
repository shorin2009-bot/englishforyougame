import React from 'react';
import { interpolate, interpolateColors, spring } from 'remotion';
import { BEATS, FPS, Palette, Word, Size } from './data';
import { measure } from './fonts';

export const NAVY = '#1D2B6B';
export const SIZE: Record<Size, number> = { xs: 54, sm: 92, md: 128, lg: 165, xl: 210 };

export const sp = (t: number, t0: number, cfg: Partial<{ damping: number; mass: number; stiffness: number }> = {}) =>
  t < t0 ? 0 : spring({ frame: (t - t0) * FPS, fps: FPS, config: { damping: 12, mass: 0.6, stiffness: 160, ...cfg } });

export const lastAct = (arr: number[], t: number) => {
  let v = -1;
  for (const a of arr) if (a <= t + 1e-6) v = a;
  return v;
};
export const countAct = (arr: number[], t: number) => arr.filter((a) => a <= t + 1e-6).length;

export const beatPulse = (t: number) => {
  const b = lastAct(BEATS, t);
  if (b < 0) return 0;
  return Math.exp(-(t - b) * 9);
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

// ---------- 3D sticker letter ----------
export const StickerText: React.FC<{
  text: string;
  size: number;
  pal: Palette;
  stroke?: number;
  depth?: number;
  family?: string;
  style?: React.CSSProperties;
}> = ({ text, size, pal, stroke, depth, family = '"Baloo 2"', style }) => {
  const sw = stroke ?? Math.max(6, size * 0.075);
  const d = depth ?? Math.max(4, size * 0.05);
  const base: React.CSSProperties = {
    gridArea: '1 / 1',
    position: 'relative',
    fontFamily: family,
    fontWeight: 800,
    fontSize: size,
    lineHeight: 1,
    whiteSpace: 'pre',
  };
  return (
    <span style={{ display: 'inline-grid', ...style }}>
      <span style={{ ...base, color: NAVY, WebkitTextStroke: `${sw}px ${NAVY}`, transform: `translateY(${d}px)` }}>{text}</span>
      <span style={{ ...base, color: NAVY, WebkitTextStroke: `${sw}px ${NAVY}` }}>{text}</span>
      <span
        style={{
          ...base,
          color: 'transparent',
          backgroundImage: `linear-gradient(180deg, ${pal.top} 8%, ${pal.bottom} 92%)`,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
        }}
      >
        {text}
      </span>
      <span
        style={{
          ...base,
          color: 'transparent',
          backgroundImage: 'linear-gradient(180deg, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 38%)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
        }}
      >
        {text}
      </span>
    </span>
  );
};

// ---------- burst rays ----------
export const Rays: React.FC<{ t: number; t0: number; color: string; r?: number }> = ({ t, t0, color, r = 520 }) => {
  const p = (t - t0) / 0.5;
  if (p < 0 || p > 1) return null;
  const sc = interpolate(p, [0, 1], [0.35, 1.25]);
  const op = interpolate(p, [0, 0.15, 1], [0, 0.55, 0]);
  const n = 14;
  return (
    <svg
      width={r * 2}
      height={r * 2}
      viewBox="-100 -100 200 200"
      style={{ position: 'absolute', left: -r, top: -r, transform: `scale(${sc}) rotate(${p * 25}deg)`, opacity: op }}
    >
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * Math.PI * 2;
        const a1 = a - 0.09;
        const a2 = a + 0.09;
        return (
          <polygon
            key={i}
            points={`${Math.cos(a1) * 30},${Math.sin(a1) * 30} ${Math.cos(a) * 100},${Math.sin(a) * 100} ${Math.cos(a2) * 30},${Math.sin(a2) * 30}`}
            fill={color}
          />
        );
      })}
    </svg>
  );
};

export const Star4: React.FC<{ size: number; color: string; style?: React.CSSProperties }> = ({ size, color, style }) => (
  <svg width={size} height={size} viewBox="-10 -10 20 20" style={style}>
    <path d="M0,-10 C1,-2 2,-1 10,0 C2,1 1,2 0,10 C-1,2 -2,1 -10,0 C-2,-1 -1,-2 0,-10Z" fill={color} stroke={NAVY} strokeWidth={1.2} />
  </svg>
);

export const Sparkles: React.FC<{ t: number; t0: number; colors: string[]; spread?: number; seed?: number }> = ({
  t,
  t0,
  colors,
  spread = 430,
  seed = 0,
}) => {
  const p = (t - t0) / 0.6;
  if (p < 0 || p > 1) return null;
  const n = 9;
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * Math.PI * 2 + seed * 0.7;
        const e = 1 - Math.pow(1 - p, 3);
        const rad = 120 + spread * e * (0.75 + ((i * 37 + seed * 13) % 10) / 30);
        const s = 34 + ((i * 7) % 4) * 10;
        const op = interpolate(p, [0, 0.1, 0.7, 1], [0, 1, 1, 0]);
        return (
          <Star4
            key={i}
            size={s * (1 - p * 0.4)}
            color={colors[i % colors.length]}
            style={{
              position: 'absolute',
              left: Math.cos(a) * rad * 1.25 - s / 2,
              top: Math.sin(a) * rad * 0.72 - s / 2,
              opacity: op,
              transform: `rotate(${p * 180}deg)`,
            }}
          />
        );
      })}
    </>
  );
};

// ---------- word renderers ----------
const KeyWord: React.FC<{ word: Word; t: number; size: number; pal: Palette }> = ({ word, t, size, pal }) => {
  const first = word.t[0];
  const la = lastAct(word.t, t);
  const repeatHit = la > first ? Math.exp(-(t - la) * 9) : 0;
  const bp = t >= first ? beatPulse(t) : 0;
  const letters = word.text.split('');
  return (
    <span
      style={{
        display: 'inline-flex',
        transform: `scale(${1 + 0.035 * bp + 0.1 * repeatHit}, ${1 + 0.035 * bp - 0.06 * repeatHit})`,
        transformOrigin: '50% 80%',
      }}
    >
      {letters.map((ch, i) => {
        const s = sp(t, first - 0.06 + i * 0.03, { damping: 10, mass: 0.55, stiffness: 190 });
        const dir = i % 2 === 0 ? -1 : 1;
        const wave = la > first ? Math.sin(clamp01((t - la - i * 0.025) / 0.25) * Math.PI) * -22 : 0;
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              opacity: t < first - 0.06 + i * 0.03 ? 0 : 1,
              transform: `translateY(${(1 - s) * -150 + wave}px) rotate(${(1 - s) * 30 * dir}deg) scale(${0.5 + 0.5 * s})`,
            }}
          >
            <StickerText text={ch === ' ' ? ' ' : ch} size={size} pal={pal} />
          </span>
        );
      })}
    </span>
  );
};

const PlainWord: React.FC<{ word: Word; t: number; size: number; pal: Palette }> = ({ word, t, size, pal }) => {
  const first = word.t[0];
  const s = sp(t, first - 0.05, { damping: 11, stiffness: 200 });
  const la = lastAct(word.t, t);
  const flash = la >= 0 ? Math.exp(-(t - la) * 5) : 0;
  const color = interpolateColors(flash, [0, 1], [NAVY, pal.bottom]);
  return (
    <span
      style={{
        display: 'inline-block',
        fontFamily: '"Baloo 2"',
        fontWeight: 800,
        fontSize: size,
        lineHeight: 1.05,
        color,
        opacity: t < first - 0.05 ? 0 : 1,
        transform: `translateY(${(1 - s) * 40 - flash * 10}px) scale(${(0.4 + 0.6 * s) * (1 + 0.12 * flash)})`,
        whiteSpace: 'pre',
      }}
    >
      {word.text}
    </span>
  );
};

// ---------- the lyric block ----------
export const LyricBlock: React.FC<{
  rows: Word[][];
  pal: Palette;
  t: number;
  k: number;
  maxW: number;
  vi?: string;
  exitAt?: number;
  badge?: boolean;
}> = ({ rows, pal, t, k, maxW, vi, exitAt, badge = true }) => {
  const gap = 34 * k;
  const keyWords = rows.flat().filter((w) => w.key);
  const lastKey = keyWords[keyWords.length - 1];
  const allKeyActs = Array.from(new Set(keyWords.flatMap((w) => w.t))).sort((a, b) => a - b);
  const exitP = exitAt !== undefined ? clamp01((t - exitAt) / 0.14) : 0;
  if (exitP >= 1) return null;

  const viT = lastKey ? lastKey.t[0] + 0.12 : 999;
  const viS = sp(t, viT, { damping: 10, stiffness: 180 });
  const n = lastKey ? countAct(lastKey.t, t) : 0;
  const badgeT = lastKey && lastKey.t.length > 1 ? lastKey.t[Math.max(1, n - 1)] : 999;
  const badgeS = sp(t, badgeT, { damping: 8, stiffness: 220 });

  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        transform: `scale(${1 - exitP * 0.4})`,
        opacity: 1 - exitP,
      }}
    >
      {/* effects layer */}
      <div style={{ position: 'absolute', left: '50%', top: '45%', width: 0, height: 0 }}>
        {allKeyActs.map((a, i) => (
          <Rays key={'r' + i} t={t} t0={a} color={pal.glow} r={460 * k} />
        ))}
        {allKeyActs.map((a, i) => (
          <Sparkles key={'s' + i} t={t} t0={a} colors={[pal.top, pal.glow, '#FFFFFF', '#FFD93D']} spread={380 * k} seed={i} />
        ))}
      </div>

      {rows.map((row, ri) => {
        const raw = row.map((w) => measure(w.text, SIZE[w.size] * k));
        const isLast = ri === rows.length - 1;
        const hasBadge = badge && isLast && lastKey && lastKey.t.length > 1;
        const total =
          raw.reduce((a, b) => a + b, 0) + gap * (row.length - 1) + row.filter((w) => w.key).length * 16 * k + (hasBadge ? 150 * k : 0);
        const fit = Math.min(1, maxW / total);
        return (
          <div
            key={ri}
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
              gap: gap * fit,
              marginTop: ri === 0 ? 0 : (row.some((w) => w.key) ? 4 : 0) * k,
              position: 'relative',
            }}
          >
            {row.map((w, wi) =>
              w.key ? (
                <KeyWord key={wi} word={w} t={t} size={SIZE[w.size] * k * fit} pal={pal} />
              ) : (
                <PlainWord key={wi} word={w} t={t} size={SIZE[w.size] * k * fit} pal={pal} />
              ),
            )}
            {hasBadge && n >= 2 ? (
              <div
                style={{
                  position: 'absolute',
                  right: -150 * k * fit,
                  top: -10 * k,
                  width: 124 * k,
                  height: 124 * k,
                  borderRadius: '50%',
                  background: `linear-gradient(180deg, ${pal.top}, ${pal.bottom})`,
                  border: `${6 * k}px solid ${NAVY}`,
                  boxShadow: `0 ${8 * k}px 0 ${NAVY}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: `scale(${badgeS}) rotate(${12 + (1 - badgeS) * 90}deg)`,
                  fontFamily: '"Baloo 2"',
                  fontWeight: 800,
                  fontSize: 60 * k,
                  color: 'white',
                  WebkitTextStroke: `${3 * k}px ${NAVY}`,
                  paintOrder: 'stroke fill',
                  paddingTop: 8 * k,
                }}
              >
                ×{n}
              </div>
            ) : null}
          </div>
        );
      })}

      {vi ? (
        <div
          style={{
            marginTop: 26 * k,
            opacity: t < viT ? 0 : 1,
            transform: `scale(${viS}) rotate(${(1 - viS) * -8}deg)`,
            background: '#FFF3B0',
            border: `${5 * k}px solid ${NAVY}`,
            borderRadius: 999,
            padding: `${6 * k}px ${34 * k}px ${8 * k}px`,
            boxShadow: `0 ${7 * k}px 0 ${NAVY}`,
            fontFamily: '"Be Vietnam Pro"',
            fontWeight: 800,
            fontSize: 46 * k,
            color: NAVY,
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ color: pal.bottom }}>= </span>
          {vi}
        </div>
      ) : null}

    </div>
  );
};

// ---------- small pill label ----------
export const Pill: React.FC<{ text: string; t: number; t0: number; k: number; bg: string; icon?: 'mic' | 'fire' }> = ({
  text,
  t,
  t0,
  k,
  bg,
  icon,
}) => {
  const s = sp(t, t0, { damping: 9, stiffness: 200 });
  if (t < t0) return null;
  const wob = Math.sin(t * 6) * 2;
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 14 * k,
        background: bg,
        border: `${5 * k}px solid ${NAVY}`,
        borderRadius: 999,
        padding: `${6 * k}px ${30 * k}px ${6 * k}px ${22 * k}px`,
        boxShadow: `0 ${7 * k}px 0 ${NAVY}`,
        transform: `scale(${s}) rotate(${wob - 3}deg)`,
        fontFamily: 'Bungee',
        fontSize: 44 * k,
        color: 'white',
        WebkitTextStroke: `${2 * k}px ${NAVY}`,
        whiteSpace: 'nowrap',
      }}
    >
      {icon === 'mic' ? <MicIcon size={52 * k} /> : null}
      {icon === 'fire' ? <FireIcon size={52 * k} /> : null}
      <span style={{ paddingTop: 4 * k }}>{text}</span>
    </div>
  );
};

export const MicIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <rect x="8" y="2" width="8" height="13" rx="4" fill="#FFD93D" stroke={NAVY} strokeWidth="1.8" />
    <path d="M5 11a7 7 0 0 0 14 0" fill="none" stroke={NAVY} strokeWidth="2" strokeLinecap="round" />
    <path d="M12 18v4M8 22h8" stroke={NAVY} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const FireIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path
      d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z"
      fill="#FF7A1A"
      stroke={NAVY}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M12 13c1 2 3 3 3 5a3 3 0 0 1-6 0c0-1 1-2 1-3 1 1 2 0 2-2z" fill="#FFE15A" />
  </svg>
);
