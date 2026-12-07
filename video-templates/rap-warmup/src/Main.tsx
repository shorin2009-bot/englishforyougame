import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { AUDIO_END, BUBBLE, FPS, PAL, RECAP, SCENES, Scene, TOTAL_SEC, Word } from './data';
import { loadFonts } from './fonts';
import { LyricBlock, MicIcon, NAVY, Pill, Rays, Sparkles, StickerText, beatPulse, sp } from './Lyric';

type Layout = 'land' | 'port';
const ROUND2_T = 36.96;

const sceneAt = (t: number) => SCENES.find((s) => t >= s.start && t < s.end) ?? SCENES[SCENES.length - 1];

// ---------------- number circles ----------------
const NumberRow: React.FC<{ t: number; times: number[]; k: number; boomAt?: number }> = ({ t, times, k, boomAt }) => {
  const pals = [PAL.pink, PAL.yellow, PAL.blue];
  const boom = boomAt !== undefined && t >= boomAt ? Math.exp(-(t - boomAt) * 7) : 0;
  return (
    <div style={{ display: 'flex', gap: 40 * k, position: 'relative' }}>
      {boomAt !== undefined ? (
        <div style={{ position: 'absolute', left: '50%', top: '50%' }}>
          <Rays t={t} t0={boomAt} color={PAL.yellow.glow} r={560 * k} />
          <Sparkles t={t} t0={boomAt} colors={['#FFD93D', '#FF5FA2', '#3FA9FF', '#fff']} spread={460 * k} seed={3} />
        </div>
      ) : null}
      {times.map((t0, i) => {
        const s = sp(t, t0 - 0.04, { damping: 8, stiffness: 220 });
        const bp = t >= t0 ? beatPulse(t) : 0;
        const size = 220 * k;
        return (
          <div
            key={i}
            style={{
              width: size,
              height: size,
              borderRadius: '50%',
              background: `radial-gradient(circle at 35% 30%, ${pals[i].top}, ${pals[i].bottom})`,
              border: `${8 * k}px solid ${NAVY}`,
              boxShadow: `0 ${12 * k}px 0 ${NAVY}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: t < t0 - 0.04 ? 0 : 1,
              transform: `translateY(${-boom * 50 * (i % 2 ? 0.6 : 1)}px) scale(${s * (1 + 0.05 * bp + 0.1 * boom)}) rotate(${(1 - s) * 120 + (i - 1) * 6}deg)`,
            }}
          >
            <span
              style={{
                fontFamily: '"Baloo 2"',
                fontWeight: 800,
                fontSize: 170 * k,
                color: 'white',
                WebkitTextStroke: `${7 * k}px ${NAVY}`,
                paintOrder: 'stroke fill',
                lineHeight: 1,
                paddingTop: 22 * k,
              }}
            >
              {i + 1}
            </span>
          </div>
        );
      })}
    </div>
  );
};

const RecapChips: React.FC<{ t: number; t0: number; k: number }> = ({ t, t0, k }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: `${18 * k}px ${20 * k}px`, width: 860 * k }}>
    {RECAP.map((r, i) => {
      const st = t0 + i * 0.13;
      const s = sp(t, st, { damping: 9, stiffness: 220 });
      const bob = t > st ? Math.sin((t - st) * 5 + i) * 5 * k : 0;
      return (
        <div
          key={r.t}
          style={{
            opacity: t < st ? 0 : 1,
            transform: `translateY(${bob}px) scale(${s}) rotate(${(i % 2 ? 3 : -3) + (1 - s) * 40}deg)`,
            background: `linear-gradient(180deg, ${r.p.top}, ${r.p.bottom})`,
            border: `${5 * k}px solid ${NAVY}`,
            boxShadow: `0 ${7 * k}px 0 ${NAVY}`,
            borderRadius: 999,
            padding: `${4 * k}px ${28 * k}px ${0}px`,
            fontFamily: '"Baloo 2"',
            fontWeight: 800,
            fontSize: 60 * k,
            color: 'white',
            WebkitTextStroke: `${3 * k}px ${NAVY}`,
            paintOrder: 'stroke fill',
          }}
        >
          {r.t}
        </div>
      );
    })}
  </div>
);

const w = (text: string, t: number[], size: Word['size'], key = false): Word => ({ text, t, size, key });

// ---------------- scene text ----------------
const SceneText: React.FC<{ scene: Scene; t: number; k: number; maxW: number; compact?: boolean }> = ({ scene, t, k, maxW, compact }) => {
  const center: React.CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 0,
    transform: 'translate(-50%, -50%)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  };
  const pillTop: React.CSSProperties = { position: 'absolute', left: 0, top: -300 * k, transform: 'translate(-50%, -50%)' };
  const round2Pill =
    scene.round2 || scene.kind === 'onemore' ? (
      <div style={pillTop}>
        <Pill text="ROUND 2 · FASTER!" t={t} t0={ROUND2_T} k={k} bg="#FF4F6E" icon="fire" />
      </div>
    ) : null;

  if (scene.kind === 'intro') {
    return (
      <>
        {compact ? null : (
          <div style={pillTop}>
            <Pill text="RAP WARM-UP" t={t} t0={0.02} k={k * 1.15} bg="#3FA9FF" icon="mic" />
          </div>
        )}
        {t < 1.86 ? (
          <div style={center}>
            <LyricBlock
              t={t}
              k={k}
              maxW={maxW}
              pal={PAL.pink}
              exitAt={1.72}
              rows={[[w('Are', [0.0], 'md'), w('you', [0.4], 'md'), w('ready?', [0.52], 'md')], [w('YES!', [1.16], 'xl', true)]]}
            />
          </div>
        ) : null}
        {t >= 1.7 ? (
          <div style={center}>
            <LyricBlock
              t={t}
              k={k}
              maxW={maxW}
              pal={PAL.orange}
              rows={[[w('HERE', [1.74, 2.58], 'lg', true), w('WE', [1.98, 2.78], 'lg', true)], [w('GO!', [2.08, 3.04], 'xl', true)]]}
            />
          </div>
        ) : null}
      </>
    );
  }
  if (scene.kind === 'count') {
    return (
      <div style={center}>
        <NumberRow t={t} times={[3.6, 3.98, 4.4]} k={k} boomAt={4.94} />
      </div>
    );
  }
  if (scene.kind === 'onemore') {
    return (
      <>
        {round2Pill}
        {t < 36.3 ? (
          <div style={center}>
            <LyricBlock
              t={t}
              k={k}
              maxW={maxW}
              pal={PAL.purple}
              exitAt={36.12}
              badge={false}
              rows={[[w('ONE', [35.46], 'lg', true), w('MORE', [35.58], 'lg', true)], [w('TIME!', [35.7], 'xl', true)]]}
            />
          </div>
        ) : null}
        {t >= 36.1 ? (
          <div style={center}>
            <NumberRow t={t} times={[36.2, 36.66, 36.96]} k={k} boomAt={36.96} />
          </div>
        ) : null}
      </>
    );
  }
  if (scene.kind === 'finale') {
    const up = compact ? 0 : interpolate(sp(t, 54.45, { damping: 14 }), [0, 1], [0, -150 * k]);
    return (
      <>
        <div style={{ ...center, transform: `translate(-50%, calc(-50% + ${up}px))` }}>
          <LyricBlock
            t={t}
            k={k}
            maxW={maxW}
            exitAt={compact ? 54.36 : undefined}
            pal={PAL.yellow}
            rows={[[w('GREAT', [53.66], 'lg', true)], [w('JOB!', [53.86], 'xl', true)]]}
          />
        </div>
        <div style={{ ...center, transform: compact ? 'translate(-50%, -50%)' : `translate(-50%, ${120 * k}px)` }}>
          <RecapChips t={t} t0={54.5} k={compact ? k * 1.15 : k} />
        </div>
      </>
    );
  }
  return (
    <>
      {round2Pill}
      <div style={center}>
        <LyricBlock t={t} k={k} maxW={maxW} pal={scene.pal} vi={scene.vi} rows={scene.rows} />
      </div>
    </>
  );
};

// ---------------- transitions ----------------
const STRIPE_TS = SCENES.filter((s, i) => i > 0 && !s.round2 && s.kind !== 'finale').map((s) => s.start);
const FLASH_TS = SCENES.filter((s) => s.round2 || s.kind === 'finale').map((s) => s.start);

const StripeWipe: React.FC<{ t: number; W: number; H: number }> = ({ t, W, H }) => {
  const T = STRIPE_TS.find((x) => t >= x - 0.18 && t <= x + 0.18);
  if (T === undefined) return null;
  const p = (t - (T - 0.18)) / 0.36;
  const left = interpolate(p, [0, 1], [W, -1.8 * W]);
  const cols = ['#FFD93D', '#FF5FA2', '#3FA9FF'];
  return (
    <AbsoluteFill style={{ overflow: 'hidden', pointerEvents: 'none' }}>
      {cols.map((c, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            top: -H * 0.2,
            height: H * 1.4,
            left: left + i * 0.45 * W,
            width: 0.7 * W,
            background: c,
            transform: 'skewX(-14deg)',
            borderLeft: `10px solid ${NAVY}`,
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

const Flash: React.FC<{ t: number }> = ({ t }) => {
  const T = FLASH_TS.filter((x) => t >= x).pop();
  if (T === undefined || t - T > 0.25) return null;
  const op = interpolate(t - T, [0, 0.25], [0.7, 0]);
  return <AbsoluteFill style={{ background: 'white', opacity: op }} />;
};

// ---------------- confetti ----------------
const Confetti: React.FC<{ t: number; t0: number; W: number; H: number }> = ({ t, t0, W, H }) => {
  if (t < t0) return null;
  const cols = ['#FFD93D', '#FF5FA2', '#3FA9FF', '#3ED28A', '#A26BFF', '#FF7A1A'];
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {Array.from({ length: 150 }).map((_, i) => {
        const d = t - t0 - random('d' + i) * 1.2;
        if (d < 0) return null;
        const x0 = random('x' + i) * W;
        const vy = 380 + random('v' + i) * 420;
        const y = -60 + d * vy + d * d * 60;
        if (y > H + 60) return null;
        const x = x0 + Math.sin(d * (2 + random('f' + i) * 3) + i) * 60;
        const rot = d * (200 + random('r' + i) * 400);
        const sz = 16 + random('s' + i) * 18;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: sz,
              height: sz * 0.55,
              background: cols[i % cols.length],
              borderRadius: i % 3 === 0 ? '50%' : 3,
              transform: `rotate(${rot}deg) rotateX(${rot * 1.3}deg)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// ---------------- end card ----------------
const END_T = 56.0;
const EndCard: React.FC<{ t: number; layout: Layout }> = ({ t, layout }) => {
  if (t < END_T) return null;
  const k = layout === 'land' ? 1 : 0.86;
  const s = sp(t, END_T, { damping: 11, stiffness: 160 });
  const dim = interpolate(t - END_T, [0, 0.3], [0, 0.45], { extrapolateRight: 'clamp' });
  const s2 = sp(t, END_T + 0.35, { damping: 10 });
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: NAVY, opacity: dim }} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingRight: layout === 'port' ? 60 : 0 }}>
        <div
          style={{
            transform: `scale(${s}) rotate(${(1 - s) * -10}deg)`,
            background: 'white',
            border: `${12 * k}px solid #FFD93D`,
            borderRadius: 70 * k,
            boxShadow: `0 ${18 * k}px 0 ${NAVY}`,
            padding: `${50 * k}px ${80 * k}px ${56 * k}px`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12 * k,
            position: 'relative',
          }}
        >
          <div style={{ position: 'absolute', left: '50%', top: '50%' }}>
            <Sparkles t={t} t0={END_T + 0.1} colors={['#FFD93D', '#FF5FA2', '#3FA9FF']} spread={520 * k} seed={5} />
          </div>
          <MicIcon size={120 * k} />
          <StickerText text="Cô giáo tiếng Anh" size={112 * k} pal={PAL.pink} />
          <StickerText text="thích A.I" size={150 * k} pal={PAL.blue} style={{ marginTop: 6 * k }} />
          <div
            style={{
              marginTop: 26 * k,
              transform: `scale(${s2})`,
              background: NAVY,
              color: 'white',
              borderRadius: 999,
              padding: `${12 * k}px ${40 * k}px`,
              fontFamily: '"Be Vietnam Pro"',
              fontWeight: 800,
              fontSize: 44 * k,
              whiteSpace: 'nowrap',
            }}
          >
            Follow để học tiếng Anh qua rap nhé! <span style={{ color: '#FF5FA2' }}>♥</span>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------- audio ----------------
const SFX: React.FC = () => {
  const at = (sec: number) => Math.max(0, Math.round(sec * FPS));
  return (
    <>
      <Audio src={staticFile('rap.mp3')} />
      {STRIPE_TS.map((T, i) => (
        <Sequence key={'w' + i} from={at(T - 0.2)} durationInFrames={20}>
          <Audio src={staticFile('sfx/whoosh.wav')} volume={0.22} />
        </Sequence>
      ))}
      <Sequence from={at(1.14)} durationInFrames={20}>
        <Audio src={staticFile('sfx/boom.wav')} volume={0.35} />
      </Sequence>
      <Sequence from={at(4.92)} durationInFrames={20}>
        <Audio src={staticFile('sfx/boom.wav')} volume={0.25} />
      </Sequence>
      <Sequence from={at(36.94)} durationInFrames={20}>
        <Audio src={staticFile('sfx/boom.wav')} volume={0.3} />
      </Sequence>
      <Sequence from={at(53.64)} durationInFrames={20}>
        <Audio src={staticFile('sfx/boom.wav')} volume={0.35} />
      </Sequence>
      <Sequence from={at(54.5)} durationInFrames={25}>
        <Audio src={staticFile('sfx/sparkle.wav')} volume={0.4} />
      </Sequence>
    </>
  );
};

// ---------------- image layer ----------------
const imgScale = (scene: Scene, t: number) => {
  const prog = (t - scene.start) / (scene.end - scene.start);
  let s = 1.0 + 0.04 * prog + 0.012 * beatPulse(t);
  if (scene.round2 || scene.kind === 'finale') s += 0.1 * (1 - sp(t, scene.start, { damping: 14, stiffness: 120 }));
  return s;
};

const useFonts = () => {
  const [handle] = useState(() => delayRender('fonts'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    loadFonts().then(() => setReady(true));
  }, []);
  useEffect(() => {
    if (ready) continueRender(handle);
  }, [ready, handle]);
  return ready;
};

const ProgressBar: React.FC<{ t: number; W: number }> = ({ t, W }) => {
  const p = Math.min(1, t / AUDIO_END);
  return (
    <div style={{ position: 'absolute', left: 0, bottom: 0, width: W, height: 14, background: 'rgba(29,43,107,0.25)' }}>
      <div
        style={{
          width: W * p,
          height: '100%',
          background: 'linear-gradient(90deg,#FFD93D,#FF5FA2,#3FA9FF,#3ED28A)',
          backgroundSize: `${W}px 100%`,
        }}
      />
    </div>
  );
};

// ---------------- compositions ----------------
export const Landscape: React.FC = () => {
  const ready = useFonts();
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const scene = sceneAt(t);
  const b = BUBBLE[scene.img];
  if (!ready) return null;
  return (
    <AbsoluteFill style={{ background: '#fff' }}>
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        <Img
          src={staticFile(`img/${scene.img}.jpg`)}
          style={{ width: 1920, height: 1080, transform: `scale(${imgScale(scene, t)})`, transformOrigin: `${b.x}px ${b.y}px` }}
        />
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: b.x, top: b.y }}>
        <SceneText scene={scene} t={t} k={1} maxW={b.w} />
      </div>
      <Confetti t={t} t0={53.62} W={1920} H={1080} />
      <ProgressBar t={t} W={1920} />
      <Flash t={t} />
      <StripeWipe t={t} W={1920} H={1080} />
      <SFX />
    </AbsoluteFill>
  );
};

export const Portrait: React.FC = () => {
  const ready = useFonts();
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const scene = sceneAt(t);
  if (!ready) return null;
  const s = imgScale(scene, t);
  const PX = 40;
  const PY = 305;
  const PW = 1000;
  const PH = 705;
  const CY = 1040;
  const CH = 480;
  return (
    <AbsoluteFill style={{ background: '#BFE8FF' }}>
      <Img src={staticFile(`blur/${scene.img}.jpg`)} style={{ position: 'absolute', width: 1080, height: 1920 }} />
      <AbsoluteFill style={{ background: 'rgba(255,255,255,0.18)' }} />
      {/* header */}
      <div style={{ position: 'absolute', left: 540, top: 235, transform: 'translate(-50%,-50%)' }}>
        <Pill text="RAP WARM-UP" t={t} t0={0.02} k={1.45} bg="#3FA9FF" icon="mic" />
      </div>
      {/* image panel */}
      <div
        style={{
          position: 'absolute',
          left: PX,
          top: PY,
          width: PW,
          height: PH,
          borderRadius: 56,
          overflow: 'hidden',
          border: '10px solid white',
          boxShadow: `0 14px 0 ${NAVY}`,
        }}
      >
        <Img
          src={staticFile(`img/${scene.img}.jpg`)}
          style={{
            position: 'absolute',
            left: -10,
            top: -195,
            width: 1920 * 1.16,
            height: 1080 * 1.16,
            transform: `scale(${s})`,
            transformOrigin: '520px 550px',
          }}
        />
      </div>
      {/* lyric card */}
      <div
        style={{
          position: 'absolute',
          left: PX,
          top: CY,
          width: 900,
          height: CH,
          background: 'white',
          borderRadius: 60,
          border: '10px solid #FFD93D',
          boxShadow: `0 14px 0 ${NAVY}`,
        }}
      />
      <div style={{ position: 'absolute', left: PX + 450, top: CY + CH / 2 + 8 }}>
        <SceneText scene={scene} t={t} k={0.8} maxW={810} compact />
      </div>
      <Confetti t={t} t0={53.62} W={1080} H={1920} />
      <Flash t={t} />
      <StripeWipe t={t} W={1080} H={1920} />
      <SFX />
    </AbsoluteFill>
  );
};

export const DURATION = Math.round(TOTAL_SEC * FPS);
