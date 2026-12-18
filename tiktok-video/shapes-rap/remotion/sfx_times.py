"""In mốc hiệu ứng âm thanh (giây, theo beat gốc) cho bản Full từ src/fullShots.json.
Dùng:  python3 -I sfx_times.py   -> in ra 3 dòng --whoosh / --pop / --ding cho mix_audio.py
"""
import json, re, os
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, 'src/Full.tsx')).read()
BT = json.loads(re.search(r'const BT = (\[[^\]]*\])', src).group(1))
def bs(i):
    a = int(i // 1) if i >= 0 else 0
    a = min(a, len(BT) - 2)
    return BT[a] + (BT[a + 1] - BT[a]) * (i - a)
shots = json.load(open(os.path.join(here, 'src/fullShots.json')))
whoosh, pop, ding = [], [], []
for s in shots:
    whoosh.append(bs(s['sb']))
    if s.get('mys'): ding.append(bs(s['sb'] + s['mys']['t']))
    last = -9
    for e in s['els']:
        if e['t'] < -50 or e.get('a') in ('fade',): continue
        t = bs(s['sb'] + e['t'])
        if t - last < 0.12: continue        # không chồng 2 tiếng pop quá sát
        if s.get('mys') and abs(t - bs(s['sb'] + s['mys']['t'])) < 0.05: continue
        pop.append(t); last = t
ding.append(bs(166))  # màn kết
f = lambda L: ','.join(f'{x:.3f}' for x in sorted(L))
print('--whoosh', f(whoosh)); print('--pop', f(pop)); print('--ding', f(ding))
