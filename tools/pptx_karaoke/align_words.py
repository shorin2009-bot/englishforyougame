"""Tìm thời điểm đọc từng từ trong file chant (forced alignment offline bằng pocketsphinx, pip install pocketsphinx).
usage: python3 align_words.py <audio> <out.json> <giây bắt đầu dòng 1> <khoảng cách giữa 2 dòng (giây)> "line 1" "line 2" ...
Mỗi dòng được căn trong cửa sổ [start-0.6, start+period] nên nhạc nền không làm lệch cả bài.
Kết quả: [[["orange", 5.33, 5.92], ...], ...] (từ, bắt đầu, kết thúc) cho từng dòng."""
import json, subprocess, sys, re
from pocketsphinx import Decoder

audio, out, first, period, lines = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5:]
raw = subprocess.check_output(['ffmpeg', '-loglevel', 'error', '-i', audio, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'])
res = []
for i, line in enumerate(lines):
    words = re.findall(r"[a-z']+", line.lower())
    a = max(0.0, first + period * i - 0.6); b = first + period * (i + 1)
    d = Decoder(samprate=16000, bestpath=False)
    d.set_align_text(' '.join(words))
    d.start_utt(); d.process_raw(raw[int(a * 16000) * 2:int(b * 16000) * 2], full_utt=True); d.end_utt()
    ws = [[s.word.split('(')[0], round(a + s.start_frame / 100, 2), round(a + s.end_frame / 100, 2)]
          for s in d.seg() if s.word not in ('<sil>', '<s>', '</s>')]
    print(i + 1, ws); res.append(ws)
json.dump(res, open(out, 'w'))
