import React, { useEffect, useState } from "react";
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export const HEAD = "'Baloo 2', sans-serif";
export const BODY = "'Be Vietnam Pro', sans-serif";
export const EMOJI = "'Noto Color Emoji'";

export const C = {
  ink: "#1f2a44",
  mint: "#5cc9ad",
  mintLight: "#e6f7f1",
  yellow: "#ffd23f",
  coral: "#ff5d5d",
  orange: "#ff9f1c",
  purple: "#8b5cf6",
  blue: "#3b82f6",
  pink: "#ff4fa3",
  green: "#22c55e",
};

/* ---------- font loading ---------- */
export const useFonts = () => {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const sample = "Dạy Toán bằng tiếng Anh á? Hình bình hành ĐỪNG LO ỚI";
    Promise.all([
      document.fonts.load(`800 40px 'Baloo 2'`, sample),
      document.fonts.load(`700 40px 'Baloo 2'`, sample),
      document.fonts.load(`600 40px 'Be Vietnam Pro'`, sample),
      document.fonts.load(`800 40px 'Be Vietnam Pro'`, sample),
    ])
      .then(() => document.fonts.ready)
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
  }, [handle]);
};

/* ---------- helpers ---------- */
export const usePop = (start: number, damping = 11, stiffness = 170) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - start, fps, config: { damping, stiffness, mass: 0.7 } });
};

export const fadeWin = (frame: number, a: number, b: number, fin = 5, fout = 5) =>
  interpolate(frame, [a, a + fin, b - fout, b], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

export const shake = (frame: number, start: number, dur: number, amp: number) => {
  const t = frame - start;
  if (t < 0 || t > dur) return { x: 0, y: 0, r: 0 };
  const k = amp * (1 - t / dur);
  return {
    x: Math.sin(t * 2.7) * k,
    y: Math.cos(t * 3.3) * k * 0.7,
    r: Math.sin(t * 1.9) * k * 0.06,
  };
};

/* ---------- backgrounds ---------- */
export const GraphBg: React.FC<{ top: string; bottom: string; line?: string; drift?: boolean }> = ({
  top,
  bottom,
  line = "rgba(255,255,255,0.55)",
  drift = true,
}) => {
  const frame = useCurrentFrame();
  const off = drift ? (frame * 0.6) % 60 : 0;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${top}, ${bottom})` }}>
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${line} 2px, transparent 2px), linear-gradient(90deg, ${line} 2px, transparent 2px)`,
          backgroundSize: "60px 60px",
          backgroundPosition: `${off}px ${off}px`,
          opacity: 0.6,
        }}
      />
    </AbsoluteFill>
  );
};

/* floating parallelograms & rhombuses */
const FLOATERS = [
  { x: 90, y: 260, s: 1.0, c: C.yellow, k: "para", sp: 0.7 },
  { x: 900, y: 360, s: 0.8, c: C.pink, k: "rhombus", sp: -0.5 },
  { x: 140, y: 1560, s: 0.9, c: C.purple, k: "rhombus", sp: 0.6 },
  { x: 930, y: 1650, s: 1.1, c: C.orange, k: "para", sp: -0.4 },
  { x: 520, y: 1780, s: 0.7, c: C.blue, k: "para", sp: 0.5 },
  { x: 560, y: 150, s: 0.6, c: C.green, k: "rhombus", sp: -0.6 },
];

export const ShapeSvg: React.FC<{ kind: "para" | "rhombus"; color: string; size: number; stroke?: string; sw?: number }> = ({
  kind,
  color,
  size,
  stroke = "#fff",
  sw = 8,
}) => {
  const pts = kind === "para" ? "35,10 140,10 105,80 0,80" : "70,0 140,45 70,90 0,45";
  return (
    <svg width={size} height={(size * 90) / 140} viewBox="-6 -6 152 102" style={{ overflow: "visible" }}>
      <polygon points={pts} fill={color} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
    </svg>
  );
};

export const Floaters: React.FC<{ opacity?: number }> = ({ opacity = 0.85 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity }}>
      {FLOATERS.map((f, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: f.x - 70,
            top: f.y - 45 + Math.sin(frame / 22 + i) * 18,
            transform: `rotate(${frame * f.sp + i * 30}deg) scale(${f.s})`,
            filter: "drop-shadow(0 8px 0 rgba(0,0,0,0.12))",
          }}
        >
          <ShapeSvg kind={f.k as "para" | "rhombus"} color={f.c} size={140} />
        </div>
      ))}
    </AbsoluteFill>
  );
};

export const Sunburst: React.FC<{ a: string; b: string }> = ({ a, b }) => {
  const frame = useCurrentFrame();
  const rays = Array.from({ length: 24 }, (_, i) => `${b} ${i * 15}deg ${i * 15 + 7.5}deg, ${a} ${i * 15 + 7.5}deg ${i * 15 + 15}deg`).join(",");
  return (
    <AbsoluteFill style={{ background: a, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: -900,
          top: -400,
          width: 2880,
          height: 2880,
          background: `conic-gradient(from ${frame * 0.8}deg at 50% 50%, ${rays})`,
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 48%, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 55%)" }} />
    </AbsoluteFill>
  );
};

/* ---------- text ---------- */
export const Outline: React.FC<{
  children: React.ReactNode;
  size: number;
  color: string;
  stroke?: string;
  sw?: number;
  shadow?: string;
  font?: string;
  style?: React.CSSProperties;
}> = ({ children, size, color, stroke = C.ink, sw = 14, shadow = C.ink, font = HEAD, style }) => (
  <div
    style={{
      fontFamily: font,
      fontWeight: 800,
      fontSize: size,
      lineHeight: 1.05,
      color,
      WebkitTextStroke: `${sw}px ${stroke}`,
      paintOrder: "stroke fill",
      textShadow: `0 ${Math.round(size / 11)}px 0 ${shadow}`,
      textAlign: "center",
      ...style,
    }}
  >
    {children}
  </div>
);

/* Pop-in stamped text */
export const PopText: React.FC<{
  start: number;
  end?: number;
  x?: number;
  y: number;
  size: number;
  color: string;
  rot?: number;
  children: React.ReactNode;
  wobble?: boolean;
}> = ({ start, end = 99999, x = 490, y, size, color, rot = 0, children, wobble }) => {
  const frame = useCurrentFrame();
  const p = usePop(start, 9, 200);
  if (frame < start || frame > end) return null;
  const out = interpolate(frame, [end - 5, end], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const w = wobble ? Math.sin(frame / 3) * 3 : 0;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${interpolate(p, [0, 1], [2.2, 1]) * out}) rotate(${rot + w}deg)`,
        opacity: Math.min(1, p * 3) * out,
        whiteSpace: "nowrap",
      }}
    >
      <Outline size={size} color={color}>
        {children}
      </Outline>
    </div>
  );
};

/* Speech bubble with speaker avatar (subtitle) */
export const Bubble: React.FC<{
  start: number;
  end: number;
  who: "A" | "B";
  text: React.ReactNode;
  y?: number;
}> = ({ start, end, who, text, y = 1330 }) => {
  const frame = useCurrentFrame();
  const p = usePop(start, 12, 220);
  if (frame < start || frame > end) return null;
  const out = interpolate(frame, [end - 4, end], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const color = who === "A" ? C.coral : C.blue;
  const face = who === "A" ? "😱" : "😎";
  const talk = Math.abs(Math.sin(frame / 2.2)) * 6;
  return (
    <div
      style={{
        position: "absolute",
        left: 50,
        width: 860,
        top: y,
        display: "flex",
        alignItems: "center",
        gap: 18,
        transform: `translateY(${interpolate(p, [0, 1], [60, 0])}px) scale(${interpolate(p, [0, 1], [0.8, 1]) * out})`,
        opacity: Math.min(1, p * 2) * out,
        transformOrigin: "left center",
      }}
    >
      <div
        style={{
          width: 128,
          height: 128,
          flexShrink: 0,
          borderRadius: 64,
          background: color,
          border: `7px solid #fff`,
          boxShadow: `0 8px 0 ${C.ink}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: EMOJI,
          fontSize: 76,
          transform: `translateY(${-talk}px)`,
        }}
      >
        {face}
      </div>
      <div
        style={{
          position: "relative",
          background: "#fff",
          borderRadius: 34,
          border: `6px solid ${C.ink}`,
          boxShadow: `0 10px 0 ${C.ink}`,
          padding: "18px 30px",
          fontFamily: BODY,
          fontWeight: 800,
          fontSize: 46,
          lineHeight: 1.25,
          color: C.ink,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: -26,
            top: "50%",
            width: 0,
            height: 0,
            marginTop: -18,
            borderTop: "18px solid transparent",
            borderBottom: "18px solid transparent",
            borderRight: `26px solid ${C.ink}`,
          }}
        />
        {text}
      </div>
    </div>
  );
};

export const Emoji: React.FC<{ children: string; size: number; style?: React.CSSProperties }> = ({ children, size, style }) => (
  <span style={{ fontFamily: EMOJI, fontSize: size, lineHeight: 1, WebkitTextStroke: "0px", textShadow: "none", ...style }}>{children}</span>
);

/* Channel tag */
export const Handle: React.FC<{ y?: number; scale?: number }> = ({ y = 1500, scale = 1 }) => (
  <div
    style={{
      position: "absolute",
      left: 490,
      top: y,
      transform: `translateX(-50%) scale(${scale})`,
      background: C.ink,
      color: "#fff",
      borderRadius: 40,
      padding: "10px 34px",
      fontFamily: HEAD,
      fontWeight: 800,
      fontSize: 44,
      whiteSpace: "nowrap",
      border: "5px solid #fff",
    }}
  >
    @englishforyou9x
  </div>
);
