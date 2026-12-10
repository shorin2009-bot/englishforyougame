import React from 'react';
import {Composition} from 'remotion';
import {Main, Thumb, TOTAL, K} from './Video';
import {Main as WideMain, Thumb as WideThumb} from './Wide';

export const Root: React.FC = () => (
  <>
    <Composition id="Main" component={Main} durationInFrames={TOTAL * K} fps={30 * K} width={1080} height={1920} />
    <Composition id="Thumb" component={Thumb} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="Wide" component={WideMain} durationInFrames={TOTAL * K} fps={30 * K} width={1920} height={1080} />
    <Composition id="WideThumb" component={WideThumb} durationInFrames={1} fps={30} width={1920} height={1080} />
  </>
);
