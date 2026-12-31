#!/bin/bash
# Pone la voz de Tito sobre un vídeo ya montado y baja la música cuando habla.
# Uso: mezcla-voz.sh video.mp4 voz.webm desfase_ms salida.mp4  (el desfase va en el nombre de la grabación: voz/uvas-<hora>-<desfase>.webm)
set -euo pipefail
S=$(awk "BEGIN{print $3/1000}")
ffmpeg -v error -y -i "$1" -i "$2" -filter_complex "[1:a]aresample=48000,atrim=start=$S,asetpts=PTS-STARTPTS,highpass=f=90,afftdn=nf=-25,loudnorm=I=-15:TP=-2,aresample=48000,aformat=channel_layouts=stereo,apad,asplit[k][z];[0:a]aresample=48000,volume=0.7[m];[m][k]sidechaincompress=threshold=0.03:ratio=8:attack=40:release=450[b];[b][z]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.84:level=0[a]" -map 0:v -map '[a]' -c:v copy -c:a aac -b:a 160k -map_metadata -1 -movflags +faststart -shortest "$4"
