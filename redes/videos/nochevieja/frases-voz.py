# (inicio, fin, en qué segundo del vídeo entra, dB) → voz igualada, sin ruidos entre frases
import subprocess,sys
src,out,fr=sys.argv[1],sys.argv[2],eval(sys.argv[3])
f='[0:a]aresample=48000,asplit=%d%s;'%(len(fr),''.join('[i%d]'%i for i in range(len(fr))))
for i,(a,b,t,g) in enumerate(fr):
    a-=.12;b+=.18;t-=.12;f+=f'[i{i}]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,volume={g}dB,afade=in:d=0.05,afade=out:st={b-a-.12:.3f}:d=0.12,adelay={int(t*1000)}:all=1[o{i}];'
f+=''.join('[o%d]'%i for i in range(len(fr)))+'amix=inputs=%d:normalize=0:duration=longest[o]'%len(fr)
subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-filter_complex',f,'-map','[o]','-c:a','pcm_f32le',out],check=True)
