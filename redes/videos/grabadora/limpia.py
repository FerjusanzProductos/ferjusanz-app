"""Quita el ruido constante de fondo: mide el ruido en los huecos sin voz y lo resta (filtro de Wiener)."""
import numpy as np, wave, json, subprocess
from scipy.signal import stft, istft, butter, sosfiltfilt
from scipy.ndimage import uniform_filter
P=json.load(open('pal2.json')); R=48000; N=2048; hop=512
P['11'][0][1]=1.42
for f,ws in P.items():
    x=np.frombuffer(wave.open(f+'.wav').readframes(10**9),'<i2')/32768
    x=sosfiltfilt(butter(4,85,'highpass',fs=R,output='sos'),x)
    F,t,Z=stft(x,R,nperseg=N,noverlap=N-hop); M=abs(Z)**2
    ini,fin=ws[0][1],ws[-1][2]; seg=(t>.12)&((t<ini-.12)|((t>fin+.25)&(t<t[-1]-.45)))
    e=M[(F>300)&(F<3500)].sum(0); val=(t>.12)&(t<t[-1]-.35)
    if seg.sum()<25: seg=val&(e<=np.quantile(e[val],.08))
    q=val&(e<=np.quantile(e[val],.08)); ru=np.minimum(np.mean(M[:,seg],1),np.mean(M[:,q],1))[:,None]
    snr=np.maximum(uniform_filter(M,(3,3))/(ru*1.6+1e-14)-1,0); g=snr/(snr+1); g=np.maximum(uniform_filter(g,(3,3)),.06)
    _,y=istft(Z*g,R,nperseg=N,noverlap=N-hop); y=y[:len(x)]
    db=lambda a,s:10*np.log10(np.mean(abs(stft(a,R,nperseg=N,noverlap=N-hop)[2][:,s])**2)*N+1e-12)
    voz=(t>ini)&(t<fin); print(f,'voz/ruido antes %.0f dB, después %.0f dB'%(db(x,voz)-db(x,seg),db(y,voz)-db(y,seg)),seg.sum())
    y=y*.9/abs(y).max()
    with wave.open(f+'_n.wav','wb') as o: o.setparams((1,2,R,0,'NONE','')); o.writeframes((y*32767).astype('<i2').tobytes())
