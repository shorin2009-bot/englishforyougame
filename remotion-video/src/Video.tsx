import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, random, Easing} from 'remotion';
import T from './timeline.json';
import {QS, FLOOR, Q} from './data';
import {Cat} from './Cat';
import {Box, Table} from './Props';
import {loadFonts, TITLE, BODY} from './fonts';

loadFonts();
export const TOTAL = T.intro + QS.length * T.q + T.outro;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const DARK = '#3B1F0E';

const outline = (c: string, w: number) => ({
  textShadow: `0 ${w}px 0 ${c}`,
  WebkitTextStroke: `${w}px ${c}`,
  paintOrder: 'stroke fill' as const,
});

// ---------- Backgrounds with circle wipe ----------
const SCENES: {start: number; bg: [string, string]}[] = [
  {start: 0, bg: ['#FFE16B', '#FFB238']},
  ...QS.map((q, i) => ({start: T.intro + i * T.q, bg: q.bg})),
  {start: T.intro + QS.length * T.q, bg: ['#A78BFA', '#6D28D9']},
];
const Backgrounds: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {SCENES.map((s, i) => {
        const l = f - (s.start - 10);
        if (i > 0 && l < 0) return null;
        const r = i === 0 ? 150 : interpolate(l, [0, 16], [0, 150], {...clamp, easing: Easing.inOut(Easing.cubic)});
        return (
          <AbsoluteFill key={i} style={{clipPath: `circle(${r}% at 50% 45%)`, background: `radial-gradient(circle at 50% 30%, ${s.bg[0]} 0%, ${s.bg[1]} 100%)`}}>
            <AbsoluteFill style={{
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.22) 9px, transparent 10px)',
              backgroundSize: '90px 90px', backgroundPosition: `${f * 0.8}px ${f * 0.5}px`}} />
          </AbsoluteFill>
        );
      })}
    </>
  );
};

// ---------- Confetti ----------
const Confetti: React.FC<{t: number; x: number; y: number; seed: string}> = ({t, x, y, seed}) => {
  if (t < 0 || t > 45) return null;
  const colors = ['#FF4D8D', '#FFD166', '#06D6A0', '#4CC9F0', '#9B5DE5', '#FF7B00'];
  return (
    <>
      {new Array(26).fill(0).map((_, i) => {
        const a = random(seed + i) * Math.PI * 2;
        const sp = 9 + random(seed + 'v' + i) * 12;
        const px = x + Math.cos(a) * sp * t;
        const py = y + Math.sin(a) * sp * t + 0.35 * t * t;
        const op = interpolate(t, [30, 45], [1, 0], clamp);
        const star = i % 3 === 0;
        return (
          <div key={i} style={{position: 'absolute', left: px, top: py, width: star ? 30 : 20, height: star ? 30 : 12,
            background: colors[i % colors.length], borderRadius: star ? '50%' : 4, opacity: op,
            transform: `rotate(${t * 15 + i * 40}deg)`}} />
        );
      })}
    </>
  );
};

// ---------- Question scene ----------
const Question: React.FC<{q: Q; i: number}> = ({q, i}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame: f, fps, config: {damping: 14}});
  const exit = interpolate(f, [T.q - 12, T.q], [0, 1], clamp);
  const objS = spring({frame: f - T.objIn, fps, config: {damping: 9, stiffness: 140}});

  // cat jump
  const p = interpolate(f, [T.catStart, T.catLand], [0, 1], clamp);
  const pe = Easing.inOut(Easing.sin)(p);
  const sx = -250, sb = FLOOR;
  const cx = sx + (q.cat.x - sx) * pe;
  const peak = 180 + (FLOOR - q.cat.bottom) * 0.5;
  const cb = sb + (q.cat.bottom - sb) * pe - peak * 4 * p * (1 - p);
  const land = f - T.catLand;
  const squash = land >= 0 ? 1 - 0.22 * Math.exp(-land / 5) * Math.cos(land / 1.6) : 1 + 0.08 * Math.sin(p * Math.PI);
  const revealT = f - T.reveal;
  const revealed = revealT >= 0;
  const catEl = f >= T.catStart ? (
    <div style={{position: 'absolute', left: cx - q.cat.size / 2, top: cb - q.cat.size, width: q.cat.size, height: q.cat.size,
      transform: `scale(${2 - squash}, ${squash}) rotate(${p < 1 ? (p - 0.5) * 30 : 0}deg)`, transformOrigin: '50% 100%'}}>
      <Cat frame={f} size={q.cat.size} happy={revealed} />
    </div>
  ) : null;

  const shadow = (x: number, w: number) => (
    <div style={{position: 'absolute', left: x - w / 2, top: FLOOR - 16, width: w, height: 32, borderRadius: '50%', background: 'rgba(60,30,10,0.18)'}} />
  );

  let back: React.ReactNode = null, front: React.ReactNode = null, object: React.ReactNode = null;
  if (q.obj === 'box') {
    back = <Box x={q.objX} floor={FLOOR} w={300} h={240} part="back" s={objS} />;
    front = <Box x={q.objX} floor={FLOOR} w={300} h={240} part="front" s={objS} />;
  } else if (q.obj === 'table') {
    object = <Table x={q.objX} floor={FLOOR} w={460} h={230} s={objS} />;
  } else {
    object = (
      <>
        <Box x={180} floor={FLOOR} w={220} h={180} part="back" s={objS} />
        <Box x={180} floor={FLOOR} w={220} h={180} part="front" s={objS} />
        <Box x={680} floor={FLOOR} w={220} h={180} part="back" s={objS} />
        <Box x={680} floor={FLOOR} w={220} h={180} part="front" s={objS} />
      </>
    );
  }

  // countdown
  const counting = f >= T.count[0] && f < T.reveal;
  const cIdx = f >= T.count[2] ? 2 : f >= T.count[1] ? 1 : 0;
  const cLocal = f - T.count[cIdx];
  const cPop = spring({frame: cLocal, fps, config: {damping: 8, stiffness: 200}});
  const ring = interpolate(f, [T.count[0], T.reveal], [1, 0], clamp);

  const wordPop = spring({frame: revealT, fps, config: {damping: 7, stiffness: 180}});
  const blankPulse = 1 + 0.06 * Math.sin(f / 4);
  const badge = spring({frame: revealT - 6, fps, config: {damping: 10}});

  return (
    <AbsoluteFill style={{transform: `translateX(${(1 - enter) * 900 - exit * 900}px)`, opacity: 1 - exit * 0.6}}>
      {/* header */}
      <div style={{position: 'absolute', top: 175, left: 70, width: 860, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>
        <div style={{fontFamily: TITLE, fontSize: 84, color: '#fff', lineHeight: 1, ...outline(DARK, 10)}}>Where is Miu?</div>
        <div style={{display: 'flex', gap: 14}}>
          {QS.map((_, k) => (
            <div key={k} style={{width: k === i ? 54 : 22, height: 22, borderRadius: 11, background: k <= i ? '#fff' : 'rgba(255,255,255,0.4)', border: `4px solid ${DARK}`}} />
          ))}
        </div>
      </div>
      {/* stage */}
      <div style={{position: 'absolute', left: 70, top: 390, width: 860, height: 700, borderRadius: 56, background: 'rgba(255,255,255,0.92)',
        border: `7px solid ${DARK}`, boxShadow: '0 18px 0 rgba(0,0,0,0.18)', overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: 0, top: FLOOR - 10, width: 860, height: 120, background: '#F6D7A7', borderTop: `6px solid ${DARK}`}} />
        {q.obj === 'box' ? shadow(q.objX, 330) : q.obj === 'table' ? shadow(q.objX, 480) : (<>{shadow(180, 250)}{shadow(680, 250)}</>)}
        {q.cat.layer === 'behind' && catEl}
        {back}
        {q.cat.layer === 'inside' && catEl}
        {front}
        {object}
        {q.cat.layer === 'front' && catEl}
        <Confetti t={revealT} x={q.cat.x} y={q.cat.bottom - q.cat.size * 0.6} seed={'c' + i} />
      </div>
      {/* countdown */}
      {counting && (
        <div style={{position: 'absolute', left: 795, top: 330, width: 150, height: 150, transform: `scale(${0.6 + 0.4 * cPop})`}}>
          <svg width={150} height={150} style={{position: 'absolute'}}>
            <circle cx={75} cy={75} r={68} fill="#fff" stroke={DARK} strokeWidth={7} />
            <circle cx={75} cy={75} r={54} fill="none" stroke={q.accent} strokeWidth={14} strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 54 * ring} 999`} transform="rotate(-90 75 75)" />
          </svg>
          <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TITLE, fontSize: 82, color: DARK, paddingTop: 10}}>
            {3 - cIdx}
          </div>
        </div>
      )}
      {/* sentence */}
      <div style={{position: 'absolute', left: 70, top: 1125, width: 860, padding: '22px 10px 30px', borderRadius: 44, background: '#fff', border: `7px solid ${DARK}`,
        boxShadow: '0 14px 0 rgba(0,0,0,0.18)', textAlign: 'center', fontFamily: TITLE, color: DARK, lineHeight: 1.05}}>
        <div style={{fontSize: 78}}>The cat is</div>
        <div style={{fontSize: 92, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22}}>
          {revealed ? (
            <span style={{color: q.accent, transform: `scale(${0.4 + 0.6 * wordPop})`, display: 'inline-block', textDecoration: 'underline', textDecorationThickness: 8, textUnderlineOffset: 10}}>{q.word}</span>
          ) : (
            <span style={{display: 'inline-block', minWidth: 210, height: 100, borderRadius: 26, background: '#FFF3B0', border: `5px dashed ${DARK}`,
              transform: `scale(${blankPulse})`, lineHeight: '108px', color: q.accent}}>?</span>
          )}
          <span>{q.noun}</span>
        </div>
      </div>
      {/* meaning badge */}
      {revealed && (
        <div style={{position: 'absolute', left: 70, top: 1440, width: 860, display: 'flex', justifyContent: 'center', transform: `scale(${badge})`}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 24, padding: '8px 44px 14px', borderRadius: 60, background: q.accent, border: `7px solid ${DARK}`, boxShadow: '0 12px 0 rgba(0,0,0,0.2)'}}>
            <span style={{fontFamily: TITLE, fontSize: 96, color: '#fff', ...outline(DARK, 8)}}>{q.word.toUpperCase()}</span>
            <span style={{fontFamily: BODY, fontSize: 60, color: '#fff'}}>= {q.vi}</span>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------- Intro ----------
const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const exit = interpolate(f, [T.intro - 12, T.intro], [0, 1], clamp);
  const letters = 'WHERE IS'.split('');
  const miu = spring({frame: f - 10, fps, config: {damping: 6, stiffness: 160}});
  const cat = spring({frame: f - 30, fps, config: {damping: 9, stiffness: 120}});
  const pill = spring({frame: f - 48, fps, config: {damping: 12}});
  const hint = spring({frame: f - 58, fps, config: {damping: 10}});
  return (
    <AbsoluteFill style={{transform: `scale(${1 - exit * 0.3})`, opacity: 1 - exit}}>
      <div style={{position: 'absolute', top: 250, left: 70, width: 860, textAlign: 'center', fontFamily: TITLE, fontSize: 150, color: '#fff', lineHeight: 1, ...outline(DARK, 12)}}>
        {letters.map((ch, k) => {
          const s = spring({frame: f - k * 2, fps, config: {damping: 9, stiffness: 200}});
          return <span key={k} style={{display: 'inline-block', transform: `translateY(${(1 - s) * -300}px) rotate(${Math.sin(f / 8 + k) * 4}deg)`, minWidth: ch === ' ' ? 40 : undefined}}>{ch}</span>;
        })}
      </div>
      <div style={{position: 'absolute', top: 400, left: 70, width: 860, textAlign: 'center', fontFamily: TITLE, fontSize: 290, color: '#FF7A1A', lineHeight: 1,
        transform: `scale(${miu}) rotate(${Math.sin(f / 7) * 5}deg)`, ...outline(DARK, 16)}}>MIU?</div>
      {/* box with cat popping */}
      <div style={{position: 'absolute', left: 70, top: 640, width: 860, height: 645, overflow: 'hidden'}}>
        <Box x={430} floor={640} w={380} h={260} part="back" />
        <div style={{position: 'absolute', left: 430 - 170, top: 660 - 420 * cat, width: 340, height: 340}}>
          <Cat frame={f} size={340} happy={f > 70 && f < 90} />
        </div>
        <Box x={430} floor={640} w={380} h={260} part="front" />
      </div>
      <div style={{position: 'absolute', top: 1325, left: 70, width: 860, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18}}>
        <div style={{transform: `scale(${pill})`, padding: '6px 44px 14px', borderRadius: 50, background: '#7C3AED', border: `7px solid ${DARK}`,
          fontFamily: TITLE, fontSize: 70, color: '#fff'}}>Prepositions of Place</div>
        <div style={{transform: `scale(${hint}) rotate(-2deg)`, padding: '10px 36px', borderRadius: 30, background: '#fff', border: `6px solid ${DARK}`,
          fontFamily: BODY, fontSize: 48, color: DARK}}>Đoán trước khi hết 3 giây nhé!</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Outro ----------
const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const title = spring({frame: f - 2, fps, config: {damping: 9}});
  const ask = spring({frame: f - 60, fps, config: {damping: 9}});
  const ch = spring({frame: f - 75, fps, config: {damping: 11}});
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: 185, left: 70, width: 860, textAlign: 'center', fontFamily: TITLE, fontSize: 112, color: '#fff', lineHeight: 1,
        transform: `scale(${title})`, ...outline(DARK, 11)}}>Let's review!</div>
      <div style={{position: 'absolute', top: 340, left: 70, width: 860, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24}}>
        {QS.map((q, k) => {
          const s = spring({frame: f - 14 - k * 6, fps, config: {damping: 9, stiffness: 160}});
          return (
            <div key={k} style={{height: 170, borderRadius: 36, background: '#fff', border: `6px solid ${DARK}`, boxShadow: '0 10px 0 rgba(0,0,0,0.2)',
              transform: `scale(${s}) rotate(${(k % 2 ? 1 : -1) * 2}deg)`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
              <div style={{fontFamily: TITLE, fontSize: 80, color: q.accent, lineHeight: 1}}>{q.word}</div>
              <div style={{fontFamily: BODY, fontSize: 40, color: DARK}}>{q.vi}</div>
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', top: 1000, left: 70, width: 860, display: 'flex', justifyContent: 'center', transform: `scale(${ask})`}}>
        <div style={{padding: '14px 40px 20px', borderRadius: 40, background: '#FFD166', border: `7px solid ${DARK}`, textAlign: 'center', boxShadow: '0 12px 0 rgba(0,0,0,0.2)'}}>
          <div style={{fontFamily: TITLE, fontSize: 64, color: DARK, lineHeight: 1.1}}>How many did you get right?</div>
          <div style={{fontFamily: BODY, fontSize: 44, color: DARK}}>Comment điểm của em: __ / 6</div>
        </div>
      </div>
      <div style={{position: 'absolute', top: 1235, left: 70, width: 860, height: 260, transform: `translateY(${(1 - ch) * 500}px)`}}>
        <div style={{position: 'absolute', left: 0, top: 0, width: 260, height: 260}}>
          <Cat frame={f} size={250} happy={f % 60 < 30} />
        </div>
        <div style={{position: 'absolute', left: 260, top: 40, width: 600}}>
          <div style={{fontFamily: BODY, fontSize: 42, color: '#fff', ...outline(DARK, 6)}}>Cô giáo tiếng Anh thích A.I</div>
          <div style={{marginTop: 14, display: 'inline-block', padding: '4px 36px 12px', borderRadius: 40, background: '#FF4D8D', border: `6px solid ${DARK}`,
            fontFamily: TITLE, fontSize: 66, color: '#fff'}}>Follow for more!</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const WhereIsMiu: React.FC = () => (
  <AbsoluteFill style={{background: '#FFE16B'}}>
    <Backgrounds />
    <Sequence durationInFrames={T.intro}><Intro /></Sequence>
    {QS.map((q, i) => (
      <Sequence key={i} from={T.intro + i * T.q} durationInFrames={T.q}><Question q={q} i={i} /></Sequence>
    ))}
    <Sequence from={T.intro + QS.length * T.q} durationInFrames={T.outro}><Outro /></Sequence>
    <Audio src={staticFile('sfx/soundtrack.wav')} />
  </AbsoluteFill>
);
