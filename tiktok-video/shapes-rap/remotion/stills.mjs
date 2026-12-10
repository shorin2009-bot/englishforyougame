import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
const comp = process.argv[2];
const secs = process.argv.slice(3).map(Number);
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const c = await selectComposition({serveUrl, id: comp, browserExecutable: '/usr/bin/google-chrome'});
for (const s of secs) {
  const f = Math.round(s * c.fps);
  await renderStill({composition: c, serveUrl, output: `../stills/${comp}_${s}.jpg`, frame: f, imageFormat: 'jpeg', jpegQuality: 80, scale: 0.5, browserExecutable: '/usr/bin/google-chrome'});
  console.log('ok', s);
}
