import {staticFile, delayRender, continueRender} from 'remotion';

const LATIN =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const VIET =
  'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB';

const defs: [string, string, string, string][] = [
  ['Fredoka', 'fredoka-latin-700-normal.woff2', '700', LATIN],
  ['Fredoka', 'fredoka-latin-600-normal.woff2', '600', LATIN],
  ['Baloo 2', 'baloo-2-latin-800-normal.woff2', '800', LATIN],
  ['Baloo 2', 'baloo-2-vietnamese-800-normal.woff2', '800', VIET],
  ['Baloo 2', 'baloo-2-latin-700-normal.woff2', '700', LATIN],
  ['Baloo 2', 'baloo-2-vietnamese-700-normal.woff2', '700', VIET],
  ['Be Vietnam Pro', 'be-vietnam-pro-latin-700-normal.woff2', '700', LATIN],
  ['Be Vietnam Pro', 'be-vietnam-pro-vietnamese-700-normal.woff2', '700', VIET],
  ['Be Vietnam Pro', 'be-vietnam-pro-latin-500-normal.woff2', '500', LATIN],
  ['Be Vietnam Pro', 'be-vietnam-pro-vietnamese-500-normal.woff2', '500', VIET],
];

if (typeof document !== 'undefined') {
  const handle = delayRender('Loading fonts');
  Promise.all(
    defs.map(async ([family, file, weight, range]) => {
      const face = new FontFace(family, `url(${staticFile('fonts/' + file)})`, {
        weight,
        unicodeRange: range,
      });
      await face.load();
      document.fonts.add(face);
    })
  )
    .then(() => continueRender(handle))
    .catch((e) => {
      console.error(e);
      continueRender(handle);
    });
}
