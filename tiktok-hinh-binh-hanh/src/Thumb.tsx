import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { BODY, C, Emoji, HEAD, Outline, ShapeSvg, Sunburst, useFonts } from "./ui";

export const Thumb: React.FC = () => {
  useFonts();
  return (
    <AbsoluteFill>
      <Sunburst a="#7fe0c6" b="#5cc9ad" />
      {/* top title */}
      <div style={{ position: "absolute", left: 490, top: 330, transform: "translate(-50%,-50%) rotate(-3deg)", whiteSpace: "nowrap" }}>
        <Outline size={185} color={C.yellow} sw={18}>
          DẠY TOÁN
        </Outline>
      </div>
      <div style={{ position: "absolute", left: 490, top: 500, transform: "translate(-50%,-50%) rotate(2deg)", whiteSpace: "nowrap" }}>
        <Outline size={100} color="#fff" sw={16}>
          BẰNG TIẾNG ANH?!
        </Outline>
      </div>

      {/* book cover */}
      <div
        style={{
          position: "absolute",
          left: 60,
          top: 640,
          width: 430,
          height: 595,
          transform: "rotate(-9deg)",
          borderRadius: 18,
          overflow: "hidden",
          border: "10px solid #fff",
          boxShadow: `0 18px 0 ${C.ink}, 0 30px 60px rgba(0,0,0,0.3)`,
        }}
      >
        <Img src={staticFile("cover.png")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
      <div style={{ position: "absolute", left: 350, top: 610, transform: "rotate(10deg)" }}>
        <Emoji size={150}>😱</Emoji>
      </div>

      {/* big shape + label */}
      <div style={{ position: "absolute", left: 450, top: 745, transform: "rotate(-4deg)", filter: `drop-shadow(0 14px 0 ${C.ink})` }}>
        <svg width={470} height={300} viewBox="-10 -10 470 300">
          <defs>
            <linearGradient id="pg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#4ade80" />
              <stop offset="1" stopColor="#16a34a" />
            </linearGradient>
          </defs>
          <polygon points="120,10 440,10 330,270 10,270" fill="url(#pg)" stroke="#fff" strokeWidth={12} strokeLinejoin="round" />
          <polyline points="262,-6 286,10 262,26" fill="none" stroke={C.yellow} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="152,254 176,270 152,286" fill="none" stroke={C.yellow} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
          <polygon points="80,50 260,50 240,90 60,90" fill="rgba(255,255,255,0.25)" />
        </svg>
      </div>
      <div
        style={{
          position: "absolute",
          left: 690,
          top: 1165,
          transform: "translate(-50%,-50%) rotate(-4deg)",
          background: "#fff",
          border: `7px solid ${C.ink}`,
          boxShadow: `0 10px 0 ${C.ink}`,
          borderRadius: 26,
          padding: "6px 26px 10px",
          textAlign: "center",
          whiteSpace: "nowrap",
        }}
      >
        <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 62, color: C.purple, lineHeight: 1.05 }}>parallelogram</div>
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 34, color: C.ink }}>= hình bình hành</div>
      </div>

      {/* ribbon */}
      <div
        style={{
          position: "absolute",
          left: 490,
          top: 1385,
          transform: "translate(-50%,-50%) rotate(-2deg)",
          background: C.coral,
          border: "8px solid #fff",
          boxShadow: `0 12px 0 ${C.ink}`,
          borderRadius: 30,
          padding: "8px 40px 14px",
          whiteSpace: "nowrap",
        }}
      >
        <Outline size={78} color="#fff" sw={10}>
          HỌC QUA BÀI RAP <Emoji size={70}>🎤</Emoji>
        </Outline>
      </div>
      <div
        style={{
          position: "absolute",
          left: 490,
          top: 1478,
          transform: "translateX(-50%)",
          background: C.ink,
          color: "#fff",
          borderRadius: 40,
          padding: "6px 30px",
          fontFamily: HEAD,
          fontWeight: 800,
          fontSize: 40,
          border: "5px solid #fff",
          whiteSpace: "nowrap",
        }}
      >
        @englishforyou9x
      </div>
    </AbsoluteFill>
  );
};
