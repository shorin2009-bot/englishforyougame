import React from 'react';
import {Composition} from 'remotion';
import {Main, Thumb, TOTAL, K} from './Video';

export const Root: React.FC = () => (
  <>
    <Composition id="Main" component={Main} durationInFrames={TOTAL * K} fps={30 * K} width={1080} height={1920} />
    <Composition id="Thumb" component={Thumb} durationInFrames={1} fps={30} width={1080} height={1920} />
  </>
);
