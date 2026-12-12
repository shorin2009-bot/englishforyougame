import React from 'react';
import {Composition} from 'remotion';
import {RapVideo} from './RapVideo';
import {TOTAL_FRAMES, FPS} from './data';
import './fonts';

export const Root: React.FC = () => (
  <Composition
    id="RapVideo"
    component={RapVideo}
    durationInFrames={TOTAL_FRAMES}
    fps={FPS}
    width={1080}
    height={1920}
  />
);
