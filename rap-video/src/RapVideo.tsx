import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {NAVY, W, beatPulse, scenes} from './data';
import {Background, Burst, CloudText, Decor, Equalizer, Gloss, Header, LyricBlock, Transition, VI, popAt} from './parts';

const S = W / 1672; // image px -> screen px (full-bleed 16:9)

// ---------------------------------------------------------------------------
// Picture scene: full-bleed illustration, key word in the cloud, lyrics below
// ---------------------------------------------------------------------------
const PictureScene: React.FC<{scene: any}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const T = scene.start + frame / fps;
  const dur = (scene.end - scene.start) * fps;
  const enter = spring({frame, fps, config: {damping: 12, stiffness: 140, mass: 0.7}});
  const beat = beatPulse(T);
  const zoom = interpolate(frame, [0, dur], scene.zoom, {extrapolateRight: 'clamp'}) * (1 + 0.006 * beat);
  const isEnd = scene.type === 'end';

  return (
    <AbsoluteFill style={{overflow: 'hidden', transform: `scale(${1.07 - 0.07 * enter})`}}>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: `${scene.origin[0]}% ${scene.origin[1]}%`}}>
        <Img src={staticFile(`img/${scene.img}.webp`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        <CloudText cloud={scene.cloud} T={T} s={S} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 380, background: 'linear-gradient(180deg, rgba(15,25,95,0) 0%, rgba(15,25,95,.72) 100%)'}} />
      {!isEnd && <LyricBlock scene={scene} T={T} top={770} height={215} />}
      {!isEnd && <Gloss scene={scene} T={T} />}
      {isEnd && <ChannelCard T={T} />}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
const ChannelCard: React.FC<{T: number}> = ({T}) => {
  const pop = popAt(T, 38.15, {damping: 9, stiffness: 150, mass: 0.7});
  const beat = beatPulse(T);
  return (
    <div style={{position: 'absolute', left: 0, width: W, top: 835, display: 'flex', justifyContent: 'center'}}>
      <div
        style={{
          opacity: pop > 0 ? 1 : 0,
          transform: `scale(${(0.3 + 0.7 * pop) * (1 + 0.02 * beat)})`,
          background: 'linear-gradient(135deg,#ffffff,#e8f4ff)',
          border: '6px solid #ff4fa3',
          borderRadius: 44,
          padding: '12px 60px 16px',
          textAlign: 'center',
          boxShadow: '0 12px 0 rgba(29,43,110,.45)',
        }}
      >
        <div style={{fontFamily: VI, fontWeight: 700, fontSize: 24, color: '#ff4fa3', letterSpacing: 3}}>KÊNH TIKTOK</div>
        <div style={{fontFamily: "'Baloo 2'", fontWeight: 800, fontSize: 64, color: NAVY, lineHeight: 1.05}}>Cô giáo tiếng Anh thích A.I</div>
        <div style={{fontFamily: VI, fontWeight: 700, fontSize: 30, color: '#1e88e5'}}>Theo dõi để học thêm nhé!</div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Four photos in a row: each pops in on the word that is sung
// ---------------------------------------------------------------------------
const CELL_W = 440;
const CELL_H = 430;
const CELL_Y = 205;
const cellX = (i: number) => 45 + i * (CELL_W + 30);

const GridCell: React.FC<{cell: any; i: number; T: number}> = ({cell, i, T}) => {
  const {fps} = useVideoConfig();
  const f = (T - cell.t) * fps;
  const pop = f < 0 ? 0 : spring({frame: Math.round(f), fps, config: {damping: 8, stiffness: 170, mass: 0.7}});
  const fe = (T - cell.tEd) * fps;
  const edPop = fe < 0 ? 0 : spring({frame: Math.round(fe), fps, config: {damping: 6, stiffness: 210, mass: 0.5}});
  const hit = fe >= 0 ? Math.exp(-fe * 0.12) : 0;
  if (f < -1) return null;
  const x = cellX(i);
  const tilt = (i % 2 ? 1 : -1) * 5;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: x,
          top: CELL_Y,
          width: CELL_W,
          height: CELL_H,
          borderRadius: 40,
          border: '9px solid #fff',
          overflow: 'hidden',
          boxShadow: '0 16px 0 rgba(29,43,110,.45)',
          background: '#fff',
          transform: `scale(${(0.15 + 0.85 * pop) * (1 + 0.035 * hit)}) rotate(${(1 - pop) * tilt}deg)`,
        }}
      >
        <Img src={staticFile(`panels/${cell.key}.png`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 12, display: 'flex', justifyContent: 'center'}}>
          <div
            style={{
              background: 'rgba(255,255,255,.96)',
              border: `4px solid ${NAVY}`,
              borderRadius: 34,
              padding: '0 16px 3px',
              fontFamily: "'Baloo 2'",
              fontWeight: 800,
              fontSize: 44,
              lineHeight: 1.12,
              color: '#1e88e5',
              whiteSpace: 'nowrap',
            }}
          >
            {cell.base}
            {fe >= 0 && (
              <span style={{color: '#ff3d81'}}>
                <span style={{color: NAVY}}> → </span>
                {cell.ed.slice(0, -2)}
                <span style={{display: 'inline-block', background: '#22c55e', color: '#fff', borderRadius: 12, padding: '0 8px', marginLeft: 5, transformOrigin: '0% 60%', transform: `scale(${0.3 + 0.7 * edPop})`}}>
                  ed
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
      <Burst T={T} startSec={cell.t + 0.05} x={x + CELL_W / 2} y={CELL_Y + CELL_H / 2} r={250} />
      {fe >= 0 && fe < 22 && <Burst T={T} startSec={cell.tEd} x={x + CELL_W / 2} y={CELL_Y + CELL_H - 40} r={130} />}
    </>
  );
};

const GridScene: React.FC<{scene: any}> = ({scene}) => {
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  const T = scene.start + frame / fps;
  const stamp = popAt(T, scene.cells[0].tEd, {damping: 7, stiffness: 160, mass: 0.7});
  const beat = beatPulse(T);
  return (
    <AbsoluteFill>
      {scene.cells.map((c: any, i: number) => (
        <GridCell key={c.key} cell={c} i={i} T={T} />
      ))}
      <div style={{position: 'absolute', left: 0, width: W, top: 705, display: 'flex', justifyContent: 'center'}}>
        <div
          style={{
            opacity: stamp > 0 ? 1 : 0,
            transform: `scale(${(0.3 + 0.7 * stamp) * (1 + 0.03 * beat)})`,
            fontFamily: "'Baloo 2'",
            fontWeight: 800,
            fontSize: 130,
            lineHeight: 1.05,
            color: '#fff',
            WebkitTextStroke: `11px ${NAVY}`,
            paintOrder: 'stroke fill',
            textShadow: '0 8px 0 rgba(20,30,100,.4)',
          }}
        >
          V + <span style={{color: '#7dff6b'}}>ed</span> = <span style={{color: '#ffe14d'}}>quá khứ</span>
        </div>
      </div>
      <div style={{position: 'absolute', left: 80, width: 1760, bottom: 36, display: 'flex', justifyContent: 'center', opacity: stamp}}>
        <div style={{fontFamily: VI, fontWeight: 700, fontSize: 38, color: '#fff', background: 'rgba(15,25,95,.8)', border: '3px solid rgba(255,255,255,.6)', borderRadius: 40, padding: '8px 40px'}}>
          Động từ có quy tắc + ed → quá khứ đơn
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
export const RapVideo: React.FC = () => {
  const {fps} = useVideoConfig();
  const starts = scenes.map((s: any) => Math.round(s.start * fps));
  const sfx: {t: number; file: string; vol: number}[] = [];
  scenes.forEach((s: any, i: number) => {
    if (i > 0) sfx.push({t: s.start - 0.1, file: 'whoosh', vol: 0.32});
    if (s.type === 'grid') s.cells.forEach((c: any) => sfx.push({t: c.t, file: 'pop', vol: 0.5}));
  });
  sfx.push({t: 36.36, file: 'ding', vol: 0.4});
  sfx.push({t: 38.15, file: 'ding', vol: 0.35});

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
            {s.type === 'grid' ? <GridScene scene={s} /> : <PictureScene scene={s} />}
          </Sequence>
        );
      })}
      <Header />
      <Equalizer />
      <Transition />
    </AbsoluteFill>
  );
};
