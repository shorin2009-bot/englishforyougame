import json,sys
from faster_whisper import WhisperModel
m=WhisperModel(sys.argv[2],device='cpu',compute_type='int8')
import numpy as np
aud=np.fromfile(sys.argv[1],dtype=np.float32)
segs,info=m.transcribe(aud,word_timestamps=True,language='en',beam_size=5,vad_filter=False)
out=[]
for s in segs:
    print(f"[{s.start:6.2f}-{s.end:6.2f}] {s.text}")
    out.append({'start':s.start,'end':s.end,'text':s.text,'words':[{'w':w.word,'s':w.start,'e':w.end} for w in s.words]})
json.dump(out,open(sys.argv[3],'w'),indent=1)
