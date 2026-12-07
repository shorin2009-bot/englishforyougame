import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'path';
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
for (const id of ['Land', 'Port']) {
  const composition = await selectComposition({ serveUrl, id, browserExecutable: '/usr/bin/google-chrome' });
  await renderStill({ serveUrl, composition, frame: 93, output: `out/${id}_thumb.jpg`, imageFormat: 'jpeg', jpegQuality: 92, browserExecutable: '/usr/bin/google-chrome' });
}
console.log('thumbs done');
