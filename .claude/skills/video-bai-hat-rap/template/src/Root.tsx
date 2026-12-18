import React from 'react';
import {Composition} from 'remotion';
import {TOTAL, K} from './Wide';
import {WithCover, COVER, Thumb as WideThumb} from './Wide';
import {WithCover as FullCover, Thumb as FullThumb} from './Full';

export const Root: React.FC = () => (
  <>
    {/* KIỂU MẶC ĐỊNH (cô chọn 12/2026): ảnh tràn màn hình, chi tiết trong ảnh hiện theo lời, phụ đề Anh – Việt ở dải cuối màn hình */}
    <Composition id="Full" component={FullCover} defaultProps={{lang: 'envi' as const}} durationInFrames={(TOTAL + COVER) * K} fps={30 * K} width={1920} height={1080} />
    <Composition id="FullThumb" component={FullThumb} defaultProps={{lang: 'envi' as const}} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="FullEN" component={FullCover} defaultProps={{lang: 'en' as const}} durationInFrames={(TOTAL + COVER) * K} fps={30 * K} width={1920} height={1080} />
    <Composition id="FullENThumb" component={FullThumb} defaultProps={{lang: 'en' as const}} durationInFrames={1} fps={30} width={1920} height={1080} />
    {/* Kiểu cũ: ảnh nằm trong khung thẻ */}
    <Composition id="Wide" component={WithCover} defaultProps={{lang: 'envi' as const}} durationInFrames={(TOTAL + COVER) * K} fps={30 * K} width={1920} height={1080} />
    <Composition id="WideThumb" component={WideThumb} defaultProps={{lang: 'envi' as const}} durationInFrames={1} fps={30} width={1920} height={1080} />
    <Composition id="WideEN" component={WithCover} defaultProps={{lang: 'en' as const}} durationInFrames={(TOTAL + COVER) * K} fps={30 * K} width={1920} height={1080} />
    <Composition id="WideENThumb" component={WideThumb} defaultProps={{lang: 'en' as const}} durationInFrames={1} fps={30} width={1920} height={1080} />
  </>
);
