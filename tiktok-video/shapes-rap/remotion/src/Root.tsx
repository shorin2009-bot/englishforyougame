import React from 'react';
import {Composition} from 'remotion';
import {Main, Thumb, TOTAL, K} from './Video';
import {WithCover, COVER, Thumb as WideThumb} from './Wide';

export const Root: React.FC = () => (
  <>
    <Composition id="Main" component={Main} durationInFrames={TOTAL * K} fps={30 * K} width={1080} height={1920} />
    <Composition id="Thumb" component={Thumb} durationInFrames={1} fps={30} width={1080} height={1920} />
    {/* Anh – Việt */}
    <Composition id="Wide" component={WithCover} defaultProps={{lang: 'envi' as const}} durationInFrames={(TOTAL + COVER) * K} fps={30 * K} width={1920} height={1080} />
    <Composition id="WideThumb" component={WideThumb} defaultProps={{lang: 'envi' as const}} durationInFrames={1} fps={30} width={1920} height={1080} />
    {/* chỉ tiếng Anh */}
    <Composition id="WideEN" component={WithCover} defaultProps={{lang: 'en' as const}} durationInFrames={(TOTAL + COVER) * K} fps={30 * K} width={1920} height={1080} />
    <Composition id="WideENThumb" component={WideThumb} defaultProps={{lang: 'en' as const}} durationInFrames={1} fps={30} width={1920} height={1080} />
  </>
);
