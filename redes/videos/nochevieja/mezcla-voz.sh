#!/bin/bash
# Pone la voz de Tito sobre un vídeo ya montado y baja la música cuando habla.
# Uso: mezcla-voz.sh video.mp4 voz.webm desfase_ms salida.mp4 [inicio fin]  (inicio y fin, en segundos del vídeo: la frase que va más alta, p. ej. «feliz Año 2027»; el desfase va en el nombre de la grabación: voz/uvas-<hora>-<desfase>.webm)
set -euo pipefail
S=$(awk "BEGIN{print $3/1000}")
A=${5:-0}; B=${6:-0}
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
# Voz limpia y compacta por delante, música baja debajo; al final, volumen de redes (-13 LUFS): a -17 Tito lo oía «muy bajo» en el móvil.
ffmpeg -v error -y -i "$1" -i "$2" -filter_complex "[1:a]aresample=48000,atrim=start=$S,asetpts=PTS-STARTPTS,highpass=f=90,afftdn=nf=-25,acompressor=threshold=0.1:ratio=4:attack=5:release=120:makeup=2,loudnorm=I=-13:TP=-1.5,aresample=48000,asetnsamples=n=1024,volume=6dB:enable='between(t,$A,$B)',alimiter=limit=0.89:level=0:attack=2:release=50,aformat=channel_layouts=stereo,apad,asplit[k][z];[0:a]aresample=48000,volume=0.6,volume=0.5:enable='between(t,$A,$B)'[m];[m][k]sidechaincompress=threshold=0.02:ratio=12:attack=30:release=450[b];[b][z]amix=inputs=2:normalize=0:duration=first[a]" -map '[a]' -c:a pcm_f32le "$T/m.wav"
L=$(ffmpeg -hide_banner -i "$T/m.wav" -af loudnorm=print_format=json -f null - 2>&1 | awk -F'"' '/input_i"/{print $4}')
ffmpeg -v error -y -i "$1" -i "$T/m.wav" -map 0:v -map 1:a -af "volume=$(awk "BEGIN{print -13-($L)}")dB,alimiter=limit=0.84:level=0:attack=3:release=60" -c:v copy -c:a aac -b:a 192k -map_metadata -1 -movflags +faststart -shortest "$4"
