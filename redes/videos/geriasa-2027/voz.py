import json,sys,os,torch,torchaudio as ta,soundfile as sf,time
torch.set_num_threads(4)
_l=torch.load
torch.load=lambda *a,**k:_l(*a,**{**k,'map_location':'cpu'})
from chatterbox.mtl_tts import ChatterboxMultilingualTTS as C
m=C.from_pretrained(device=torch.device("cpu"))
ref,tag=sys.argv[1],sys.argv[2]; sel=sys.argv[3].split(',') if len(sys.argv)>3 else None
m.prepare_conditionals(ref,exaggeration=0.45)
for k,t in json.load(open('guion_voz.json')):
    if sel and k not in sel: continue
    o=f'out/{k}_{tag}.wav'
    if os.path.exists(o): continue
    t0=time.time(); w=m.generate(t,language_id='es',exaggeration=0.45,cfg_weight=0.4,temperature=0.7)
    sf.write(o,w.squeeze().numpy(),m.sr); print(o,round(w.shape[-1]/m.sr,1),round(time.time()-t0),flush=True)
