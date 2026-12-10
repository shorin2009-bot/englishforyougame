"""Trộn beat + hiệu ứng âm thanh, dời toàn bộ âm thanh theo đoạn thumbnail mở đầu, chuẩn hóa -14 LUFS.
Cách dùng:
  python3 -I mix_audio.py --beat beat.mp3 --sfx sfx_dir --out mix.wav \
      --cover 1.0 --whoosh 2.345,8.22,14.095 --pop 0.116,0.488 --ding 60.75
Mốc thời gian (giây) tính theo beat gốc, CHƯA cộng đoạn cover: script tự cộng.
"""
import argparse, subprocess
ap = argparse.ArgumentParser()
ap.add_argument('--beat', required=True); ap.add_argument('--sfx', required=True); ap.add_argument('--out', required=True)
ap.add_argument('--cover', type=float, default=1.0)
ap.add_argument('--whoosh', default=''); ap.add_argument('--pop', default=''); ap.add_argument('--ding', default='')
a = ap.parse_args()
lst = lambda s: [float(x) for x in s.split(',') if x.strip()]
C = a.cover
inputs = ['-i', a.beat]; fl = [f"[0:a]adelay={int(C*1000)}|{int(C*1000)}[b]"]; mx = ['[b]']; n = 1
def add(fn, t, vol):
    global n
    inputs.extend(['-i', f"{a.sfx}/{fn}"]); d = int(max(0, t) * 1000)
    fl.append(f"[{n}:a]volume={vol},adelay={d}|{d}[s{n}]"); mx.append(f"[s{n}]"); n += 1
if C > 0: add('whoosh.wav', C - 0.4, 0.35)           # cover -> intro
for t in lst(a.whoosh): add('whoosh.wav', t + C - 0.4, 0.35)
for t in lst(a.pop): add('pop.wav', t + C, 0.45)
for t in lst(a.ding): add('ding.wav', t + C, 0.45)
fc = ';'.join(fl) + ';' + ''.join(mx) + f"amix=inputs={len(mx)}:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[out]"
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *inputs, '-filter_complex', fc, '-map', '[out]', '-c:a', 'pcm_s16le', a.out], check=True)
print('ok', a.out)
