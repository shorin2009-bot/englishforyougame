import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const be = '/usr/bin/google-chrome';
const c = await selectComposition({serveUrl, id: 'Main', browserExecutable: be});
let last = 0;
await renderMedia({composition: c, serveUrl, codec: 'h264', crf: 17, imageFormat: 'jpeg', jpegQuality: 92, concurrency: 3,
  muted: true, outputLocation: '../out/video_silent.mp4', browserExecutable: be,
  onProgress: ({progress}) => { const p = Math.floor(progress * 10); if (p > last) { last = p; console.log('progress', p * 10); } }});
const t = await selectComposition({serveUrl, id: 'Thumb', browserExecutable: be});
await renderStill({composition: t, serveUrl, output: '../out/thumb.png', frame: 0, browserExecutable: be});
console.log('done');
