import React from 'react';
const O = '#5C2E0E';

// Cardboard box. part: back (inner wall + flaps), front (face)
export const Box: React.FC<{x: number; floor: number; w: number; h: number; part: 'back' | 'front'; s?: number}> = ({x, floor, w, h, part, s = 1}) => {
  const style: React.CSSProperties = {position: 'absolute', left: x - w / 2, top: floor - h, width: w, height: h, overflow: 'visible', transform: `scale(${s})`, transformOrigin: '50% 100%'};
  if (part === 'back') {
    return (
      <svg style={style} viewBox={`0 0 ${w} ${h}`}>
        <polygon points={`4,6 ${-w * 0.18},${-h * 0.28} ${w * 0.32},${-h * 0.2} ${w * 0.42},6`} fill="#E8B07A" stroke={O} strokeWidth={5} strokeLinejoin="round" />
        <polygon points={`${w - 4},6 ${w * 1.18},${-h * 0.28} ${w * 0.68},${-h * 0.2} ${w * 0.58},6`} fill="#E8B07A" stroke={O} strokeWidth={5} strokeLinejoin="round" />
        <rect x={6} y={-22} width={w - 12} height={34} rx={6} fill="#8B5A2B" stroke={O} strokeWidth={5} />
      </svg>
    );
  }
  return (
    <svg style={style} viewBox={`0 0 ${w} ${h}`}>
      <rect x={0} y={0} width={w} height={h} rx={14} fill="#D99A5B" stroke={O} strokeWidth={6} />
      <rect x={w / 2 - w * 0.09} y={0} width={w * 0.18} height={h * 0.35} fill="#F2CF9B" opacity={0.8} />
      <path d={`M${w * 0.18} ${h * 0.62} l ${w * 0.1} 0 M${w * 0.18} ${h * 0.72} l ${w * 0.16} 0`} stroke="#A86A33" strokeWidth={6} strokeLinecap="round" />
      <path d={`M${w * 0.72} ${h * 0.6} l 14 14 l 14 -14`} stroke="#A86A33" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const Table: React.FC<{x: number; floor: number; w: number; h: number; s?: number}> = ({x, floor, w, h, s = 1}) => (
  <svg style={{position: 'absolute', left: x - w / 2, top: floor - h, width: w, height: h, overflow: 'visible', transform: `scale(${s})`, transformOrigin: '50% 100%'}} viewBox={`0 0 ${w} ${h}`}>
    <rect x={30} y={30} width={26} height={h - 30} rx={8} fill="#7C4A1E" stroke={O} strokeWidth={5} />
    <rect x={w - 56} y={30} width={26} height={h - 30} rx={8} fill="#7C4A1E" stroke={O} strokeWidth={5} />
    <rect x={0} y={0} width={w} height={38} rx={14} fill="#B8742F" stroke={O} strokeWidth={6} />
    <rect x={18} y={8} width={w * 0.5} height={8} rx={4} fill="#D9964F" />
  </svg>
);
