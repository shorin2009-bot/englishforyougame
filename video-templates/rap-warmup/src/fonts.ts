import { staticFile } from 'remotion';
import list from './fontlist.json';

let promise: Promise<void> | null = null;

export const loadFonts = (): Promise<void> => {
  if (promise) return promise;
  const faces = (list as { family: string; weight: number; file: string; range: string }[]).map(
    (f) =>
      new FontFace(f.family, `url(${staticFile('fonts/' + f.file)}) format('woff2')`, {
        weight: String(f.weight),
        unicodeRange: f.range,
      }),
  );
  promise = Promise.all(faces.map((f) => f.load())).then((loaded) => {
    loaded.forEach((f) => document.fonts.add(f));
  });
  return promise;
};

const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
const cache = new Map<string, number>();
export const measure = (text: string, size: number, family = 'Baloo 2', weight = 800): number => {
  const k = `${text}|${size}|${family}|${weight}`;
  const hit = cache.get(k);
  if (hit !== undefined) return hit;
  if (!canvas) return text.length * size * 0.58;
  const ctx = canvas.getContext('2d')!;
  ctx.font = `${weight} ${size}px "${family}"`;
  const v = ctx.measureText(text).width;
  cache.set(k, v);
  return v;
};
