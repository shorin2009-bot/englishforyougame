import React from 'react';
import {Composition} from 'remotion';
import {WithCover, COVER, Thumb, TOTAL, K} from './Wide';

// 2 bản mặc định: Anh – Việt (Wide) và chỉ tiếng Anh (WideEN)
export const Root: React.FC = () => (
  <>
    <Composition id="Wide" component={WithCover} defaultProps={{lang: 'envi' as const}} durationInFrames={(TOTAL + COVER) * K} fps={30 * K} width={1920} height={1080} />
    <Composition id="WideThumb" component={Thumb} defaultProps={{lang: 'envi' as const}} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="WideEN" component={WithCover} defaultProps={{lang: 'en' as const}} durationInFrames={(TOTAL + COVER) * K} fps={30 * K} width={1920} height={1080} />
    <Composition id="WideENThumb" component={Thumb} defaultProps={{lang: 'en' as const}} durationInFrames={1} fps={30} width={1920} height={1080} />
  </>
);
