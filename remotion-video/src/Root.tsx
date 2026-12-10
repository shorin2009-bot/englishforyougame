import React from 'react';
import {Composition, Still} from 'remotion';
import {WhereIsMiu, TOTAL} from './Video';
import {Thumbnail} from './Thumbnail';
import T from './timeline.json';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="WhereIsMiu" component={WhereIsMiu} durationInFrames={TOTAL} fps={T.fps} width={1080} height={1920} />
    <Still id="Thumb" component={Thumbnail} width={1080} height={1920} />
  </>
);
