#!/usr/bin/env bash
# Tạo 3 hiệu ứng âm thanh nhẹ: whoosh (chuyển cảnh), pop (mở đầu), ding (màn kết).
# Cách dùng: bash make_sfx.sh <thư_mục_ra>
set -e; D=${1:-sfx}; mkdir -p "$D"
ffmpeg -loglevel error -y -f lavfi -i "anoisesrc=d=0.55:c=pink:a=0.6:r=48000" -af "bandpass=f=1800:width_type=o:w=2,afade=t=in:d=0.38:curve=exp,afade=t=out:st=0.38:d=0.17,aecho=0.6:0.4:40:0.3,volume=1.6" -ac 2 "$D/whoosh.wav"
ffmpeg -loglevel error -y -f lavfi -i "aevalsrc='0.7*sin(2*PI*(500+900*t)*t)*exp(-t*28)':d=0.18:s=48000" -ac 2 "$D/pop.wav"
ffmpeg -loglevel error -y -f lavfi -i "aevalsrc='0.5*sin(2*PI*1318*t)*exp(-t*3.5)+0.3*sin(2*PI*1976*t)*exp(-t*5)+0.2*sin(2*PI*2637*t)*exp(-t*7)':d=1.4:s=48000" -ac 2 "$D/ding.wav"
echo "ok: $D/whoosh.wav $D/pop.wav $D/ding.wav"
