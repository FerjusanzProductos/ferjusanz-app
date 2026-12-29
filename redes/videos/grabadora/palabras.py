"""Transcribe cada trozo <parte>.wav de la carpeta actual y guarda en pal2.json cuándo se dice cada palabra."""
from faster_whisper import WhisperModel
import sys
w=WhisperModel("large-v3-turbo",device="cpu",compute_type="int8",cpu_threads=4)
import json; o={}
for f in ('01','07','11','08','06','02','03','09','05','10','04'):
    ws=[x for s in w.transcribe(f+'.wav',language='es',beam_size=1,word_timestamps=True)[0] for x in s.words]
    o[f]=[(x.word,round(float(x.start),2),round(float(x.end),2),round(float(x.probability),2)) for x in ws]
    print(f,''.join(x[0] for x in o[f]),'| dudas',[(x[0],x[1],x[3]) for x in o[f] if x[3]<.6],flush=True); json.dump(o,open('pal2.json','w'))
