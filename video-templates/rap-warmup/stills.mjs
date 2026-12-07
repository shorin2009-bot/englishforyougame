import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'path';
const [comp, ...secs] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const composition = await selectComposition({ serveUrl, id: comp, browserExecutable: '/usr/bin/google-chrome' });
for (const s of secs) {
  await renderStill({ serveUrl, composition, frame: Math.round(parseFloat(s) * 30), output: `stills/${comp}_${s}.png`, browserExecutable: '/usr/bin/google-chrome', scale: comp === 'Port' ? 0.5 : 0.5 });
}
console.log('done');
