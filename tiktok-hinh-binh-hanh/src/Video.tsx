import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import {
  Bubble,
  BODY,
  C,
  Emoji,
  Floaters,
  GraphBg,
  HEAD,
  Handle,
  Outline,
  PopText,
  ShapeSvg,
  Sunburst,
  fadeWin,
  shake,
  useFonts,
  usePop,
} from "./ui";
import { Thumb } from "./Thumb";

/* ---------------- timeline (frames @30fps) ---------------- */
const S2 = 55; // "Lại còn chủ đề hình bình hành..."
const S3 = 131; // "Trời ơiii..."
const S4 = 268; // "Bình tĩnh..."
const S5 = 430; // "Coi thử cái này nhaaa!"
const SONG = 471; // clip starts
const A_LEN = 170; // song part A (lyrics start: circle)
const B_START = SONG + A_LEN - 6; // 635 (6-frame overlap)
const B_LEN = 480; // song part B (parallelogram)
const OUTRO = B_START + B_LEN; // 1115
const THUMB = OUTRO + 150; // 1265
export const TOTAL = THUMB + 45; // 1310

/* clip frame geometry (shared by S5 + song) */
const FR = { left: 20, top: 560, w: 1040, h: 585 };

/* ======================================================== */
/*                        BACKGROUND                        */
/* ======================================================== */
const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const mint = frame < S3 + 6 || frame >= OUTRO;
  const gloom = frame >= S3 && frame < S4 + 8;
  const sun = frame >= S4 && frame < SONG + 10;
  const gloomOp = interpolate(frame, [S3, S3 + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const sunOp = interpolate(frame, [S4, S4 + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      {mint && (
        <AbsoluteFill>
          <GraphBg top="#c9f3e6" bottom="#7fd6bf" />
          <Floaters />
        </AbsoluteFill>
      )}
      {gloom && (
        <AbsoluteFill style={{ opacity: gloomOp }}>
          <GraphBg top="#6d7da0" bottom="#2b3452" line="rgba(255,255,255,0.18)" drift={false} />
          <Rain />
        </AbsoluteFill>
      )}
      {sun && (
        <AbsoluteFill style={{ opacity: sunOp }}>
          <Sunburst a="#ffc93c" b="#ffb21a" />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

const Rain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {Array.from({ length: 34 }, (_, i) => {
        const x = (i * 157) % 1080;
        const speed = 38 + (i % 5) * 6;
        const y = ((frame * speed + i * 293) % 2200) - 200;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: 5,
              height: 70,
              borderRadius: 3,
              background: "rgba(200,225,255,0.45)",
              transform: "rotate(12deg)",
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/* ======================================================== */
/*                   SCENE 1 — HOOK (0–55)                  */
/* ======================================================== */
const coverPose = (frame: number, fps: number) => {
  // enter slam
  const p = spring({ frame, fps, config: { damping: 12, stiffness: 180, mass: 0.8 } });
  let x = 490,
    y = 930,
    s = interpolate(p, [0, 1], [2.3, 1]),
    r = interpolate(p, [0, 1], [-16, -5]);
  // move to corner in scene 2
  const q = spring({ frame: frame - S2, fps, config: { damping: 14, stiffness: 120 } });
  x = interpolate(q, [0, 1], [x, 215]);
  y = interpolate(q, [0, 1], [y, 650]);
  s = s * interpolate(q, [0, 1], [1, 0.45]);
  r = interpolate(q, [0, 1], [r, -11]);
  return { x, y, s, r };
};

const Cover: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame >= S3 + 10) return null;
  const pose = coverPose(frame, fps);
  const sh = shake(frame, 5, 14, 26);
  const exit = interpolate(frame, [S3 - 4, S3 + 8], [0, -1400], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  return (
    <div
      style={{
        position: "absolute",
        left: pose.x - 300 + sh.x,
        top: pose.y - 415 + sh.y + exit,
        width: 600,
        height: 830,
        transform: `scale(${pose.s}) rotate(${pose.r + sh.r}deg)`,
        borderRadius: 22,
        overflow: "hidden",
        border: "10px solid #fff",
        boxShadow: `0 22px 0 ${C.ink}, 0 30px 60px rgba(0,0,0,0.35)`,
      }}
    >
      <Img src={staticFile("cover.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </div>
  );
};

const Scene1: React.FC = () => {
  const frame = useCurrentFrame();
  const q = usePop(30, 8, 200);
  return (
    <AbsoluteFill>
      <PopText start={1} end={S2} y={250} size={140} color={C.yellow} rot={-3}>
        DẠY TOÁN
      </PopText>
      <PopText start={14} end={S2} y={400} size={92} color="#fff" rot={2} wobble>
        BẰNG TIẾNG ANH Á?!
      </PopText>
      {/* flying question marks */}
      {frame >= 28 && frame < S2 && (
        <>
          <div style={{ position: "absolute", left: 790, top: 640, transform: `scale(${q}) rotate(${12 + Math.sin(frame / 3) * 10}deg)` }}>
            <Outline size={190} color={C.coral}>?</Outline>
          </div>
          <div style={{ position: "absolute", left: 70, top: 1020, transform: `scale(${q}) rotate(${-14 + Math.sin(frame / 3.5) * 10}deg)` }}>
            <Outline size={150} color={C.purple}>!</Outline>
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};

/* ======================================================== */
/*          SCENE 2 — "HÌNH BÌNH HÀNH" (55–131)             */
/* ======================================================== */
const Scene2: React.FC = () => {
  const frame = useCurrentFrame(); // local
  const { fps } = useVideoConfig();
  const drop = spring({ frame: frame - 2, fps, config: { damping: 9, stiffness: 140, mass: 0.9 } });
  const swing = Math.sin(frame / 5) * 4 * Math.exp(-frame / 25);
  const bannerY = interpolate(drop, [0, 1], [-400, 1010]);
  const exit = interpolate(frame, [70, 80], [0, 1300], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  // ellipse draw
  const draw = interpolate(frame, [28, 42], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const tag = usePop(40, 9, 200);
  const W = 1000;
  const k = W / 864;
  return (
    <AbsoluteFill>
      <PopText start={0} end={74} y={270} size={84} color="#fff" rot={-2}>
        LẠI CÒN CHỦ ĐỀ...
      </PopText>
      <PopText start={22} end={74} y={395} size={118} color={C.purple} rot={2} wobble>
        HÌNH BÌNH HÀNH!
      </PopText>
      {/* banner */}
      <div
        style={{
          position: "absolute",
          left: 490 - W / 2,
          top: bannerY - (218 * k) / 2 + exit,
          width: W,
          transform: `rotate(${swing}deg)`,
          transformOrigin: "50% 0%",
          filter: "drop-shadow(0 14px 0 rgba(31,42,68,0.9))",
        }}
      >
        <Img src={staticFile("title.png")} style={{ width: W, display: "block", borderRadius: 18 }} />
        <svg
          width={W}
          height={218 * k}
          viewBox={`0 0 ${W} ${218 * k}`}
          style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}
        >
          <ellipse
            cx={432}
            cy={(145 / 218) * 218 * k - 7}
            rx={200}
            ry={60}
            fill="none"
            stroke={C.coral}
            strokeWidth={11}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={draw}
            transform={`rotate(-3 432 ${(145 / 218) * 218 * k})`}
          />
        </svg>
      </div>
      {/* sticker */}
      {frame >= 40 && (
        <div
          style={{
            position: "absolute",
            left: 610,
            top: 640 - exit * 0.2,
            transform: `translate(-50%,-50%) scale(${tag}) rotate(${7 + Math.sin(frame / 4) * 2}deg)`,
            background: C.yellow,
            border: `7px solid ${C.ink}`,
            boxShadow: `0 10px 0 ${C.ink}`,
            borderRadius: 26,
            padding: "10px 26px",
            textAlign: "center",
            opacity: interpolate(frame, [70, 76], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          }}
        >
          <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 60, color: C.ink, lineHeight: 1.05 }}>
            Parallelogram?? <Emoji size={56}>🤯</Emoji>
          </div>
          <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 30, color: C.ink }}>tiếng Anh nói sao ta?</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ======================================================== */
/*           SCENE 3 — "TRỜI ƠI... HU HU" (131–268)         */
/* ======================================================== */
const camKeys = [
  // t, cx, cy (page px), zoom, rot
  { t: 0, cx: 915, cy: 554, z: 1.0, r: 3 },
  { t: 14, cx: 915, cy: 554, z: 1.0, r: -1 },
  { t: 40, cx: 310, cy: 420, z: 2.15, r: 0 },
  { t: 52, cx: 310, cy: 420, z: 2.15, r: 0 },
  { t: 78, cx: 1360, cy: 360, z: 1.95, r: 0 },
  { t: 90, cx: 915, cy: 554, z: 0.98, r: -2 },
  { t: 139, cx: 915, cy: 554, z: 0.9, r: -3 },
];
const cam = (t: number) => {
  let i = 0;
  while (i < camKeys.length - 2 && t > camKeys[i + 1].t) i++;
  const a = camKeys[i],
    b = camKeys[i + 1];
  const u = Easing.inOut(Easing.cubic)(Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))));
  const z = Math.exp(Math.log(a.z) + (Math.log(b.z) - Math.log(a.z)) * u);
  return { cx: a.cx + (b.cx - a.cx) * u, cy: a.cy + (b.cy - a.cy) * u, z, r: a.r + (b.r - a.r) * u };
};

const Scene3: React.FC = () => {
  const frame = useCurrentFrame(); // local
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 13, stiffness: 120 } });
  const exit = interpolate(frame, [130, 139], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const c = cam(frame);
  const VW = 1020,
    VH = 760,
    VX = 30,
    VY = 560;
  const base = VW / 1830;
  const s = base * c.z;
  const grey = interpolate(frame, [82, 96], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const sh = shake(frame, 86, 40, 16);
  const shT = shake(frame, 0, 30, 14);
  return (
    <AbsoluteFill>
      {/* book viewport */}
      <div
        style={{
          position: "absolute",
          left: VX + sh.x,
          top: VY + sh.y + interpolate(enter, [0, 1], [1300, 0]) + exit * 80,
          width: VW,
          height: VH,
          borderRadius: 34,
          overflow: "hidden",
          background: "#fff",
          border: `9px solid #fff`,
          boxShadow: `0 18px 0 ${C.ink}, 0 30px 60px rgba(0,0,0,0.4)`,
          transform: `rotate(${interpolate(enter, [0, 1], [8, 0]) + sh.r}deg) scale(${1 - exit * 0.4})`,
          opacity: 1 - exit,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: VW / 2 - c.cx * s,
            top: VH / 2 - c.cy * s,
            width: 1830 * s,
            height: 1108 * s,
            transform: `rotate(${c.r}deg)`,
            filter: `grayscale(${grey * 0.75}) brightness(${1 - grey * 0.15})`,
          }}
        >
          <Img src={staticFile("page.png")} style={{ width: "100%", height: "100%" }} />
        </div>
        <AbsoluteFill style={{ background: `rgba(60,90,160,${grey * 0.25})` }} />
      </div>

      {/* top text */}
      <div style={{ position: "absolute", left: shT.x, top: shT.y, width: 1080, height: 1920 }}>
        <PopText start={0} end={32} y={330} size={150} color={C.coral} rot={-3} wobble>
          TRỜI ƠIIII!
        </PopText>
      </div>
      <PopText start={32} end={86} y={270} size={96} color="#fff" rot={-2}>
        LÀM SAO DẠY
      </PopText>
      <PopText start={38} end={86} y={400} size={96} color={C.yellow} rot={2} wobble>
        CHO HAY ĐÂY?
      </PopText>
      <PopText start={86} end={139} y={340} size={150} color="#7cc4ff" rot={-2} wobble>
        HU HU HU
      </PopText>
      {frame >= 86 && <Tears t={frame - 86} />}
    </AbsoluteFill>
  );
};

const Tears: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    {Array.from({ length: 14 }, (_, i) => {
      const x = 90 + ((i * 131) % 800);
      const delay = (i * 5) % 30;
      const tt = t - delay;
      if (tt < 0) return null;
      const y = 430 + tt * tt * 0.9 + (i % 3) * 30;
      return (
        <div key={i} style={{ position: "absolute", left: x, top: y, opacity: interpolate(y, [430, 1500], [1, 0], { extrapolateRight: "clamp" }) }}>
          <Emoji size={60 + (i % 3) * 14}>💧</Emoji>
        </div>
      );
    })}
  </AbsoluteFill>
);

/* ======================================================== */
/*          SCENE 4 — "BÌNH TĨNH... HA HA" (268–430)        */
/* ======================================================== */
const Scene4: React.FC = () => {
  const frame = useCurrentFrame(); // local, 0 = abs 268
  const { fps } = useVideoConfig();
  const flash = interpolate(frame, [0, 10], [0.8, 0], { extrapolateRight: "clamp" });
  const hero = spring({ frame: frame - 1, fps, config: { damping: 8, stiffness: 160 } });
  const laughing = frame >= 126;
  const bounce = laughing ? Math.abs(Math.sin(frame / 2.4)) * 40 : Math.abs(Math.sin(frame / 6)) * 14;
  const bulb = usePop(52, 8, 180);
  const thumb = usePop(84, 8, 180);
  const out = interpolate(frame, [156, 164], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const glow = 0.6 + Math.sin(frame / 3) * 0.25;
  const HA = "HA HA HA HA!".split("");
  const palette = [C.coral, C.orange, C.blue, C.purple, C.pink, C.green];
  return (
    <AbsoluteFill>
      <PopText start={2} end={50} y={300} size={150} color={C.blue} rot={-4}>
        BÌNH TĨNH!
      </PopText>
      <PopText start={17} end={50} y={445} size={112} color={C.green} rot={4}>
        BÌNH TĨNH!
      </PopText>
      <PopText start={52} end={124} y={290} size={120} color="#fff" rot={-3}>
        TUI CÓ CÁCH NÈ!
      </PopText>
      <PopText start={84} end={124} y={430} size={104} color={C.coral} rot={3} wobble>
        ĐỪNG LO!
      </PopText>
      {/* HA HA letters */}
      {frame >= 126 && (
        <div style={{ position: "absolute", left: 0, width: 980, top: 300, display: "flex", justifyContent: "center" }}>
          {HA.map((ch, i) => {
            const p = spring({ frame: frame - 126 - i * 1.2, fps, config: { damping: 7, stiffness: 220 } });
            const yy = Math.sin((frame - i * 3) / 2.5) * 22;
            return (
              <div key={i} style={{ transform: `translateY(${yy}px) scale(${p}) rotate(${(i % 2 ? 1 : -1) * 8}deg)`, width: ch === " " ? 30 : undefined }}>
                <Outline size={124} color={palette[i % palette.length]}>
                  {ch === " " ? "\u00a0" : ch}
                </Outline>
              </div>
            );
          })}
        </div>
      )}
      {/* hero */}
      <div
        style={{
          position: "absolute",
          left: 490,
          top: 860 - bounce,
          transform: `translate(-50%,-50%) scale(${hero * out}) rotate(${laughing ? Math.sin(frame / 1.8) * 9 : Math.sin(frame / 8) * 4}deg)`,
        }}
      >
        <div
          style={{
            width: 420,
            height: 420,
            borderRadius: 210,
            background: "#fff",
            border: `12px solid ${C.ink}`,
            boxShadow: `0 18px 0 ${C.ink}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Emoji size={300}>{laughing ? "🤣" : "😎"}</Emoji>
        </div>
        {frame >= 52 && frame < 126 && (
          <div style={{ position: "absolute", left: 270, top: -150, transform: `scale(${bulb}) rotate(14deg)` }}>
            <div
              style={{
                position: "absolute",
                left: -40,
                top: -40,
                width: 260,
                height: 260,
                borderRadius: 130,
                background: `radial-gradient(circle, rgba(255,255,255,${glow}) 0%, rgba(255,255,255,0) 70%)`,
              }}
            />
            <Emoji size={180}>💡</Emoji>
          </div>
        )}
        {frame >= 84 && frame < 126 && (
          <div style={{ position: "absolute", left: -140, top: 220, transform: `scale(${thumb}) rotate(-12deg)` }}>
            <Emoji size={170}>👍</Emoji>
          </div>
        )}
      </div>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
    </AbsoluteFill>
  );
};

/* ======================================================== */
/*       SCENE 5 — "COI THỬ CÁI NÀY NHAAA!" (430–471)       */
/* ======================================================== */
const Scene5: React.FC = () => {
  const frame = useCurrentFrame(); // local 0 = abs 430
  const { fps } = useVideoConfig();
  const tv = spring({ frame: frame - 2, fps, config: { damping: 11, stiffness: 160 } });
  const press = frame >= 32 ? interpolate(frame, [32, 35, 39], [1, 0.75, 1.6], { extrapolateRight: "clamp" }) : 1 + Math.sin(frame / 3) * 0.06;
  const btnOp = interpolate(frame, [36, 41], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const arrow = Math.sin(frame / 3) * 16;
  return (
    <AbsoluteFill>
      <PopText start={1} y={280} size={104} color="#fff" rot={-3}>
        COI THỬ CÁI NÀY
      </PopText>
      <PopText start={8} y={405} size={120} color={C.coral} rot={3} wobble>
        NHAAA! <Emoji size={110}>👇</Emoji>
      </PopText>
      <div
        style={{
          position: "absolute",
          left: FR.left,
          top: FR.top,
          width: FR.w,
          height: FR.h,
          transform: `scale(${tv}) translateY(${arrow * 0})`,
          borderRadius: 34,
          overflow: "hidden",
          border: "9px solid #fff",
          boxShadow: `0 16px 0 ${C.ink}, 0 30px 60px rgba(0,0,0,0.35)`,
        }}
      >
        <Img src={staticFile("songA_first.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <AbsoluteFill style={{ background: `rgba(31,42,68,${0.45 * btnOp})` }} />
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: btnOp }}>
          <div
            style={{
              width: 200,
              height: 200,
              borderRadius: 100,
              background: C.coral,
              border: "10px solid #fff",
              boxShadow: `0 10px 0 ${C.ink}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `scale(${press})`,
            }}
          >
            <div style={{ width: 0, height: 0, marginLeft: 18, borderTop: "46px solid transparent", borderBottom: "46px solid transparent", borderLeft: "74px solid #fff" }} />
          </div>
        </AbsoluteFill>
      </div>
    </AbsoluteFill>
  );
};

/* ======================================================== */
/*                     SONG (471–1115)                      */
/* ======================================================== */
const VocabCard: React.FC<{
  start: number;
  end: number;
  icon: React.ReactNode;
  en: string;
  vi: string;
  color: string;
}> = ({ start, end, icon, en, vi, color }) => {
  const frame = useCurrentFrame();
  const p = usePop(start, 10, 190);
  if (frame < start || frame > end) return null;
  const out = interpolate(frame, [end - 6, end], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        width: 860,
        top: 1235,
        height: 230,
        transform: `translateX(${interpolate(p, [0, 1], [-200, 0]) + (1 - out) * 120}px) scale(${interpolate(p, [0, 1], [0.7, 1])}) rotate(${interpolate(p, [0, 1], [-6, -1.5])}deg)`,
        opacity: Math.min(1, p * 2) * out,
        background: "#fff",
        borderRadius: 36,
        border: `8px solid ${C.ink}`,
        boxShadow: `0 14px 0 ${C.ink}`,
        display: "flex",
        alignItems: "center",
        padding: "0 34px",
        gap: 30,
      }}
    >
      <div
        style={{
          width: 180,
          height: 160,
          flexShrink: 0,
          borderRadius: 28,
          background: `${color}22`,
          border: `5px dashed ${color}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </div>
      <div>
        <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: en.length > 12 ? 70 : 82, color, lineHeight: 1 }}>{en}</div>
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 44, color: C.ink, marginTop: 8 }}>= {vi}</div>
      </div>
    </div>
  );
};

const ParaIcon: React.FC<{ mode: "fill" | "opp" | "par"; t: number }> = ({ mode, t }) => {
  const blink = 0.5 + 0.5 * Math.sin(t / 3);
  return (
    <svg width={150} height={100} viewBox="-8 -8 156 106">
      <polygon points="35,10 140,10 105,80 0,80" fill={mode === "fill" ? C.green : "#dff7ff"} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
      {mode === "opp" && (
        <>
          <line x1="35" y1="10" x2="140" y2="10" stroke={C.coral} strokeWidth={11} strokeLinecap="round" opacity={0.4 + 0.6 * blink} />
          <line x1="0" y1="80" x2="105" y2="80" stroke={C.coral} strokeWidth={11} strokeLinecap="round" opacity={0.4 + 0.6 * blink} />
        </>
      )}
      {mode === "par" && (
        <>
          <line x1="35" y1="10" x2="0" y2="80" stroke={C.purple} strokeWidth={11} strokeLinecap="round" opacity={0.4 + 0.6 * blink} />
          <line x1="140" y1="10" x2="105" y2="80" stroke={C.purple} strokeWidth={11} strokeLinecap="round" opacity={0.4 + 0.6 * blink} />
          <text x="62" y="56" fontFamily="Baloo 2" fontWeight={800} fontSize={40} fill={C.purple}>∥</text>
        </>
      )}
    </svg>
  );
};

const SongScene: React.FC = () => {
  const frame = useCurrentFrame(); // abs (rendered outside Sequence)
  const { fps } = useVideoConfig();
  const header = usePop(SONG + 4, 10, 180);
  if (frame < SONG || frame >= OUTRO + 8) return null;
  const inF = spring({ frame: frame - SONG, fps, config: { damping: 14, stiffness: 160 } });
  const bOp = interpolate(frame, [B_START, B_START + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const outOp = interpolate(frame, [OUTRO - 4, OUTRO + 6], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  // wipe parallelogram between A and B
  const wipe = interpolate(frame, [B_START - 8, B_START + 10], [-1500, 1500], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.quad) });
  const showWipe = frame >= B_START - 8 && frame <= B_START + 10;
  const note = (i: number) => Math.sin((frame + i * 9) / 5) * 14;
  return (
    <AbsoluteFill style={{ opacity: outOp }}>
      {/* blurred bg */}
      <AbsoluteFill style={{ overflow: "hidden", background: "#3b2d6e" }}>
        <Sequence from={SONG} durationInFrames={A_LEN} layout="none">
          <OffthreadVideo muted src={staticFile("blurA.mp4")} style={{ position: "absolute", left: -1166, top: 0, width: 3413, height: 1920 }} />
        </Sequence>
        <Sequence from={B_START} durationInFrames={B_LEN} layout="none">
          <OffthreadVideo muted src={staticFile("blurB.mp4")} style={{ position: "absolute", left: -1166, top: 0, width: 3413, height: 1920, opacity: bOp }} />
        </Sequence>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(76,29,149,0.55) 0%, rgba(30,27,75,0.25) 45%, rgba(76,29,149,0.6) 100%)" }} />
        <AbsoluteFill
          style={{
            backgroundImage: "linear-gradient(rgba(255,255,255,0.12) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.12) 2px, transparent 2px)",
            backgroundSize: "60px 60px",
          }}
        />
      </AbsoluteFill>

      {/* header */}
      <div style={{ position: "absolute", left: 490, top: 215, transform: `translateX(-50%) scale(${header})` }}>
        <div
          style={{
            background: C.mint,
            color: "#fff",
            fontFamily: BODY,
            fontWeight: 800,
            fontSize: 36,
            padding: "8px 28px",
            borderRadius: 30,
            border: "5px solid #fff",
            whiteSpace: "nowrap",
            textAlign: "center",
          }}
        >
          Toán 4 • Bài 31 • Hình bình hành
        </div>
      </div>
      <div style={{ position: "absolute", left: 490, top: 395, transform: `translate(-50%,-50%) scale(${header}) rotate(-2deg)`, whiteSpace: "nowrap" }}>
        <Outline size={150} color={C.yellow}>
          SHAPES RAP!
        </Outline>
      </div>
      <div style={{ position: "absolute", left: 40, top: 175 + note(0) }}>
        <Emoji size={80}>🎤</Emoji>
      </div>
      <div style={{ position: "absolute", left: 845, top: 175 + note(1) }}>
        <Emoji size={80}>🎵</Emoji>
      </div>

      {/* clip frame */}
      <div
        style={{
          position: "absolute",
          left: FR.left,
          top: FR.top,
          width: FR.w,
          height: FR.h,
          borderRadius: 34,
          overflow: "hidden",
          border: "9px solid #fff",
          boxShadow: `0 16px 0 ${C.ink}, 0 30px 70px rgba(0,0,0,0.45)`,
          transform: `scale(${interpolate(inF, [0, 1], [0.92, 1])})`,
          background: "#000",
        }}
      >
        <Sequence from={SONG} durationInFrames={A_LEN} layout="none">
          <OffthreadVideo
            src={staticFile("songA.mp4")}
            volume={(f) => 0.85 * interpolate(f, [0, 4, A_LEN - 6, A_LEN], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
            style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%" }}
          />
        </Sequence>
        <Sequence from={B_START} durationInFrames={B_LEN} layout="none">
          <OffthreadVideo
            src={staticFile("songB.mp4")}
            volume={(f) => 0.85 * interpolate(f, [0, 6, B_LEN - 18, B_LEN], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
            style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", opacity: bOp }}
          />
        </Sequence>
        {/* flash on start */}
        <AbsoluteFill style={{ background: "#fff", opacity: interpolate(frame, [SONG, SONG + 8], [0.9, 0], { extrapolateRight: "clamp" }) }} />
      </div>

      {/* vocab cards */}
      <VocabCard
        start={SONG + 6}
        end={B_START - 4}
        color={C.pink}
        en="circle"
        vi="hình tròn"
        icon={<div style={{ width: 110, height: 110, borderRadius: 60, background: C.yellow, border: `6px solid ${C.ink}` }} />}
      />
      <VocabCard start={B_START + 8} end={B_START + 171} color={C.green} en="parallelogram" vi="hình bình hành" icon={<ParaIcon mode="fill" t={frame} />} />
      <VocabCard start={B_START + 173} end={B_START + 349} color={C.coral} en="opposite sides" vi="các cạnh đối diện" icon={<ParaIcon mode="opp" t={frame} />} />
      <VocabCard start={B_START + 351} end={OUTRO} color={C.purple} en="parallel" vi="song song" icon={<ParaIcon mode="par" t={frame} />} />

      {/* parallelogram wipe */}
      {showWipe && (
        <div
          style={{
            position: "absolute",
            left: wipe - 600,
            top: -100,
            width: 1400,
            height: 2200,
            background: `linear-gradient(90deg, ${C.yellow}, ${C.orange} 50%, ${C.pink})`,
            transform: "skewX(-18deg)",
            boxShadow: `0 0 0 18px #fff`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};

/* ======================================================== */
/*                     OUTRO (1115–1265)                    */
/* ======================================================== */
const OutroCard: React.FC<{ start: number; y: number; kind: "para" | "rhombus"; color: string; en: string; vi: string }> = ({ start, y, kind, color, en, vi }) => {
  const frame = useCurrentFrame();
  const p = usePop(start, 10, 180);
  if (frame < start) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        width: 860,
        top: y,
        height: 230,
        transform: `translateY(${interpolate(p, [0, 1], [140, 0])}px) scale(${interpolate(p, [0, 1], [0.6, 1])})`,
        opacity: Math.min(1, p * 2),
        background: "#fff",
        borderRadius: 36,
        border: `8px solid ${C.ink}`,
        boxShadow: `0 14px 0 ${C.ink}`,
        display: "flex",
        alignItems: "center",
        padding: "0 36px",
        gap: 34,
      }}
    >
      <div style={{ transform: `rotate(${Math.sin(frame / 10) * 6}deg)` }}>
        <ShapeSvg kind={kind} color={color} size={190} stroke={C.ink} sw={7} />
      </div>
      <div>
        <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 76, color, lineHeight: 1 }}>{en}</div>
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 46, color: C.ink, marginTop: 8 }}>= {vi}</div>
      </div>
    </div>
  );
};

const Outro: React.FC = () => {
  const frame = useCurrentFrame(); // local
  const cta = usePop(48, 9, 170);
  const pulse = 1 + Math.sin(frame / 4) * 0.04;
  const fadeOut = interpolate(frame, [142, 150], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <PopText start={2} y={300} size={120} color={C.yellow} rot={-3}>
        NHỚ NHA!
      </PopText>
      <div style={{ position: "absolute", left: 490, top: 410, transform: "translateX(-50%)", whiteSpace: "nowrap", opacity: fadeWin(frame, 6, 999, 8, 1) }}>
        <Outline size={56} color="#fff" sw={10}>
          Bài 31 • Toán 4
        </Outline>
      </div>
      <OutroCard start={10} y={540} kind="para" color={C.green} en="parallelogram" vi="hình bình hành" />
      <OutroCard start={24} y={820} kind="rhombus" color={C.pink} en="rhombus" vi="hình thoi" />
      {frame >= 48 && (
        <div style={{ position: "absolute", left: 490, top: 1170, transform: `translateX(-50%) scale(${cta * pulse})`, textAlign: "center", whiteSpace: "nowrap" }}>
          <div
            style={{
              background: C.coral,
              color: "#fff",
              fontFamily: HEAD,
              fontWeight: 800,
              fontSize: 54,
              padding: "6px 40px",
              borderRadius: 50,
              border: "7px solid #fff",
              boxShadow: `0 10px 0 ${C.ink}`,
            }}
          >
            + Follow để học vui mỗi ngày!
          </div>
        </div>
      )}
      {frame >= 56 && <Handle y={1330} scale={usePopScale(frame, 56)} />}
    </AbsoluteFill>
  );
};
const usePopScale = (frame: number, start: number) =>
  spring({ frame: frame - start, fps: 30, config: { damping: 10, stiffness: 180 } });

/* ======================================================== */
/*                          AUDIO                           */
/* ======================================================== */
const sfx: [number, string, number][] = [
  [4, "thud.wav", 0.7],
  [15, "pop.wav", 0.5],
  [29, "boing.wav", 0.35],
  [S2 - 3, "whoosh.wav", 0.45],
  [S2 + 14, "thud.wav", 0.45],
  [S2 + 28, "pop.wav", 0.5],
  [S2 + 40, "pop.wav", 0.5],
  [S3 - 4, "whoosh.wav", 0.5],
  [S3 + 32, "pop.wav", 0.4],
  [S3 + 84, "wahwah.wav", 0.55],
  [S4 - 2, "sparkle.wav", 0.5],
  [S4 + 2, "boing.wav", 0.4],
  [S4 + 17, "boing.wav", 0.4],
  [S4 + 52, "ding.wav", 0.5],
  [S4 + 84, "pop.wav", 0.5],
  [S5 + 2, "whoosh.wav", 0.4],
  [S5 + 33, "pop.wav", 0.6],
  [B_START - 9, "whoosh.wav", 0.35],
  [OUTRO + 2, "sparkle.wav", 0.45],
  [OUTRO + 10, "pop.wav", 0.5],
  [OUTRO + 24, "pop.wav", 0.5],
  [OUTRO + 48, "ding.wav", 0.4],
  [THUMB, "sparkle.wav", 0.4],
];

const AudioLayer: React.FC = () => (
  <>
    <Sequence from={0} durationInFrames={SONG}>
      <Audio src={staticFile("voice.wav")} volume={1} />
    </Sequence>
    {sfx.map(([f, file, v], i) => (
      <Sequence key={i} from={f} durationInFrames={60}>
        <Audio src={staticFile(file)} volume={v} />
      </Sequence>
    ))}
    <Sequence from={OUTRO} durationInFrames={150}>
      <Audio src={staticFile("outro.wav")} volume={0.45} />
    </Sequence>
  </>
);

/* ======================================================== */
/*                           MAIN                           */
/* ======================================================== */
export const Main: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Background />
      {frame < S3 + 10 && frame < S2 && <Scene1 />}
      <Cover />
      <Sequence from={S2} durationInFrames={S3 - S2 + 6}>
        <Scene2 />
      </Sequence>
      <Sequence from={S3} durationInFrames={S4 - S3 + 2}>
        <Scene3 />
      </Sequence>
      <Sequence from={S4} durationInFrames={S5 - S4}>
        <Scene4 />
      </Sequence>
      <Sequence from={S5} durationInFrames={SONG - S5 + 2}>
        <Scene5 />
      </Sequence>
      <SongScene />
      <Sequence from={OUTRO} durationInFrames={150}>
        <Outro />
      </Sequence>
      <Sequence from={THUMB} durationInFrames={TOTAL - THUMB}>
        <ThumbIn />
      </Sequence>

      {/* subtitles (speech bubbles) */}
      <Bubble start={2} end={S2} who="A" text="Dạy Toán bằng tiếng Anh á?" y={1390} />
      <Bubble start={S2} end={S3} who="A" text="Lại còn chủ đề hình bình hành nữa chớ!" y={1360} />
      <Bubble start={S3} end={S3 + 32} who="A" text="Trời ơiiii! 😫" y={1390} />
      <Bubble start={S3 + 32} end={S3 + 86} who="A" text="Làm sao dạy cho hay bây giờ?" y={1390} />
      <Bubble start={S3 + 86} end={S4} who="A" text="Hu hu hu... 😭" y={1390} />
      <Bubble start={S4 + 2} end={S4 + 50} who="B" text="Bình tĩnh, bình tĩnh!" y={1260} />
      <Bubble start={S4 + 50} end={S4 + 125} who="B" text="Tui có cách nè, bà đừng lo!" y={1260} />
      <Bubble start={S4 + 125} end={S5} who="B" text="Ha ha ha ha! 🤣" y={1260} />
      <Bubble start={S5} end={SONG} who="B" text="Coi thử cái này nhaaa!" y={1260} />
      <AudioLayer />
    </AbsoluteFill>
  );
};

const ThumbIn: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: interpolate(frame, [0, 6], [0, 1], { extrapolateRight: "clamp" }) }}>
      <Thumb />
    </AbsoluteFill>
  );
};
