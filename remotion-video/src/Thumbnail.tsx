import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Cat} from './Cat';
import {Box} from './Props';
import {loadFonts, TITLE, BODY} from './fonts';
loadFonts();
const DARK = '#3B1F0E';
const ol = (w: number) => ({WebkitTextStroke: `${w}px ${DARK}`, paintOrder: 'stroke fill' as const, textShadow: `0 ${w}px 0 ${DARK}`});
export const Thumbnail: React.FC = () => (
  <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 30%, #FFE16B, #FFB238)'}}>
    <AbsoluteFill style={{backgroundImage: 'radial-gradient(rgba(255,255,255,0.25) 9px, transparent 10px)', backgroundSize: '90px 90px'}} />
    <div style={{position: 'absolute', top: 230, left: 70, width: 860, textAlign: 'center', fontFamily: TITLE, fontSize: 150, color: '#fff', lineHeight: 1, ...ol(12)}}>WHERE IS</div>
    <div style={{position: 'absolute', top: 380, left: 70, width: 860, textAlign: 'center', fontFamily: TITLE, fontSize: 290, color: '#FF7A1A', lineHeight: 1, transform: 'rotate(-4deg)', ...ol(16)}}>MIU?</div>
    <div style={{position: 'absolute', left: 70, top: 640, width: 860, height: 700}}>
      <Box x={430} floor={640} w={380} h={260} part="back" />
      <div style={{position: 'absolute', left: 260, top: 70, width: 340, height: 340}}><Cat frame={20} size={340} /></div>
      <Box x={430} floor={640} w={380} h={260} part="front" />
    </div>
    <div style={{position: 'absolute', top: 1330, left: 70, width: 860, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18}}>
      <div style={{padding: '6px 44px 14px', borderRadius: 50, background: '#7C3AED', border: `7px solid ${DARK}`, fontFamily: TITLE, fontSize: 70, color: '#fff'}}>Prepositions of Place</div>
      <div style={{padding: '10px 36px', borderRadius: 30, background: '#fff', border: `6px solid ${DARK}`, fontFamily: BODY, fontSize: 50, color: DARK}}>in • on • under • behind...</div>
    </div>
  </AbsoluteFill>
);
