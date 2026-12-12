import React from 'react';
import {Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {useAudioData, visualizeAudio} from '@remotion/media-utils';
import {CLOUD_COLOR, KIND_COLOR, NAVY, beatPulse, scenes} from './data';

const FONT = "'Baloo 2', 'Be Vietnam Pro', sans-serif";
export const VI = "'Be Vietnam Pro', 'Baloo 2', sans-serif";

export const popAt = (T: number, startSec: number, cfg?: any) => {
  const f = Math.round((T - startSec) * 30);
  if (f < 0) return 0;
  return spring({frame: f, fps: 30, config: cfg ?? {damping: 9, stiffness: 190, mass: 0.6}});
};

export const usePop = (startSec: number, cfg?: any) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const f = frame - Math.round(startSec * fps);
  if (f < 0) return 0;
  return spring({frame: f, fps, config: cfg ?? {damping: 9, stiffness: 190, mass: 0.6}});
};

// ---------- helpers ----------
const splitEd = (text: string) => {
  const m = text.match(/^(.*?)(ed)([!,.?]*)$/);
  return m ? {base: m[1], ed: m[2], tail: m[3]} : {base: text, ed: '', tail: ''};
};

const stroke = (w: number, color = NAVY): React.CSSProperties => ({
  WebkitTextStroke: `${w}px ${color}`,
  paintOrder: 'stroke fill',
});

// ---------- burst of dots ----------
export const Burst: React.FC<{T: number; startSec: number; x: number; y: number; r?: number}> = ({T, startSec, x, y, r = 150}) => {
  const f = Math.round((T - startSec) * 30);
  if (f < 0 || f > 20) return null;
  const p = f / 20;
  const e = 1 - Math.pow(1 - p, 3);
  const cols = ['#ff6fae', '#ffe14d', '#7dff6b', '#5fd4ff', '#ffffff'];
  return (
    <>
      {Array.from({length: 12}).map((_, i) => {
        const a = (i / 12) * Math.PI * 2 + 0.3;
        const d = 30 + r * e;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x + Math.cos(a) * d - 9,
              top: y + Math.sin(a) * d - 9,
              width: 18,
              height: 18,
              borderRadius: i % 2 ? 4 : 9,
              background: cols[i % cols.length],
              opacity: 1 - p,
              transform: `scale(${1 - p * 0.5}) rotate(${p * 180}deg)`,
            }}
          />
        );
      })}
    </>
  );
};

// ---------- text inside the white speech cloud ----------
export const CloudText: React.FC<{cloud: any; T: number; s: number}> = ({cloud, T, s}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  let idx = -1;
  cloud.steps.forEach((st: any, i: number) => {
    if (T >= st.t - 0.001) idx = i;
  });
  if (idx < 0) return null;
  const step = cloud.steps[idx];
  const f = (T - step.t) * fps;
  const pop = spring({frame: Math.max(0, Math.round(f)), fps, config: {damping: 8, stiffness: 210, mass: 0.55}});
  const maxChars = Math.max(...step.lines.map((l: any) => l.x.length * (l.s ?? 1)));
  const lineSum = step.lines.reduce((a: number, l: any) => a + (l.s ?? 1), 0);
  const baseFs = Math.min(190, (cloud.w * s * 0.88) / (Math.max(maxChars, 3) * 0.5), (cloud.h * s * 0.78) / (lineSum * 0.95));
  const hasEd = step.lines.some((l: any) => l.k === 'ved');
  const bob = Math.sin(T * 5) * 3;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: cloud.cx * s,
          top: cloud.cy * s,
          width: cloud.w * s,
          transform: `translate(-50%, -50%) translateY(${bob}px) scale(${0.35 + 0.65 * pop}) rotate(${(1 - pop) * -9}deg)`,
          textAlign: 'center',
          fontFamily: FONT,
          fontWeight: 800,
          lineHeight: 0.92,
        }}
      >
        {step.lines.map((l: any, i: number) => {
          const fs = baseFs * (l.s ?? 1);
          const col = CLOUD_COLOR[l.k ?? 'n'];
          if (l.k === 'ved') {
            const {base, ed, tail} = splitEd(l.x);
            const edPop = spring({frame: Math.max(0, Math.round(f - 6)), fps, config: {damping: 6, stiffness: 220, mass: 0.5}});
            return (
              <div key={i} style={{fontSize: fs, color: col, whiteSpace: 'nowrap', textShadow: '0 4px 0 rgba(29,43,110,.15)'}}>
                {base}
                <span
                  style={{
                    display: 'inline-block',
                    background: '#22c55e',
                    color: '#fff',
                    borderRadius: fs * 0.22,
                    padding: `0 ${fs * 0.1}px`,
                    marginLeft: 6,
                    transformOrigin: '0% 60%',
                    transform: `scale(${0.4 + 0.6 * edPop}) rotate(${(1 - edPop) * 10}deg)`,
                  }}
                >
                  {ed}
                </span>
                {tail}
              </div>
            );
          }
          return (
            <div key={i} style={{fontSize: fs, color: col, whiteSpace: 'nowrap', textShadow: '0 4px 0 rgba(29,43,110,.15)'}}>
              {l.x}
            </div>
          );
        })}
      </div>
      {hasEd && <Burst T={T} startSec={step.t + 0.15} x={cloud.cx * s} y={cloud.cy * s} r={Math.min(190, cloud.w * s * 0.42)} />}
    </>
  );
};


// ---------- ALL lyrics live inside the white speech cloud ----------
const fitFont = (words: any[], maxW: number, maxH: number) => {
  for (let fs = 190; fs >= 40; fs -= 2) {
    const gap = 0.42 * fs;
    let lines = 1;
    let cur = 0;
    let ok = true;
    for (const w of words) {
      const ww = w.x.length * 0.52 * fs + (w.k === 'ved' ? 0.32 * fs : 0);
      if (ww > maxW) {
        ok = false;
        break;
      }
      if (cur === 0) cur = ww;
      else if (cur + gap + ww <= maxW) cur += gap + ww;
      else {
        lines++;
        cur = ww;
      }
    }
    if (ok && lines * fs * 1.04 <= maxH) return fs;
  }
  return 40;
};

const CWord: React.FC<{w: any; fs: number; T: number; i: number}> = ({w, fs, T, i}) => {
  const {fps} = useVideoConfig();
  const f = (T - w.t) * fps;
  const visible = f >= 0;
  const pop = visible ? spring({frame: Math.round(f), fps, config: {damping: 12, stiffness: 230, mass: 0.55}}) : 0;
  const k = w.k ?? 'n';
  const col = CLOUD_COLOR[k];
  const common: React.CSSProperties = {
    display: 'inline-block',
    margin: `0 ${fs * 0.21}px`,
    whiteSpace: 'nowrap',
    color: col,
    opacity: visible ? 1 : 0,
    textShadow: '0 4px 0 rgba(29,43,110,.14)',
    transform: `translateY(${(1 - pop) * 40}px) scale(${0.3 + 0.7 * pop}) rotate(${(((i * 37) % 7) - 3) * 0.6 * pop}deg)`,
  };
  if (k === 'ved') {
    const {base, ed, tail} = splitEd(w.x);
    const edPop = visible ? spring({frame: Math.max(0, Math.round(f - 4)), fps, config: {damping: 8, stiffness: 220, mass: 0.5}}) : 0;
    return (
      <span style={common}>
        {base}
        <span
          style={{
            display: 'inline-block',
            background: '#22c55e',
            color: '#fff',
            borderRadius: fs * 0.2,
            padding: `0 ${fs * 0.08}px`,
            marginLeft: fs * 0.03,
            transformOrigin: '0% 60%',
            textShadow: 'none',
            transform: `scale(${0.4 + 0.6 * edPop})`,
          }}
        >
          {ed}
        </span>
        {tail}
      </span>
    );
  }
  return <span style={common}>{w.x}</span>;
};

export const CloudLyrics: React.FC<{scene: any; T: number; s: number}> = ({scene, T, s}) => {
  const cloud = scene.cloud;
  let idx = -1;
  scene.lines.forEach((l: any, i: number) => {
    if (T >= l.words[0].t - 0.001) idx = i;
  });
  if (idx < 0) return null;
  const line = scene.lines[idx];
  const maxW = cloud.w * s * 0.78;
  const maxH = cloud.h * s * 0.66;
  const fs = fitFont(line.words, maxW, maxH);
  const beat = beatPulse(T);
  return (
    <div
      style={{
        position: 'absolute',
        left: cloud.cx * s,
        top: cloud.cy * s,
        width: maxW,
        transform: `translate(-50%, -50%) translateY(${Math.sin(T * 4) * 2}px) scale(${1 + 0.015 * beat})`,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignContent: 'center',
        textAlign: 'center',
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: fs,
        lineHeight: 1.02,
      }}
    >
      {line.words.map((w: any, i: number) => (
        <CWord key={`${idx}-${i}`} w={w} fs={fs} T={T} i={i} />
      ))}
    </div>
  );
};

// ---------- one lyric word ----------
const Word: React.FC<{w: any; size: number; T: number; i: number}> = ({w, size, T, i}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const f = (T - w.t) * fps;
  const visible = f >= 0;
  const pop = visible ? spring({frame: Math.round(f), fps, config: {damping: 8, stiffness: 200, mass: 0.55}}) : 0;
  const k = w.k ?? 'n';
  const rot = (((i * 37) % 7) - 3) * 1.1;
  const common: React.CSSProperties = {
    display: 'inline-block',
    margin: '0 18px',
    fontFamily: FONT,
    fontWeight: 800,
    fontSize: size,
    lineHeight: 1.02,
    whiteSpace: 'nowrap',
    ...stroke(Math.max(9, size * 0.1)),
    textShadow: '0 9px 0 rgba(20,30,100,.38)',
    opacity: visible ? 1 : 0,
    transform: `translateY(${(1 - pop) * 60}px) scale(${0.3 + 0.7 * pop}) rotate(${rot * pop}deg)`,
  };
  if (k === 'ved') {
    const {base, ed, tail} = splitEd(w.x);
    const edPop = visible ? spring({frame: Math.max(0, Math.round(f - 4)), fps, config: {damping: 5, stiffness: 210, mass: 0.5}}) : 0;
    return (
      <span style={{...common, color: KIND_COLOR.ved}}>
        {base}
        <span
          style={{
            display: 'inline-block',
            color: '#7dff6b',
            marginLeft: 4,
            transform: `scale(${0.5 + 0.5 * edPop}) translateY(${(1 - edPop) * -24}px)`,
            transformOrigin: '0% 80%',
          }}
        >
          {ed}
        </span>
        {tail}
      </span>
    );
  }
  return <span style={{...common, color: KIND_COLOR[k]}}>{w.x}</span>;
};

export const LyricBlock: React.FC<{scene: any; T: number; top: number; height: number}> = ({scene, T, top, height}) => {
  let idx = -1;
  scene.lines.forEach((l: any, i: number) => {
    if (T >= l.words[0].t - 0.001) idx = i;
  });
  if (idx < 0) return null;
  const line = scene.lines[idx];
  const base = line.size ?? 120;
  const chars = line.words.reduce((a: number, w: any) => a + w.x.length, 0);
  const est = chars * 0.52 * base + line.words.length * 40;
  const size = est > 1720 ? (base * 1720) / est : base;
  return (
    <div
      style={{
        position: 'absolute',
        left: 80,
        width: 1760,
        top,
        height,
        display: 'flex',
        flexWrap: 'wrap',
        alignContent: 'center',
        justifyContent: 'center',
        textAlign: 'center',
      }}
    >
      {line.words.map((w: any, i: number) => (
        <Word key={`${idx}-${i}`} w={w} size={size} T={T} i={i} />
      ))}
    </div>
  );
};

export const Gloss: React.FC<{scene: any; T: number}> = ({scene, T}) => {
  let idx = -1;
  scene.lines.forEach((l: any, i: number) => {
    if (T >= l.words[0].t - 0.001) idx = i;
  });
  if (idx < 0) return null;
  const line = scene.lines[idx];
  if (!line.gloss) return null;
  const fs = (T - line.words[0].t) * 30;
  const o = interpolate(fs, [2, 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 80, width: 1760, bottom: 26, display: 'flex', justifyContent: 'center', opacity: o, transform: `translateY(${(1 - o) * 16}px)`}}>
      <div
        style={{
          fontFamily: VI,
          fontWeight: 700,
          fontSize: 36,
          color: '#fff',
          background: 'rgba(15,25,95,.82)',
          border: '3px solid rgba(255,255,255,.6)',
          borderRadius: 40,
          padding: '8px 36px',
          textAlign: 'center',
          lineHeight: 1.2,
        }}
      >
        {line.gloss}
      </div>
    </div>
  );
};

// ---------- global equalizer from the real audio ----------
export const Equalizer: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const audioData = useAudioData(staticFile('rap.wav'));
  if (!audioData || frame / fps >= 36.3) return null;
  const v = visualizeAudio({fps, frame, audioData, numberOfSamples: 32, optimizeFor: 'speed'});
  const half = v.slice(1, 11);
  const bars = [...half].reverse().concat(half);
  const cols = ['#ff6fae', '#ffa24a', '#ffe14d', '#7dff6b', '#5fd4ff', '#8a7dff'];
  return (
    <div
      style={{
        position: 'absolute',
        right: 36,
        top: 30,
        width: 380,
        height: 84,
        padding: '8px 14px',
        borderRadius: 30,
        background: 'rgba(15,25,95,.55)',
        border: '3px solid rgba(255,255,255,.7)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
      }}
    >
      {bars.map((a, i) => {
        const h = 8 + 56 * Math.min(1, Math.sqrt(a) * 1.9);
        return <div key={i} style={{width: 11, height: h, borderRadius: 6, background: cols[i % cols.length]}} />;
      })}
    </div>
  );
};

// ---------- floating decorations ----------
const Note: React.FC<{c: string; s: number}> = ({c, s}) => (
  <svg width={s} height={s * 1.3} viewBox="0 0 40 52">
    <ellipse cx="13" cy="42" rx="11" ry="8" fill={c} />
    <rect x="21" y="6" width="5" height="36" fill={c} />
    <path d="M26 6 C 38 10 38 22 30 26 C 34 18 30 14 26 14 Z" fill={c} />
  </svg>
);
const Star: React.FC<{c: string; s: number}> = ({c, s}) => (
  <svg width={s} height={s} viewBox="-50 -50 100 100">
    <polygon points="0,-46 13,-14 47,-12 21,9 29,43 0,24 -29,43 -21,9 -47,-12 -13,-14" fill={c} />
  </svg>
);

export const Decor: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const items = Array.from({length: 16}).map((_, i) => {
    const seed = (i * 7919) % 1000;
    return {
      x: ((seed * 13) % 1000) / 1000 * 1.8,
      y: ((seed * 29) % 1000) / 1000,
      s: 36 + (seed % 40),
      sp: 0.4 + (seed % 5) * 0.15,
      type: i % 3,
      c: ['#ffe14d', '#ff6fae', '#7dff6b', '#5fd4ff', '#ffffff'][i % 5],
    };
  });
  return (
    <>
      {items.map((it, i) => {
        const yy = (((it.y + t * 0.04 * it.sp) % 1.1) - 0.05) * 1080;
        const xx = it.x * 1000 + Math.sin(t * it.sp * 2 + i) * 30;
        const rot = Math.sin(t * it.sp + i) * 25;
        return (
          <div key={i} style={{position: 'absolute', left: xx, top: 1080 - yy - 100, opacity: 0.55, transform: `rotate(${rot}deg) scale(${1 + 0.12 * beatPulse(t)})`}}>
            {it.type === 0 ? <Note c={it.c} s={it.s} /> : it.type === 1 ? <Star c={it.c} s={it.s} /> : <div style={{width: it.s * 0.5, height: it.s * 0.5, borderRadius: '50%', border: `6px solid ${it.c}`}} />}
          </div>
        );
      })}
    </>
  );
};

export const Header: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const intro = t < 4.3;
  const pop = popAt(t, intro ? 0.05 : 4.3, {damping: 8, stiffness: 160, mass: 0.7});
  const beat = beatPulse(t);
  return (
    <div style={{position: 'absolute', left: 30, top: 12}}>
      <div
        style={{
          transformOrigin: '0% 50%',
          transform: `scale(${(0.3 + 0.7 * pop) * (1 + 0.025 * beat)}) rotate(${-2 + Math.sin(t * 3) * 0.8}deg)`,
          background: 'linear-gradient(90deg,#ff4fa3,#ff9f43)',
          border: `5px solid #fff`,
          borderRadius: 50,
          padding: '0 34px 4px',
          boxShadow: '0 8px 0 rgba(29,43,110,.45)',
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 54,
          color: '#fff',
          lineHeight: 1.12,
          ...stroke(7),
          textShadow: '0 4px 0 rgba(29,43,110,.5)',
        }}
      >
        {intro ? 'FUNNY RAP' : 'PAST SIMPLE RAP'}
      </div>
    </div>
  );
};

// ---------- colourful animated full-screen background ----------
const PALETTE: [string, string][] = [
  ['#3aa0ff', '#a855f7'],
  ['#ff9a3c', '#ff4fa3'],
  ['#14c8c8', '#4f7cff'],
  ['#ffc94a', '#ff7a59'],
  ['#3ddc84', '#12a8a0'],
  ['#ff6fae', '#ffc83d'],
  ['#3aa0ff', '#12d6b0'],
  ['#a855f7', '#ff4fa3'],
  ['#ffb347', '#ff5f6d'],
  ['#3aa0ff', '#a855f7'],
];
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  let i = scenes.findIndex((s: any) => t >= s.start && t < s.end);
  if (i < 0) i = scenes.length - 1;
  const local = frame - Math.round(scenes[i].start * 30);
  const grad = (k: number, o: number, key: string) => (
    <div
      key={key}
      style={{
        position: 'absolute',
        inset: 0,
        opacity: o,
        background: `linear-gradient(165deg, ${PALETTE[k % PALETTE.length][0]} 0%, ${PALETTE[k % PALETTE.length][1]} 100%)`,
      }}
    />
  );
  const beat = beatPulse(t);
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#2a5bd7'}}>
      {i > 0 && grad(i - 1, 1, 'prev')}
      {grad(i, i > 0 ? Math.min(1, local / 6) : 1, 'cur')}
      {/* sunburst rays */}
      <div
        style={{
          position: 'absolute',
          left: -480,
          top: -900,
          width: 2880,
          height: 2880,
          background: 'repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,.16) 0deg 9deg, rgba(255,255,255,0) 9deg 18deg)',
          transform: `rotate(${t * 6}deg) scale(${1 + 0.02 * beat})`,
        }}
      />
      {/* halftone dots */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.22,
          backgroundImage: 'radial-gradient(circle, #ffffff 4px, transparent 5px)',
          backgroundSize: '64px 64px',
          backgroundPosition: `${(t * 14) % 64}px ${(t * 14) % 64}px`,
        }}
      />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(20,30,120,.25) 0%, rgba(20,30,120,0) 22%, rgba(20,30,120,0) 62%, rgba(20,30,120,.4) 100%)'}} />
    </div>
  );
};

// ---------- scene-change flash + colour stripe ----------
export const Transition: React.FC = () => {
  const frame = useCurrentFrame();
  const starts = scenes.slice(1).filter((s: any) => !s.noCut).map((s: any) => Math.round(s.start * 30));
  const cols = ['#ff4fa3', '#ffd93b', '#35d0ff', '#7dff6b'];
  let out: React.ReactNode = null;
  starts.forEach((fs: number, k: number) => {
    const f = frame - fs;
    if (f < -3 || f > 10) return;
    const flash = interpolate(f, [0, 2, 9], [0.0, 0.7, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    const x = interpolate(f, [-3, 9], [-700, 2700], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    out = (
      <>
        <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: flash}} />
        <div style={{position: 'absolute', left: x - 220, top: -600, width: 440, height: 2400, background: cols[k % cols.length], transform: 'rotate(18deg)', opacity: 0.85}} />
      </>
    );
  });
  return <>{out}</>;
};
