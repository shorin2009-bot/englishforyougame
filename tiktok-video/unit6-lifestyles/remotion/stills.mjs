import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
const frames = process.argv.slice(3).map(Number);
const comp = process.argv[2];
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const c = await selectComposition({serveUrl, id: comp, browserExecutable: '/usr/bin/google-chrome'});
for (const f of frames) {
  await renderStill({composition: c, serveUrl, output: `../stills/${comp}_${f}.jpg`, frame: f, imageFormat: 'jpeg', jpegQuality: 80, scale: 0.5, browserExecutable: '/usr/bin/google-chrome'});
  console.log('ok', f);
}
