import {Config} from '@remotion/cli/config';

Config.setBrowserExecutable('/usr/bin/google-chrome');
Config.setConcurrency(3);
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setCrf(17);
Config.setCodec('h264');
Config.setPixelFormat('yuv420p');
Config.setOverwriteOutput(true);
