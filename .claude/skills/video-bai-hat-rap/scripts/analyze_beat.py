"""Phân tích beat: in danh sách phách (giây) và nốt giai điệu trên từng phách.
Cách dùng:  python3 -I analyze_beat.py beat.mp3 [bpm_gợi_ý]
Kết quả:   - dòng BT=[...]  -> dán vào hằng số BT trong template/src/Wide.tsx
           - bảng nốt theo từng nhóm 16 phách -> nhìn để tìm phách bắt đầu mỗi câu nhạc
Cần: pip install librosa
"""
import sys, json
import numpy as np, librosa

path = sys.argv[1]
start_bpm = float(sys.argv[2]) if len(sys.argv) > 2 else 120
y, sr = librosa.load(path, sr=22050, mono=True)
print(f"duration {len(y)/sr:.2f}s")
oenv = librosa.onset.onset_strength(y=y, sr=sr)
tempo, beats = librosa.beat.beat_track(onset_envelope=oenv, sr=sr, start_bpm=start_bpm, tightness=400)
bt = librosa.frames_to_time(beats, sr=sr)
print("tempo", float(np.atleast_1d(tempo)[0]), "beats", len(bt), "mean spb", float(np.diff(bt).mean()))
print("BT=[" + ",".join(f"{x:.3f}" for x in bt) + "]")
h = librosa.effects.harmonic(y, margin=4)
f0, vf, _ = librosa.pyin(h, fmin=150, fmax=1000, sr=sr, hop_length=256, frame_length=2048)
t = librosa.times_like(f0, sr=sr, hop_length=256)
notes = []
for i in range(len(bt)):
    a = bt[i]; b = bt[i + 1] if i + 1 < len(bt) else a + 0.4
    m = (t >= a) & (t < b) & vf
    notes.append('.' if m.sum() < 3 else librosa.hz_to_note(np.median(f0[m]))[:-1].replace('♯', '#'))
print("\nphách | thời điểm | nốt giai điệu (16 phách mỗi dòng)")
for i in range(0, len(notes), 16):
    print(f"{i:4d} {bt[i]:7.2f}s  " + ' '.join(f"{x:2s}" for x in notes[i:i + 16]))
