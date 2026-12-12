import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {BEAT, NAVY, beatPulse, scenes} from './data';
import {Background, Burst, CloudText, Decor, Equalizer, Gloss, Header, LyricBlock, Transition, VI, popAt} from './parts';

const CARD = {x: 20, y: 330, w: 1040, h: 592};
const INNER_W = 1024; // card inner width
const S = INNER_W / 1672; // image px -> screen px inside the card

// ---------------------------------------------------------------------------
// Normal scene: picture card with text in the cloud + lyric words below
// ---------------------------------------------------------------------------
const PictureScene: React.FC<{scene: any}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const T = scene.start + frame / fps;
  const dur = (scene.end - scene.start) * fps;
  const enter = spring({frame, fps, config: {damping: 11, stiffness: 150, mass: 0.7}});
  const beat = beatPulse(T);
  const zoom = interpolate(frame, [0, dur], scene.zoom, {extrapolateRight: 'clamp'});
  const isEnd = scene.type === 'end';

  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: CARD.x,
          top: CARD.y,
          width: CARD.w,
          height: CARD.h,
          borderRadius: 48,
          background: '#fff',
          padding: 8,
          boxShadow: '0 26px 60px rgba(8,20,90,.5), 0 0 0 7px rgba(255,255,255,.3)',
          transform: `scale(${(0.86 + 0.14 * enter) * (1 + 0.012 * beat)}) translateY(${(1 - enter) * 90}px) rotate(${(1 - enter) * -2.5}deg)`,
          opacity: Math.min(1, frame / 3 + 0.2),
        }}
      >
        <div style={{position: 'relative', width: INNER_W, height: 576, borderRadius: 40, overflow: 'hidden'}}>
          <div style={{position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: `${scene.origin[0]}% ${scene.origin[1]}%`}}>
            <Img src={staticFile(`img/${scene.img}.webp`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            <CloudText cloud={scene.cloud} T={T} s={S} />
          </div>
        </div>
      </div>

      <LyricBlock scene={scene} T={T} top={isEnd ? 1010 : 1018} height={isEnd ? 230 : 372} />
      {!isEnd && <Gloss scene={scene} T={T} />}
      {isEnd && <ChannelCard T={T} />}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Closing channel card
// ---------------------------------------------------------------------------
const ChannelCard: React.FC<{T: number}> = ({T}) => {
  const pop = popAt(T, 38.15, {damping: 9, stiffness: 150, mass: 0.7});
  const beat = beatPulse(T);
  return (
    <div style={{position: 'absolute', left: 60, width: 860, top: 1262, display: 'flex', justifyContent: 'center'}}>
      <div
        style={{
          opacity: pop > 0 ? 1 : 0,
          transform: `scale(${(0.3 + 0.7 * pop) * (1 + 0.02 * beat)})`,
          background: 'linear-gradient(135deg,#ffffff,#e8f4ff)',
          border: '6px solid #ff4fa3',
          borderRadius: 44,
          padding: '20px 44px 22px',
          textAlign: 'center',
          boxShadow: '0 14px 0 rgba(29,43,110,.45)',
        }}
      >
        <div style={{fontFamily: VI, fontWeight: 700, fontSize: 28, color: '#ff4fa3', letterSpacing: 2}}>KÊNH TIKTOK</div>
        <div style={{fontFamily: "'Baloo 2'", fontWeight: 800, fontSize: 56, color: NAVY, lineHeight: 1.1}}>Cô giáo tiếng Anh thích A.I</div>
        <div style={{fontFamily: VI, fontWeight: 700, fontSize: 32, color: '#1e88e5', marginTop: 4}}>Theo dõi để học thêm nhé!</div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2x2 photo grid: each photo pops in on the word that is sung
// ---------------------------------------------------------------------------
const CELL_POS = [
  {x: 25, y: 330},
  {x: 555, y: 330},
  {x: 25, y: 790},
  {x: 555, y: 790},
];
const CELL_W = 500;
const CELL_H = 440;

const GridCell: React.FC<{cell: any; pos: {x: number; y: number}; i: number; T: number}> = ({cell, pos, i, T}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const f = (T - cell.t) * fps;
  const pop = f < 0 ? 0 : spring({frame: Math.round(f), fps, config: {damping: 8, stiffness: 170, mass: 0.7}});
  const fe = (T - cell.tEd) * fps;
  const edPop = fe < 0 ? 0 : spring({frame: Math.round(fe), fps, config: {damping: 6, stiffness: 210, mass: 0.5}});
  const hit = Math.exp(-Math.max(0, fe) * 0.12) * (fe >= 0 ? 1 : 0);
  if (f < -1) return null;
  const tilt = (i % 2 ? 1 : -1) * 5;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: pos.x,
          top: pos.y,
          width: CELL_W,
          height: CELL_H,
          borderRadius: 44,
          border: '9px solid #fff',
          overflow: 'hidden',
          boxShadow: '0 18px 0 rgba(29,43,110,.45)',
          background: '#fff',
          transform: `scale(${(0.15 + 0.85 * pop) * (1 + 0.035 * hit)}) rotate(${(1 - pop) * tilt}deg)`,
        }}
      >
        <Img src={staticFile(`panels/${cell.key}.png`)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 14,
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              background: 'rgba(255,255,255,.96)',
              border: `4px solid ${NAVY}`,
              borderRadius: 36,
              padding: '0 18px 3px',
              fontFamily: "'Baloo 2'",
              fontWeight: 800,
              fontSize: 46,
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
                <span
                  style={{
                    display: 'inline-block',
                    background: '#22c55e',
                    color: '#fff',
                    borderRadius: 14,
                    padding: '0 10px',
                    marginLeft: 6,
                    transformOrigin: '0% 60%',
                    transform: `scale(${0.3 + 0.7 * edPop})`,
                  }}
                >
                  ed
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
      <Burst T={T} startSec={cell.t + 0.05} x={pos.x + CELL_W / 2} y={pos.y + CELL_H / 2} r={260} />
      {fe >= 0 && fe < 22 && <Burst T={T} startSec={cell.tEd} x={pos.x + CELL_W / 2} y={pos.y + CELL_H - 50} r={130} />}
    </>
  );
};

const GridScene: React.FC<{scene: any}> = ({scene}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const T = scene.start + frame / fps;
  const stamp = popAt(T, scene.cells[0].tEd, {damping: 7, stiffness: 160, mass: 0.7});
  const beat = beatPulse(T);
  return (
    <AbsoluteFill>
      {scene.cells.map((c: any, i: number) => (
        <GridCell key={c.key} cell={c} pos={CELL_POS[i]} i={i} T={T} />
      ))}
      {/* rule reminder */}
      <div style={{position: 'absolute', left: 50, width: 880, top: 1270, display: 'flex', justifyContent: 'center'}}>
        <div
          style={{
            opacity: stamp > 0 ? 1 : 0,
            transform: `scale(${(0.3 + 0.7 * stamp) * (1 + 0.03 * beat)})`,
            fontFamily: "'Baloo 2'",
            fontWeight: 800,
            fontSize: 96,
            lineHeight: 1.05,
            color: '#fff',
            WebkitTextStroke: `10px ${NAVY}`,
            paintOrder: 'stroke fill',
            textShadow: '0 8px 0 rgba(20,30,100,.4)',
          }}
        >
          V + <span style={{color: '#7dff6b'}}>ed</span> = <span style={{color: '#ffe14d'}}>quá khứ</span>
        </div>
      </div>
      <div style={{position: 'absolute', left: 50, width: 880, bottom: 1920 - 1478, display: 'flex', justifyContent: 'center', opacity: stamp}}>
        <div
          style={{
            fontFamily: VI,
            fontWeight: 700,
            fontSize: 36,
            color: '#fff',
            background: 'rgba(15,25,95,.78)',
            border: '3px solid rgba(255,255,255,.55)',
            borderRadius: 40,
            padding: '12px 30px',
            textAlign: 'center',
          }}
        >
          Động từ có quy tắc + ed → quá khứ đơn
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
export const RapVideo: React.FC = () => {
  const frame = useCurrentFrame();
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
      <Header />
      <Equalizer />
      {scenes.map((s: any, i: number) => {
        const from = starts[i];
        const end = i < scenes.length - 1 ? starts[i + 1] : Math.round(s.end * fps);
        return (
          <Sequence key={s.id} from={from} durationInFrames={Math.max(1, end - from)}>
            {s.type === 'grid' ? <GridScene scene={s} /> : <PictureScene scene={s} />}
          </Sequence>
        );
      })}
      <Transition />
    </AbsoluteFill>
  );
};
