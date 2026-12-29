#!/bin/bash
# Vídeo «Patata para freír» (sin la cara de Tito): bash hacer.sh original.mp4 carpeta-salida
# Música: «City Sunshine», Kevin MacLeod, FreePD.com, CC0 (uso comercial, sin citar). Licencia: https://web.archive.org/web/20231215103416/https://freepd.com/upbeat.php
# Original en Drive: lv_0_20261229080153.mp4. La cara sale de 0 a 8,3 s (se recorta por debajo) y desde 19,8 s (no se usa).
set -e
AQUI=$(cd "$(dirname "$0")" && pwd); O=$(realpath "$1"); S=$(realpath "$2"); cd "$S"
node "$AQUI/rotulos.cjs" "$S"
COLOR="hqdn3d=2:1.5:4:4,colorbalance=rm=-.05:bm=.05:rh=-.03:bh=.04,eq=brightness=.045:contrast=1.09:gamma=1.16:saturation=1.04,unsharp=5:5:.7"
# trozo: nombre, inicio, fin, velocidad, recorte ancho:alto:x:y
trozo() { ffmpeg -v error -y -ss "$2" -to "$3" -i "$O" -an -vf "crop=$5,setpts=(PTS-STARTPTS)/$4,scale=1080:1920:flags=lanczos,$COLOR,fps=30,setsar=1" -c:v libx264 -crf 14 -preset veryfast -pix_fmt yuv420p "t$1.mp4"; }
trozo 0 16.75 18.0 .7 670:1188:0:40 &
trozo 1 3.6 7.2 1.7 520:922:20:354 &
trozo 2 8.9 11.2 1.1 700:1242:20:20 & wait
trozo 3 12.0 16.1 1.7 670:1188:0:60 &
trozo 4 16.1 19.4 .85 670:1188:0:40 &
ffmpeg -v error -y -loop 1 -t 2.8 -i fin.png -vf "fps=30,fade=in:0:9,setsar=1" -c:v libx264 -crf 14 -pix_fmt yuv420p t5.mp4 & wait
printf "file 't%s.mp4'\n" 0 1 2 3 4 5 > lista.txt
ffmpeg -v error -y -f concat -safe 0 -i lista.txt -c copy base.mp4
python3 - <<'P'
import subprocess
d=[float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f't{i}.mp4'])) for i in range(6)]
c=[sum(d[:i]) for i in range(7)]; mitad=c[4]+d[4]*.5
tramos=[('r0',c[0],c[1]),('r1',c[1],c[2]),('r2',c[2],c[4]),('r3',c[4],mitad),('r4',mitad,c[5])]
ent=['-i','base.mp4']; f='[0]null[v0];'
for i,(n,a,b) in enumerate(tramos):
    ent+=['-loop','1','-t',str(c[6]),'-i',n+'.png']
    ini=a if i==0 else round(a+.08,3)   # el primer rótulo, fijo desde el fotograma 1 (es la miniatura)
    f+=(f'[{i+1}]format=rgba[p{i}];' if i==0 else f'[{i+1}]format=rgba,fade=in:st={ini}:d=0.2:alpha=1[p{i}];')
    y='0' if i==0 else f"'-40*pow(1-min(1,max(0,(t-{ini})/0.3)),3)'"
    f+=f"[v{i}][p{i}]overlay=0:{y}:enable='between(t,{ini},{b})'[v{i+1}];"
subprocess.check_call(['ffmpeg','-v','error','-y',*ent,'-filter_complex',f.rstrip(';'),'-map','[v5]','-t',str(c[6]),'-r','30','-c:v','libx264','-crf','20','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','patata-freir.mp4'])
print('Duración',round(c[6],1),'cortes',[round(x,1) for x in c])
P
[ -f musica.mp3 ] || curl -fsSL -o musica.mp3 "https://archive.org/download/freepd/upbeat/City%20Sunshine.mp3"
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 patata-freir.mp4)
# Entra en el golpe de la canción (22,56 s) y se apaga al final.
ffmpeg -v error -y -i patata-freir.mp4 -ss 22.56 -t "$D" -i musica.mp3 -map 0:v -map 1:a -af "loudnorm=I=-15:TP=-1.5,afade=in:d=0.02,afade=out:st=$(echo "$D-1.4" | bc):d=1.4" -c:v libx264 -crf 24 -preset fast -pix_fmt yuv420p -c:a aac -b:a 160k -ar 48000 -map_metadata -1 -movflags +faststart Ferjusanz-patata-agria-para-freir.mp4
