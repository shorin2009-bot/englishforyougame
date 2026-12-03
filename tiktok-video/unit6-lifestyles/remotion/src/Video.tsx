import React, {useEffect, useState} from 'react';
import {
  AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame,
  interpolate, spring, Easing, delayRender, continueRender,
} from 'remotion';

/* ================= TIMELINE (30 fps) ================= */
export const FPS = 30;
export const CLIP_START = 660;          // 22.0 s – clip begins
export const CLIP_FRAMES = 1429;        // 47.63 s
export const END_START = 2080;          // end card slides in
export const TOTAL = 2160;              // 72 s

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
      const f = new FontFace(fam, `url(${staticFile('fonts/' + file)})`, {weight: w, unicodeRange: range});
      return f.load().then((ff) => (document as any).fonts.add(ff));
    })).then(() => continueRender(h)).catch(() => continueRender(h));
  }, [h]);
};
const HEAD = "Baloo2, 'Noto Color Emoji', sans-serif";
const BODY = "BVP, 'Noto Color Emoji', sans-serif";

/* ================= HELPERS ================= */
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const lerp = (f: number, a: number[], b: number[], ease = Easing.inOut(Easing.cubic)) =>
  interpolate(f, a, b, {...clamp, easing: ease});
const pop = (f: number, start: number, damping = 11) =>
  spring({frame: f - start, fps: FPS, config: {damping, stiffness: 170, mass: 0.7}});
const fadeWin = (f: number, a: number, b: number, fin = 6, fout = 6) =>
  Math.min(interpolate(f, [a, a + fin], [0, 1], clamp), interpolate(f, [b - fout, b], [1, 0], clamp));

const outline = (w: number, color: string): React.CSSProperties => ({
  WebkitTextStroke: `${w}px ${color}`, paintOrder: 'stroke fill',
});

/* ================= BACKGROUND ================= */
const Bg: React.FC<{tint?: string; tintOpacity?: number}> = ({tint, tintOpacity = 0}) => {
  const f = useCurrentFrame();
  const ang = 160 + Math.sin(f / 90) * 12;
  const shapes = [
    {x: 90, y: 260, s: 70, c: '#fff6', sp: 0.9, k: 'star'},
    {x: 960, y: 420, s: 50, c: '#ffe68a', sp: 1.2, k: 'star'},
    {x: 150, y: 1620, s: 90, c: '#ffffff55', sp: 0.7, k: 'circle'},
    {x: 900, y: 1500, s: 60, c: '#ffd1e8', sp: 1.0, k: 'star'},
    {x: 520, y: 120, s: 40, c: '#ffffff66', sp: 1.4, k: 'circle'},
    {x: 60, y: 900, s: 46, c: '#c6f3ff', sp: 1.1, k: 'star'},
    {x: 1010, y: 1050, s: 80, c: '#ffffff44', sp: 0.8, k: 'circle'},
    {x: 640, y: 1780, s: 56, c: '#fff3', sp: 1.3, k: 'star'},
  ];
  return (
    <AbsoluteFill style={{background: `linear-gradient(${ang}deg, #86d6ff 0%, #b9b4ff 48%, #ffbfdc 100%)`}}>
      <AbsoluteFill style={{
        backgroundImage: 'radial-gradient(#ffffff40 3px, transparent 3.5px)',
        backgroundSize: '46px 46px', backgroundPosition: `${f * 0.4}px ${f * 0.8}px`,
      }} />
      {shapes.map((s, i) => {
        const dy = Math.sin(f / 40 * s.sp + i) * 18;
        const r = f * s.sp * (i % 2 ? 0.6 : -0.6);
        return (
          <div key={i} style={{position: 'absolute', left: s.x - s.s / 2, top: s.y - s.s / 2 + dy, width: s.s, height: s.s, transform: `rotate(${r}deg)`}}>
            {s.k === 'star' ? (
              <svg viewBox="0 0 100 100" width={s.s} height={s.s}><path d="M50 4 L61 38 L97 38 L68 60 L79 95 L50 74 L21 95 L32 60 L3 38 L39 38 Z" fill={s.c} /></svg>
            ) : (
              <div style={{width: '100%', height: '100%', borderRadius: '50%', background: s.c}} />
            )}
          </div>
        );
      })}
      {tint && <AbsoluteFill style={{background: tint, opacity: tintOpacity}} />}
    </AbsoluteFill>
  );
};

/* ================= BOTTOM CAPTION (voice lines) ================= */
type Cap = {from: number; to: number; text: React.ReactNode; color?: string};
const CAPS: Cap[] = [
  {from: 81, to: 154, text: <>Ban Giám hiệu giao tui dạy <b style={{color: '#ff4f7b'}}>tiết nghiên cứu bài học</b>,</>},
  {from: 154, to: 214, text: <>ngay cái bài này nè! 👇</>},
  {from: 214, to: 294, text: <>Trời ơi, chủ đề gì mà <b style={{color: '#ff4f7b'}}>khó quá</b> vậy! 😵‍💫</>},
  {from: 294, to: 372, text: <>Tui chưa nghĩ ra <b style={{color: '#7a5cff'}}>ý tưởng</b> gì hết trơn! 🥲</>},
];
const Caption: React.FC = () => {
  const f = useCurrentFrame();
  const c = CAPS.find((x) => f >= x.from && f < x.to);
  if (!c) return null;
  const p = pop(f, c.from, 13);
  const o = fadeWin(f, c.from, c.to, 4, 5);
  return (
    <div style={{position: 'absolute', left: 60, width: 880, top: 1330, display: 'flex', justifyContent: 'center', opacity: o}}>
      <div style={{
        fontFamily: BODY, fontWeight: 800, fontSize: 46, lineHeight: 1.3, color: '#26265a', textAlign: 'center',
        background: '#fff', padding: '20px 34px', borderRadius: 34, boxShadow: '0 10px 0 #6c5ce755, 0 18px 40px #3b2a8a33',
        border: '5px solid #2b2b6b', transform: `scale(${0.8 + 0.2 * p}) translateY(${(1 - p) * 30}px)`,
      }}>{c.text}</div>
    </div>
  );
};

/* ================= SCENE A: HOOK (0–80) ================= */
const SceneA: React.FC = () => {
  const f = useCurrentFrame();
  const p1 = pop(f, 3, 8);
  const p2 = pop(f, 34, 8);
  const pTag = pop(f, 12, 14);
  const pEmo = pop(f, 8, 9);
  const shake = f >= 34 && f < 52 ? Math.sin(f * 2.3) * 9 * (1 - (f - 34) / 18) : 0;
  const out = interpolate(f, [70, 82], [1, 0], clamp);
  const outS = interpolate(f, [70, 82], [1, 1.12], clamp);
  return (
    <AbsoluteFill style={{opacity: out, transform: `scale(${outS})`}}>
      <Bg tint="#ff8a7a" tintOpacity={0.28} />
      {/* rays */}
      <div style={{position: 'absolute', left: 540 - 1100, top: 860 - 1100, width: 2200, height: 2200, borderRadius: '50%',
        background: 'repeating-conic-gradient(from 0deg, #ffffff38 0deg 9deg, transparent 9deg 22.5deg)',
        transform: `rotate(${f * 0.5}deg)`, opacity: 0.8}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 230, display: 'flex', justifyContent: 'center'}}>
        <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 40, color: '#fff', background: '#ff4f7b', padding: '12px 30px', borderRadius: 60,
          boxShadow: '0 8px 0 #c2284f', transform: `scale(${pTag}) rotate(-2deg)`}}>🚨 Tiết nghiên cứu bài học 🚨</div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 400, textAlign: 'center', fontFamily: HEAD, fontWeight: 800, fontSize: 190, lineHeight: 1,
        color: '#fff', ...outline(22, '#ff3d6e'), filter: 'drop-shadow(0 14px 0 #b8204a)',
        transform: `scale(${p1}) rotate(${-4 + Math.sin(f / 4) * 2}deg)`}}>CÔ ƠIIII!</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 640, textAlign: 'center', fontSize: 300, lineHeight: 1,
        fontFamily: "'Noto Color Emoji'", transform: `scale(${pEmo}) translateY(${Math.sin(f / 5) * 10}px) rotate(${Math.sin(f / 3) * 5}deg)`}}>😭</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1060, textAlign: 'center', fontFamily: HEAD, fontWeight: 800, fontSize: 150, lineHeight: 1,
        color: '#ffe14d', ...outline(20, '#2f2380'), filter: 'drop-shadow(0 12px 0 #1d1660)',
        transform: `translateX(${shake}px) scale(${p2}) rotate(3deg)`}}>CỨU TUI VỚI!</div>
    </AbsoluteFill>
  );
};

/* ================= SCENE B-D: TEXTBOOK (75–380) ================= */
const BOOK_W = 760, BOOK_SCALE = 760 / 932, BOOK_H = 1224 * BOOK_SCALE;
type CamK = {f: number; px: number; py: number; s: number; r: number};
const CAM: CamK[] = [
  {f: 0, px: 466, py: 612, s: 1.0, r: -2},
  {f: 130, px: 466, py: 612, s: 1.05, r: -2},
  {f: 160, px: 250, py: 430, s: 2.05, r: 0},
  {f: 212, px: 250, py: 470, s: 2.15, r: 0},
  {f: 232, px: 466, py: 612, s: 1.0, r: -2},
  {f: 400, px: 466, py: 612, s: 0.96, r: -2},
];
const camAt = (lf: number) => {
  let i = 0;
  while (i < CAM.length - 2 && lf > CAM[i + 1].f) i++;
  const a = CAM[i], b = CAM[i + 1];
  const t = interpolate(lf, [a.f, b.f], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  return {
    px: a.px + (b.px - a.px) * t, py: a.py + (b.py - a.py) * t,
    s: Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * t), r: a.r + (b.r - a.r) * t,
  };
};
const QMARKS = [
  {x: 130, y: 380, c: '#ff4f7b', d: 4, r: -14},
  {x: 830, y: 470, c: '#ffc928', d: 12, r: 12},
  {x: 170, y: 1080, c: '#2ec4ff', d: 20, r: 10},
  {x: 820, y: 1000, c: '#8b5cff', d: 28, r: -10},
];
const SceneBook: React.FC = () => {
  // local frame: 0 == global 75
  const lf = useCurrentFrame();
  const enter = spring({frame: lf - 3, fps: FPS, config: {damping: 14, stiffness: 90}});
  const cam = camAt(lf - 3);
  const enterY = (1 - enter) * 1500, enterR = (1 - enter) * 16;
  const dim = lerp(lf, [218, 236], [0, 1]);
  const exit = lerp(lf, [292, 306], [0, 1], Easing.in(Easing.cubic));
  const C = {x: 540, y: 800};
  const P = {x: cam.px * BOOK_SCALE, y: cam.py * BOOK_SCALE};
  const pNote = pop(lf, 81, 10);
  const circle = lerp(lf, [86, 104], [1, 0]);
  return (
    <AbsoluteFill>
      <Bg />
      <div style={{position: 'absolute', left: 0, top: 0, width: BOOK_W, height: BOOK_H, transformOrigin: '0 0',
        transform: `translate(${C.x}px, ${C.y + enterY + exit * 1700}px) rotate(${cam.r + enterR + exit * 10}deg) scale(${cam.s}) translate(${-P.x}px, ${-P.y}px)`,
        filter: `saturate(${1 - dim * 0.55}) brightness(${1 - dim * 0.18})`}}>
        <div style={{width: BOOK_W, height: BOOK_H, borderRadius: 18, overflow: 'hidden', background: '#fff',
          boxShadow: '0 30px 60px #2a1f6a55, 0 0 0 8px #ffffff'}}>
          <Img src={staticFile('book.webp')} style={{width: BOOK_W, height: BOOK_H, display: 'block'}} />
        </div>
        {/* red marker circle on "A CLOSER LOOK 1" */}
        <svg style={{position: 'absolute', left: 40, top: 45, overflow: 'visible'}} width={300} height={70}>
          <ellipse cx={150} cy={35} rx={150} ry={36} fill="none" stroke="#ff2d55" strokeWidth={6} strokeLinecap="round"
            pathLength={1} strokeDasharray={1} strokeDashoffset={circle} transform="rotate(-3 150 35)" />
        </svg>
        {/* sticky note */}
        <div style={{position: 'absolute', left: 395, top: -70, width: 400, transformOrigin: '50% 0%',
          transform: `rotate(6deg) scale(${interpolate(pNote, [0, 1], [1.8, 1])})`, opacity: Math.min(1, pNote * 3)}}>
          <div style={{position: 'absolute', left: 140, top: -18, width: 120, height: 38, background: '#ffffffb0', transform: 'rotate(-4deg)', borderRadius: 4, zIndex: 2}} />
          <div style={{background: 'linear-gradient(180deg,#fff27a,#ffe14d)', padding: '30px 26px 24px', borderRadius: 8,
            boxShadow: '0 16px 30px #00000040', textAlign: 'center'}}>
            <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 30, color: '#7a4b00'}}>📌 Global 8</div>
            <div style={{fontFamily: HEAD, fontWeight: 800, fontSize: 50, lineHeight: 1.05, color: '#e8325f', marginTop: 4}}>Unit 6:<br />LIFESTYLES</div>
            <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 32, color: '#2b2b6b', marginTop: 6}}>Lesson 2</div>
          </div>
        </div>
      </div>
      {/* question marks (scene C) */}
      {QMARKS.map((q, i) => {
        const p = pop(lf, 139 + q.d, 9);
        const o = interpolate(lf, [210, 220], [1, 0], clamp);
        if (lf < 139 + q.d) return null;
        return (
          <div key={i} style={{position: 'absolute', left: q.x - 70, top: q.y - 90, width: 140, textAlign: 'center', fontFamily: HEAD, fontWeight: 800,
            fontSize: 170, lineHeight: 1, color: q.c, ...outline(14, '#fff'), filter: 'drop-shadow(0 8px 10px #2a1f6a55)', opacity: o,
            transform: `scale(${p}) rotate(${q.r + Math.sin((lf + i * 7) / 5) * 8}deg)`}}>?</div>
        );
      })}
      {/* Scene D: idea loading */}
      <IdeaCloud lf={lf - 222} />
    </AbsoluteFill>
  );
};

const IdeaCloud: React.FC<{lf: number}> = ({lf}) => {
  if (lf < 0) return null;
  const p = pop(lf, 0, 12);
  const o = interpolate(lf, [70, 80], [1, 0], clamp);
  const on = (lf > 8 && lf < 14) || (lf > 19 && lf < 23);
  const bulbGlow = on ? 1 : 0;
  const prog = interpolate(lf, [10, 30], [0, 3], clamp);
  const dots = Math.floor(lf / 7) % 4;
  return (
    <div style={{position: 'absolute', left: 120, top: 520, width: 840, height: 640, opacity: o,
      transform: `scale(${p})`, transformOrigin: '50% 100%'}}>
      <svg viewBox="0 0 840 640" width={840} height={640} style={{position: 'absolute', inset: 0, filter: 'drop-shadow(0 18px 30px #2a1f6a44)'}}>
        <g fill="#fff" stroke="#2b2b6b" strokeWidth={8}>
          <path d="M170 430 C70 430 40 330 110 290 C60 220 130 130 220 160 C250 70 380 50 440 120 C500 50 640 70 650 170 C760 160 810 270 740 330 C800 400 740 470 660 450 C620 520 500 520 460 470 C400 520 270 520 240 450 C210 460 190 450 170 430 Z" />
          <circle cx={250} cy={540} r={30} />
          <circle cx={200} cy={600} r={17} />
        </g>
      </svg>
      <div style={{position: 'absolute', left: 0, right: 0, top: 120, textAlign: 'center', fontSize: 150, lineHeight: 1, fontFamily: "'Noto Color Emoji'",
        filter: `grayscale(${1 - bulbGlow}) brightness(${0.75 + bulbGlow * 0.35}) drop-shadow(0 0 ${bulbGlow * 40}px #ffe14d)`,
        transform: `rotate(${Math.sin(lf / 6) * 6}deg)`}}>💡</div>
      <div style={{position: 'absolute', left: 190, width: 460, top: 300}}>
        <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 32, color: '#2b2b6b', textAlign: 'center'}}>
          Đang tải ý tưởng{'.'.repeat(dots)}<span style={{opacity: 0}}>{'.'.repeat(3 - dots)}</span> <span style={{color: '#ff2d55'}}>{Math.round(prog)}%</span>
        </div>
        <div style={{marginTop: 12, height: 26, borderRadius: 20, background: '#e6e3ff', border: '4px solid #2b2b6b', overflow: 'hidden'}}>
          <div style={{width: `${prog}%`, height: '100%', background: '#ff4f7b'}} />
        </div>
      </div>
    </div>
  );
};

/* ================= SCENE E: CRYING (372–500) ================= */
const SceneE: React.FC = () => {
  const lf = useCurrentFrame(); // 0 == global 368
  const inO = interpolate(lf, [0, 8], [0, 1], clamp);
  const pT = pop(lf, 10, 8);
  const pE = pop(lf, 2, 9);
  const huhuStart = 63;
  const shake = lf >= 10 && lf < 30 ? Math.sin(lf * 2.1) * 8 * (1 - (lf - 10) / 20) : 0;
  const drops = Array.from({length: 14}, (_, i) => i);
  return (
    <AbsoluteFill style={{opacity: inO, transform: `translateX(${shake}px)`}}>
      <Bg tint="#5aa9ff" tintOpacity={0.3} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 260, textAlign: 'center', fontFamily: HEAD, fontWeight: 800, fontSize: 128, lineHeight: 1.02,
        color: '#fff', ...outline(18, '#2f6bff'), filter: 'drop-shadow(0 12px 0 #1f3fb0)', transform: `scale(${pT}) rotate(-3deg)`}}>
        CỨU TUI VỚI<br />BÀ ƠIII!
      </div>
      {/* tear drops flying */}
      {drops.map((i) => {
        const side = i % 2 ? 1 : -1;
        const t0 = 6 + (i * 7) % 60;
        const t = ((lf - t0) % 42 + 42) % 42 / 42;
        if (lf < t0) return null;
        const x = 540 + side * (90 + t * (180 + (i % 3) * 40));
        const y = 820 - Math.sin(t * Math.PI) * 140 + t * t * 380;
        return <div key={i} style={{position: 'absolute', left: x - 14, top: y - 20, width: 28, height: 40,
          background: 'linear-gradient(#bff0ff,#46b8ff)', borderRadius: '50% 50% 50% 50% / 62% 62% 38% 38%',
          opacity: 1 - t, transform: `rotate(${side * t * 50}deg)`}} />;
      })}
      <div style={{position: 'absolute', left: 0, right: 0, top: 640, textAlign: 'center', fontSize: 330, lineHeight: 1, fontFamily: "'Noto Color Emoji'",
        transform: `scale(${pE * (1 + Math.sin(lf / 3) * 0.03)}) rotate(${Math.sin(lf / 4) * 4}deg)`}}>😭</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1120, display: 'flex', justifyContent: 'center', gap: 4}}>
        {'HUHUHU'.split('').map((ch, i) => {
          const p = pop(lf, huhuStart + i * 3, 8);
          if (lf < huhuStart + i * 3) return <span key={i} />;
          return <span key={i} style={{fontFamily: HEAD, fontWeight: 800, fontSize: 140, lineHeight: 1, color: i % 2 ? '#bfe9ff' : '#ffffff',
            ...outline(16, '#2f6bff'), display: 'inline-block',
            transform: `scale(${p}) translateY(${Math.sin((lf + i * 4) / 3.5) * 14}px) rotate(${Math.sin((lf + i * 5) / 5) * 8}deg)`}}>{ch}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ================= MARQUEE ================= */
const T = (n: number) => `slides/t${String(n).padStart(2, '0')}.jpg`;
const H = (n: number) => `slides/h${n}.jpg`;
const ROWS: string[][] = [
  [T(1), H(3), T(4), T(7), H(6), T(10), T(13), H(8)],
  [T(5), T(8), H(1), T(11), T(14), H(4), T(16), T(18)],
  [H(2), T(2), T(9), H(7), T(12), T(15), H(5), T(17)],
  [T(6), H(9), T(19), T(20), T(21), T(22), T(23), T(3)],
  [T(13), T(7), H(3), T(11), H(6), T(4), T(14), T(9)],
  [H(8), T(16), T(1), H(2), T(22), T(5), H(9), T(10)],
  [T(18), H(4), T(20), T(8), H(1), T(17), T(12), H(7)],
  [T(21), T(15), H(5), T(6), T(19), H(3), T(2), T(23)],
  [T(9), H(6), T(14), T(3), H(8), T(11), T(7), H(2)],
];
const TILE_W = 430, TILE_H = 242, GAP = 30;
const Marquee: React.FC<{f: number; speed?: number}> = ({f, speed = 1}) => {
  const rowW = (TILE_W + GAP) * 8;
  return (
    <div style={{position: 'absolute', left: 540 - 1000, top: 960 - 1250, width: 2000, height: 2500,
      transform: 'rotate(-12deg)', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: GAP}}>
      {ROWS.map((row, ri) => {
        const dir = ri % 2 ? 1 : -1;
        const base = (f * (5.2 + ri * 0.5) * speed);
        const off = ((dir * base) % rowW + rowW) % rowW;
        const items = [...row, ...row, ...row];
        return (
          <div key={ri} style={{position: 'relative', height: TILE_H, width: rowW * 3, transform: `translateX(${-rowW + off - 200}px)`, display: 'flex', gap: GAP}}>
            {items.map((src, i) => (
              <div key={i} style={{flex: `0 0 ${TILE_W}px`, height: TILE_H, borderRadius: 22, overflow: 'hidden', border: '7px solid #fff',
                boxShadow: '0 14px 30px #2a1f6a55', background: '#fff'}}>
                <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', display: 'block'}} />
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
};

/* ================= SCENE F: "CÓ TUI ĐÂY" (495–660) ================= */
const F_LINES = [
  {from: 4, text: 'Rồi, rồi! 🙌', size: 112, color: '#ff4f7b'},
  {from: 32, text: 'Có tui đây,\nbà lo gì! 😎', size: 104, color: '#7a4cff'},
  {from: 93, text: 'Để tui làm cho\nbà coi nha! ✨', size: 100, color: '#ff7a1a'},
  {from: 130, text: 'HAHAHA 🤣', size: 130, color: '#00a8e8'},
];
const SceneF: React.FC = () => {
  const lf = useCurrentFrame(); // 0 == global 495
  const wipe = lerp(lf, [0, 16], [-1400, 2200], Easing.inOut(Easing.quad));
  const acc = interpolate(lf, [120, 165], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
  const mf = lf + acc * acc * 120;
  const zoom = interpolate(lf, [140, 165], [1, 2.6], {...clamp, easing: Easing.in(Easing.cubic)});
  const blur = interpolate(lf, [148, 165], [0, 10], clamp);
  const cur = [...F_LINES].reverse().find((l) => lf >= l.from);
  const cardOut = interpolate(lf, [146, 156], [1, 0], clamp);
  const X = wipe + 450;
  const reveal = lf >= 16 ? 'none' : `polygon(0px 0px, ${X + 312}px 0px, ${X - 312}px 1920px, 0px 1920px)`;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{clipPath: reveal}}>
      <Bg />
      <AbsoluteFill style={{transform: `scale(${zoom})`, filter: `blur(${blur}px)`}}>
        <Marquee f={mf} />
        <AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 40% at 50% 50%, #1b1450aa, #1b145000 100%)'}} />
      </AbsoluteFill>
      {cur && (() => {
        const p = pop(lf, cur.from, 10);
        const laugh = cur.text.startsWith('HAHA') ? Math.sin(lf * 1.3) * 5 : 0;
        return (
          <div style={{position: 'absolute', left: 70, width: 820, top: 700, height: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: cardOut}}>
            <div style={{background: '#fff', borderRadius: 48, padding: '40px 50px', border: '8px solid #2b2b6b', boxShadow: `0 16px 0 ${cur.color}`,
              transform: `scale(${0.6 + 0.4 * p}) rotate(${-3 + laugh}deg)`, textAlign: 'center'}}>
              <div style={{fontFamily: HEAD, fontWeight: 800, fontSize: cur.size, lineHeight: 1.05, color: cur.color, whiteSpace: 'pre-line'}}>{cur.text}</div>
            </div>
          </div>
        );
      })()}
      </AbsoluteFill>
      {/* entrance wipe band */}
      <div style={{position: 'absolute', top: -400, left: wipe, width: 900, height: 2800, transform: 'rotate(18deg)',
        background: 'linear-gradient(90deg, #ffe14d00, #ffe14d 20%, #ff8fc0 60%, #ff8fc000)'}} />
      {/* white flash before clip */}
      <AbsoluteFill style={{background: '#fff', opacity: interpolate(lf, [152, 163], [0, 1], clamp)}} />
    </AbsoluteFill>
  );
};

/* ================= CLIP SECTION ================= */
// crop rects in the 1728x1080 source
const FULL = {x: 0, y: 54, w: 1728, h: 972};
const EDIT = {x: 400, y: 159, w: 1289, h: 725};
const isEditor = (f: number) => f < 34 || (f >= 391 && f < 501) || f >= 980;
const CARD = {x: 40, y: 440, w: 1000, h: 563};

type Stage = {name: string; icon: string; color: string};
const STAGES: Stage[] = [
  {name: 'Warm-up', icon: '🎵', color: '#ff7a1a'},
  {name: 'New words', icon: '✨', color: '#ff4f7b'},
  {name: 'Game', icon: '🧩', color: '#7a4cff'},
  {name: 'Practice', icon: '✍️', color: '#14b88a'},
  {name: 'Pronunciation', icon: '🗣️', color: '#0096e0'},
];
type Sub = {from: number; stage: number; title: string; text: string; big?: boolean};
const S = (sec: number) => Math.round(sec * FPS);
const SUBS: Sub[] = [
  {from: 0, stage: 0, title: 'Khởi động 👋', text: 'Chào lớp thật vui rồi vào Warm-up'},
  {from: S(4.0), stage: 0, title: 'Hát karaoke 🎤', text: 'Cả lớp hát theo bài “Lifestyles Around the World” 🌍'},
  {from: S(9.7), stage: 1, title: 'Từ mới ✨', text: 'Vào bài: Unit 6 – A Closer Look 1'},
  {from: S(14.8), stage: 1, title: 'Hình + phiên âm + nghĩa', text: 'dogsled • making crafts • native art…'},
  {from: S(16.7), stage: 2, title: 'Jumbled Puzzle 🧩', text: 'Mảnh ghép tự bay về chỗ… đoán xem từ gì?'},
  {from: S(24.4), stage: 2, title: 'making crafts ✅', text: 'làm đồ thủ công', big: true},
  {from: S(26.5), stage: 2, title: 'Hình tiếp theo nè! 🤔', text: 'Học sinh đoán từ trước khi hình hiện ra'},
  {from: S(31.0), stage: 2, title: 'dogsled ✅', text: 'xe trượt tuyết chó kéo', big: true},
  {from: S(35.67), stage: 3, title: 'Luyện tập ✍️', text: 'Điền từ vào câu – bài 2 trong sách'},
  {from: S(37.77), stage: 4, title: 'Bay sang phần mới ✈️', text: 'Hiệu ứng máy bay chuyển cảnh siêu mượt'},
  {from: S(40.2), stage: 4, title: 'Phát âm /br/ & /pr/', text: 'Ghép âm: br + idge = bridge 🌉'},
];

const ClipCard: React.FC<{lf: number}> = ({lf}) => {
  const r = isEditor(lf) ? EDIT : FULL;
  const sc = CARD.w / r.w;
  return (
    <div style={{position: 'absolute', left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, borderRadius: 30, overflow: 'hidden',
      background: '#000'}}>
      <div style={{position: 'absolute', left: -r.x * sc, top: -r.y * sc, width: 1728 * sc, height: 1080 * sc}}>
        {lf < CLIP_FRAMES - 1
          ? <OffthreadVideo src={staticFile('clip.mp4')} muted style={{width: '100%', height: '100%'}} />
          : <Img src={staticFile('lastframe.jpg')} style={{width: '100%', height: '100%'}} />}
      </div>
    </div>
  );
};

const Sparkles: React.FC<{lf: number; at: number}> = ({lf, at}) => {
  const t = lf - at;
  if (t < 0 || t > 26) return null;
  return (
    <>
      {Array.from({length: 10}, (_, i) => {
        const a = (i / 10) * Math.PI * 2 + 0.3;
        const d = interpolate(t, [0, 26], [80, 330], {...clamp, easing: Easing.out(Easing.cubic)});
        const o = interpolate(t, [0, 4, 20, 26], [0, 1, 1, 0], clamp);
        const cx = CARD.x + CARD.w / 2 + Math.cos(a) * d * 1.5;
        const cy = CARD.y + CARD.h / 2 + Math.sin(a) * d;
        return <svg key={i} viewBox="0 0 100 100" width={46} height={46} style={{position: 'absolute', left: cx - 23, top: cy - 23, opacity: o, transform: `rotate(${t * 8}deg)`}}>
          <path d="M50 0 C55 40 60 45 100 50 C60 55 55 60 50 100 C45 60 40 55 0 50 C40 45 45 40 50 0Z" fill={i % 2 ? '#ffe14d' : '#ffffff'} />
        </svg>;
      })}
    </>
  );
};

const ClipSection: React.FC = () => {
  const lf = useCurrentFrame(); // 0 == CLIP_START
  const inP = spring({frame: lf, fps: FPS, config: {damping: 16, stiffness: 120}});
  const head = pop(lf, 4, 13);
  const sub = [...SUBS].reverse().find((s) => lf >= s.from)!;
  const stage = sub.stage;
  const sp = pop(lf, sub.from, 12);
  const stg = STAGES[stage];
  return (
    <AbsoluteFill>
      <Bg />
      {/* header */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 168, display: 'flex', flexDirection: 'column', alignItems: 'center',
        transform: `translateY(${(1 - head) * -60}px)`, opacity: head}}>
        <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 32, color: '#fff', background: '#2b2b6b', padding: '8px 26px', borderRadius: 40}}>
          📘 Global 8 · Unit 6 · Lesson 2
        </div>
        <div style={{fontFamily: HEAD, fontWeight: 800, fontSize: 128, lineHeight: 1, marginTop: 10, color: '#ffe14d', ...outline(16, '#2b2b6b'),
          filter: 'drop-shadow(0 10px 0 #2b2b6b)', letterSpacing: 2}}>LIFESTYLES</div>
      </div>
      {/* clip card */}
      <div style={{position: 'absolute', inset: 0, transform: `scale(${0.85 + 0.15 * inP})`, transformOrigin: `540px ${CARD.y + CARD.h / 2}px`, opacity: Math.min(1, inP * 1.5)}}>
        <div style={{position: 'absolute', left: CARD.x - 10, top: CARD.y - 10, width: CARD.w + 20, height: CARD.h + 20, borderRadius: 38, background: '#fff',
          boxShadow: '0 22px 50px #2a1f6a66, 0 10px 0 #2b2b6b'}} />
        <ClipCard lf={lf} />
        <div style={{position: 'absolute', left: CARD.x + 24, top: CARD.y - 34, fontFamily: BODY, fontWeight: 800, fontSize: 30, color: '#fff',
          background: '#ff4f7b', padding: '8px 22px', borderRadius: 30, boxShadow: '0 6px 0 #c2284f', transform: 'rotate(-2deg)'}}>🎬 Tiết dạy của tui nè!</div>
      </div>
      <Sparkles lf={lf} at={S(24.4)} />
      <Sparkles lf={lf} at={S(31.0)} />
      {/* stage tracker */}
      <div style={{position: 'absolute', left: 70, width: 840, top: 1050, height: 74}}>
        <div style={{position: 'absolute', left: 37, right: 37, top: 33, height: 8, borderRadius: 8, background: '#ffffff88'}} />
        <div style={{position: 'absolute', left: 37, top: 33, height: 8, borderRadius: 8, background: '#2b2b6b',
          width: interpolate(stage, [0, 4], [0, 766])}} />
        {STAGES.map((s, i) => {
          const active = i === stage, done = i < stage;
          const ap = active ? pop(lf, SUBS.find((x) => x.stage === i)!.from, 10) : 0;
          return (
            <div key={i} style={{position: 'absolute', left: i * 191.5, top: 0, width: 74, height: 74, borderRadius: '50%',
              background: active ? s.color : done ? '#2b2b6b' : '#ffffffcc', border: `5px solid ${active ? '#fff' : '#2b2b6b'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34, fontFamily: "'Noto Color Emoji'",
              transform: `scale(${active ? 1 + 0.25 * ap : 0.88})`, boxShadow: active ? `0 0 0 8px ${s.color}55` : 'none', color: '#fff'}}>
              {done ? <span style={{fontFamily: HEAD, fontSize: 40, color: '#fff'}}>✓</span> : s.icon}
            </div>
          );
        })}
      </div>
      {/* explanation box */}
      <div style={{position: 'absolute', left: 60, width: 860, top: 1170, height: 290}}>
        <div style={{position: 'absolute', inset: 0, background: '#fff', borderRadius: 40, border: '6px solid #2b2b6b', boxShadow: `0 12px 0 ${stg.color}`}} />
        <div style={{position: 'absolute', left: 40, top: -26, fontFamily: BODY, fontWeight: 800, fontSize: 30, color: '#fff', background: stg.color,
          padding: '6px 22px', borderRadius: 30, border: '4px solid #2b2b6b'}}>{stg.icon} {stg.name}</div>
        <div key={sub.from} style={{position: 'absolute', inset: '34px 30px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          textAlign: 'center', opacity: Math.min(1, sp * 2), transform: `translateY(${(1 - sp) * 26}px)`}}>
          <div style={{fontFamily: HEAD, fontWeight: 800, fontSize: sub.big ? 86 : 64, lineHeight: 1.05, color: stg.color,
            transform: sub.big ? `scale(${0.7 + 0.3 * sp})` : undefined}}>{sub.title}</div>
          <div style={{fontFamily: BODY, fontWeight: 600, fontSize: 38, lineHeight: 1.3, color: '#33335c', marginTop: 10}}>{sub.text}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ================= END CARD ================= */
const EndCard: React.FC = () => {
  const lf = useCurrentFrame();
  const inY = interpolate(lf, [0, 14], [1920, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  const p1 = pop(lf, 10, 10), p2 = pop(lf, 20, 12), p3 = pop(lf, 30, 12);
  return (
    <AbsoluteFill style={{transform: `translateY(${inY}px)`}}>
      <Bg />
      <div style={{position: 'absolute', left: 540 - 1000, top: 860 - 1000, width: 2000, height: 2000, borderRadius: '50%',
        background: 'repeating-conic-gradient(from 0deg, #ffffff30 0deg 9deg, transparent 9deg 22.5deg)', transform: `rotate(${lf * 0.4}deg)`}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 470, textAlign: 'center', fontSize: 200, lineHeight: 1, fontFamily: "'Noto Color Emoji'",
        transform: `scale(${p1}) rotate(${Math.sin(lf / 5) * 6}deg)`}}>😎</div>
      <div style={{position: 'absolute', left: 60, width: 880, top: 720, textAlign: 'center', transform: `scale(${p2})`}}>
        <div style={{fontFamily: HEAD, fontWeight: 800, fontSize: 98, lineHeight: 1.05, color: '#fff', ...outline(16, '#2b2b6b'),
          filter: 'drop-shadow(0 10px 0 #2b2b6b)'}}>Cô giáo tiếng Anh<br />thích A.I</div>
      </div>
      <div style={{position: 'absolute', left: 90, width: 820, top: 1030, display: 'flex', justifyContent: 'center', transform: `scale(${p3})`}}>
        <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 40, lineHeight: 1.3, color: '#2b2b6b', background: '#fff', padding: '20px 34px',
          borderRadius: 34, border: '5px solid #2b2b6b', boxShadow: '0 10px 0 #ff4f7b', textAlign: 'center'}}>
          Follow để lấy thêm ý tưởng<br />thao giảng nha! 💖
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ================= MAIN ================= */
export const Main: React.FC = () => {
  useFonts();
  return (
    <AbsoluteFill style={{background: '#b9b4ff'}}>
      <Sequence from={75} durationInFrames={310} layout="none"><AbsoluteFill style={{zIndex: 0}}><SceneBookWrap /></AbsoluteFill></Sequence>
      <Sequence from={0} durationInFrames={84}><SceneA /></Sequence>
      <Sequence from={0} durationInFrames={400}><Caption /></Sequence>
      <Sequence from={368} durationInFrames={132}><SceneE /></Sequence>
      <Sequence from={495} durationInFrames={170}><SceneF /></Sequence>
      <Sequence from={CLIP_START} durationInFrames={END_START - CLIP_START + 20}><ClipIn /></Sequence>
      <Sequence from={END_START} durationInFrames={TOTAL - END_START}><EndCard /></Sequence>
    </AbsoluteFill>
  );
};
const SceneBookWrap: React.FC = () => {
  const lf = useCurrentFrame();
  return <AbsoluteFill style={{opacity: interpolate(lf, [0, 6], [0, 1], clamp)}}><SceneBook /></AbsoluteFill>;
};
const ClipIn: React.FC = () => {
  const lf = useCurrentFrame();
  const flash = interpolate(lf, [0, 12], [1, 0], clamp);
  return (
    <AbsoluteFill>
      <ClipSection />
      <AbsoluteFill style={{background: '#fff', opacity: flash}} />
    </AbsoluteFill>
  );
};

/* ================= THUMBNAIL ================= */
export const Thumb: React.FC = () => {
  useFonts();
  return (
    <AbsoluteFill>
      <Bg />
      <AbsoluteFill style={{opacity: 0.95}}><Marquee f={40} /></AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, #1b145000 0%, #1b1450cc 30%, #1b1450cc 70%, #1b145000 100%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 330, display: 'flex', justifyContent: 'center'}}>
        <div style={{fontFamily: BODY, fontWeight: 800, fontSize: 46, color: '#fff', background: '#ff4f7b', padding: '14px 36px', borderRadius: 60,
          boxShadow: '0 8px 0 #c2284f', transform: 'rotate(-2deg)'}}>🚨 Tiết nghiên cứu bài học</div>
      </div>
      <div style={{position: 'absolute', left: 40, right: 40, top: 470, textAlign: 'center', fontFamily: HEAD, fontWeight: 800, fontSize: 170, lineHeight: 1,
        color: '#ffe14d', ...outline(20, '#2b2b6b'), filter: 'drop-shadow(0 12px 0 #2b2b6b)', transform: 'rotate(-3deg)'}}>CỨU TUI<br />VỚI! 😭</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 900, textAlign: 'center', fontFamily: HEAD, fontWeight: 800, fontSize: 92, lineHeight: 1.05,
        color: '#fff', ...outline(14, '#ff3d6e')}}>Unit 6: LIFESTYLES</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1010, textAlign: 'center', fontFamily: BODY, fontWeight: 800, fontSize: 44, color: '#fff'}}>Global 8 · Lesson 2: A Closer Look 1</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1140, display: 'flex', justifyContent: 'center'}}>
        <div style={{fontFamily: HEAD, fontWeight: 800, fontSize: 80, color: '#7a4cff', background: '#fff', padding: '14px 44px', borderRadius: 40,
          border: '7px solid #2b2b6b', boxShadow: '0 12px 0 #ffe14d', transform: 'rotate(3deg)'}}>Có tui đây! 😎</div>
      </div>
    </AbsoluteFill>
  );
};
