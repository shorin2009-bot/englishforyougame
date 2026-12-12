"""Build src/timing.json: word timings (karaoke) + in-cloud text layout.

Timing: average of two offline ASR models (Parakeet TDT + Zipformer) word
starts, snapped to the nearest vocal onset (HPSS harmonic, 250-4000 Hz).
Layout: real Fredoka metrics (PIL) + the white cloud mask of each picture,
so every lyric line fits inside the cloud with padding.

usage: python3 tools/build_timing.py <vocal_onsets.npy> <fredoka-700.ttf>
"""
import json
import sys
from itertools import combinations

import numpy as np
from PIL import Image, ImageFont
from scipy import ndimage as ndi

ONSETS = np.load(sys.argv[1])
FONT = sys.argv[2]
W, H = 1920, 1080
S = W / 1672
PAD = 26  # image px kept free inside the cloud outline
MAX_FS = 120

# (text, kind, parakeet_t, zipformer_offline_t)  None = model missed the word
LYRICS = {
    'hook': [[('Funny', 'em', 0.30, 0.30), ('Rap!', 'tm', 0.90, 0.90)]],
    'go': [[('Everybody,', 'n', 4.24, 4.24), ("let's", 'n', 4.88, 4.84), ('go!', 'em', 5.20, 5.16)]],
    'visit': [
        [('Visit,', 'v1', 9.52, 9.44), ('visit', 'v1', 10.24, 10.16)],
        [('Visited,', 'ved', 10.88, 10.80), ('visited', 'ved', 11.52, 11.48)],
    ],
    'old': [[('I', 'n', 12.16, 11.92), ('visited', 'ved', 12.24, 12.12), ('the', 'n', 12.72, 12.72), ('old', 'n', 12.96, 12.92), ('buildings', 'n', 13.36, 13.44)]],
    'plant': [
        [('Plant,', 'v1', 14.40, 14.32), ('plant', 'v1', 14.88, 14.72)],
        [('Planted,', 'ved', 15.36, 15.28), ('planted', 'ved', 16.08, 15.96)],
        [('I', 'n', 16.88, 16.72), ('planted', 'ved', 17.04, 16.92), ('trees', 'n', 17.52, 17.56), ('yesterday', 'tm', 18.56, 18.44)],
    ],
    'play': [
        [('Play,', 'v1', None, 19.44), ('play', 'v1', None, 19.80)],
        [('Played,', 'ved', None, 20.32), ('played', 'ved', None, 21.04)],
        [('I', 'n', 22.08, None), ('played', 'ved', 22.24, 22.04), ('games', 'n', 22.56, 22.44), ('yesterday', 'tm', 23.68, 23.52)],
    ],
    'walk': [
        [('Walk,', 'v1', 24.72, 24.64), ('walk', 'v1', 25.12, 25.04)],
        [('Walked,', 'ved', 25.68, 25.68), ('walked', 'ved', 26.24, 26.16)],
        [('I', 'n', 26.88, 26.72), ('walked', 'ved', 27.04, 26.96), ('around', 'n', 27.52, 27.40), ('the', 'n', 27.84, 27.88), ('lake', 'n', 28.00, 28.12)],
    ],
    'review': [
        [('Visit,', 'v1', 28.88, 28.76), ('visited', 'ved', 29.44, 29.36)],
        [('Plant,', 'v1', 30.16, 30.08), ('planted', 'ved', 30.72, 30.64)],
        [('Play,', 'v1', None, 31.36), ('played,', 'ved', None, 31.92), ('walk,', 'v1', 32.72, 32.64), ('walked', 'ved', 33.28, 33.28)],
    ],
    'album': [[("That's", 'n', 33.92, 33.68), ('what', 'n', 34.16, 33.96), ('I', 'n', 34.32, 34.12), ('did', 'n', 34.48, 34.32), ('yesterday', 'tm', 34.64, 34.56)]],
    'end': [[('Great', 'em', 36.16, 36.00), ('job,', 'em', 36.48, 36.40), ('everyone!', 'tm', 36.96, 36.88)]],
}

SCENES = [
    # id, img, origin, zoom, extra
    ('hook', 8, [40, 60], [1.0, 1.06], {}),
    ('go', 5, [30, 45], [1.0, 1.06], {}),
    ('visit', 3, [60, 55], [1.0, 1.06], {}),
    ('old', 6, [55, 55], [1.0, 1.06], {}),
    ('plant', 7, [50, 65], [1.0, 1.06], {}),
    ('play', 4, [50, 65], [1.0, 1.06], {}),
    ('walk', 2, [60, 60], [1.0, 1.04], {}),
    ('review', 2, [60, 60], [1.04, 1.0], {'noCut': True}),
    ('album', 8, [35, 65], [1.0, 1.06], {}),
    ('end', 1, [50, 55], [1.0, 1.05], {}),
]
PANELS = [  # image px boxes in picture 1, popped over picture 2 in the review
    ('visit', [48, 62, 440, 412]),
    ('plant', [1232, 62, 1625, 412]),
    ('play', [45, 430, 443, 795]),
    ('walk', [1232, 430, 1627, 795]),
]


def snap(t):
    if t < 1.0:
        return t
    j = np.argmin(np.abs(ONSETS - t))
    return float(ONSETS[j]) if abs(ONSETS[j] - t) <= 0.1 else t


def word_time(p, z):
    if p is None:
        est = z + 0.06  # zipformer is a little early vs parakeet on average
    elif z is None:
        est = p
    else:
        est = (p + z) / 2
    return round(snap(est), 3)


def cloud_mask(img, cut_boxes=()):
    im = np.array(Image.open(f'public/img/{img}.webp').convert('RGB')).astype(int)
    white = im.min(2) >= 244
    white[int(im.shape[0] * 0.62):] = False
    lab, n = ndi.label(white)
    sizes = ndi.sum(white, lab, range(1, n + 1))
    m = lab == (np.argmax(sizes) + 1)
    m = ndi.binary_fill_holes(m)
    for (x0, y0, x1, y1) in cut_boxes:
        m[max(0, y0 - 18):y1 + 18, max(0, x0 - 18):x1 + 18] = False
    m = ndi.binary_erosion(m, iterations=PAD)
    # to screen px
    ms = Image.fromarray((m * 255).astype(np.uint8)).resize((W, H), Image.NEAREST)
    return np.array(ms) > 127


def fits(mask, bw, bh):
    ii = np.pad(mask.astype(np.int32).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    if bh >= H or bw >= W:
        return None
    s = ii[bh:, bw:] - ii[:-bh, bw:] - ii[bh:, :-bw] + ii[:-bh, :-bw]
    ys, xs = np.where(s == bw * bh)
    if len(ys) == 0:
        return None
    cx = xs + bw / 2
    cy = ys + bh / 2
    # prefer the middle of the free area
    mx, my = cx.mean(), cy.mean()
    k = np.argmin((cx - mx) ** 2 + (cy - my) ** 2 * 1.5)
    return float(cx[k]), float(cy[k])


def layout(words, mask):
    texts = [w['x'] for w in words]
    n = len(texts)
    for fs in range(MAX_FS, 38, -2):
        font = ImageFont.truetype(FONT, fs)
        ww = [font.getlength(t) for t in texts]
        sp = max(font.getlength(' ') * 1.6, fs * 0.34)
        best = None
        for rows in range(1, min(3, n) + 1):
            for cuts in combinations(range(1, n), rows - 1):
                idx = [0, *cuts, n]
                parts = [list(range(idx[i], idx[i + 1])) for i in range(rows)]
                widths = [sum(ww[i] for i in p) + sp * (len(p) - 1) for p in parts]
                bw = int(max(widths) * 1.1) + 8  # room for the active-word zoom
                bh = int(rows * fs * 1.16) + 6
                pos = fits(mask, bw, bh)
                if pos is None:
                    continue
                score = (rows, max(widths) - min(widths))
                if best is None or score < best[0]:
                    best = (score, parts, pos)
            if best:
                break
        if best:
            _, parts, (cx, cy) = best
            return {'fs': fs, 'rows': parts, 'cx': round(cx, 1), 'cy': round(cy, 1), 'space': round(sp, 1)}
    raise RuntimeError(f'no fit for {texts}')


def main():
    scenes = []
    flat = []
    for sid, img, origin, zoom, extra in SCENES:
        lines = []
        for L in LYRICS[sid]:
            lines.append([{'x': x, 'k': k, 't': word_time(p, z)} for (x, k, p, z) in L])
        scenes.append({'id': sid, 'img': img, 'origin': origin, 'zoom': zoom, **extra, 'lines': lines})
        flat += [w for l in lines for w in l]
    # keep word times strictly increasing
    for a, b in zip(flat, flat[1:]):
        if b['t'] <= a['t'] + 0.08:
            b['t'] = round(a['t'] + 0.12, 3)

    # scene cut 0.35 s before its first word (but after the previous line)
    prev_last = 0.0
    for i, sc in enumerate(scenes):
        first = sc['lines'][0][0]['t']
        sc['start'] = 0.0 if i == 0 else round(max(prev_last + 0.3, first - 0.35), 3)
        prev_last = sc['lines'][-1][-1]['t']
    for i, sc in enumerate(scenes):
        sc['end'] = scenes[i + 1]['start'] if i + 1 < len(scenes) else 40.28

    out = []
    for sc in scenes:
        cut = [b for _, b in PANELS] if sc['id'] == 'review' else []
        mask = cloud_mask(sc['img'], cut)
        lines_out = []
        prev_end = None
        for li, words in enumerate(sc['lines']):
            for j, w in enumerate(words):
                w['end'] = words[j + 1]['t'] if j + 1 < len(words) else round(w['t'] + 0.5, 3)
            show = (sc['start'] + 0.1 if sc['start'] > 0 else 0.0) if li == 0 else max(words[0]['t'] - 0.4, prev_end + 0.2)
            prev_end = words[-1]['t']
            lay = layout(words, mask)
            lines_out.append({'show': round(show, 3), 'words': words, **lay})
        sc['lines'] = lines_out
        if sc['id'] == 'review':
            sc['panels'] = [{'key': k, 'box': b, 't': sc['lines'][i if i < 2 else 2]['words'][0 if i < 3 else 2]['t']}
                            for i, (k, b) in enumerate(PANELS)]
        out.append(sc)
    json.dump({'scenes': out}, open('src/timing.json', 'w'), ensure_ascii=False, indent=1)
    for sc in out:
        print(f"{sc['id']:7} {sc['start']:6.2f}-{sc['end']:6.2f}")
        for l in sc['lines']:
            print('    show', l['show'], 'fs', l['fs'], 'rows', l['rows'], ' | ', ' '.join(f"{w['x']}@{w['t']}" for w in l['words']))


if __name__ == '__main__':
    main()
