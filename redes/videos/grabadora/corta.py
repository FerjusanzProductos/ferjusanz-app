"""Corta los trozos limpios por frases (lista G, a mano para cada vídeo) y deja ../finalT/*.wav y palabras.json, que lee hacer.py."""
import json,re,subprocess,wave,os,numpy as np
P=json.load(open('pal2.json')); R=48000; P['11'][0][1]=1.42; os.makedirs('../finalT',exist_ok=True)
# clave: (archivo, primera palabra, última palabra (incluida), nº de veces que ha salido la primera antes)
G=[('01a','01','Hola','Geriasa.'),('01b','01','nos','hacemos.'),('02a','02','Pedís','anterior.'),('03a','03','El','entrega,'),('03b','03','y siempre','prepararlo.'),('04a','04','En','salir.'),
('05a','05','Y ahora,','así.'),('05b','05','Por eso','pedís.'),('05c','05','Y si','*'),('11a','11','¿Y','también.'),('11b','11','Vais','juntos.'),('06a','06','Este','claro.'),('06b','06','Y si','pedido.'),
('07a','07','Además,','vosotros.'),('07b1','07','Ahí','cuenta,'),('07b2','07','lo que está pendiente','albaranes.'),('08a','08','Además,','listo.'),('09a','09','La','sábado.'),('10a','10','Nos','residentes.')]
def lim(f,x):
    subprocess.run(['ffmpeg','-v','error','-y','-i',f+'_n.wav','-ac','1','-ar','48000','-af','equalizer=f=250:t=q:w=1:g=-1.5,equalizer=f=3800:t=q:w=1:g=1.5,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=140:makeup=1.5',x],check=True)
au={}
for f in P:
    lim(f,f+'_l.wav'); au[f]=np.frombuffer(wave.open(f+'_l.wav').readframes(10**9),'<i2')/32768
def e(a,t): i=int(t*R); s=a[max(0,i-480):i+480]; return np.sqrt((s**2).mean()) if len(s) else 9
def valle(a,x,y):
    ts=np.arange(x,y,.005); return float(ts[np.argmin([e(a,t) for t in ts])])
P['01']=[w for i,w in enumerate(P['01']) if not (w[0].strip()=='Sanz.' and P['01'][i-1][0].strip()=='Fergus')]
out={}
for k,f,ini,fin in G:
    ws=[(w[0].strip(),w[1],w[2]) for w in P[f]]; n=ini.split(); a=au[f]; D=len(a)/R
    i=next(j for j in range(len(ws)) if [w[0].lower() for w in ws[j:j+len(n)]]==[x.lower() for x in n] and (k!='07b2' or True))
    j=len(ws)-1 if fin=='*' else next(q for q in range(i,len(ws)) if ws[q][0]==fin)
    p=ws[i-1][2] if i else 0; q=ws[j+1][1] if j+1<len(ws) else D
    t0=valle(a,max(0,min(p,ws[i][1]-.25)) if i else max(0,ws[i][1]-.3),ws[i][1]+.03); t1=valle(a,ws[j][2]-.03,max(ws[j][2]+.02,min(D,q+.03,ws[j][2]+.45)))
    t0,t1={'01b':(8.09,t1),'11a':(1.36,t1),'10a':(t0,valle(a,9.4,10.4))}.get(k,(t0,t1))
    s=a[int(t0*R):int(t1*R)].copy(); m=int(.012*R); s[:m]*=np.linspace(0,1,m); s[-m:]*=np.linspace(1,0,m)
    out[k]=(s,[[w[0],w[1]-t0] for w in ws[i:j+1]]); print(k,round(t0,2),round(t1,2),f'{20*np.log10(e(a,t0)):.0f}/{20*np.log10(e(a,t1)):.0f}dB',' '.join(w[0] for w in ws[i:j+1]))
s1,w1=out.pop('07b1'); s2,w2=out.pop('07b2'); h=np.zeros(int(.28*R)); out['07b']=(np.r_[s1,h,s2],w1+[[w,t+(len(s1)+len(h))/R] for w,t in w2])
T={}
for k,(s,w) in out.items():
    s=s*min(1,.97/abs(s).max())
    with wave.open(f'../finalT/{k}.wav','wb') as o: o.setparams((1,2,R,0,'NONE','')); o.writeframes((s*32767).astype('<i2').tobytes())
    T[k]=[round(t,3) for _,t in w]
json.dump(T,open('../finalT/palabras.json','w')); print({k:(len(v),round(v[-1],1)) for k,v in T.items()})
