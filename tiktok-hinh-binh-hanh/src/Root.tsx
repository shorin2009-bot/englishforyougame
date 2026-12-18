import "@fontsource/baloo-2/700.css";
import "@fontsource/baloo-2/800.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/800.css";
import React from "react";
import { Composition, Still } from "remotion";
import { Main, TOTAL } from "./Video";
import { Thumb } from "./Thumb";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Main" component={Main} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
    <Still id="Thumb" component={Thumb} width={1080} height={1920} />
  </>
);
