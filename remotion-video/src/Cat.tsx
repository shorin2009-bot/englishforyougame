import React from 'react';

const O = '#5C2E0E';
// Cute orange cat, sitting. Anchored by parent (bottom-center). viewBox 200x200.
export const Cat: React.FC<{frame: number; size: number; happy?: boolean; flip?: boolean}> = ({frame, size, happy, flip}) => {
  const tail = Math.sin(frame / 6) * 14;
  // blink every ~70 frames
  const b = frame % 70;
  const eyeS = b < 3 ? 0.15 : b < 5 ? 0.5 : 1;
  const headTilt = Math.sin(frame / 18) * 4;
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" style={{overflow: 'visible', transform: flip ? 'scaleX(-1)' : undefined}}>
      <g transform={`rotate(${tail} 150 165)`}>
        <path d="M148 168 C 185 160, 196 120, 178 92" stroke={O} strokeWidth={20} fill="none" strokeLinecap="round" />
        <path d="M148 168 C 185 160, 196 120, 178 92" stroke="#FF9F43" strokeWidth={13} fill="none" strokeLinecap="round" />
        <path d="M182 104 L 176 92" stroke="#E07B1A" strokeWidth={13} strokeLinecap="round" />
      </g>
      <ellipse cx={100} cy={150} rx={58} ry={46} fill="#FF9F43" stroke={O} strokeWidth={4} />
      <ellipse cx={100} cy={160} rx={32} ry={28} fill="#FFE8CC" />
      <ellipse cx={76} cy={192} rx={18} ry={10} fill="#FFB86B" stroke={O} strokeWidth={4} />
      <ellipse cx={124} cy={192} rx={18} ry={10} fill="#FFB86B" stroke={O} strokeWidth={4} />
      <g transform={`rotate(${headTilt} 100 120)`}>
        <polygon points="48,62 46,6 92,36" fill="#FF9F43" stroke={O} strokeWidth={4} strokeLinejoin="round" />
        <polygon points="152,62 154,6 108,36" fill="#FF9F43" stroke={O} strokeWidth={4} strokeLinejoin="round" />
        <polygon points="56,52 55,20 80,36" fill="#FF8FA3" />
        <polygon points="144,52 145,20 120,36" fill="#FF8FA3" />
        <circle cx={100} cy={82} r={57} fill="#FF9F43" stroke={O} strokeWidth={4} />
        <path d="M100 26 L100 44 M86 28 L90 44 M114 28 L110 44" stroke="#E07B1A" strokeWidth={6} strokeLinecap="round" />
        <ellipse cx={100} cy={104} rx={30} ry={20} fill="#FFE8CC" />
        {happy ? (
          <>
            <path d="M68 84 Q78 70 88 84" stroke={O} strokeWidth={6} fill="none" strokeLinecap="round" />
            <path d="M112 84 Q122 70 132 84" stroke={O} strokeWidth={6} fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <g transform={`translate(78 82) scale(1 ${eyeS}) translate(-78 -82)`}>
              <ellipse cx={78} cy={82} rx={10} ry={13} fill="#2B1A10" />
              <circle cx={81} cy={77} r={4} fill="#fff" />
            </g>
            <g transform={`translate(122 82) scale(1 ${eyeS}) translate(-122 -82)`}>
              <ellipse cx={122} cy={82} rx={10} ry={13} fill="#2B1A10" />
              <circle cx={125} cy={77} r={4} fill="#fff" />
            </g>
          </>
        )}
        <circle cx={60} cy={100} r={9} fill="#FF6B8A" opacity={0.55} />
        <circle cx={140} cy={100} r={9} fill="#FF6B8A" opacity={0.55} />
        <path d="M94 96 L106 96 L100 103 Z" fill="#FF6B8A" stroke={O} strokeWidth={2} strokeLinejoin="round" />
        {happy ? (
          <path d="M90 106 Q100 122 110 106 Z" fill="#C2410C" stroke={O} strokeWidth={3} strokeLinejoin="round" />
        ) : (
          <path d="M90 106 Q95 113 100 106 Q105 113 110 106" stroke={O} strokeWidth={3} fill="none" strokeLinecap="round" />
        )}
        <path d="M40 98 L70 102 M38 110 L70 108 M160 98 L130 102 M162 110 L130 108" stroke={O} strokeWidth={2.5} strokeLinecap="round" />
      </g>
    </svg>
  );
};
