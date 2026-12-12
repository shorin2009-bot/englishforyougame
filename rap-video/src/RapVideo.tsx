import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {W, beatPulse, scenes} from './data';
import {Background, Burst, CloudLyrics, Decor, Equalizer, Header, Transition} from './parts';

const S = W / 1672; // image px -> screen px (full-bleed 16:9)

// A photo that pops in over the illustration (review part), positioned in image px
const Panel: React.FC<{p: any; T: number}> = ({p, T}) => {
  const {fps} = useVideoConfig();
  const f = (T - p.t) * fps;
  if (f < -1) return null;
  const pop = f < 0 ? 0 : spring({frame: Math.round(f), fps, config: {damping: 8, stiffness: 170, mass: 0.7}});
  const [x0, y0, x1, y1] = p.box;
  const left = x0 * S;
  const top = y0 * S;
  const w = (x1 - x0) * S;
  const h = (y1 - y0) * S;
  const tilt = p.box[0] < 800 ? -5 : 5;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left,
          top,
          width: w,
          height: h,
          borderRadius: 40,
          border: '9px solid #fff',
          overflow: 'hidden',
          background: '#fff',
          boxShadow: '0 14px 0 rgba(29,43,110,.4)',
          transform: `scale(${0.15 + 0.85 * pop}) rotate(${(1 - pop) * tilt}deg)`,
        }}
      >
        <Img src={staticFile(`panels/${p.key}.png`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>
      <Burst T={T} startSec={p.t + 0.05} x={left + w / 2} y={top + h / 2} r={Math.min(w, h) * 0.7} />
    </>
  );
};

const PictureScene: React.FC<{scene: any}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const T = scene.start + frame / fps;
  const dur = (scene.end - scene.start) * fps;
  const enter = scene.noCut ? 1 : spring({frame, fps, config: {damping: 12, stiffness: 140, mass: 0.7}});
  const beat = beatPulse(T);
  const zoom = interpolate(frame, [0, dur], scene.zoom, {extrapolateRight: 'clamp'}) * (1 + 0.006 * beat);

  return (
    <AbsoluteFill style={{overflow: 'hidden', transform: `scale(${1.07 - 0.07 * enter})`}}>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: `${scene.origin[0]}% ${scene.origin[1]}%`}}>
        <Img src={staticFile(`img/${scene.img}.webp`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        {scene.panels?.map((p: any) => <Panel key={p.key} p={p} T={T} />)}
        <CloudLyrics scene={scene} T={T} />
      </div>
    </AbsoluteFill>
  );
};

export const RapVideo: React.FC = () => {
  const {fps} = useVideoConfig();
  const starts = scenes.map((s: any) => Math.round(s.start * fps));
  const sfx: {t: number; file: string; vol: number}[] = [];
  scenes.forEach((s: any, i: number) => {
    if (i > 0 && !s.noCut) sfx.push({t: s.start - 0.1, file: 'whoosh', vol: 0.32});
    s.panels?.forEach((p: any) => sfx.push({t: p.t, file: 'pop', vol: 0.5}));
  });
  const endScene = scenes[scenes.length - 1];
  sfx.push({t: endScene.lines[0].words[0].t, file: 'ding', vol: 0.4});

  return (
    <AbsoluteFill style={{background: '#16286b'}}>
      <Audio src={staticFile('rap.wav')} />
      {sfx.map((e, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(e.t * fps))} durationInFrames={40}>
          <Audio src={staticFile(`sfx/${e.file}.wav`)} volume={e.vol} />
        </Sequence>
      ))}
      <Background />
      <Decor />
      {scenes.map((s: any, i: number) => {
        const from = starts[i];
        const end = i < scenes.length - 1 ? starts[i + 1] : Math.round(s.end * fps);
        return (
          <Sequence key={s.id} from={from} durationInFrames={Math.max(1, end - from)}>
            <PictureScene scene={s} />
          </Sequence>
        );
      })}
      <Header />
      <Equalizer />
      <Transition />
    </AbsoluteFill>
  );
};
