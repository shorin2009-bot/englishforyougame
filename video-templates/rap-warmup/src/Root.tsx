import React from 'react';
import { Composition } from 'remotion';
import { Landscape, Portrait, DURATION } from './Main';
import { FPS } from './data';

export const Root: React.FC = () => (
  <>
    <Composition id="Land" component={Landscape} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="Port" component={Portrait} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
  </>
);
